import { type Context, NilContext } from "./context.ts";
import { Frame } from "./frame.ts";
import {
  exactBigIntPower,
  exactPowerWithinLimit,
  FrameNumeric,
  NUMERIC_RANK,
  type NumericRank,
  projectBigIntRatio,
} from "./frame-numeric.ts";
import { FrameNumber } from "./frame-number.ts";
import { FrameRational } from "./frame-rational.ts";
import { FrameSequence } from "./frame-sequence.ts";
import { FrameTypedNumber } from "./frame-typed-number.ts";
import type { MetaFrame } from "./meta-frame.ts";
import { subjectOf } from "./error-subject.ts";

const DECIMAL_SOURCE = /^([+-]?)(\d+)(?:\.(\d+))?$/;
/** Maximum decimal scale whose power-of-ten denominator fits the bit budget. */
const EXACT_POWER_SCALE_LIMIT = 301_029n;

function powerOfTen(scale: number): bigint {
  return 10n ** BigInt(scale);
}

function renderDecimal(numerator: bigint, scale: number): string {
  const negative = numerator < 0n;
  let digits = (negative ? -numerator : numerator).toString();
  if (scale > 0) {
    digits = digits.padStart(scale + 1, "0");
    const split = digits.length - scale;
    digits = `${digits.slice(0, split)}.${digits.slice(split)}`;
  }
  return `${negative ? "-" : ""}${digits}`;
}

/** Exact scaled-bigint decimal produced by one numeric property lookup. */
export class FrameDecimal extends FrameNumeric {
  public static fromParts(numerator: bigint, scale: number): FrameDecimal {
    return new FrameDecimal(renderDecimal(numerator, scale));
  }

  public readonly rank: NumericRank = NUMERIC_RANK.decimal;
  public readonly numerator: bigint;
  public readonly scale: number;
  public readonly spelling: string;

  public constructor(source: string, meta: Context = NilContext) {
    super(meta);
    const match = DECIMAL_SOURCE.exec(source);
    if (!match) throw new TypeError(`invalid decimal source: ${source}`);

    const sign = match[1] === "-" ? -1n : 1n;
    const fraction = match[3] ?? "";
    this.scale = fraction.length;
    this.numerator = sign * BigInt(`${match[2]}${fraction}`);
    this.spelling = source;
  }

  protected override lookup_start(key: string, origin: MetaFrame): Frame {
    if (/^\d+$/.test(key)) {
      return this.spelling.startsWith("-")
        ? Frame.error(`$!.numeric-domain property ${subjectOf(this)}`)
        : new FrameSequence(`${this.spelling}.${key}`);
    }
    if (FrameTypedNumber.isUnitSegment(key)) {
      return this.spelling.startsWith("-")
        ? Frame.error(`$!.numeric-domain property ${subjectOf(this)}`)
        : new FrameTypedNumber(this, key);
    }
    return super.lookup_start(key, origin);
  }

  /** A name asked of a call's argument is never one of its units. */
  protected override lookup_own(key: string, origin: MetaFrame): Frame {
    return this.lookup_here(key, origin);
  }

  public override exactInt(max?: bigint): bigint | Frame {
    if (this.scale !== 0) {
      return Frame.error(`$!.exact-integer-required ${subjectOf(this)}`);
    }
    return FrameNumeric.rangeChecked(this.numerator, this.spelling, max);
  }

  public override valueOf(): number {
    return projectBigIntRatio(this.numerator, powerOfTen(this.scale));
  }

  public override isZero(): boolean {
    return this.numerator === 0n;
  }

  protected override toData(): string {
    return this.spelling;
  }

  protected override promoteOne(): FrameNumeric {
    return new FrameRational(this.numerator, powerOfTen(this.scale));
  }

  /**
   * A cast to a decimal is written with a fraction, so the count `2` is `2.0`
   * and not a decimal that prints as an integer does.
   */
  public override castFrom(value: Frame): Frame | null | undefined {
    const cast = super.castFrom(value);
    return cast instanceof FrameDecimal && cast.scale === 0
      ? FrameDecimal.fromParts(cast.numerator * 10n, 1)
      : cast;
  }

  /**
   * A ratio is a decimal when its reduced denominator has no prime factor but
   * 2 and 5. The fewest places that hold it are the larger of the two counts.
   */
  protected override ofRatio(
    numerator: bigint,
    denominator: bigint,
  ): Frame | null {
    const reduced = new FrameRational(numerator, denominator);
    let rest = reduced.denominator;
    let twos = 0;
    let fives = 0;
    for (; rest % 2n === 0n; rest /= 2n) twos++;
    for (; rest % 5n === 0n; rest /= 5n) fives++;
    if (rest !== 1n) return null;
    const scale = Math.max(twos, fives);
    return FrameDecimal.fromParts(
      reduced.numerator * powerOfTen(scale) / reduced.denominator,
      scale,
    );
  }

  protected override ratioParts(): readonly [bigint, bigint] {
    return [this.numerator, powerOfTen(this.scale)];
  }

  protected override inexactResult(value: number): Frame {
    return new FrameNumber(value);
  }

  protected override integralValue(): bigint | null {
    return FrameNumeric.wholeQuotient(this.numerator, powerOfTen(this.scale));
  }

  protected override unaryPlus(): Frame {
    const spelling = FrameNumeric.plusSpelling(this.spelling);
    return spelling === undefined ? this : new FrameDecimal(spelling);
  }

  protected override unaryMinus(): Frame {
    return new FrameDecimal(FrameNumeric.minusSpelling(this.spelling));
  }

  /**
   * The numerators of this decimal and `right` at their common scale, and that
   * scale, so the two compare and combine digit for digit.
   */
  private aligned(right: FrameDecimal): readonly [bigint, bigint, number] {
    const scale = Math.max(this.scale, right.scale);
    return [
      this.numerator * powerOfTen(scale - this.scale),
      right.numerator * powerOfTen(scale - right.scale),
      scale,
    ];
  }
  protected override addSame(right: FrameNumeric): Frame {
    const [leftNumerator, rightNumerator, scale] = this.aligned(
      right as FrameDecimal,
    );
    return FrameDecimal.fromParts(leftNumerator + rightNumerator, scale);
  }

  protected override subtractSame(right: FrameNumeric): Frame {
    const [leftNumerator, rightNumerator, scale] = this.aligned(
      right as FrameDecimal,
    );
    return FrameDecimal.fromParts(leftNumerator - rightNumerator, scale);
  }

  protected override multiplySame(right: FrameNumeric): Frame {
    const decimal = right as FrameDecimal;
    return FrameDecimal.fromParts(
      this.numerator * decimal.numerator,
      this.scale + decimal.scale,
    );
  }

  protected override moduloSame(right: FrameNumeric): Frame {
    const [leftNumerator, rightNumerator, scale] = this.aligned(
      right as FrameDecimal,
    );
    return FrameDecimal.fromParts(
      FrameNumeric.flooredRemainder(leftNumerator, rightNumerator),
      scale,
    );
  }

  protected override powerIntegral(exponent: bigint): Frame {
    if (exponent < 0n) {
      return Frame.error(`$!.numeric-internal ** ${subjectOf(this)}`);
    }
    const resultScale = BigInt(this.scale) * exponent;
    if (
      resultScale > EXACT_POWER_SCALE_LIMIT ||
      !exactPowerWithinLimit([this.numerator], exponent)
    ) {
      return Frame.error(`$!.numeric-range ** ${subjectOf(this)}`);
    }
    return FrameDecimal.fromParts(
      exactBigIntPower(this.numerator, exponent),
      Number(resultScale),
    );
  }

  protected override compareSame(right: FrameNumeric): -1 | 0 | 1 {
    const [leftNumerator, rightNumerator] = this.aligned(
      right as FrameDecimal,
    );
    return leftNumerator < rightNumerator
      ? -1
      : leftNumerator > rightNumerator
      ? 1
      : 0;
  }
}
