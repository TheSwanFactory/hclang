/**
 * Decides which bit layout a schema denotes. The layouts themselves, and what
 * each matches and builds, are in `schema-bit-layout.ts`.
 *
 * What the compiler can see is refused where the schema is written, with an
 * error and never with a schema that admits nothing (spec a32/01, 8.9). Only
 * a deferred capture, whose layout a call decides, is refused when applied.
 *
 * @module
 */
import { FrameSymbol } from "./frame-symbol.ts";
import { type EvaluationInput, EvaluationScope } from "./evaluation-scope.ts";
import { Frame } from "./frame.ts";
import { FrameAlias } from "./frame-alias.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameBits } from "./frame-bits.ts";
import { FrameExpr } from "./frame-expr.ts";
import { FrameList } from "./frame-list.ts";
import { FrameListType } from "./frame-list-type.ts";
import { FrameName } from "./frame-name.ts";
import { FrameNote } from "./frame-note.ts";
import { FrameNumeric } from "./frame-numeric.ts";
import { matchFailure, type MatchResult } from "./frame-match.ts";
import { brokenInvariant, declaresInvariants } from "./invariants.ts";
import {
  AlternativeBitLayout,
  type BitBuild,
  type BitCapture,
  BitLayout,
  BitSequenceSchemaMatcher,
  type BitStep,
  type CaptureScope,
  ChoiceBitSchemaMatcher,
  ExactBitSchemaMatcher,
  isBitLayout,
  LiteralBitLayout,
  plainWidthOf,
  RemainderBitSchemaMatcher,
  RepetitionBitLayout,
} from "./schema-bit-layout.ts";
import {
  callSchemaPredicate,
  EnumerationSchemaMatcher,
  evaluateSchemaTerm,
  isSchemaFrame,
  type SchemaMatcher,
  schemaPredicateHasEffect,
  unwrapSchemaSyntax,
} from "./schema-matcher.ts";
import { subjectOf } from "./error-subject.ts";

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
    // The width is what the terms before the unit come to, so a decimal,
    // which is written as two terms, is read as the one number it is.
    const width = terms.length === 2
      ? terms[0]
      : terms.length > 2 && input !== undefined
      ? new FrameExpr((expression as FrameList).asArray().slice(0, -1))
      : undefined;
    const unit = width === undefined
      ? undefined
      : bitUnit(terms.at(-1)!, input);
    if (unit instanceof Frame) return unit;
    if (width !== undefined && unit !== undefined) {
      return compileWidth(width, unit, input);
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
        const type = evaluated(entries[0], input).referent();
        const element = repeatedLayout(entries[0], type);
        if (element instanceof Frame) return element;
        if (element !== undefined) {
          return new RepetitionBitLayout(element, new FrameListType(type));
        }
      }
      const sequence = compileBitSequence(entries, input);
      if (sequence) return sequence;
    }
  }

  // A schema that spells a unit among its own terms, and is none of the
  // layouts above, is no schema. One that only holds a layout, as a candidate
  // or inside a test, is read as any schema is (spec a32/01, 8.3).
  return spellsBitUnit(data)
    ? Frame.error("$!.unsupported-schema-match")
    : undefined;
}

/**
 * `<N@Bit>`, `N` units wide. A width that is no positive whole number is
 * refused under one name, whatever is wrong with it (spec a32/01, 8.9).
 */
function compileWidth(
  term: Frame,
  unit: number,
  input?: EvaluationInput,
): SchemaMatcher | Frame {
  const width = input === undefined ? term : evaluateSchemaTerm(term, input);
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
    : Frame.error(`$!.bit-width ${subjectOf(width)}`);
}

/**
 * The layout `<[element]>` repeats, an error that refuses the repetition, or
 * undefined when the element, whose value is `value`, denotes no layout and the
 * schema keeps its enumeration meaning. A layout written in place that is refused where it is
 * written, such as `<0@Bit>`, refuses the repetition that holds it.
 */
function repeatedLayout(
  entry: Frame,
  value: Frame,
): BitLayout | Frame | undefined {
  if (!value.is.error) return layoutOfSchema(value);
  return isSchemaFrame(unwrapSchemaSyntax(entry)) ? value : undefined;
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

/** A schema term as it is written, or evaluated when there is a scope. */
function evaluated(term: Frame, input?: EvaluationInput): Frame {
  const syntax = unwrapSchemaSyntax(term);
  return input === undefined ? syntax : evaluateSchemaTerm(syntax, input);
}

/**
 * The bit layout a schema denotes when used inside a bit layout: a bit
 * matcher as compiled, a schema of blobs as a literal field, or a schema of
 * such schemas as an ordered choice. Undefined when the schema denotes none,
 * and an error when it denotes one that is refused, as a literal of no bits
 * is. A written capture and the answer of a deferred one are both read here.
 */
function layoutOfSchema(
  schema: Frame,
  path: Set<Frame> = new Set(),
): BitLayout | Frame | undefined {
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
      : LiteralBitLayout.of(kept as FrameBits[]);
  }
  if (guarded) return undefined;
  const inner = new Set(path).add(schema);
  const options = candidates.map((candidate) =>
    candidate instanceof FrameBits
      ? LiteralBitLayout.of([candidate])
      : layoutOfSchema(candidate, inner)
  );
  // A candidate that is no layout decides before one that is refused.
  if (options.includes(undefined)) return undefined;
  const refused = options.find((option) => option instanceof Frame);
  if (refused) return refused;
  const layouts = options as BitLayout[];
  return layouts.length === 1 ? layouts[0] : new AlternativeBitLayout(layouts);
}

/**
 * A capture written as a closure, `.d {<w@Bit>}`. The closure is called with
 * the captures made so far and answers the layout, which may be any layout a
 * written capture could be (spec a32/01, 8.6). What it answers is known only
 * then, so what a written capture is refused for where it is written, this
 * one is refused for when it is matched.
 */
class DeferredBitLayout extends BitLayout {
  public readonly terminal = false;

  public constructor(
    private readonly closure: Frame,
    private readonly name: string,
    private readonly last: boolean,
  ) {
    super();
  }

  public matchAt(
    value: FrameBits,
    offset: number,
    scope: CaptureScope,
    label: string,
  ): BitStep {
    const layout = this.layout(scope);
    return layout instanceof Frame
      ? layout
      : layout.matchAt(value, offset, scope, label);
  }

  /** The layout it answers is asked for its own whole match. */
  public override matchWhole(
    value: Frame,
    label = "",
    scope: CaptureScope = new Map(),
  ): MatchResult {
    const layout = this.layout(scope);
    return layout instanceof Frame
      ? matchFailure(layout)
      : layout.matchWhole(value, label, scope);
  }

  /** The layout it answers builds the field. */
  public override buildField(
    part: Frame,
    label: string,
    scope: CaptureScope,
  ): BitBuild {
    const layout = this.layout(scope);
    return layout instanceof Frame
      ? layout
      : layout.buildField(part, label, scope);
  }

  /** The layout the closure answers for the captures made so far. */
  private layout(scope: CaptureScope): BitLayout | Frame {
    const captured = new FrameArray([]);
    for (const [name, part] of scope) captured.set(name, part);
    const answer = callSchemaPredicate(this.closure, captured);
    if (answer.is.error) return missingCapture(this.name, answer, captured);
    const layout = layoutOfSchema(answer.referent());
    if (layout === undefined) {
      return Frame.error(`$!.invalid-bit-capture .${this.name}`);
    }
    return !(layout instanceof Frame) && layout.terminal && !this.last
      ? Frame.error(`$!.invalid-remainder-position .${this.name}`)
      : layout;
  }

  public format(): string {
    return this.closure.toString();
  }
}

/**
 * A deferred capture's name lookup starts at the capture scope, so a missing
 * name that is not bound outside the layout either is the capture scope's own
 * missing name. Name the field being sized and the capture it needed instead.
 */
function missingCapture(field: string, error: Frame, scope: Frame): Frame {
  const name = error instanceof FrameNote
    ? error.missingNameIn(scope)
    : undefined;
  return name === undefined
    ? error
    : Frame.error(`$!.capture-missing .${field} ${name.replace(/^\./, "")}`);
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
  const refuse = (reason: string | Frame): Frame | undefined =>
    syntax || layouts || entries.some((entry) => layoutCapture(entry, input))
      ? (reason instanceof Frame ? reason : Frame.error(reason))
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
      return refuse("$!.unsupported-schema-match");
    }

    const name = terms[0].source;
    const last = index === entries.length - 1;
    let layout: BitLayout;
    if (terms[1].isClosure()) {
      const closure = terms[1].in(input);
      if (schemaPredicateHasEffect(closure)) {
        return refuse("$!.schema-predicate-effect");
      }
      layout = new DeferredBitLayout(closure, name, last);
    } else {
      const written = writtenLayout(terms[1], input);
      // A field that is no layout is refused under one name, whether it is
      // written here or a deferred capture answers it when applied.
      if (written === undefined) {
        return refuse(`$!.invalid-bit-capture .${name}`);
      }
      if ("refusal" in written) return written.refusal;
      if ("unread" in written) return refuse(written.unread);
      layout = written.layout;
      layouts = true;
    }

    if (names.has(name)) {
      return Frame.error(`$!.duplicate-capture-name .${name}`);
    }
    names.add(name);
    if (layout.terminal && !last) {
      return Frame.error(`$!.invalid-remainder-position .${name}`);
    }
    captures.push({ name, layout });
  }

  return syntax || layouts ? new BitSequenceSchemaMatcher(captures) : undefined;
}

/**
 * What a capture written as a schema denotes: its `layout`; the `refusal` of
 * a layout that cannot be, such as a width of zero or a literal of no bits;
 * an error met while reading a term that spells no bit syntax, `unread`,
 * which refuses only a sequence that is a bit layout; or undefined for a
 * schema that denotes no layout.
 */
function writtenLayout(
  capture: Frame,
  input?: EvaluationInput,
):
  | { layout: BitLayout }
  | { refusal: Frame }
  | { unread: Frame }
  | undefined {
  const compiled = compileBitSchemaMatcher(capture.asArray(), input);
  if (compiled instanceof Frame) return { refusal: compiled };
  if (compiled !== undefined) {
    return isBitLayout(compiled) ? { layout: compiled } : undefined;
  }
  // A capture written without bit syntax, such as `<op.x>`, may still
  // denote a literal field or a choice of layouts once evaluated.
  const value = evaluated(capture, input);
  if (value.is.error) return { unread: value };
  const layout = layoutOfSchema(value.referent());
  if (layout === undefined) return undefined;
  return layout instanceof Frame ? { refusal: layout } : { layout };
}

/** Whether a sequence entry is a named capture of an evaluated bit layout. */
function layoutCapture(entry: Frame, input?: EvaluationInput): boolean {
  if (!isNamedCapture(entry)) return false;
  const capture = unwrapSchemaSyntax((entry as FrameList).asArray()[1]);
  if (!isSchemaFrame(capture)) return false;
  const value = evaluated(capture, input);
  return !value.is.error && layoutOfSchema(value.referent()) !== undefined;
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

/**
 * Whether a schema spells a bit unit among its own terms. A schema or a
 * closure it holds has terms of its own, which are read when it is.
 */
function spellsBitUnit(frames: Frame[]): boolean {
  return frames.some((frame) => {
    if (isBitAlias(frame)) return true;
    return frame instanceof FrameList && !isSchemaFrame(frame) &&
      !frame.isClosure() && spellsBitUnit(frame.asArray());
  });
}
