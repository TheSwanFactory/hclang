import { Frame } from "./frame.ts";
import { FrameAtom } from "./frame-atom.ts";
import { FrameCount } from "./frame-count.ts";
import { FrameDecimal } from "./frame-decimal.ts";
import { FrameInt } from "./frame-int.ts";
import { FrameNumber } from "./frame-number.ts";
import { FrameRational } from "./frame-rational.ts";
import { FrameType } from "./frame-type.ts";
import { subjectOf } from "./error-subject.ts";

/** The five letters after `0` that name scalar typed zeroes (#746). */
export type TypedZeroLetter = "n" | "z" | "f" | "q" | "r";

/** Canonical representative for each scalar numeric rung. */
const TARGET_REPRESENTATIVES: Readonly<
  Record<TypedZeroLetter, () => Frame>
> = {
  n: () => new FrameCount(0n),
  z: () => new FrameInt(-1n),
  f: () => new FrameDecimal("0.0"),
  q: () => new FrameRational(0n, 1n),
  r: () => new FrameNumber(0),
};

/**
 * First-class scalar typed zero (`0n`, `0z`, `0f`, `0q`, `0r`; #746),
 * acting as a converter into its scalar numeric rung.
 *
 * Applied to a numeric value, it delegates directly to the target rung's a34
 * cast (`FrameType.castOf`). Applied to Bits, it decodes them through the
 * shared `Frame.decodedNumber` reading (tens for BCD, unsigned bits for
 * every other base) and casts that Count to the target rung. Any other value
 * is refused with `$!.cast-domain`.
 */
export class FrameTypedZero extends FrameAtom {
  private static readonly instances: Partial<
    Record<TypedZeroLetter, FrameTypedZero>
  > = {};

  /** Whether `letter` names one of the five scalar typed zeroes. */
  public static hasSigil(letter: string): letter is TypedZeroLetter {
    return Object.hasOwn(TARGET_REPRESENTATIVES, letter);
  }

  /** The canonical typed zero for `letter` (`0n`, `0z`, `0f`, `0q`, `0r`). */
  public static for(letter: TypedZeroLetter): FrameTypedZero {
    return FrameTypedZero.instances[letter] ??= new FrameTypedZero(
      `0${letter}`,
      FrameType.of(TARGET_REPRESENTATIVES[letter]()),
    );
  }

  /** Source spelling of this typed zero (e.g. `0n`). */
  public readonly sigil: string;

  /** Target scalar numeric type this typed zero converts into. */
  public readonly targetType: FrameType;

  private constructor(sigil: string, targetType: FrameType) {
    super();
    this.sigil = sigil;
    this.targetType = targetType;
  }

  /**
   * Convert a numeric value or Bits to this typed zero's target scalar rung.
   * Errors pass through unchanged; unrepresentable or non-numeric inputs are
   * refused with `$!.cast-domain`.
   */
  public override apply(argument: Frame, _parameter: Frame): Frame {
    const value = argument.referent();
    if (value.isError()) return argument;
    const decoded = value.decodedNumber();
    const subject = decoded === undefined ? value : new FrameCount(decoded);
    return this.targetType.castOf(subject) ?? Frame.error(
      `$!.cast-domain ${subjectOf(value)} ${subjectOf(this.targetType)}`,
    );
  }

  /** Two typed zeroes are equal iff they spell the same sigil. */
  public override equals(other: Frame): Frame {
    const right = other.referent();
    return right instanceof FrameTypedZero && right.sigil === this.sigil
      ? Frame.all
      : Frame.nil;
  }

  protected override toData(): string {
    return this.sigil;
  }
}
