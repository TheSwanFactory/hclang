/**
 * Decides which bit layout a schema denotes. The layouts themselves, and what
 * each matches and builds, are in `schema-bit-layout.ts`.
 *
 * @module
 */
import { FrameSymbol } from "./frame-symbol.ts";
import { type EvaluationInput, EvaluationScope } from "./evaluation-scope.ts";
import { Frame } from "./frame.ts";
import { FrameAlias } from "./frame-alias.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameBits } from "./frame-bits.ts";
import { FrameList } from "./frame-list.ts";
import { FrameName } from "./frame-name.ts";
import { FrameNumeric } from "./frame-numeric.ts";
import { brokenInvariant, declaresInvariants } from "./invariants.ts";
import {
  AlternativeBitLayout,
  type BitCapture,
  type BitLayout,
  BitSequenceSchemaMatcher,
  ChoiceBitSchemaMatcher,
  ExactBitSchemaMatcher,
  isBitLayout,
  LiteralBitLayout,
  plainWidthOf,
  RemainderBitSchemaMatcher,
  RepetitionBitLayout,
} from "./schema-bit-layout.ts";
import {
  EnumerationSchemaMatcher,
  evaluateSchemaTerm,
  isSchemaFrame,
  type SchemaMatcher,
  schemaPredicateHasEffect,
  UnsupportedSchemaMatcher,
  unwrapSchemaSyntax,
} from "./schema-matcher.ts";

/** Compile only schemas that use the built-in Bit matcher syntax. */
export function compileBitSchemaMatcher(
  data: Frame[],
  input?: EvaluationInput,
): SchemaMatcher | Frame | undefined {
  if (data.length === 1) {
    const expression = data[0];
    const terms = expression instanceof FrameList
      ? expression.asArray().map(unwrapSchemaSyntax)
      : [];
    const unit = terms.length === 2 ? bitUnit(terms[1], input) : undefined;
    if (unit instanceof Frame) return unit;
    if (unit !== undefined) {
      const width = input === undefined
        ? terms[0]
        : evaluateSchemaTerm(terms[0], input);
      if (width.is.error) return width;
      const exact = width instanceof FrameBits
        ? width.unsignedValue()
        : width instanceof FrameNumeric
        ? width.exactInt(BigInt(Number.MAX_SAFE_INTEGER))
        : undefined;
      const bits = typeof exact === "bigint" ? exact * BigInt(unit) : undefined;
      if (bits === 0n) return Frame.error("$!.bit-width 0");
      return bits !== undefined && bits > 0n &&
          bits <= BigInt(Number.MAX_SAFE_INTEGER)
        ? new ExactBitSchemaMatcher(Number(bits))
        : new UnsupportedSchemaMatcher();
    }

    const array = unwrapSchemaSyntax(expression);
    if (array instanceof FrameArray) {
      const entries = array.asArray();
      if (
        entries.length === 1 && bitUnit(unwrapSchemaSyntax(entries[0])) === 1
      ) {
        return new RemainderBitSchemaMatcher();
      }
      if (entries.length === 1 && !isNamedCapture(entries[0])) {
        const element = bitLayoutOf(entries[0], input);
        // An element written with bit syntax that fails to compile, such as
        // `<0@Bit>`, reports why; anything else keeps its enumeration meaning.
        if (element instanceof Frame) {
          if (containsBitSyntax(entries)) return element;
        } else if (element !== undefined) {
          return new RepetitionBitLayout(element);
        }
      }
      const sequence = compileBitSequence(entries, input);
      if (sequence) return sequence;
    }
  }

  return containsBitSyntax(data) ? new UnsupportedSchemaMatcher() : undefined;
}

/**
 * The top-level choice a schema's evaluated candidates denote: every candidate
 * a schema already compiled to a bit layout. A schema of blobs, or one mixing
 * blobs and layouts, stays an enumeration outside a bit layout.
 */
export function compileBitChoice(
  candidates: Frame[],
): SchemaMatcher | undefined {
  if (candidates.length === 0) return undefined;
  const options: BitLayout[] = [];
  for (const candidate of candidates) {
    const schema = candidate.referent();
    const matcher = schema.isSchema() ? schema.compiledMatcher() : undefined;
    if (!matcher || !isBitLayout(matcher)) return undefined;
    // A choice reads layouts only, so it would pass over an Invariant.
    if (declaresInvariants(schema)) return undefined;
    options.push(matcher);
  }
  return new ChoiceBitSchemaMatcher(new AlternativeBitLayout(options));
}

/** Whether a schema's matcher is a top-level choice, sized by its options. */
export function isBitChoice(matcher: SchemaMatcher): boolean {
  return matcher instanceof ChoiceBitSchemaMatcher;
}

function isNamedCapture(entry: Frame): boolean {
  const terms = entry instanceof FrameList
    ? entry.asArray().map(unwrapSchemaSyntax)
    : [];
  return terms.length === 2 && terms[0] instanceof FrameName;
}

/**
 * The bit layout a schema term denotes when used inside a bit layout: a bit
 * matcher as compiled, a schema of blobs as a literal field, or a schema of
 * such schemas as an ordered choice. Undefined when the term denotes none, and
 * an error when evaluating it failed.
 */
function bitLayoutOf(
  term: Frame,
  input?: EvaluationInput,
): BitLayout | Frame | undefined {
  const syntax = unwrapSchemaSyntax(term);
  const value = input === undefined
    ? syntax
    : evaluateSchemaTerm(syntax, input);
  if (value.is.error) return value;
  return layoutOfSchema(value.referent(), new Set());
}

function layoutOfSchema(
  schema: Frame,
  path: Set<Frame>,
): BitLayout | undefined {
  if (!schema.isSchema() || path.has(schema)) return undefined;
  const matcher = schema.compiledMatcher();
  const guarded = declaresInvariants(schema);
  // A layout that is not a list of literals has no place to check one, so it
  // is refused rather than matched without it (spec a31/06).
  if (guarded && !(matcher instanceof EnumerationSchemaMatcher)) {
    return undefined;
  }
  if (isBitLayout(matcher)) return matcher.nested();
  if (!(matcher instanceof EnumerationSchemaMatcher)) return undefined;
  const candidates = schema.asArray().map((candidate) => candidate.referent());
  if (candidates.length === 0) return undefined;
  if (candidates.every((candidate) => candidate instanceof FrameBits)) {
    // The literals are all listed, so each is asked for its Invariants here.
    const kept = guarded
      ? candidates.filter((literal) => !brokenInvariant(schema, literal))
      : candidates;
    return kept.length === 0
      ? undefined
      : new LiteralBitLayout(kept as FrameBits[]);
  }
  if (guarded) return undefined;
  const options: BitLayout[] = [];
  const inner = new Set(path).add(schema);
  for (const candidate of candidates) {
    const option = candidate instanceof FrameBits
      ? new LiteralBitLayout([candidate])
      : layoutOfSchema(candidate, inner);
    if (!option) return undefined;
    options.push(option);
  }
  return options.length === 1 ? options[0] : new AlternativeBitLayout(options);
}

function compileBitSequence(
  entries: Frame[],
  input?: EvaluationInput,
): SchemaMatcher | Frame | undefined {
  if (entries.length === 0) return undefined;
  const captures: BitCapture[] = [];
  const names = new Set<string>();
  // A sequence is a bit layout when it spells bit syntax or one of its
  // captures evaluates to a bit layout, such as a literal field (#311).
  // Otherwise it stays an ordinary enumeration, as before.
  const syntax = containsBitSyntax(entries);
  let layouts = false;
  const refuse = (matcher: SchemaMatcher | Frame) =>
    syntax || layouts || entries.some((entry) => layoutCapture(entry, input))
      ? matcher
      : undefined;

  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index];
    const terms = entry instanceof FrameList
      ? entry.asArray().map(unwrapSchemaSyntax)
      : [];
    if (
      terms.length !== 2 || !(terms[0] instanceof FrameName) ||
      !(isSchemaFrame(terms[1]) || terms[1].isClosure())
    ) {
      return refuse(new UnsupportedSchemaMatcher());
    }

    const capture = terms[1];
    const deferred = capture.isClosure() ? capture.in(input) : undefined;
    if (deferred && schemaPredicateHasEffect(deferred)) {
      return refuse(
        new UnsupportedSchemaMatcher("$!.schema-predicate-effect"),
      );
    }
    const compiled = deferred ??
      compileBitSchemaMatcher(capture.asArray(), input);
    if (compiled instanceof Frame && !deferred) return compiled;
    // A capture written without bit syntax, such as `<op.x>`, may still
    // denote a literal field or a choice of layouts once evaluated.
    const nested = deferred || compiled !== undefined
      ? compiled
      : bitLayoutOf(capture, input);
    if (nested instanceof Frame && !deferred) return refuse(nested);
    const name = terms[0].source;
    // A field that is no layout is refused under one name, whether it is
    // written here or a deferred capture answers it when applied.
    if (
      !deferred &&
      (nested === undefined || !isBitLayout(nested as SchemaMatcher))
    ) {
      return refuse(
        new UnsupportedSchemaMatcher(`$!.invalid-bit-capture .${name}`),
      );
    }
    if (!deferred) layouts = true;

    if (names.has(name)) {
      return new UnsupportedSchemaMatcher(`$!.duplicate-capture-name .${name}`);
    }
    names.add(name);

    if (deferred) {
      captures.push({ name, bits: deferred });
      continue;
    }
    const layout = nested as BitLayout;
    if (layout.terminal && index !== entries.length - 1) {
      return new UnsupportedSchemaMatcher(
        `$!.invalid-remainder-position .${name}`,
      );
    }
    const bits = layout.plainWidth();
    captures.push(
      bits === undefined ? { name, bits: null, layout } : { name, bits },
    );
  }

  return syntax || layouts ? new BitSequenceSchemaMatcher(captures) : undefined;
}

/** Whether a sequence entry is a named capture of an evaluated bit layout. */
function layoutCapture(entry: Frame, input?: EvaluationInput): boolean {
  if (!isNamedCapture(entry)) return false;
  const capture = unwrapSchemaSyntax((entry as FrameList).asArray()[1]);
  if (!isSchemaFrame(capture)) return false;
  const layout = bitLayoutOf(capture, input);
  return layout !== undefined && !(layout instanceof Frame);
}

function bitUnit(
  frame: Frame,
  input?: EvaluationInput,
): number | Frame | undefined {
  if (!(frame instanceof FrameAlias)) return undefined;
  if (frame.toString() === "@Bit") return 1;
  if (frame.toString() !== "@Byte") return undefined;
  if (input === undefined) return 8;
  const binding = FrameSymbol.for("Byte").lookupIn(EvaluationScope.from(input))
    ?.value;
  if (binding === undefined) return 8;
  if (binding.is.error) return binding;
  const width = plainWidthOf(binding);
  return typeof width === "number"
    ? width
    : Frame.error("$!.invalid-bit-unit @Byte");
}

function isBitAlias(frame: Frame): boolean {
  return frame instanceof FrameAlias &&
    ["@Bit", "@Byte"].includes(frame.toString());
}

function containsBitSyntax(frames: Frame[]): boolean {
  return frames.some((frame) => {
    if (isBitAlias(frame)) return true;
    return frame instanceof FrameList && containsBitSyntax(frame.asArray());
  });
}
