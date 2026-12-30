import { completeAtEnd, includeOrReserve } from "./atom-syntax.ts";
import { type Context, NilContext } from "./context.ts";
import { Frame } from "./frame.ts";
import { FrameInt } from "./frame-int.ts";
import {
  type FrameNumeric,
  NUMERIC_RANK,
  type NumericRank,
} from "./frame-numeric.ts";
import type { AtomSyntax, ScanResult, SigilStart } from "../scan.ts";

/**
 * Exact nonnegative integer, the root of the numeric ladder, and owner of
 * decimal-digit source syntax: every digit literal is a count, `0` and
 * `1234567890` alike.
 *
 * A count is a FrameInt that cannot be negative, so whatever accepts an integer
 * accepts a count, and it prints exactly as the same integer does. It is closed
 * under `+`, `*`, `%%`, and a nonnegative integral `**`, which therefore answer
 * counts. The operations that can leave the domain answer the rung that holds
 * their result whatever its sign: unary minus and `-` answer a FrameInt, and
 * `/` answers a ratio, which collapses to a FrameInt when it is whole.
 */
export class FrameCount extends FrameInt {
  public static readonly SIGIL_STARTS: readonly SigilStart[] = [
    { key: FrameCount.NUMBER_BEGIN.toString(), mode: "atom" },
  ];

  public static readonly SYNTAX: AtomSyntax = {
    NAME: "FrameCount",
    SIGIL_STARTS: FrameCount.SIGIL_STARTS,
    recognize: (symbol: Frame, source = ""): ScanResult => {
      const char = symbol.toString();
      return includeOrReserve(char, FrameCount.NUMBER_CHAR.test(char), source);
    },
    finish: completeAtEnd,
    fromSource: (source: string): Frame => FrameCount.for(source),
  };

  public static override for(source: string): FrameCount {
    return new FrameCount(source);
  }

  public override readonly rank: NumericRank = NUMERIC_RANK.count;

  public constructor(
    source: string | bigint,
    meta: Context = NilContext,
    spelling?: string,
  ) {
    super(source, meta, spelling);
    // Only a written form can carry a sign its value does not, as `-0` does.
    const written = spelling ?? (typeof source === "string" ? source : "");
    if (this.data < 0n || written.startsWith("-")) {
      throw new RangeError(`count must not be negative: ${this.spelling}`);
    }
  }

  /**
   * A Count observes itself as Count. Size is its weight, except that zero
   * is a unit terminal (Shtuka 002.06c). Its raw Denum remains unchanged:
   * `0.###` is `Denum []`, `3.###` is `Denum [3]`.
   * Unknown keys must not inherit the old accidental Count
   * fallback.
   */
  public override sizeFor(key: string): Frame {
    switch (key) {
      case Frame.kCOUNT:
        return this;
      case Frame.kLEAVES:
        return this.data === 0n ? new FrameCount(1n) : this;
      default:
        return super.sizeFor(key);
    }
  }

  /** Nested Size and leaf traversal use the same terminal rule. */
  public override nativeSize(_path: Set<Frame>): bigint | Frame {
    return this.observationError() ?? (this.data === 0n ? 1n : this.data);
  }

  protected override promoteOne(): FrameNumeric {
    return new FrameInt(this.data);
  }

  /** A whole ratio that is not negative is a count. */
  protected override ofRatio(
    numerator: bigint,
    denominator: bigint,
  ): Frame | null {
    const whole = numerator % denominator === 0n
      ? numerator / denominator
      : -1n;
    return whole >= 0n ? new FrameCount(whole) : null;
  }

  protected override sameRung(value: bigint): FrameInt {
    return new FrameCount(value);
  }

  protected override unaryPlus(): Frame {
    // A count never starts with `-`, so the shared rule reads only its `+`.
    const spelling = FrameCount.plusSpelling(this.writtenForm);
    return spelling === undefined
      ? this
      : new FrameCount(this.data, NilContext, spelling);
  }
}

Frame.count = (value: bigint): FrameCount => new FrameCount(value);
