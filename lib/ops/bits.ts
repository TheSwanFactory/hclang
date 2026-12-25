import { Frame } from "../frames/frame.ts";
import { type BitOperation, FrameBits } from "../frames/frame-bits.ts";
import type { ICurryFunction } from "./frame-curry.ts";
import { subjectOf } from "../frames/error-subject.ts";

/**
 * A bitwise operator (spec a30). An operand that is already an error is the
 * answer, left first, as for arithmetic. Any other operand that is not bits is
 * refused by name, a Count included, since a Count has no width.
 */
const bitwise =
  (operator: string, operation: BitOperation): ICurryFunction =>
  (source: Frame, block: Frame): Frame => {
    const left = source.referent();
    const right = block.referent();
    if (left.isError()) return left;
    if (right.isError()) return right;
    // kind test: only bits have a width to combine at (a30/02 §4).
    return left instanceof FrameBits && right instanceof FrameBits
      ? left.combine(right, operation)
      : Frame.error(
        `$!.bit-domain ${operator} ${subjectOf(left)} ${subjectOf(right)}`,
      );
  };

/** `+&`: a bit is set where both sides set it. */
export const BitAnd = bitwise("+&", (left, right) => left & right);

/** `+|`: a bit is set where either side sets it. */
export const BitOr = bitwise("+|", (left, right) => left | right);

/** `+^`: a bit is set where the two sides differ. */
export const BitXor = bitwise("+^", (left, right) => left ^ right);
