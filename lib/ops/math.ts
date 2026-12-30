// Direct, not ../frames.ts, whose ../ops.ts needs this module loaded first.
import { Frame } from "../frames/frame.ts";
import { FrameBits } from "../frames/frame-bits.ts";
import { FrameNumeric } from "../frames/frame-numeric.ts";
import { FrameArray } from "../frames/frame-array.ts";
import { FrameCount } from "../frames/frame-count.ts";
import { FrameGroup } from "../frames/frame-group.ts";
import { FrameString } from "../frames/frame-string.ts";
import { hasCharacterContent } from "../frames/frame-text.ts";
import { FrameSymbol } from "../frames/frame-symbol.ts";
import { exceedsBudget, overBudget } from "../frames/size-budget.ts";
import { FlopElements } from "./pairings.ts";
import { jointProduct } from "../frames/joint-interaction.ts";
import { tryDenumState } from "../frames/fourth-hash.ts";
import { subjectOf } from "../frames/error-subject.ts";

type NumericOperation = (left: FrameNumeric, right: FrameNumeric) => Frame;

/** The operators whose non-numeric operands are a numeric-domain error. */
type DomainOperator = "%%" | "**" | "<" | "<=" | ">" | ">=";

/**
 * The refusal for a pair that is not two numbers, in the vocabulary
 * `FrameNumeric.operationError` uses for a pair of numbers that do not
 * combine: `2 %% “a”` is `$!.numeric-domain %% 2 “a”`.
 */
const domainError = (
  operator: DomainOperator,
  source: Frame,
  block: Frame,
): Frame =>
  Frame.error(
    `$!.numeric-domain ${operator} ${subjectOf(source)} ${subjectOf(block)}`,
  );

/**
 * Arithmetic answers an operand that is already an error, left first, so a
 * failed read such as `$!.name-missing` reaches whatever uses the result. As
 * nil it vanished: a write of nil leaves a field unchanged, so a misread load
 * looked like an update that never landed (011.20). Ordering uses the same
 * rule: diagnostic failures now short-circuit before `?` (#467).
 *
 * A pair of referents that is not two numbers answers `refuse` on them. It
 * answered nil until #361, which for ordering read the same as false.
 */
const arithmetic = (
  source: Frame,
  block: Frame,
  operation: NumericOperation,
  refuse: (source: Frame, block: Frame) => Frame,
): Frame => {
  const refused = failure(source) ?? failure(block);
  if (refused) return refused;
  const left = source.referent();
  const right = block.referent();
  // kind test: two numbers take numeric arithmetic.
  return left instanceof FrameNumeric && right instanceof FrameNumeric
    ? operation(left, right)
    : refuse(left, right);
};

/** Arithmetic whose only meaning is numeric: `%%` and `**`. */
const numericOnly = (
  operator: DomainOperator,
  operation: NumericOperation,
) =>
(source: Frame, block: Frame): Frame =>
  arithmetic(
    source,
    block,
    operation,
    (left, right) => domainError(operator, left, right),
  );

/** An operand that is an error value (`Frame.isError`), unwrapped. */
const failure = (operand: Frame): Frame | undefined => {
  const value = operand.referent();
  return value.isError() ? value : undefined;
};

/**
 * Arithmetic with a structural meaning beside the numeric one: an error
 * operand first, left before right, then the numeric pair of the referents,
 * and otherwise `fallback` on the operands as written.
 */
const arithmeticOr = (
  source: Frame,
  block: Frame,
  operation: NumericOperation,
  fallback: (source: Frame, block: Frame) => Frame,
): Frame => arithmetic(source, block, operation, () => fallback(source, block));

/** The operand as an element key, when it is one. */
const keyOf = (operand: Frame): FrameSymbol | undefined => {
  const value = operand.referent();
  // kind test: an element key is a symbol with a position (a21/07).
  return value instanceof FrameSymbol && value.elementPosition() !== undefined
    ? value
    : undefined;
};

/** The position an operand addresses when it is an element key. */
const positionOf = (operand: Frame): bigint | undefined =>
  keyOf(operand)?.elementPosition();

/**
 * A whole, nonnegative offset, or undefined for any other operand. A key
 * moves only by a count (a21/22), and the value decides which numbers are
 * one (spec a32/01, 2.1).
 */
const offsetOf = (operand: Frame): bigint | undefined =>
  operand.referent().countValue();

/**
 * Key arithmetic (spec a21): an element key plus a Count is the key that many
 * places on, so `.0 + n` promotes a number to the key of position n. Anything
 * but a Count is `$!.key-offset`.
 */
const keyPlus = (source: Frame, block: Frame): Frame | undefined => {
  const position = positionOf(source);
  if (position === undefined) return undefined;
  const offset = offsetOf(block);
  return offset === undefined
    ? keyOffsetRefusal(position, "+", block)
    : keyOf(source)!.keyAt(position + offset);
};

/**
 * A key moves only by a Count (spec a21/22). Another key, a negative Integer,
 * text or anything else is no offset, and is refused by name instead of
 * falling through to the Flop a non-numeric `+` or `-` means elsewhere. A
 * failed operand is answered as it is.
 */
const keyOffsetRefusal = (
  position: bigint,
  operator: string,
  block: Frame,
): Frame =>
  block.referent().is.error === true
    ? block
    : Frame.error(`$!.key-offset .${position} ${operator}`);

/**
 * A key minus a key is the distance between them as a number, and a key minus
 * a Count is the key that many places back.
 */
const keyMinus = (source: Frame, block: Frame): Frame | undefined => {
  const position = positionOf(source);
  if (position === undefined) return undefined;
  const other = positionOf(block);
  if (other !== undefined) {
    return new FrameCount(position).subtract(new FrameCount(other));
  }
  const offset = offsetOf(block);
  if (offset === undefined) return keyOffsetRefusal(position, "-", block);
  return offset > position
    ? Frame.error(`$!.bounds-exceeded .${position} - ${offset}`)
    : keyOf(source)!.keyAt(position - offset);
};

/** Exact numeric arithmetic survives for the core scalar ladder. */
export const Add = (source: Frame, block: Frame): Frame =>
  keyPlus(source, block) ??
    arithmeticOr(
      source,
      block,
      (left, right) => left.add(right),
      // Only a classed array can be a ranked Denum; recognizing one builds a
      // candidate Denum, so plain operands skip it.
      (a, b) => {
        const right = b.referent();
        // kind test: only a classed array can be a ranked Denum.
        const state = right instanceof FrameArray &&
            right.hasDeclaredParent()
          ? tryDenumState(right)
          : undefined;
        return state && "rank" in state
          ? Frame.error("$!.denum-rank-domain")
          : FlopElements(a, b);
      },
    );

/** Whether a value is an answer: `<>`, or a no, which is `()` or `[]`. */
const isAnswer = (value: Frame): boolean =>
  value === Frame.all || value.denies();

/**
 * The difference between two sides, which is a bit: `0b0` when they are the
 * same and `0b1` when they differ (spec a31/08). The sides are two single bits
 * or two answers. Any other pair has no such difference.
 */
const sideDifference = (left: Frame, right: Frame): Frame | undefined => {
  // kind test: a side is a single bit or an answer (a31/08 §1).
  const bits = left instanceof FrameBits && right instanceof FrameBits;
  const sides = bits
    ? left.isSingle() && right.isSingle()
    : isAnswer(left) && isAnswer(right);
  if (!sides) return undefined;
  // Two answers are the same when both are yes or both are a no (a35/04).
  const same = bits ? left.isEqualTo(right) : left.denies() === right.denies();
  return FrameBits.fromLiteral(same ? "0b0" : "0b1");
};

/**
 * Two numbers subtract, and two sides answer the bit that is their difference.
 * Any other pair without a declared operator is refused.
 */
export const Subtract = (source: Frame, block: Frame): Frame =>
  keyMinus(source, block) ?? arithmetic(
    source,
    block,
    (left, right) => left.subtract(right),
    (left, right) =>
      sideDifference(left, right) ?? Frame.error("$!.flop-domain -"),
  );

/**
 * Occurrence product (Shtuka 002.11): retain the ordered joint relation
 * of each immediate Cart encounter.
 */
export const OccurrenceMultiply = (source: Frame, block: Frame): Frame => {
  const left = source.referent();
  const right = block.referent();
  const refused = left.observationError() ?? right.observationError();
  if (refused) return refused;
  if (
    // kind test: the occurrence product is defined on plain arrays.
    !(left instanceof FrameArray) || !(right instanceof FrameArray) ||
    left.hasDeclaredParent() || right.hasDeclaredParent()
  ) {
    return Frame.error("$!.occurrence-product-domain");
  }
  const xs = left.elements();
  const ys = right.elements();
  if (exceedsBudget(BigInt(xs.length) * BigInt(ys.length))) {
    return overBudget("*");
  }
  return jointProduct(left, right);
};

/** Numeric pairs stay numeric; ordinary arrays construct joint encounters. */
export const Multiply = (source: Frame, block: Frame): Frame =>
  arithmeticOr(
    source,
    block,
    (left, right) => left.multiply(right),
    OccurrenceMultiply,
  );

/**
 * `/`, also spelled `./`. A numeric pair keeps the exact numeric ladder. An
 * ordered aggregate, an array or a group, divided by a positive Count n is
 * dealt into n channels (007.27): the element at index i goes to channel
 * i mod n, so `[A, B, C, D, E, F, G] / 3` is the n-channel `RotorRouter`
 * whose channels are `[[A, D, G], [B, E], [C, F]]`. Any other pair that is
 * not two numbers is `$!.division-domain /`, as a list's bad divisor is (#361).
 */
export const Divide = (source: Frame, block: Frame): Frame => {
  const left = source.referent();
  // kind test: dealing is a list operation (007.27, a28/10 §4).
  if (left instanceof FrameArray || left instanceof FrameGroup) {
    return failure(left) ?? failure(block) ?? deal(left, block);
  }
  return arithmetic(
    source,
    block,
    (left, right) => left.divide(right),
    () => Frame.error("$!.division-domain /"),
  );
};

/**
 * Literal division of an ordered aggregate into `n` channels (007.26, 007.27).
 *
 * Each immediate element is dealt whole, in order, round-robin from channel 0:
 * the same Frame, never copied, evaluated, measured or flattened, so identity,
 * nesting and duplicates are kept and every element lands in exactly one
 * channel. Properties are not elements, so they are not dealt. The channels
 * are exactly n fresh arrays, empty channels included; for n greater than the
 * element count the last channels are empty.
 *
 * The answer is a `RotorRouter` holding those channels, not a bare list of
 * lists (007.27c). A list whose children happen to be lists is a plain list,
 * and dividing it deals those children whole; a router keeps its channels as
 * channels, so dividing it again reads them breadth-first and re-deals the
 * same Frames, which makes `(X ./ n) ./ m` equal `X ./ m`.
 *
 * The divisor is the channel Count itself, never a Size read from it: it must
 * be a Count, and zero is `$!.division-by-zero /` as it is for numbers. Any
 * other divisor, a negative or fractional number, text, an aggregate or a
 * Denum, is `$!.division-domain /`. The answer allocates one array per
 * channel, so a divisor that is both above the one budget of 1,000,000
 * elements and above the element count is `$!.size-budget /`, checked before
 * anything is allocated. Up to
 * the element count is always allowed, so the answer stays proportional to
 * its input: a router's breadth-first readout divides by its longest
 * channel's length, which never exceeds the Frames it holds (PR #482 review).
 */
/**
 * Builds the value a list division answers from its n channel arrays: a
 * `RotorRouter` of the HC class in `hc/rotor-router.hc`, which keeps the
 * channels as channels (007.27c). This package cannot run HC, so the evaluator
 * installs it (`lib/execute/router-prologue.ts`).
 */
export type DivisionCarrier = (channels: FrameArray) => Frame;

let carrier: DivisionCarrier | undefined;

/**
 * Installs what list division answers its channels with.
 *
 * @param construct The constructor, called once per division.
 */
export function installDivisionCarrier(construct: DivisionCarrier): void {
  carrier = construct;
}

const deal = (source: FrameArray | FrameGroup, block: Frame): Frame => {
  // The divisor is a count of channels, and its value decides whether it is
  // one (spec a32/01, 2.1).
  const divisor = block.referent().countValue();
  if (divisor === undefined) return Frame.error("$!.division-domain /");
  if (divisor === 0n) return Frame.error("$!.division-by-zero /");
  const elements = source.elements();
  if (exceedsBudget(divisor) && divisor > BigInt(elements.length)) {
    return overBudget("/");
  }
  const n = Number(divisor);
  const channels: Frame[][] = Array.from({ length: n }, () => []);
  elements.forEach((element, index) => {
    channels[index % n].push(element);
  });
  if (!carrier) return Frame.error("$!.router-unavailable /");
  return carrier(
    new FrameArray(channels.map((channel) => new FrameArray(channel))),
  );
};

export const Modulo = numericOnly(
  "%%",
  (left, right) => left.modulo(right),
);

export const Power = numericOnly("**", (left, right) => left.power(right));

export const Equals = (source: Frame, block: Frame): Frame => {
  return failure(source) ?? failure(block) ?? source.equals(block);
};

/** `==`: the same value and the same type at every node. */
export const TypeEquals = (source: Frame, block: Frame): Frame => {
  return failure(source) ?? failure(block) ?? source.typeEquals(block);
};

/** `===`: the same frame. Atoms, which own no identity, fall back to `==`. */
export const Identical = (source: Frame, block: Frame): Frame => {
  return failure(source) ?? failure(block) ?? source.identical(block);
};

/**
 * How two texts order: by Unicode code point, element by element, with a
 * proper prefix first (#568). JavaScript's `<` compares UTF-16 code units,
 * which puts a character outside the Basic Multilingual Plane, stored as a
 * surrogate pair, before U+E000–U+FFFF; iterating a string yields code points.
 * Locale-aware collation is out of scope.
 */
const compareCodePoints = (left: string, right: string): -1 | 0 | 1 => {
  const rightPoints = right[Symbol.iterator]();
  for (const character of left) {
    const next = rightPoints.next();
    if (next.done) return 1;
    const difference = character.codePointAt(0)! - next.value.codePointAt(0)!;
    if (difference !== 0) return difference < 0 ? -1 : 1;
  }
  return rightPoints.next().done ? 0 : -1;
};

/**
 * The ordering operators, `.<` and its kin. Two numbers order on the numeric
 * ladder, two strings by code point (#568), two element keys by position
 * (spec a21) and two Bits place by place (spec a32/01, 4.1); each answers
 * `<>` when the comparison holds and nil when it does not. Any other pair is
 * a numeric-domain error (#361), since nil here would read as false.
 */
/**
 * The characters a value orders by, when it compares as text: a text, or a
 * text's character, which compares as text does (spec a28/10c §1).
 */
const orderedText = (frame: Frame): string | undefined =>
  // kind test: two texts order by code point.
  frame.valueType() === FrameString && hasCharacterContent(frame)
    ? frame.characterContent()
    : undefined;

const ordering = (
  operator: DomainOperator,
  operation: NumericOperation,
  holds: (comparison: -1 | 0 | 1) => boolean,
) =>
(source: Frame, block: Frame): Frame =>
  arithmetic(source, block, operation, (left, right) => {
    const leftText = orderedText(left);
    const rightText = orderedText(right);
    if (leftText !== undefined && rightText !== undefined) {
      return holds(compareCodePoints(leftText, rightText))
        ? Frame.all
        : Frame.nil;
    }
    const leftAt = positionOf(left);
    const rightAt = positionOf(right);
    if (leftAt !== undefined && rightAt !== undefined) {
      const comparison = leftAt < rightAt ? -1 : leftAt > rightAt ? 1 : 0;
      return holds(comparison) ? Frame.all : Frame.nil;
    }
    const order = left.orderAgainst(right);
    if (order !== undefined) return holds(order) ? Frame.all : Frame.nil;
    return domainError(operator, left, right);
  });

export const GreaterThan = ordering(
  ">",
  (left, right) => left.greaterThan(right),
  (comparison) => comparison > 0,
);

export const GreaterThanOrEqual = ordering(
  ">=",
  (left, right) => left.greaterThanOrEqual(right),
  (comparison) => comparison >= 0,
);

export const LessThan = ordering(
  "<",
  (left, right) => left.lessThan(right),
  (comparison) => comparison < 0,
);

export const LessThanOrEqual = ordering(
  "<=",
  (left, right) => left.lessThanOrEqual(right),
  (comparison) => comparison <= 0,
);
