import { type Context, NilContext } from "./context.ts";
import { FrameDecimal } from "./frame-decimal.ts";
import { Frame } from "./frame.ts";
import {
  exactBigIntPower,
  exactPowerWithinLimit,
  FrameNumeric,
  NUMERIC_RANK,
  type NumericRank,
} from "./frame-numeric.ts";
import { FrameNumber } from "./frame-number.ts";
import type { MetaFrame } from "./meta-frame.ts";
import { countSubject, subjectOf } from "./error-subject.ts";
import { exceedsBudget, overBudget } from "./size-budget.ts";

const INTEGER_SOURCE = /^[+-]?[\p{Nd}]+$/u;

function normalizeDecimalDigits(source: string): string {
  return Array.from(source, (character) => {
    if (/\d/.test(character)) return character;

    const codePoint = character.codePointAt(0);
    if (codePoint == null || !/\p{Nd}/u.test(character)) {
      throw new TypeError(`invalid integer source: ${source}`);
    }
    let blockStart = codePoint;
    while (
      blockStart > 0 &&
      /\p{Nd}/u.test(String.fromCodePoint(blockStart - 1))
    ) {
      blockStart -= 1;
    }
    return ((codePoint - blockStart) % 10).toString();
  }).join("");
}

/** The digits rendered for an integer's value, kept per frame. */
const renderedDigits = new WeakMap<FrameInt, string>();

/**
 * Exact bigint-backed signed integer.
 *
 * No literal produces one: the digits a source spells are a `FrameCount`, which
 * owns that syntax. A FrameInt is what an operation answers once its result may
 * be negative, such as unary minus or subtraction.
 */
export class FrameInt extends FrameNumeric {
  public static readonly NUMBER_BEGIN = /[1-9]/;
  public static readonly NUMBER_CHAR = /\d/;

  public static for(source: string): FrameInt {
    return new FrameInt(source);
  }

  public readonly rank: NumericRank = NUMERIC_RANK.int;
  public readonly data: bigint;
  /**
   * The form this integer was written in, kept only when it is not the
   * value's own digits: `+5`, `0123`, `-0`, or digits of another script. A
   * value never prints it (spec a32/01, 6.2). A fraction or a sign written
   * next to the integer reads it, because a decimal and a sequence keep what
   * they were written with: `-0.5` is negative, and `007.5` and `01.02.03`
   * keep their zeros. So does the printer of a term a closure holds, which
   * is source and not yet a value (`sourceString`).
   */
  private readonly written: string | undefined;

  /**
   * The digits of this integer's value, which is how it prints, whatever it
   * was written with: `0123` prints `123`. They are rendered when they are
   * first asked for, not when the value is built: rendering costs more than
   * the arithmetic does, and most results are only ever operands of the next
   * step.
   */
  public get spelling(): string {
    let digits = renderedDigits.get(this);
    if (digits === undefined) {
      digits = this.data.toString();
      renderedDigits.set(this, digits);
    }
    return digits;
  }

  /** What a fraction or a sign written next to this integer reads. */
  protected get writtenForm(): string {
    return this.written ?? this.spelling;
  }

  /**
   * A held integer prints as it was written, so `{0123}` reads back as the
   * closure it is and `{01.2.3}` is not `{1.2.3}`.
   */
  public override sourceString(): string {
    return this.written ?? this.toString();
  }

  public constructor(
    source: string | bigint,
    meta: Context = NilContext,
    spelling?: string,
  ) {
    super(meta);
    if (typeof source === "bigint" && spelling === undefined) {
      this.data = source;
      this.written = undefined;
      return;
    }
    const rendered = spelling ?? source.toString();
    if (!INTEGER_SOURCE.test(rendered)) {
      throw new TypeError(`invalid integer source: ${rendered}`);
    }
    const sign = rendered.startsWith("-") ? -1n : 1n;
    const digits = normalizeDecimalDigits(rendered.replace(/^[+-]/, ""));
    this.data = typeof source === "bigint" ? source : sign * BigInt(digits);
    this.written = rendered === this.data.toString() ? undefined : rendered;
  }

  protected override lookup_start(key: string, origin: MetaFrame): Frame {
    if (/^\d+$/.test(key)) {
      const sign = /^[+-]/.exec(this.writtenForm)?.[0] ?? "";
      const digits = normalizeDecimalDigits(
        this.writtenForm.replace(/^[+-]/, ""),
      );
      return new FrameDecimal(`${sign}${digits}.${key}`);
    }
    return super.lookup_start(key, origin);
  }

  public override exactInt(max?: bigint): bigint | Frame {
    // The digits are rendered only for the refusal that names them.
    if (max == null || this.data <= max) return this.data;
    return FrameNumeric.rangeChecked(this.data, this.spelling, max);
  }

  /**
   * Repetition, `n x`. An integer is what repeats, whichever operation
   * answered it, so `(3 - 1) “ab”` repeats as `2 “ab”` does (spec a32/01,
   * 2.1). A negative one is no count.
   */
  protected override repeat(argument: Frame, parameter: Frame): Frame {
    if (this.data < 0n) {
      return Frame.error(`$!.repetition-count ${subjectOf(this)}`);
    }
    // What repeats says how. An aggregate, a text and Bits concatenate and
    // do not apply themselves (v0.22.0, #663), so each bounds what it
    // answers, and zero of each is its own empty self (spec a32/01, 2.3).
    const value = argument.referent();
    const own = value.repetitionFor(this.data);
    if (own !== undefined) return own;
    // An error is answered as it is, as every operation answers one.
    if (value.isError()) return argument;
    // Anything else repeats only by an application it declares (#375). The
    // count was dropped before, with no error (spec a32/01, 2.2).
    if (value.applicationMethod() === undefined) {
      return Frame.error(
        `$!.repetition-domain ${subjectOf(this)} ${subjectOf(argument)}`,
      );
    }
    if (exceedsBudget(this.data)) return overBudget(this.data);

    // The operand arrives unwrapped, and applying to nil answers it as it is.
    // Read it as a name would, so a later step that writes, such as a declared
    // `apply_`, updates a copy rather than the operand itself (#419).
    const operand = argument.readOnly();
    const count = Number(this.data);
    let result = Frame.nil;
    for (let index = 0; index < count; index += 1) {
      const next = result.apply(operand, parameter);
      result = next === operand.referent() ? operand : next;
    }
    return result;
  }

  /**
   * An integer that is not negative is a count, whichever operation answered
   * it: `3 - 1` and `4 / 2` are each the count 2 (spec a32/01, 2.1). No other
   * rung is one, so `2.0` is not (a32/07, 5).
   */
  public override countValue(): bigint | undefined {
    return this.data >= 0n ? this.data : undefined;
  }

  public range(): number[] | Frame {
    const count = this.repetitionCount();
    return count instanceof Frame
      ? count
      : Array.from({ length: count }, (_, index) => index);
  }

  private repetitionCount(): number | Frame {
    if (this.data < 0n) {
      return Frame.error(
        `$!.repetition-count ${countSubject(this.spelling)}`,
      );
    }
    if (exceedsBudget(this.data)) return overBudget(this.data);
    return Number(this.data);
  }

  public override valueOf(): number {
    return Number(this.data);
  }

  public override isZero(): boolean {
    return this.data === 0n;
  }

  protected override toData(): string {
    return this.spelling;
  }

  protected override promoteOne(): FrameNumeric {
    return FrameDecimal.fromParts(this.data, 0);
  }

  /** A whole ratio is an integer, whatever its sign. */
  protected override ofRatio(
    numerator: bigint,
    denominator: bigint,
  ): Frame | null {
    return numerator % denominator === 0n
      ? new FrameInt(numerator / denominator)
      : null;
  }

  protected override ratioParts(): readonly [bigint, bigint] {
    return [this.data, 1n];
  }

  protected override inexactResult(value: number): Frame {
    return new FrameNumber(value);
  }

  protected override integralValue(): bigint {
    return this.data;
  }

  protected override unaryPlus(): Frame {
    const spelling = FrameNumeric.plusSpelling(this.writtenForm);
    return spelling === undefined
      ? this
      : new FrameInt(this.data, NilContext, spelling);
  }

  protected override unaryMinus(): Frame {
    // A result with no written form negates as a value. Zero keeps the sign
    // it is written with, `-0`, for the fraction that may follow it.
    if (this.written === undefined && this.data !== 0n) {
      return new FrameInt(-this.data);
    }
    const spelling = FrameNumeric.minusSpelling(this.writtenForm);
    return new FrameInt(-this.data, NilContext, spelling);
  }

  /**
   * The integer `value` on this frame's own rung, for the operations every
   * integer rung is closed under: `+`, `*`, `%%`, and a nonnegative integral
   * `**`. A count is not closed under `-`, which is why subtraction builds a
   * FrameInt rather than asking here.
   */
  protected sameRung(value: bigint): FrameInt {
    return new FrameInt(value);
  }

  protected override addSame(right: FrameNumeric): Frame {
    return this.sameRung(this.data + (right as FrameInt).data);
  }

  protected override subtractSame(right: FrameNumeric): Frame {
    return new FrameInt(this.data - (right as FrameInt).data);
  }

  protected override multiplySame(right: FrameNumeric): Frame {
    return this.sameRung(this.data * (right as FrameInt).data);
  }

  protected override moduloSame(right: FrameNumeric): Frame {
    return this.sameRung(
      FrameNumeric.flooredRemainder(this.data, (right as FrameInt).data),
    );
  }

  protected override powerIntegral(exponent: bigint): Frame {
    if (exponent < 0n) {
      return Frame.error(`$!.numeric-internal ** ${subjectOf(this)}`);
    }
    if (!exactPowerWithinLimit([this.data], exponent)) {
      return Frame.error(`$!.numeric-range ** ${subjectOf(this)}`);
    }
    return this.sameRung(exactBigIntPower(this.data, exponent));
  }

  protected override compareSame(right: FrameNumeric): -1 | 0 | 1 {
    const value = (right as FrameInt).data;
    return this.data < value ? -1 : this.data > value ? 1 : 0;
  }
}
