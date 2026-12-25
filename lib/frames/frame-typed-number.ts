import { type Context, NilContext } from "./context.ts";
import { Frame } from "./frame.ts";
import { FrameNumeric, type NumericRank } from "./frame-numeric.ts";
import type { FrameDecimal } from "./frame-decimal.ts";
import type { MetaFrame } from "./meta-frame.ts";
import { subjectOf } from "./error-subject.ts";

/**
 * One unit segment: letters, then an optional integer exponent whose sign is
 * spelled with a hyphen. `m`, `m2`, and `s-1` qualify; `2s` and `s_1` do not.
 */
const UNIT_SEGMENT = /^[A-Za-z]+(?:-?\d+)?$/;

/** Inert exact magnitude carrying an opaque, dotted unit spelling. */
export class FrameTypedNumber extends FrameNumeric {
  /** Whether a property key spells a unit segment this frame would absorb. */
  public static isUnitSegment(key: string): boolean {
    return UNIT_SEGMENT.test(key);
  }

  public readonly rank: NumericRank | null = null;
  public readonly magnitude: FrameDecimal;
  public readonly unit: string;
  public readonly segments: readonly string[];
  public readonly spelling: string;

  public constructor(
    magnitude: FrameDecimal,
    unit: string,
    meta: Context = NilContext,
  ) {
    super(meta);
    const segments = unit.split(".");
    if (!segments.every(FrameTypedNumber.isUnitSegment)) {
      throw new TypeError(`invalid unit segment: ${unit}`);
    }
    this.magnitude = magnitude;
    this.unit = unit;
    this.segments = Object.freeze(segments);
    this.spelling = `${magnitude.spelling}.${unit}`;
  }

  /**
   * A further unit segment extends the unit rather than reporting a missing
   * name, so a composite such as `9.8.m.s-1` is written as it is read. The unit
   * stays an opaque spelling: no segment is reordered, and no exponent is
   * folded, so `9.8.m2` and `9.8.m.m` are different quantities, exactly as
   * `1000.0.m` and `1.0.km` already are.
   */
  protected override lookup_start(key: string, origin: MetaFrame): Frame {
    if (FrameTypedNumber.isUnitSegment(key)) {
      return new FrameTypedNumber(this.magnitude, `${this.unit}.${key}`);
    }
    return super.lookup_start(key, origin);
  }

  /** A name asked of a call's argument is never one of its units. */
  protected override lookup_own(key: string, origin: MetaFrame): Frame {
    return this.lookup_here(key, origin);
  }

  /** A quantity is nothing when its magnitude is zero, whatever its unit. */
  public override asContrast(): Frame {
    return this.magnitude.asContrast();
  }

  /** `==` also asks the magnitude's rung: `3.m == 3.0.m` is nil. */
  public override typeEquals(right: Frame): Frame {
    if (
      !(right instanceof FrameTypedNumber) || this.unit !== right.unit
    ) {
      return Frame.nil;
    }
    return this.magnitude.typeEquals(right.magnitude);
  }

  public override equals(right: Frame): Frame {
    if (
      !(right instanceof FrameTypedNumber) || this.unit !== right.unit
    ) {
      return Frame.nil;
    }
    return this.magnitude.equals(right.magnitude) === Frame.all
      ? Frame.all
      : Frame.nil;
  }

  public override isZero(): boolean {
    return this.magnitude.isZero();
  }

  public override valueOf(): Frame {
    return Frame.error(`$!.numeric-domain projection ${subjectOf(this)}`);
  }

  protected override toData(): string {
    return this.spelling;
  }

  protected override promoteOne(): FrameNumeric {
    return this;
  }

  protected override ratioParts(): null {
    return null;
  }

  protected override integralValue(): null {
    return null;
  }

  protected override unaryPlus(): Frame {
    return this;
  }

  protected override unaryMinus(): Frame {
    return Frame.error(`$!.numeric-domain unary- ${subjectOf(this)}`);
  }

  protected override compareSame(_right: FrameNumeric): null {
    return null;
  }
}
