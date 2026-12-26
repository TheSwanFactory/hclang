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
import { exceedsBudget } from "./size-budget.ts";
import { matchFailure, type MatchResult, matchSuccess } from "./frame-match.ts";
import { declaresInvariants } from "./invariants.ts";
import type { SchemaMatcher } from "./schema-matcher.ts";
import { subjectOf } from "./error-subject.ts";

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
 * One layout's answer to a build: what a match would capture there, which the
 * fields after it read, and the bits it is built into, a list at every depth
 * with no names. An error is the refusal.
 */
export type BitBuild = { evidence: Frame; bits: Frame } | Frame;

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
   * The ordered capture values an object is built into. Every layout answers
   * a build (spec a32/01, 8.5): one that names no fields has none to pick
   * from an object, and refuses.
   */
  public construct(value: Frame): Frame {
    const built = this.build(value, new Map());
    return built instanceof Frame ? built : built.bits;
  }

  /**
   * What `construct` answers, with what a match would capture. `scope` holds
   * the fields built before this one, when the object is itself a field.
   */
  public build(_value: Frame, _scope: CaptureScope): BitBuild {
    return Frame.error(`$!.unsupported-bit-construct ${this.format()}`);
  }

  /**
   * This layout as one field of an object that is being built, with the
   * field's name as `label` and the fields built so far as `scope`. A blob is
   * matched whole (spec a32/01, 8.7), and the bits it is built into are what
   * the match captured, as a list at every depth. A layout that parses a
   * blob into a list or an object takes that back too, and builds it by its
   * own rule (spec a32/08).
   */
  public buildField(part: Frame, label: string, scope: CaptureScope): BitBuild {
    const result = this.matchWhole(part, label, scope);
    return result.matched
      ? { evidence: result.evidence, bits: bitsAlone(result.evidence) }
      : result.error;
  }

  /**
   * A blob matched by a layout that consumes all of it. This is the one whole
   * match a layout has. Membership asks it, a choice asks it of each option,
   * and `buildField` asks it of a field that is built from a blob, with the
   * field's name as `label` and the fields built so far as `scope` (spec
   * a32/01, 8.4 and 8.7).
   */
  public matchWhole(
    value: Frame,
    label = "",
    scope: CaptureScope = new Map(),
  ): MatchResult {
    if (!(value instanceof FrameBits)) return bitInputInvalid(value);
    const step = this.matchAt(value, 0, scope, label);
    if (step instanceof Frame) return matchFailure(step);
    return step.end < value.bitLength()
      ? unconsumedBits(value.bitLength() - step.end, label)
      : matchSuccess(step.evidence);
  }

  /**
   * What the layout answers when it is applied alone. Application may build
   * where membership only matches, so a layout that builds a blob from a
   * number answers that here.
   */
  public applyWhole(value: Frame): MatchResult {
    return this.matchWhole(value);
  }

  /** The count of bits of an exact width. Undefined for every other layout. */
  public plainWidth(): number | undefined {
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

  /**
   * Whether this layout names every field `value` binds, so that building
   * `value` by it passes over none. A choice asks its options (spec a32/12).
   * A layout that names no fields names every field of a value that binds
   * none.
   */
  public namesEvery(value: Frame): boolean {
    return value.meta_length() === 0;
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
}

/** One named capture of a sequence, and the layout it is matched by. */
export type BitCapture = { name: string; layout: BitLayout };

/**
 * What a match captured, as its bits alone: a list at every depth, with no
 * names. A named member gives Bits nothing, so an object would lose what it
 * holds when the list is joined (spec a32/08).
 */
function bitsAlone(evidence: Frame): Frame {
  if (!evidence.collects()) return evidence;
  const named = evidence.meta_pairs().map(([, value]) => value as Frame);
  return new FrameArray([...named, ...evidence.elements()].map(bitsAlone));
}

/** The answer of a whole match, as application answers it. */
function answered(result: MatchResult): Frame {
  return result.matched ? result.evidence : result.error;
}

/** Whether a schema's matcher is a bit layout, so it can match at a cursor. */
export function isBitLayout(
  matcher: SchemaMatcher | BitLayout,
): matcher is BitLayout {
  return typeof (matcher as Partial<BitLayout>).matchAt === "function";
}

/** The exact width the layout of `schema` has; undefined when it has none. */
export function plainWidthOf(schema: Frame): number | undefined {
  const held = schema.referent();
  // A width has no place to check an Invariant, so a layout that declares
  // one has no plain width, and is not used as a field (spec a31/06).
  if (!held.isSchema() || declaresInvariants(held)) return undefined;
  const matcher = held.compiledMatcher();
  return isBitLayout(matcher) ? matcher.plainWidth() : undefined;
}

function bitInputInvalid(value: Frame): MatchResult {
  return matchFailure(Frame.error(`$!.bit-input-invalid ${subjectOf(value)}`));
}

/** Bits a whole match left over, naming the field they were left in. */
function unconsumedBits(left: number, label: string): MatchResult {
  const field = label === "" ? "" : `${label} `;
  return matchFailure(Frame.error(`$!.unconsumed-bits ${field}${left}`));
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
    return this.matchWhole(value);
  }

  /**
   * A blob of exactly this width, answered as it is, so it keeps the spelling
   * it came with. What is short is named: the field, or alone the width.
   */
  public override matchWhole(value: Frame, label = ""): MatchResult {
    if (!(value instanceof FrameBits)) return bitInputInvalid(value);
    if (value.bitLength() < this.bits) {
      return matchFailure(
        Frame.error(`$!.insufficient-bits ${label || this.format()} 0`),
      );
    }
    return value.bitLength() > this.bits
      ? unconsumedBits(value.bitLength() - this.bits, label)
      : matchSuccess(value);
  }

  /** Applied to a nonnegative integer, the blob of this width that holds it. */
  public override applyWhole(value: Frame): MatchResult {
    if (value instanceof FrameInt && value.data >= 0n) {
      const digits = value.data.toString(2);
      return digits.length > this.bits || exceedsBudget(this.bits)
        ? matchFailure(Frame.error(`$!.bit-width ${this.bits}`))
        : matchSuccess(new FrameBits(value.data, this.bits, 1));
    }
    return this.matchWhole(value);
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

  public apply(_schema: FrameList, value: Frame, _origin: Frame): Frame {
    return answered(this.applyWhole(value));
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

  public apply(_schema: FrameList, value: Frame, _origin: Frame): Frame {
    return answered(this.applyWhole(value));
  }

  /** Applied to a nonnegative integer, the least blob that holds it. */
  public override applyWhole(value: Frame): MatchResult {
    return value instanceof FrameInt && value.data >= 0n
      ? matchSuccess(
        new FrameBits(value.data, value.data.toString(2).length, 1),
      )
      : this.matchWhole(value);
  }

  public match(
    _schema: FrameList,
    value: Frame,
    _origin: Frame,
  ): MatchResult {
    return this.matchWhole(value);
  }

  /** Every blob is the rest of itself, and is answered as it is. */
  public override matchWhole(value: Frame): MatchResult {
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

  private constructor(private readonly literals: FrameBits[]) {
    super();
  }

  /**
   * The field that lists `literals`. A literal of no bits could match only
   * nothing, and no blob has a slice of no bits, so a field that lists one is
   * refused where it is written, as a width of zero is (spec a32/02 §2).
   */
  public static of(literals: FrameBits[]): LiteralBitLayout | Frame {
    return literals.some((literal) => literal.bitLength() === 0)
      ? Frame.error("$!.bit-width 0")
      : new LiteralBitLayout(literals);
  }

  public matchAt(
    value: FrameBits,
    offset: number,
    _scope: CaptureScope,
    label: string,
  ): BitStep {
    for (const literal of this.literals) {
      if (sameBits(value, offset, literal)) {
        return { evidence: literal, end: offset + literal.bitLength() };
      }
    }
    const mismatch = Frame.error(`$!.bit-literal-mismatch ${label} ${offset}`);
    openingMismatches.set(mismatch, offset);
    return mismatch;
  }

  /** The literal listed that has the bits and the width of `part`. */
  private listed(part: FrameBits): FrameBits | undefined {
    return this.literals.find((literal) =>
      literal.bitLength() === part.bitLength() && sameBits(part, 0, literal)
    );
  }

  /**
   * A blob is matched whole when it is one of the blobs listed, and is
   * answered as that one was declared. A cursor would stop at the first
   * literal that is a prefix of it, and leave the rest of a longer one.
   */
  public override matchWhole(value: Frame, label = ""): MatchResult {
    if (!(value instanceof FrameBits)) return bitInputInvalid(value);
    const literal = this.listed(value);
    return literal ? matchSuccess(literal) : matchFailure(
      Frame.error(`$!.bit-literal-mismatch ${label} 0`),
    );
  }

  /** A literal refuses a blob that is none of the blobs it lists. */
  public override contradictsField(value: Frame, name: string): boolean {
    const part = value.resolve_here(name, Frame.nil)?.value;
    return part instanceof FrameBits && this.listed(part) === undefined;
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

  /**
   * An object is built as a choice alone builds it, each option asked as
   * alone, so an option that names no fields takes only a blob (spec a32/09).
   */
  public override buildField(
    part: Frame,
    label: string,
    scope: CaptureScope,
  ): BitBuild {
    return part.collects()
      ? new ChoiceBitSchemaMatcher(this).build(part, scope)
      : super.buildField(part, label, scope);
  }

  /** A choice names every field that one of its options does. */
  public override namesEvery(value: Frame): boolean {
    return this.options.some((option) => option.namesEvery(value));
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
 * an option's opening field, else `$!.no-bit-alternative 0`. Applied, it asks
 * each option what the option answers alone, so a width in a choice builds a
 * blob from a number as the width does (spec a32/01, 8.4). Construction
 * answers the capture list of the first option that builds from the object,
 * asking first the options that name every field the object binds (spec
 * a32/12). Nested in a layout, it is the ordinary cursor-based choice.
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

  public apply(_schema: FrameList, value: Frame, _origin: Frame): Frame {
    return answered(this.applyWhole(value));
  }

  /**
   * Each option in order against the whole input, by its own `matchWhole`. A
   * failed option's captures are discarded with it.
   */
  public override matchWhole(
    value: Frame,
    label = "",
    scope: CaptureScope = new Map(),
  ): MatchResult {
    return this.firstOption(label, (option) => {
      const trial = new Map(scope);
      const result = option.matchWhole(value, label, trial);
      if (result.matched) {
        for (const [name, part] of trial) scope.set(name, part);
      }
      return result;
    });
  }

  /** Each option in order, by what it answers when it is applied alone. */
  public override applyWhole(value: Frame): MatchResult {
    return this.firstOption("", (option) => option.applyWhole(value));
  }

  /**
   * The answer of the first option that gives one. A choice option, such as
   * `C` in `<C>`, is asked alone too, so its own options are each asked about
   * the whole input.
   */
  private firstOption(
    label: string,
    ask: (option: BitLayout) => MatchResult,
  ): MatchResult {
    let reason: Frame | undefined;
    for (const option of this.choice.layouts()) {
      const result = ask(option);
      if (result.matched) return result;
      if (openingMismatches.get(result.error) !== 0) reason ??= result.error;
    }
    if (reason) return matchFailure(reason);
    const field = label === "" ? "" : `${label} `;
    const none = Frame.error(`$!.no-bit-alternative ${field}0`);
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
   * The first option that builds `value`. The options that name every field
   * `value` binds are asked first, and then the others, each as written: a
   * build that passes over no field is the one that undoes a parse, as the
   * whole match is the one that uses every bit (spec a32/12).
   *
   * An option missing one of its fields does not apply and is not built, so
   * the reason is the first refusal, as the options are written, of one that
   * had every field; when no option had every field, it is the missing field
   * of the first option whose literal fields the object does not contradict.
   */
  public override build(value: Frame, scope: CaptureScope): BitBuild {
    const options = this.choice.layouts();
    const missing = options.map((option) => option.missingField(value));
    const refusals: (Frame | undefined)[] = [];
    for (const index of this.buildOrder(value)) {
      if (missing[index]) continue;
      const trial = new Map(scope);
      const built = options[index].build(value, trial);
      if (built instanceof Frame) {
        refusals[index] = built;
        continue;
      }
      for (const [name, part] of trial) scope.set(name, part);
      return built;
    }
    return refusals.find((refusal) => refusal !== undefined) ??
      this.preferredMissing(missing, value);
  }

  /**
   * The options' places in the order a build asks them: those that name every
   * field `value` binds, then the others, each as written.
   */
  private buildOrder(value: Frame): number[] {
    const options = this.choice.layouts();
    const whole = options.map((option) => option.namesEvery(value));
    const places = [...options.keys()];
    return [
      ...places.filter((place) => whole[place]),
      ...places.filter((place) => !whole[place]),
    ];
  }

  /**
   * An object is built by the first option that builds it, as alone. Alone an
   * option that names no fields refuses a build, so in a choice such an
   * option, a repetition among them, takes only a blob (spec a32/09).
   */
  public override buildField(
    part: Frame,
    label: string,
    scope: CaptureScope,
  ): BitBuild {
    return part.collects()
      ? this.build(part, scope)
      : super.buildField(part, label, scope);
  }

  public override namesEvery(value: Frame): boolean {
    return this.choice.namesEvery(value);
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

  /**
   * A list is built element by element, each as the element's layout builds
   * a field, so a repetition takes back the list it parsed. It asks the part
   * for its elements and passes over a named member, as Bits do (spec
   * a32/09). Alone it names no fields, and refuses a build as every such
   * layout does.
   */
  public override buildField(
    part: Frame,
    label: string,
    scope: CaptureScope,
  ): BitBuild {
    if (!part.collects()) return super.buildField(part, label, scope);
    const evidence: Frame[] = [];
    const bits: Frame[] = [];
    for (const element of part.elements()) {
      const built = this.element.buildField(
        element.referent(),
        `${label}.${bits.length}`,
        scope,
      );
      if (built instanceof Frame) return built;
      evidence.push(built.evidence);
      bits.push(built.bits);
    }
    return { evidence: new FrameArray(evidence), bits: new FrameArray(bits) };
  }

  public format(): string {
    return `<[${this.element.format()}]>`;
  }
}

/**
 * `<[.a <…>; .b <…>;]>`: named captures matched in order from the cursor,
 * answering them as one object. Built from an object, it answers the capture
 * values in layout order and ignores the object's other fields. Each field is
 * built by matching its blob whole against the field's layout, so a build has
 * no checks of its own: a field answers, and is refused, as its layout does
 * (spec a32/01, 8.7). What it answers holds bits alone, a list where a field
 * is itself a sequence or a repetition, so the build joins back into the blob
 * the layout would parse (spec a32/08).
 */
export class BitSequenceSchemaMatcher extends BitLayout
  implements SchemaMatcher {
  public readonly terminal: boolean;

  public constructor(private readonly captures: BitCapture[]) {
    super();
    this.terminal = captures.at(-1)?.layout.terminal ?? false;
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
      const step = capture.layout.matchAt(
        value,
        at,
        scope,
        `.${capture.name}`,
      );
      if (step instanceof Frame) return step;
      evidence.set(capture.name, step.evidence);
      scope.set(capture.name, step.evidence);
      at = step.end;
    }
    return { evidence, end: at };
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

  /** Whether every field `value` binds is one of this layout's captures. */
  public override namesEvery(value: Frame): boolean {
    const names = new Set(this.captures.map((capture) => capture.name));
    return value.meta_keys().every((name) => names.has(name));
  }

  /** Whether `value` binds a literal field to a blob the literal refuses. */
  public override contradicts(value: Frame): boolean {
    return this.captures.some((capture) =>
      capture.layout.contradictsField(value, capture.name)
    );
  }

  public override build(value: Frame, scope: CaptureScope): BitBuild {
    const evidence = new FrameArray([]);
    const bits: Frame[] = [];
    for (const capture of this.captures) {
      const binding = value.resolve_here(capture.name, Frame.nil);
      if (!binding) return Frame.error(`$!.property-missing .${capture.name}`);
      const part = binding.value.referent();
      if (part.is.error) return part;
      const built = capture.layout.buildField(part, `.${capture.name}`, scope);
      if (built instanceof Frame) return built;
      evidence.set(capture.name, built.evidence);
      scope.set(capture.name, built.evidence);
      bits.push(built.bits);
    }
    return { evidence, bits: new FrameArray(bits) };
  }

  /** An object is built by this layout's own rule, as when it stands alone. */
  public override buildField(
    part: Frame,
    label: string,
    scope: CaptureScope,
  ): BitBuild {
    return part.collects()
      ? this.build(part, scope)
      : super.buildField(part, label, scope);
  }

  public format(): string {
    return `<[${
      this.captures.map((capture) =>
        `.${capture.name} ${capture.layout.format()};`
      ).join(" ")
    }]>`;
  }
}
