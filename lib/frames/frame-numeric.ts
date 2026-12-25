import { FrameAtom } from "./frame-atom.ts";
import { Frame } from "./frame.ts";
import { subjectOf } from "./error-subject.ts";
import { exceedsBudget, overBudget } from "./size-budget.ts";

/**
 * The promotion ladder, root first: a rung's rank is its position here. The
 * dispatch below names rungs only through this table, so a rung inserted below
 * the root, such as a future `FrameBit`, renumbers this table and nothing else.
 */
export const NUMERIC_RANK = {
  count: 0,
  int: 1,
  decimal: 2,
  rational: 3,
  number: 4,
} as const;

export type NumericRank = (typeof NUMERIC_RANK)[keyof typeof NUMERIC_RANK];

type ArithmeticOperator = "+" | "-" | "*" | "/" | "%%" | "**";
type OrderingOperator = "<" | "<=" | ">" | ">=";
type Comparison = -1 | 0 | 1 | null;

/** Maximum estimated bit width of an exact power result. */
const EXACT_POWER_BIT_LIMIT = 1_000_000n;

/** Whether bigint exponentiation can stay within the exact-result budget. */
export function exactPowerWithinLimit(
  values: readonly bigint[],
  exponent: bigint,
): boolean {
  const positiveExponent = exponent < 0n ? -exponent : exponent;
  return values.every((value) => {
    const magnitude = value < 0n ? -value : value;
    if (positiveExponent === 0n || magnitude <= 1n) return true;
    const bits = BigInt(magnitude.toString(2).length);
    const resultBits = (magnitude & (magnitude - 1n)) === 0n
      ? (bits - 1n) * positiveExponent + 1n
      : bits * positiveExponent;
    return resultBits <= EXACT_POWER_BIT_LIMIT;
  });
}

/** Bigint power with constant-time handling for values independent of size. */
export function exactBigIntPower(base: bigint, exponent: bigint): bigint {
  if (exponent === 0n) return 1n;
  if (base === 0n || base === 1n) return base;
  if (base === -1n) return exponent % 2n === 0n ? 1n : -1n;
  return base ** exponent;
}

/**
 * Projects a bigint ratio without first converting two huge values to
 * Infinity. The significant-prefix fallback preserves finite host ratios when
 * either individual integer is outside Number's range.
 */
export function projectBigIntRatio(
  numerator: bigint,
  denominator: bigint,
): number {
  if (numerator === 0n) return 0;

  const directNumerator = Number(numerator);
  const directDenominator = Number(denominator);
  if (
    Number.isFinite(directNumerator) && Number.isFinite(directDenominator)
  ) {
    return directNumerator / directDenominator;
  }

  const sign = numerator < 0n ? -1 : 1;
  const numeratorDigits = (numerator < 0n ? -numerator : numerator).toString();
  const denominatorDigits = denominator.toString();
  const significantDigits = 16;
  const numeratorHead = numeratorDigits.slice(0, significantDigits);
  const denominatorHead = denominatorDigits.slice(0, significantDigits);
  const numeratorSignificand = Number(numeratorHead) /
    10 ** (numeratorHead.length - 1);
  const denominatorSignificand = Number(denominatorHead) /
    10 ** (denominatorHead.length - 1);
  let significand = numeratorSignificand / denominatorSignificand;
  let exponent = numeratorDigits.length - denominatorDigits.length;

  if (significand >= 10) {
    significand /= 10;
    exponent += 1;
  } else if (significand < 1) {
    significand *= 10;
    exponent -= 1;
  }

  return sign * Number(`${significand}e${exponent}`);
}

/** Shared rank-based numeric dispatch and unary/apply behavior. */
export abstract class FrameNumeric extends FrameAtom {
  public abstract readonly rank: NumericRank | null;

  public override observationError(): Frame | undefined {
    return super.observationError() ??
      (this.rank === NUMERIC_RANK.number && !Number.isFinite(this.valueOf())
        ? Frame.error("$!.nonquantifiable-size .##")
        : undefined);
  }

  public override sizeFor(key: string): Frame {
    if (key === Frame.kCOUNT && this.rank !== null) {
      const magnitude = this.truncatedMagnitude(new Set());
      return typeof magnitude === "bigint" ? Frame.count(magnitude) : magnitude;
    }
    return super.sizeFor(key);
  }

  public override nativeSize(path: Set<Frame>): bigint | Frame {
    const magnitude = this.truncatedMagnitude(path);
    return magnitude === 0n ? 1n : magnitude;
  }

  /**
   * A number hands out the positions it counts, from `.#` less one down to
   * zero, so `.#` is the number of its elements: `5 & {_}` is
   * `[4, 3, 2, 1, 0]` and `0 & {_}` is `[]` (spec a28/11). The rule reads the
   * value and not its rung, so `3 - 1` hands out what `2` does. A dimensional
   * or dotted value has no implicit magnitude and stays its one element.
   */
  public override elements(): Frame[] {
    if (this.rank === null) return [this];
    const count = this.truncatedMagnitude(new Set());
    if (typeof count !== "bigint") return [count];
    if (exceedsBudget(count)) return [overBudget(count)];
    return Array.from(
      { length: Number(count) },
      (_, index) => Frame.count(count - 1n - BigInt(index)),
    );
  }

  /** As an operand a number is itself: `[7] + 2` is `[7, 2]` (a28/11). */
  public override operands(): Frame[] {
    return [this];
  }

  /** Preserve the existing numerical Count projection independently of Size. */
  private truncatedMagnitude(path: Set<Frame>): bigint | Frame {
    const failure = this.observationError();
    if (failure) return failure;
    // Dimensional and dotted values have no implicit unit or magnitude.
    if (this.rank === null) return super.nativeSize(path);
    const ratio = this.exactRatio();
    if (ratio) {
      const [numerator, denominator] = ratio;
      const quotient = numerator / denominator;
      return quotient < 0n ? -quotient : quotient;
    }
    const value = this.valueOf();
    return typeof value === "number" && Number.isFinite(value)
      ? BigInt(Math.trunc(Math.abs(value)))
      : Frame.error("$!.nonquantifiable-size .##");
  }

  public add(right: FrameNumeric): Frame {
    return this.join(
      right,
      "+",
      (left, joinedRight) => left.addSame(joinedRight),
    );
  }

  public subtract(right: FrameNumeric): Frame {
    return this.join(
      right,
      "-",
      (left, joinedRight) => left.subtractSame(joinedRight),
    );
  }

  public multiply(right: FrameNumeric): Frame {
    return this.join(
      right,
      "*",
      (left, joinedRight) => left.multiplySame(joinedRight),
    );
  }

  public divide(right: FrameNumeric): Frame {
    if (this.rank == null || right.rank == null) {
      return this.reflect("/", right) ?? this.operationError("/", right);
    }
    if (right.isZero()) return Frame.error("$!.division-by-zero /");

    const { decimal, number, rational } = NUMERIC_RANK;
    // Never below the rational rung: an exact quotient is a ratio, and one
    // whose denominator reduces to 1 collapses to FrameInt, never to a count.
    const target: NumericRank =
      this.rank === number || right.rank === decimal || right.rank === number
        ? number
        : rational;
    if (target === number && this.rank !== number && right.rank !== number) {
      const projectedLeft = this.promoteTo(number);
      const projectedRight = right.promoteTo(number);
      const leftValue = Number(projectedLeft.valueOf());
      const rightValue = Number(projectedRight.valueOf());
      if (
        Number.isFinite(leftValue) && Number.isFinite(rightValue) &&
        rightValue !== 0
      ) {
        return projectedLeft.divideSame(projectedRight);
      }

      const leftRatio = this.ratioParts();
      const rightRatio = right.ratioParts();
      if (leftRatio && rightRatio) {
        const [leftNumerator, leftDenominator] = leftRatio;
        const [rightNumerator, rightDenominator] = rightRatio;
        return this.inexactResult(
          projectBigIntRatio(
            leftNumerator * rightDenominator,
            leftDenominator * rightNumerator,
          ),
        );
      }
    }
    return this.promoteTo(target).divideSame(right.promoteTo(target));
  }

  /**
   * Exact rungs only, joined like `+` (two counts answer a count), with the
   * remainder taking the divisor's sign. The Number rung is refused because a
   * float remainder would hide the inexactness ND-004 makes visible (#536).
   */
  public modulo(right: FrameNumeric): Frame {
    if (
      this.rank == null || right.rank == null ||
      this.rank === NUMERIC_RANK.number || right.rank === NUMERIC_RANK.number
    ) {
      return this.operationError("%%", right);
    }
    if (right.isZero()) return Frame.error("$!.modulo-by-zero %%");
    const target = Math.max(this.rank, right.rank) as NumericRank;
    return this.promoteTo(target).moduloSame(right.promoteTo(target));
  }

  public power(right: FrameNumeric): Frame {
    if (this.rank == null || right.rank == null) {
      return this.operationError("**", right);
    }

    const exponent = right.integralValue();
    if (exponent == null) {
      const leftNumber = this.promoteTo(NUMERIC_RANK.number);
      const rightNumber = right.promoteTo(NUMERIC_RANK.number);
      return leftNumber.powerSame(rightNumber);
    }
    if (exponent < 0n && this.isZero()) {
      return Frame.error("$!.division-by-zero **");
    }
    if (exponent < 0n && this.rank !== NUMERIC_RANK.number) {
      return this.promoteTo(NUMERIC_RANK.rational).powerIntegral(exponent);
    }
    return this.powerIntegral(exponent);
  }

  public lessThan(right: FrameNumeric): Frame {
    return this.order(right, "<", (comparison) => comparison < 0);
  }

  public lessThanOrEqual(right: FrameNumeric): Frame {
    return this.order(right, "<=", (comparison) => comparison <= 0);
  }

  public greaterThan(right: FrameNumeric): Frame {
    return this.order(right, ">", (comparison) => comparison > 0);
  }

  public greaterThanOrEqual(right: FrameNumeric): Frame {
    return this.order(right, ">=", (comparison) => comparison >= 0);
  }

  public override equals(right: Frame): Frame {
    if (!(right instanceof FrameNumeric)) return Frame.nil;
    if (this.rank == null || right.rank == null) return Frame.nil;
    const target = Math.max(this.rank, right.rank) as NumericRank;
    return this.promoteTo(target).compareSame(right.promoteTo(target)) === 0
      ? Frame.all
      : Frame.nil;
  }

  /** Zero of any rung is nothing there; every other number is something. */
  public override asContrast(): Frame {
    return Frame.count(0n).equals(this) === Frame.all ? Frame.nil : Frame.all;
  }

  public override apply(argument: Frame, parameter: Frame): Frame {
    return argument instanceof FrameNumeric
      ? this.multiply(argument)
      : this.repeat(argument, parameter);
  }

  public override called_by(context: Frame, parameter: Frame): Frame {
    if ("operator" in context && context.operator === "+") {
      return this.unaryPlus();
    }
    if ("operator" in context && context.operator === "-") {
      return this.unaryMinus();
    }
    return super.called_by(context, parameter);
  }

  /** The exact integer denoted by this frame, or a stable domain/range error. */
  public exactInt(_max?: bigint): bigint | Frame {
    return Frame.error(`$!.exact-integer-required ${subjectOf(this)}`);
  }

  /**
   * The exact ratio this frame denotes, or null when it denotes none.
   *
   * Published so a null-ranked peer outside the promotion ladder can scale by an
   * exact scalar without joining the ladder to do it. An inexact value answers
   * null, which is what keeps such a peer's arithmetic exact by construction
   * rather than by rounding.
   */
  public exactRatio(): readonly [bigint, bigint] | null {
    return this.ratioParts();
  }

  // A hook has a default only when the default is a refusal: an error that a
  // rung which forgets the override answers visibly. A hook whose answer is a
  // fact about the value (zero, the rung above, the exact ratio, the integral
  // exponent, the order, the signs) stays abstract, because a default would
  // answer for a rung that never said so.

  /** Whether this value is zero. */
  public abstract isZero(): boolean;

  /**
   * This value one rung up the ladder, or itself, which `promoteTo` reads as
   * having no rung above, as for the top rung and the unranked peers.
   */
  protected abstract promoteOne(): FrameNumeric;

  /** The exact ratio `exactRatio` publishes, or null when it denotes none. */
  protected abstract ratioParts(): readonly [bigint, bigint] | null;

  /**
   * What an inexact quotient's host number becomes on this rung. The base
   * refuses the projection, naming this class.
   */
  protected inexactResult(_value: number): Frame {
    return Frame.error(`$!.numeric-domain projection ${subjectOf(this)}`);
  }

  /** The exact integer this value denotes, read as an exponent, or null. */
  protected abstract integralValue(): bigint | null;

  /**
   * The spelling `+` gives a literal, or undefined when the spelling already
   * carries a sign and the value answers itself.
   */
  protected static plusSpelling(spelling: string): string | undefined {
    return spelling.startsWith("+") || spelling.startsWith("-")
      ? undefined
      : `+${spelling}`;
  }
  /**
   * The spelling `-` gives a literal: a leading `-` is dropped, and any other
   * spelling has its sign replaced by `-`.
   */
  protected static minusSpelling(spelling: string): string {
    const unsigned = spelling.replace(/^[+-]/, "");
    return spelling.startsWith("-") ? unsigned : `-${unsigned}`;
  }
  /**
   * `value`, or `$!.integer-range <spelling> <max>` when a bound is given and
   * `value` exceeds it.
   */
  protected static rangeChecked(
    value: bigint,
    spelling: string,
    max?: bigint,
  ): bigint | Frame {
    return max != null && value > max
      ? Frame.error(`$!.integer-range ${spelling} ${max}`)
      : value;
  }
  /** The exact quotient of an exact ratio, or null when it is not whole. */
  protected static wholeQuotient(
    numerator: bigint,
    denominator: bigint,
  ): bigint | null {
    return numerator % denominator === 0n ? numerator / denominator : null;
  }
  /** The remainder of `dividend / divisor`, taking the divisor's sign. */
  protected static flooredRemainder(dividend: bigint, divisor: bigint): bigint {
    const remainder = dividend % divisor;
    return remainder !== 0n && (remainder < 0n) !== (divisor < 0n)
      ? remainder + divisor
      : remainder;
  }
  // Abstract by the rule above: a sign is an answer each class spells itself.
  protected abstract unaryPlus(): Frame;
  protected abstract unaryMinus(): Frame;

  /** `+` on two values of this rung. The base refuses it. */
  protected addSame(right: FrameNumeric): Frame {
    return this.operationError("+", right);
  }

  /** `-` on two values of this rung. The base refuses it. */
  protected subtractSame(right: FrameNumeric): Frame {
    return this.operationError("-", right);
  }

  /** `*` on two values of this rung. The base refuses it. */
  protected multiplySame(right: FrameNumeric): Frame {
    return this.operationError("*", right);
  }

  /**
   * `/` on two values of this rung. `divide` targets only the rational and
   * number rungs, so any other ranked rung answers `$!.numeric-internal`; an
   * unranked value refuses `/` as a domain error.
   */
  protected divideSame(right: FrameNumeric): Frame {
    return this.rank === null
      ? this.operationError("/", right)
      : Frame.error(`$!.numeric-internal / ${subjectOf(this)}`);
  }

  /** `%%` on two values of this rung. The base refuses it. */
  protected moduloSame(right: FrameNumeric): Frame {
    return this.operationError("%%", right);
  }

  /**
   * `**` on two values of this rung. `power` sends only a non-integral
   * exponent here, on the number rung. Any other ranked rung raises to an
   * integral exponent through `powerIntegral` and answers
   * `$!.numeric-internal` otherwise; an unranked value refuses `**` as a
   * domain error.
   */
  protected powerSame(right: FrameNumeric): Frame {
    if (this.rank === null) return this.operationError("**", right);
    const exponent = right.integralValue();
    return exponent == null
      ? Frame.error(`$!.numeric-internal ** ${subjectOf(this)}`)
      : this.powerIntegral(exponent);
  }

  /** `**` to an exact integer exponent. The base refuses it. */
  protected powerIntegral(exponent: bigint): Frame {
    return Frame.error(
      `$!.numeric-domain ** ${subjectOf(this)} ${exponent}`,
    );
  }

  /**
   * How this value orders against another of its rung, or null when the two
   * do not order. `equals` reads null as unequal, so it is an answer.
   */
  protected abstract compareSame(right: FrameNumeric): Comparison;

  protected operationError(
    operator: ArithmeticOperator | OrderingOperator,
    right: FrameNumeric,
  ): Frame {
    return Frame.error(
      `$!.numeric-domain ${operator} ${subjectOf(this)} ${subjectOf(right)}`,
    );
  }

  protected repetitionError(): Frame {
    return Frame.error(`$!.repetition-domain ${subjectOf(this)}`);
  }

  /**
   * Repetition, `n x`. The value decides whether a number is a count, and not
   * its rung, so `2.0 “ab”` repeats as `2 “ab”` does (spec a32/01, 2.1). A
   * number that is not whole repeats nothing, and a negative one is no count.
   */
  protected repeat(argument: Frame, parameter: Frame): Frame {
    const whole = this.integralValue();
    if (whole === null) return this.repetitionError();
    if (whole < 0n) {
      return Frame.error(`$!.repetition-count ${subjectOf(this)}`);
    }
    // What repeats says how. An aggregate, a text and Bits concatenate and
    // do not apply themselves (v0.22.0, #663), so each bounds what it
    // answers, and zero of each is its own empty self (spec a32/01, 2.3).
    const value = argument.referent();
    const own = value.repetitionFor(whole);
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
    if (exceedsBudget(whole)) return overBudget(whole);

    // The operand arrives unwrapped, and applying to nil answers it as it is.
    // Read it as a name would, so a later step that writes, such as a declared
    // `apply_`, updates a copy rather than the operand itself (#419).
    const operand = argument.readOnly();
    const count = Number(whole);
    let result = Frame.nil;
    for (let index = 0; index < count; index += 1) {
      const next = result.apply(operand, parameter);
      result = next === operand.referent() ? operand : next;
    }
    return result;
  }

  /**
   * The count this number is: its value when that is whole and not negative,
   * whatever its rung (spec a32/01, 2.1).
   */
  public override countValue(): bigint | undefined {
    const whole = this.integralValue();
    return whole !== null && whole >= 0n ? whole : undefined;
  }

  /**
   * A right operand's chance to define an operation its left cannot.
   *
   * A value outside the promotion ladder carries rules the ladder does not know:
   * a duration times a number is a duration, whichever side the number was
   * written on. Answering `undefined` — which every ranked type does — leaves the
   * domain error exactly as it was, so this adds a case rather than changing one.
   */
  protected combineFrom(
    _operator: "+" | "-" | "*" | "/",
    _left: FrameNumeric,
  ): Frame | undefined {
    return undefined;
  }

  /**
   * A numeric `up` link is the receiver a property lookup climbed from, not a
   * lexical scope, so it must not answer a later segment. Without this, an
   * unhandled key on a dotted numeric value would re-enter its own receiver:
   * `9.8.m.s` would build `9.8.s` instead of reporting a missing name.
   * Globals stay reachable, because the lookup driver consults them after the
   * links rather than through them.
   */
  protected override lookup_links(): Frame[] {
    return super.lookup_links().filter(
      (link) => !(link instanceof FrameNumeric),
    );
  }

  private promoteTo(target: NumericRank): FrameNumeric {
    if (this.rank == null || this.rank >= target) return this;

    const promoted = this.promoteOne();
    if (promoted.rank == null || promoted.rank <= this.rank) return this;
    return promoted.promoteTo(target);
  }

  private join(
    right: FrameNumeric,
    operator: "+" | "-" | "*",
    operation: (left: FrameNumeric, joinedRight: FrameNumeric) => Frame,
  ): Frame {
    if (this.rank == null || right.rank == null) {
      return this.reflect(operator, right) ??
        this.operationError(operator, right);
    }
    const target = Math.max(this.rank, right.rank) as NumericRank;
    return operation(this.promoteTo(target), right.promoteTo(target));
  }

  /** Offers an unranked right operand the operation, once, before refusing. */
  private reflect(
    operator: "+" | "-" | "*" | "/",
    right: FrameNumeric,
  ): Frame | undefined {
    return this.rank != null && right.rank == null
      ? right.combineFrom(operator, this)
      : undefined;
  }

  private order(
    right: FrameNumeric,
    operator: OrderingOperator,
    predicate: (comparison: Exclude<Comparison, null>) => boolean,
  ): Frame {
    if (this.rank == null || right.rank == null) {
      return this.operationError(operator, right);
    }
    const target = Math.max(this.rank, right.rank) as NumericRank;
    const comparison = this.promoteTo(target).compareSame(
      right.promoteTo(target),
    );
    return comparison != null && predicate(comparison) ? Frame.all : Frame.nil;
  }
}
