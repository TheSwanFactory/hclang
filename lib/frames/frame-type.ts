import { Frame } from "./frame.ts";
import type { MetaFrame } from "./meta-frame.ts";
import {
  type FrameMatcher,
  matchFailure,
  type MatchResult,
  matchSuccess,
} from "./frame-match.ts";
import { inquiry } from "./inquiry.ts";
import { FrameNumeric } from "./frame-numeric.ts";
import { subjectOf } from "./error-subject.ts";

/** A first-class runtime type extracted from a representative Frame. */
export class FrameType extends Frame implements FrameMatcher {
  /**
   * @param comparedType the type the representative compares as: its
   * `valueType()`, which `==` asks as well (spec a28/10e E1)
   * @param representative the value the type was read from
   */
  public constructor(
    private readonly comparedType: unknown,
    private readonly representative: Frame,
  ) {
    super();
  }

  public static of(representative: Frame): FrameType {
    representative = representative.referent();
    return new FrameType(representative.valueType(), representative);
  }

  /** The value this type was read from, which says what its values are. */
  public sample(): Frame {
    return this.representative;
  }

  public matches(value: Frame): boolean {
    return this.match(value).matched;
  }

  /**
   * Membership is exact, by the type a value compares as, so a text's
   * character is a text here as it is to `==`. The exception is the numeric
   * ladder: a ranked numeric type
   * admits a value from its own rung or any lower rung, and the value is bound
   * unchanged (#410). Narrowing is refused whatever the value, and unranked
   * numerics and every other subclass pair still match exactly.
   */
  public match(value: Frame): MatchResult {
    if (inquiry()?.admits(this, value)) return matchSuccess(value);
    const referent = value.referent();
    return referent.valueType() === this.comparedType ||
        this.admitsLowerRung(referent)
      ? matchSuccess(value)
      : matchFailure(
        Frame.error(`$!.type-error ${subjectOf(this)} ${subjectOf(value)}`),
      );
  }
  private admitsLowerRung(referent: Frame): boolean {
    const type = this.representative;
    return type instanceof FrameNumeric && referent instanceof FrameNumeric &&
      type.rank !== null && referent.rank !== null &&
      referent.rank <= type.rank;
  }

  public override apply(argument: Frame): Frame {
    const result = this.match(argument);
    return result.matched ? result.evidence : result.error;
  }

  /**
   * A value applied to a type is cast to it (spec a34): the answer has this
   * type and equals the value. When none does, it is `$!.cast-domain`, naming
   * the value and the type. The representative's kind decides what it casts.
   */
  public override castOf(value: Frame): Frame | undefined {
    const cast = this.representative.castFrom(value);
    return cast === null
      ? Frame.error(`$!.cast-domain ${subjectOf(value)} ${subjectOf(this)}`)
      : cast;
  }

  /**
   * The cast of a value whose application is its own declared rule, such as a
   * Denum. Such a value has no other use for a type, so the rule of a34 is
   * whole: a value that has this type already is answered, and any other is
   * `$!.cast-domain`.
   */
  public override castOfDeclared(value: Frame): Frame {
    const cast = this.castOf(value);
    if (cast) return cast;
    return this.matches(value)
      ? value
      : Frame.error(`$!.cast-domain ${subjectOf(value)} ${subjectOf(this)}`);
  }

  /**
   * A type answers the rank its values are read at, `.*%`, when it has one
   * (#730): `(0x.<>).*%` is `4`. It is read from the type and is not held, so
   * it cannot be set, and every other name is as missing as before.
   */
  public override get_here(key: string, origin: MetaFrame = this): Frame {
    const rank = key === "*%" ? this.representative.rankOfType() : undefined;
    return rank === undefined ? super.get_here(key, origin) : Frame.count(rank);
  }

  public override toString(): string {
    return `(${this.representative.toString()}).<>`;
  }

  public override dataString(): string {
    return this.toString();
  }
}
