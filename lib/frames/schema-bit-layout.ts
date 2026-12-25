/**
 * The layouts a bit schema compiles to: what each matches at a cursor in a
 * blob, what it answers, and how an object is built back into its captures.
 * `schema-bit-matcher.ts` decides which layout a schema denotes.
 *
 * @module
 */
import { FrameInt } from "./frame-int.ts";
import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameBits } from "./frame-bits.ts";
import type { FrameList } from "./frame-list.ts";
import { REPETITION_TEXT_LIMIT } from "./frame-numeric.ts";
import { matchFailure, type MatchResult, matchSuccess } from "./frame-match.ts";
import { declaresInvariants } from "./invariants.ts";
import { callSchemaPredicate, type SchemaMatcher } from "./schema-matcher.ts";

/**
 * The named captures one parse has made so far, in parse order (#311). A
 * deferred capture reads them, so a width captured by an earlier element of a
 * repetition sizes a later element's field. Nothing outside the parse is
 * written: the scope lives only as long as the match.
 */
export type CaptureScope = Map<string, Frame>;

/** One layout's answer at a cursor: its evidence and where it stopped. */
export type BitStep = { evidence: Frame; end: number } | Frame;

/**
 * A bit layout that can match at a cursor inside a larger blob, so it can be
 * one capture of a sequence, one option of an alternative, or the element of
 * a repetition. `terminal` layouts consume every remaining bit and so must
 * come last. `label` names the capture in errors.
 *
 * What a sequence, a choice or the compiler needs to know of a layout, it
 * asks the layout, and never which class the layout is. The answers given
 * here are those of a layout that is no plain run of bits, names no fields
 * and is the same layout wherever it stands.
 */
export abstract class BitLayout {
  public abstract readonly terminal: boolean;

  public abstract format(): string;

  public abstract matchAt(
    value: FrameBits,
    offset: number,
    scope: CaptureScope,
    label: string,
  ): BitStep;

  /**
   * Ordered capture values for the constructor direction, for a layout that
   * can be built. It is optional as `SchemaMatcher.construct` is, because a
   * schema reduces through its matcher's `construct` only when there is one.
   */
  public construct?(value: Frame): Frame;

  /** A blob matched by a layout that consumes all of it. */
  public matchWhole(value: Frame): MatchResult {
    if (!(value instanceof FrameBits)) return bitInputInvalid(value);
    const step = this.matchAt(value, 0, new Map(), "");
    if (step instanceof Frame) return matchFailure(step);
    if (step.end < value.bitLength()) {
      return matchFailure(
        Frame.error(`$!.unconsumed-bits ${value.bitLength() - step.end}`),
      );
    }
    return matchSuccess(step.evidence);
  }

  /**
   * The width of a plain run of bits: a count for an exact width and null
   * for the rest of the input. Undefined for every other layout.
   */
  public plainWidth(): number | null | undefined {
    return undefined;
  }

  /** The layout this one is as a part of another layout. */
  public nested(): BitLayout {
    return this;
  }

  /**
   * The refusal for the first field `value` lacks, checked before building so
   * an earlier width or literal refusal cannot hide it. A layout that names no
   * fields lacks none.
   */
  public missingField(_value: Frame): Frame | undefined {
    return undefined;
  }

  /** Whether a literal field the object binds differs from the option's. */
  public contradicts(_value: Frame): boolean {
    return false;
  }

  /**
   * Whether `value` binds the field `name`, which has this layout, to a blob
   * the layout refuses. Only a literal refuses one.
   */
  public contradictsField(_value: Frame, _name: string): boolean {
    return false;
  }

  /**
   * The refusal for `part`, which an object being built binds to the capture
   * `label` of this layout; undefined when the layout admits it. A sequence
   * asks this of each capture it does not size itself (`plainWidth`). Of
   * those only a literal is built, so every other layout refuses.
   */
  public fieldRefusal(_part: Frame, label: string): Frame | undefined {
    return Frame.error(`$!.unsupported-bit-construct ${label}`);
  }
}

/**
 * One named capture of a sequence. A capture the sequence sizes itself has
 * its width in `bits`: a count, null for the rest of the input, or the
 * closure of a deferred width, which is called with the captures made so far.
 * Any other capture has its `layout`, and its `bits` is null.
 */
export type BitCapture = {
  name: string;
  bits: number | null | Frame;
  layout?: BitLayout;
};

/** Whether a schema's matcher is a bit layout, so it can match at a cursor. */
export function isBitLayout(
  matcher: SchemaMatcher | BitLayout,
): matcher is BitLayout {
  return typeof (matcher as Partial<BitLayout>).matchAt === "function";
}

/** The plain width the layout of `schema` has; undefined when it has none. */
export function plainWidthOf(schema: Frame): number | null | undefined {
  const held = schema.referent();
  // A width has no place to check an Invariant, so a layout that declares
  // one has no plain width, and is not used as a field (spec a31/06).
  if (!held.isSchema() || declaresInvariants(held)) return undefined;
  const matcher = held.compiledMatcher();
  return isBitLayout(matcher) ? matcher.plainWidth() : undefined;
}

function bitInputInvalid(value: Frame): MatchResult {
  return matchFailure(Frame.error(`$!.bit-input-invalid ${value.toString()}`));
}

/** The argument a deferred capture receives: every capture made so far. */
function scopeFrame(scope: CaptureScope): Frame {
  const frame = new FrameArray([]);
  for (const [name, value] of scope) frame.set(name, value);
  return frame;
}

/**
 * `<N@Bit>`: exactly `N` bits. Applied to a nonnegative integer it builds the
 * blob of that width, while membership stays with blobs.
 */
export class ExactBitSchemaMatcher extends BitLayout implements SchemaMatcher {
  public readonly terminal = false;

  public constructor(private readonly bits: number) {
    super();
  }

  public override plainWidth(): number {
    return this.bits;
  }

  public match(
    _schema: FrameList,
    value: Frame,
    _origin: Frame,
  ): MatchResult {
    if (!(value instanceof FrameBits)) return bitInputInvalid(value);
    if (value.bitLength() < this.bits) {
      return matchFailure(
        Frame.error(`$!.insufficient-bits <${this.bits}@Bit> 0`),
      );
    }
    if (value.bitLength() > this.bits) {
      return matchFailure(
        Frame.error(`$!.unconsumed-bits ${value.bitLength() - this.bits}`),
      );
    }
    return matchSuccess(value);
  }

  public matchAt(
    value: FrameBits,
    offset: number,
    _scope: CaptureScope,
    label: string,
  ): BitStep {
    return offset + this.bits > value.bitLength()
      ? Frame.error(`$!.insufficient-bits ${label} ${offset}`)
      : {
        evidence: value.sliceBits(offset, this.bits),
        end: offset + this.bits,
      };
  }

  public apply(schema: FrameList, value: Frame, origin: Frame): Frame {
    if (value instanceof FrameInt && value.data >= 0n) {
      const digits = value.data.toString(2);
      return digits.length > this.bits ||
          BigInt(this.bits) > REPETITION_TEXT_LIMIT
        ? Frame.error(`$!.bit-width ${this.bits}`)
        : new FrameBits(value.data, this.bits, 1);
    }
    const result = this.match(schema, value, origin);
    return result.matched ? result.evidence : result.error;
  }

  public format(): string {
    return `<${this.bits}@Bit>`;
  }
}

/**
 * `<[@Bit]>`: every bit that remains, so at a cursor it is terminal and takes
 * at least one. Applied to a nonnegative integer it builds the blob of the
 * least width, while membership stays with blobs.
 */
export class RemainderBitSchemaMatcher extends BitLayout
  implements SchemaMatcher {
  public readonly terminal = true;

  public override plainWidth(): null {
    return null;
  }

  public apply(schema: FrameList, value: Frame, origin: Frame): Frame {
    if (value instanceof FrameInt && value.data >= 0n) {
      return new FrameBits(value.data, value.data.toString(2).length, 1);
    }
    const result = this.match(schema, value, origin);
    return result.matched ? result.evidence : result.error;
  }

  public match(
    _schema: FrameList,
    value: Frame,
    _origin: Frame,
  ): MatchResult {
    return value instanceof FrameBits
      ? matchSuccess(value)
      : bitInputInvalid(value);
  }

  public matchAt(
    value: FrameBits,
    offset: number,
    _scope: CaptureScope,
    label: string,
  ): BitStep {
    const width = value.bitLength() - offset;
    return width <= 0
      ? Frame.error(`$!.insufficient-bits ${label} ${offset}`)
      : { evidence: value.sliceBits(offset, width), end: value.bitLength() };
  }

  public format(): string {
    return "<[@Bit]>";
  }
}

/**
 * A constant field, such as a start marker or an opcode, written as a schema
 * of blobs (`<0xa>`, `<op.x>`). It consumes the width of whichever blob it
 * matches, compares bits rather than spellings (`0b1010` matches `0xa`), and
 * answers the blob as declared. Only built for a capture inside a bit layout;
 * a bare `<0xa>` stays an enumeration.
 */
export class LiteralBitLayout extends BitLayout {
  public readonly terminal = false;

  public constructor(private readonly literals: FrameBits[]) {
    super();
  }

  /**
   * A literal of no bits could match only nothing, and no blob has a slice of
   * no bits. A field that lists one is refused, as a width of zero is (spec
   * a32/02 §2).
   */
  private refusal(): Frame | undefined {
    return this.literals.some((literal) => literal.bitLength() === 0)
      ? Frame.error("$!.bit-width 0")
      : undefined;
  }

  public matchAt(
    value: FrameBits,
    offset: number,
    _scope: CaptureScope,
    label: string,
  ): BitStep {
    const refusal = this.refusal();
    if (refusal) return refusal;
    for (const literal of this.literals) {
      if (sameBits(value, offset, literal)) {
        return { evidence: literal, end: offset + literal.bitLength() };
      }
    }
    const mismatch = Frame.error(`$!.bit-literal-mismatch ${label} ${offset}`);
    openingMismatches.set(mismatch, offset);
    return mismatch;
  }

  private matches(part: FrameBits): boolean {
    return this.literals.some((literal) =>
      literal.bitLength() === part.bitLength() && sameBits(part, 0, literal)
    );
  }

  /** A literal refuses a blob that is none of the blobs it lists. */
  public override contradictsField(value: Frame, name: string): boolean {
    // A field that is refused whole says why when it is built.
    if (this.refusal()) return false;
    const part = value.resolve_here(name, Frame.nil)?.value;
    return part instanceof FrameBits && !this.matches(part);
  }

  /** A literal is built from a blob with the bits and width of one it lists. */
  public override fieldRefusal(part: Frame, label: string): Frame | undefined {
    const refusal = this.refusal();
    if (refusal) return refusal;
    if (!(part instanceof FrameBits)) {
      return Frame.error(`$!.bit-input-invalid ${part.toString()}`);
    }
    return this.matches(part)
      ? undefined
      : Frame.error(`$!.bit-literal-mismatch ${label} 0`);
  }

  public format(): string {
    return `<${this.literals.map((literal) => literal.toString()).join(", ")}>`;
  }
}

/**
 * Each literal mismatch, or choice none of whose options opened, and the
 * cursor it happened at. A mismatch at the
 * cursor an option started from means the option did not apply. Any other
 * failure means the option's opening field matched and a later one failed,
 * which is the reason an ordered choice reports when no option matches.
 */
const openingMismatches = new WeakMap<Frame, number>();

function sameBits(
  value: FrameBits,
  offset: number,
  literal: FrameBits,
): boolean {
  const width = literal.bitLength();
  return offset + width <= value.bitLength() &&
    value.sliceBits(offset, width).unsignedValue() === literal.unsignedValue();
}

/**
 * Ordered choice among bit layouts (`<parse-x, parse-y, parse-data>`): the
 * first option that matches at the cursor wins, and no later failure revisits
 * the choice. A failed option's captures are discarded with it.
 */
export class AlternativeBitLayout extends BitLayout {
  public readonly terminal: boolean;

  public constructor(private readonly options: BitLayout[]) {
    super();
    this.terminal = options.some((option) => option.terminal);
  }

  public matchAt(
    value: FrameBits,
    offset: number,
    scope: CaptureScope,
    label: string,
  ): BitStep {
    let reason: Frame | undefined;
    for (const option of this.options) {
      const trial = new Map(scope);
      const step = option.matchAt(value, offset, trial, label);
      if (step instanceof Frame) {
        if (openingMismatches.get(step) !== offset) reason ??= step;
        continue;
      }
      for (const [name, part] of trial) scope.set(name, part);
      return step;
    }
    if (reason) return reason;
    // No option got past its opening field, so to an enclosing choice this
    // choice did not apply either.
    const none = Frame.error(`$!.no-bit-alternative ${label} ${offset}`);
    openingMismatches.set(none, offset);
    return none;
  }

  /** The options, for a top-level choice that matches each one whole. */
  public layouts(): readonly BitLayout[] {
    return this.options;
  }

  public format(): string {
    return `<${this.options.map((option) => option.format()).join(", ")}>`;
  }
}

/**
 * A schema of bit layouts applied on its own (`<Register, Immediate>`), such
 * as an instruction decoder (#312). Each option is tried in order against the
 * whole input, as if applied alone, and the first that matches answers its
 * captures; so the choice admits exactly the blobs its enumeration did. When
 * none matches, the reason follows the nested rule: the first failure after
 * an option's opening field, else `$!.no-bit-alternative 0`. Construction
 * answers the capture list of the first option that builds from the object.
 * Nested in a layout, it is the ordinary cursor-based choice.
 */
export class ChoiceBitSchemaMatcher extends BitLayout implements SchemaMatcher {
  public readonly terminal: boolean;

  public constructor(private readonly choice: AlternativeBitLayout) {
    super();
    this.terminal = choice.terminal;
  }

  public match(_schema: FrameList, value: Frame, _origin: Frame): MatchResult {
    return this.matchWhole(value);
  }

  /** Each option in order against the whole input, by its own `matchWhole`. */
  public override matchWhole(value: Frame): MatchResult {
    if (!(value instanceof FrameBits)) return bitInputInvalid(value);
    let reason: Frame | undefined;
    for (const option of this.choice.layouts()) {
      // A choice option, such as `C` in `<C>`, is applied alone too, so its
      // own options are each matched against the whole input.
      const result = option.matchWhole(value);
      if (result.matched) return result;
      if (openingMismatches.get(result.error) !== 0) reason ??= result.error;
    }
    if (reason) return matchFailure(reason);
    const none = Frame.error("$!.no-bit-alternative 0");
    openingMismatches.set(none, 0);
    return matchFailure(none);
  }

  public matchAt(
    value: FrameBits,
    offset: number,
    scope: CaptureScope,
    label: string,
  ): BitStep {
    return this.choice.matchAt(value, offset, scope, label);
  }

  /**
   * An option missing one of its fields does not apply and is not built, so
   * the reason is the first refusal of an option that had every field; when
   * no option had every field, it is the missing field of the first option
   * whose literal fields the object does not contradict.
   */
  public override construct(value: Frame): Frame {
    const refusals: Frame[] = [];
    const missing: (Frame | undefined)[] = [];
    for (const option of this.choice.layouts()) {
      const absent = option.missingField(value);
      missing.push(absent);
      if (absent) continue;
      const built = option.construct?.(value) ??
        Frame.error(`$!.unsupported-bit-construct ${option.format()}`);
      if (!built.is.error) return built;
      refusals.push(built);
    }
    return refusals[0] ?? this.preferredMissing(missing, value);
  }

  /** A choice lacks a field only when every option does. */
  public override missingField(value: Frame): Frame | undefined {
    const absent = this.choice.layouts().map((option) =>
      option.missingField(value)
    );
    return absent.every((field) => field !== undefined)
      ? this.preferredMissing(absent, value)
      : undefined;
  }

  /**
   * When every option lacks a field, the one to name belongs to the option the
   * object was meant for: the first whose literal fields, such as an opcode,
   * the object does not contradict. `RISC-V | […]` with an `addi` opcode and
   * no `.rd` names `.rd` (from `Immediate`), not `Register`'s `.funct7`. If
   * every option is contradicted, the first option's missing field is named.
   */
  private preferredMissing(
    missing: readonly (Frame | undefined)[],
    value: Frame,
  ): Frame {
    const index = this.choice.layouts().findIndex((option) =>
      !option.contradicts(value)
    );
    return (missing[index] ?? missing[0]) as Frame;
  }

  /** A choice is contradicted only when each of its options is. */
  public override contradicts(value: Frame): boolean {
    return this.choice.layouts().every((option) => option.contradicts(value));
  }

  /** A one-option choice, such as `<X>`, is that option inside a layout. */
  public override nested(): BitLayout {
    const options = this.choice.layouts();
    return options.length === 1 ? options[0] : this;
  }

  public format(): string {
    return this.choice.format();
  }
}

/**
 * `<[element]>` repeats a bit layout until the input ends, answering the list
 * of each element's evidence; `<[@Bit]>` remains the plain remainder. Every
 * element must consume at least one bit, and a mismatch fails the whole
 * repetition rather than stopping early, since the input must be consumed.
 */
export class RepetitionBitLayout extends BitLayout implements SchemaMatcher {
  public readonly terminal = true;

  public constructor(private readonly element: BitLayout) {
    super();
  }

  public match(_schema: FrameList, value: Frame, _origin: Frame): MatchResult {
    return this.matchWhole(value);
  }

  public matchAt(
    value: FrameBits,
    offset: number,
    scope: CaptureScope,
    label: string,
  ): BitStep {
    const items: Frame[] = [];
    let at = offset;
    while (at < value.bitLength()) {
      const step = this.element.matchAt(
        value,
        at,
        scope,
        `${label}.${items.length}`,
      );
      if (step instanceof Frame) return step;
      if (step.end <= at) {
        return Frame.error(`$!.empty-repetition ${label} ${at}`);
      }
      items.push(step.evidence);
      at = step.end;
    }
    return { evidence: new FrameArray(items), end: at };
  }

  /** Construction would have to choose elements; it is refused, not guessed. */
  public override construct(_value: Frame): Frame {
    return Frame.error(`$!.unsupported-bit-construct ${this.format()}`);
  }

  public format(): string {
    return `<[${this.element.format()}]>`;
  }
}

/**
 * `<[.a <…>; .b <…>;]>`: named captures matched in order from the cursor,
 * answering them as one object. Built from an object, it answers the capture
 * values in layout order and ignores the object's other fields.
 */
export class BitSequenceSchemaMatcher extends BitLayout
  implements SchemaMatcher {
  public readonly terminal: boolean;

  public constructor(private readonly captures: BitCapture[]) {
    super();
    const last = captures.at(-1);
    this.terminal = last?.layout?.terminal ?? last?.bits === null;
  }

  public match(
    _schema: FrameList,
    value: Frame,
    _origin: Frame,
  ): MatchResult {
    return this.matchWhole(value);
  }

  public matchAt(
    value: FrameBits,
    offset: number,
    scope: CaptureScope,
    _label: string,
  ): BitStep {
    let at = offset;
    const evidence = new FrameArray([]);
    for (const capture of this.captures) {
      const step = capture.layout
        ? capture.layout.matchAt(value, at, scope, `.${capture.name}`)
        : this.sizedStep(capture, value, at, scope);
      if (step instanceof Frame) return step;
      evidence.set(capture.name, step.evidence);
      scope.set(capture.name, step.evidence);
      at = step.end;
    }
    return { evidence, end: at };
  }

  /**
   * The step of a capture this sequence sizes itself: the slice of the
   * capture's width at the cursor, or of every bit that remains. A deferred
   * capture reads its width from the captures the parse has made so far.
   */
  private sizedStep(
    capture: BitCapture,
    value: FrameBits,
    at: number,
    scope: CaptureScope,
  ): BitStep {
    const resolved = this.width(capture, scopeFrame(scope));
    if (resolved instanceof Frame) return resolved;
    const width = resolved ?? value.bitLength() - at;
    return width <= 0 || at + width > value.bitLength()
      ? Frame.error(`$!.insufficient-bits .${capture.name} ${at}`)
      : { evidence: value.sliceBits(at, width), end: at + width };
  }

  private width(capture: BitCapture, evidence: Frame): number | null | Frame {
    if (!(capture.bits instanceof Frame)) return capture.bits;
    const answer = callSchemaPredicate(capture.bits, evidence);
    if (answer.is.error) return missingCapture(capture.name, answer, evidence);
    const width = plainWidthOf(answer);
    if (width === null && capture !== this.captures.at(-1)) {
      return Frame.error(`$!.invalid-remainder-position .${capture.name}`);
    }
    return width === undefined
      ? Frame.error(`$!.invalid-bit-capture .${capture.name}`)
      : width;
  }

  /** The first capture, in layout order, that `value` does not bind. */
  public override missingField(value: Frame): Frame | undefined {
    const absent = this.captures.find((capture) =>
      !value.resolve_here(capture.name, Frame.nil)
    );
    return absent === undefined
      ? undefined
      : Frame.error(`$!.property-missing .${absent.name}`);
  }

  /** Whether `value` binds a literal field to a blob the literal refuses. */
  public override contradicts(value: Frame): boolean {
    return this.captures.some((capture) =>
      capture.layout?.contradictsField(value, capture.name) ?? false
    );
  }

  public override construct(value: Frame): Frame {
    const evidence = new FrameArray([]);
    const parts: Frame[] = [];
    for (const capture of this.captures) {
      const binding = value.resolve_here(capture.name, Frame.nil);
      if (!binding) return Frame.error(`$!.property-missing .${capture.name}`);
      const part = binding.value;
      if (part.is.error) return part;
      const refusal = capture.layout
        ? capture.layout.fieldRefusal(part, `.${capture.name}`)
        : this.sizedRefusal(capture, part, evidence);
      if (refusal) return refusal;
      parts.push(part);
      evidence.set(capture.name, part);
    }
    return new FrameArray(parts);
  }

  /**
   * The refusal for `part` bound to a capture this sequence sizes itself: a
   * blob of the capture's width, which a deferred capture reads from the
   * `evidence` of the fields built before it.
   */
  private sizedRefusal(
    capture: BitCapture,
    part: Frame,
    evidence: Frame,
  ): Frame | undefined {
    if (!(part instanceof FrameBits)) {
      return Frame.error(`$!.bit-input-invalid ${part.toString()}`);
    }
    const width = this.width(capture, evidence);
    if (width instanceof Frame) return width;
    return width !== null && part.bitLength() !== width
      ? Frame.error(`$!.bit-width ${width}`)
      : undefined;
  }

  public format(): string {
    return `<[${
      this.captures.map((capture) =>
        `.${capture.name} ${
          capture.layout
            ? capture.layout.format()
            : capture.bits instanceof Frame
            ? capture.bits.toString()
            : capture.bits == null
            ? "<[@Bit]>"
            : `<${capture.bits}@Bit>`
        };`
      ).join(" ")
    }]>`;
  }
}

/**
 * A deferred capture's name lookup starts at the capture scope, so a missing
 * name that is not bound outside the layout either is reported against that
 * scope (`$!.name-missing “$:FrameArray.N.width”`), with an id that changes run
 * to run. Name the field being sized and the capture it needed instead.
 */
function missingCapture(field: string, error: Frame, scope: Frame): Frame {
  const prefix = `$!.name-missing “${scope.id}.`;
  const text = error.toString();
  if (!text.startsWith(prefix)) return error;
  const name = text.slice(prefix.length).split("”")[0];
  return Frame.error(`$!.capture-missing .${field} ${name}`);
}
