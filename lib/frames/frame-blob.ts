import { FrameInt } from "./frame-int.ts";
import { FrameCount } from "./frame-count.ts";
import type { Frame } from "./frame.ts";
import { FrameAtom } from "./frame-atom.ts";
import { NilContext } from "./context.ts";
import { completeAtEnd, includeOrReserve } from "./atom-syntax.ts";
import {
  type AtomSyntax,
  ScanDisposition,
  type ScanResult,
  type SigilStart,
} from "../scan.ts";

export interface IRegexpMap {
  [key: number]: RegExp;
}

export interface IPrefixMap {
  [key: number]: string;
}

export class FrameBlob extends FrameAtom {
  public static readonly BLOB_START = "0";
  public static readonly SIGIL_STARTS = [
    { key: FrameBlob.BLOB_START, mode: "atom" },
  ] as const satisfies readonly SigilStart[];
  public static readonly BLOB_DIGITS: IRegexpMap = {
    2: /[01]/,
    8: /[0-7]/,
    16: /[0-9a-fA-F]/,
  };

  public static readonly BLOB_PREFIX: IPrefixMap = {
    2: "b", // 1
    8: "o", // 3
    16: "x", // 4
  };

  /**
   * Base sigils reserved for blobs no constructor builds yet: `0t` (base 32)
   * and `0s` (base 64). They are lexical errors, where they used to lex and
   * then crash the interpreter on `BigInt`.
   */
  public static readonly UNBUILT_PREFIXES: readonly string[] = ["t", "s"];

  public static readonly SYNTAX: AtomSyntax = {
    NAME: "FrameBlob",
    SIGIL_STARTS: FrameBlob.SIGIL_STARTS,
    recognize: (symbol: Frame, source = ""): ScanResult => {
      const char = symbol.toString();
      // The leading zero is part of the lexeme, so it is also the character an
      // adjacent anchor would abut when the body is still empty.
      const lexeme = `${FrameBlob.BLOB_START}${source}`;
      // The leading zero admits a base sigil or a decimal digit.
      if (source === "") {
        if (FrameBlob.UNBUILT_PREFIXES.includes(char)) {
          return {
            disposition: ScanDisposition.Error,
            message: `blob base not implemented: ${lexeme}${char}`,
          };
        }
        const prefixes = Object.values(FrameBlob.BLOB_PREFIX);
        return includeOrReserve(
          char,
          prefixes.includes(char) || /\d/.test(char),
          lexeme,
        );
      }

      const base = FrameBlob.find_base(lexeme);
      const digits = base === 10 ? /\d/ : FrameBlob.BLOB_DIGITS[base];
      if (!digits.test(char) && FrameBlob.lacksDigits(source)) {
        return FrameBlob.digitMissing(lexeme);
      }
      return includeOrReserve(char, digits.test(char), lexeme);
    },
    finish: (source = ""): ScanResult =>
      FrameBlob.lacksDigits(source)
        ? FrameBlob.digitMissing(`${FrameBlob.BLOB_START}${source}`)
        : completeAtEnd(),
    fromSource: (source: string): Frame => {
      const lexeme = `${FrameBlob.BLOB_START}${source}`;
      return /^\d+$/.test(lexeme)
        ? FrameCount.for(lexeme)
        : new FrameBlob(lexeme);
    },
  };

  /** Whether the lexeme so far is a base sigil with no digit after it. */
  private static lacksDigits(source: string): boolean {
    return Object.values(FrameBlob.BLOB_PREFIX).includes(source);
  }

  /** The lexical error for a base sigil with no digit, such as `0x`. */
  private static digitMissing(lexeme: string): ScanResult {
    return {
      disposition: ScanDisposition.Error,
      message: `blob literal needs a digit: ${lexeme}`,
    };
  }

  public static fix_source(source: string): string {
    if (source === "") {
      return "0" + FrameBlob.BLOB_PREFIX[16] + "0";
    }
    if (source[0] !== "0") {
      return "0" + source;
    }
    return source;
  }

  public static find_base(source: string): number {
    const prefix = source.substr(1, 1);
    const keys = Object.keys(FrameBlob.BLOB_PREFIX);
    const base = keys.find((k) =>
      FrameBlob.BLOB_PREFIX[parseInt(k, 10)] === prefix
    );
    return parseInt(base || "10", 10);
  }

  public static count_bits(source: string, base: number): bigint {
    const digits = source.substr(2);
    const length = digits.length;
    const entropy = Math.log2(base);
    const bits = length * entropy;
    return BigInt(bits);
  }

  protected data: bigint;
  protected base: number;
  protected n_bits: bigint;

  constructor(source: string) {
    super(NilContext);
    source = FrameBlob.fix_source(source);

    this.data = BigInt(source);
    this.base = FrameBlob.find_base(source);
    this.n_bits = FrameBlob.count_bits(source, this.base);
  }

  /** Applying an integer bit appends it, so folds over bits rebuild blobs. */
  public override apply(argument: Frame, parameter: Frame): Frame {
    if (
      argument instanceof FrameInt &&
      (argument.data === 0n || argument.data === 1n)
    ) {
      return new FrameBlob(
        `0b${
          this.data.toString(2).padStart(this.bitLength(), "0")
        }${argument.data}`,
      );
    }
    return super.apply(argument, parameter);
  }

  public override called_by(context: Frame, parameter: Frame): Frame {
    if (context instanceof FrameBlob) {
      const left_operand = context as FrameBlob;
      const result = left_operand.append(this);
      return result;
    }
    return super.called_by(context, parameter);
  }

  public override string_prefix(): string {
    const sigil = FrameBlob.BLOB_PREFIX[this.base];
    return "0" + sigil;
  }

  public override toString(): string {
    const dataString = this.toData().toString(this.base);
    const pad = this.n_chars() - dataString.length;
    const digits = "0".repeat(pad) + dataString;
    return this.string_prefix() + digits + this.string_suffix();
  }

  public override nativeSize(): bigint {
    return this.n_bits;
  }

  /** Stream Counts 0 and 1, most significant first, preserving leading zeros. */
  public override elements(): Frame[] {
    return Array.from(
      { length: this.bitLength() },
      (_, index) =>
        FrameCount.for(
          ((this.data >> BigInt(this.bitLength() - index - 1)) & 1n).toString(),
        ),
    );
  }

  /** The unsigned numeric value, independent of the blob's rendered width. */
  public unsignedValue(): bigint {
    return this.data;
  }

  /** The exact rendered width of this blob, including leading zero bits. */
  public bitLength(): number {
    return Number(this.n_bits);
  }

  /** Return an exact-width binary slice without changing this blob. */
  public sliceBits(offset: number, width: number): FrameBlob {
    if (
      !Number.isInteger(offset) || !Number.isInteger(width) || offset < 0 ||
      width <= 0 || offset + width > this.bitLength()
    ) {
      throw new RangeError(`Invalid bit slice: ${offset}..${offset + width}`);
    }
    const remaining = this.bitLength() - offset - width;
    const mask = (1n << BigInt(width)) - 1n;
    const value = (this.data >> BigInt(remaining)) & mask;
    const digits = value.toString(2).padStart(width, "0");
    return new FrameBlob(`0b${digits}`);
  }

  protected override toData(): bigint {
    return this.data;
  }

  protected append(right_operand: FrameBlob): FrameBlob {
    const left = BigInt(right_operand.exalt(this));
    this.data = left + right_operand.data;
    this.n_bits = this.n_bits + right_operand.n_bits;
    return this;
  }

  protected exalt(left_operand: FrameBlob): bigint {
    const result = left_operand.shift_left(this.n_bits);
    return result;
  }

  protected shift_left(n_bits: bigint): bigint {
    const bigint_result = this.data << n_bits;
    return bigint_result;
  }

  protected n_chars(): number {
    const entropy = Math.log2(this.base);
    const bits = Number(this.n_bits);
    const chars = bits / entropy;
    return Math.ceil(chars);
  }
}
