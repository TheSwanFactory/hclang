import { FrameInt } from "./frame-int.ts";
import { FrameCount } from "./frame-count.ts";
import { Frame } from "./frame.ts";
import { FrameAtom } from "./frame-atom.ts";
import { type Context, NilContext } from "./context.ts";
import { completeAtEnd, includeOrReserve } from "./atom-syntax.ts";
import {
  type AtomSyntax,
  ScanDisposition,
  type ScanResult,
  type SigilStart,
} from "../scan.ts";

/**
 * The width in bits of one piece. Each has a spelling: `0b`, `0o`, `0x` and
 * `\n\…`. The set is closed under greatest common divisor, so every join has
 * one too.
 */
export type Grain = 1 | 3 | 4 | 8;

/** What a bitwise operator does to two unsigned numbers of the same width. */
export type BitOperation = (left: bigint, right: bigint) => bigint;

/** The grain a base sigil spells, and the digits that spell its pieces. */
const DIGIT_GRAINS: Readonly<Record<string, { grain: Grain; digit: RegExp }>> =
  {
    b: { grain: 1, digit: /[01]/ },
    o: { grain: 3, digit: /[0-7]/ },
    x: { grain: 4, digit: /[0-9a-fA-F]/ },
  };

/** The prefix a value of each digit grain prints with. */
const DIGIT_PREFIX: Readonly<Record<Exclude<Grain, 8>, string>> = {
  1: "0b",
  3: "0o",
  4: "0x",
};

/** What `valueType()` answers: the class together with a grain (a29/02 §3). */
const GRAIN_TYPES: Readonly<Record<Grain, object>> = {
  1: Object.freeze({ grain: 1 }),
  3: Object.freeze({ grain: 3 }),
  4: Object.freeze({ grain: 4 }),
  8: Object.freeze({ grain: 8 }),
};

const commonGrain = (left: number, right: number): Grain =>
  right === 0 ? left as Grain : commonGrain(right, left % right);

/** `value` in `width` bits, written in digits of `digitBits` bits each. */
const digitsOf = (value: bigint, width: number, digitBits: number): string =>
  width === 0
    ? ""
    : value.toString(2 ** digitBits).padStart(width / digitBits, "0");

/**
 * Binary data: bits indexed by grain (spec a29).
 *
 * It acts as an array of its pieces, each one grain wide and of the same grain,
 * so `0x5f` hands out `0x5` and `0xf`. The bits and their width are the value,
 * which `=` compares; the grain is part of the type, which `==` compares too.
 * It is immutable: a join answers a new value.
 */
export class FrameBits extends FrameAtom {
  public static readonly BITS_START = "0";
  public static readonly BYTES_DELIMITER = "\\";
  public static readonly SIGIL_STARTS = [
    { key: FrameBits.BITS_START, mode: "atom" },
  ] as const satisfies readonly SigilStart[];

  /**
   * Base sigils reserved for grains no constructor builds yet: `0t` (base 32)
   * and `0s` (base 64). They are lexical errors, where they used to lex and
   * then crash the interpreter on `BigInt`.
   */
  public static readonly UNBUILT_PREFIXES: readonly string[] = ["t", "s"];

  /** The digit spellings; `FrameBytePayload.SYNTAX` reads the byte spelling. */
  public static readonly SYNTAX: AtomSyntax = {
    NAME: "FrameBits",
    SIGIL_STARTS: FrameBits.SIGIL_STARTS,
    recognize: (symbol: Frame, source = ""): ScanResult => {
      const char = symbol.toString();
      // The leading zero is part of the lexeme, so it is also the character an
      // adjacent anchor would abut when the body is still empty.
      const lexeme = `${FrameBits.BITS_START}${source}`;
      // The leading zero admits a base sigil or a decimal digit.
      if (source === "") {
        if (FrameBits.UNBUILT_PREFIXES.includes(char)) {
          return {
            disposition: ScanDisposition.Error,
            message: `blob base not implemented: ${lexeme}${char}`,
          };
        }
        return includeOrReserve(
          char,
          char in DIGIT_GRAINS || /\d/.test(char),
          lexeme,
        );
      }

      const digit = DIGIT_GRAINS[source[0]]?.digit ?? /\d/;
      if (!digit.test(char) && FrameBits.lacksDigits(source)) {
        return FrameBits.digitMissing(lexeme);
      }
      return includeOrReserve(char, digit.test(char), lexeme);
    },
    finish: (source = ""): ScanResult =>
      FrameBits.lacksDigits(source)
        ? FrameBits.digitMissing(`${FrameBits.BITS_START}${source}`)
        : completeAtEnd(),
    fromSource: (source: string): Frame => {
      const lexeme = `${FrameBits.BITS_START}${source}`;
      return /^\d+$/.test(lexeme)
        ? FrameCount.for(lexeme)
        : FrameBits.fromLiteral(lexeme);
    },
  };

  /** Whether the lexeme so far is a base sigil with no digit after it. */
  private static lacksDigits(source: string): boolean {
    return source in DIGIT_GRAINS;
  }

  /** The lexical error for a base sigil with no digit, such as `0x`. */
  private static digitMissing(lexeme: string): ScanResult {
    return {
      disposition: ScanDisposition.Error,
      message: `blob literal needs a digit: ${lexeme}`,
    };
  }

  /** The value a digit literal such as `0x5f` spells, leading zeros kept. */
  public static fromLiteral(lexeme: string): FrameBits {
    const { grain } = DIGIT_GRAINS[lexeme[1]];
    return new FrameBits(BigInt(lexeme), (lexeme.length - 2) * grain, grain);
  }

  /** The value of grain eight that holds `bytes`, each from 0 to 255. */
  public static fromBytes(bytes: Iterable<number>): FrameBits {
    const digits = Array.from(
      bytes,
      (byte) => byte.toString(16).padStart(2, "0"),
    ).join("");
    return new FrameBits(BigInt(`0x${digits || "0"}`), digits.length * 4, 8);
  }

  /**
   * @param value The bits, read as one unsigned number.
   * @param width How many bits there are, a multiple of `grain`.
   * @param grain The width of one piece.
   */
  constructor(
    protected readonly value: bigint,
    protected readonly width: number,
    public readonly grain: Grain,
    meta: Context = NilContext,
  ) {
    super(meta);
    if (width % grain !== 0) {
      throw new RangeError(`Invalid width for grain ${grain}: ${width}`);
    }
  }

  /** No bit set is nothing, as zero is: `0b0 ?:` is `()` (spec a31/07). */
  public override asContrast(): Frame {
    return this.value === 0n ? Frame.nil : Frame.all;
  }

  /** Joins bits; an integer 0 or 1 is appended as one bit (a29/03 q4). */
  public override apply(argument: Frame, parameter: Frame): Frame {
    if (
      argument instanceof FrameInt &&
      (argument.data === 0n || argument.data === 1n)
    ) {
      return this.join(new FrameBits(argument.data, 1, 1));
    }
    return super.apply(argument, parameter);
  }

  public override called_by(context: Frame, parameter: Frame): Frame {
    if ("operator" in context && context.operator === "-") {
      return this.complement();
    }
    return context instanceof FrameBits
      ? context.join(this)
      : super.called_by(context, parameter);
  }

  /**
   * These bits followed by `right`'s, at the greatest common divisor of the two
   * grains, which divides the total width and depends on the types alone
   * (a29/04).
   */
  private join(right: FrameBits): FrameBits {
    return new FrameBits(
      (this.value << BigInt(right.width)) | right.value,
      this.width + right.width,
      commonGrain(this.grain, right.grain),
    );
  }

  /**
   * These bits and `right`'s, combined position by position (spec a30).
   *
   * The widths must match, and the answer has the greatest common divisor of
   * the two grains, as a join has. A value one bit wide applies to every bit of
   * a value of another width and leaves its grain alone, so `0x5 +^ 0b1` is
   * the nibble `0xa`.
   */
  public combine(right: FrameBits, operation: BitOperation): Frame {
    if (this.width === right.width) {
      return new FrameBits(
        operation(this.value, right.value),
        this.width,
        commonGrain(this.grain, right.grain),
      );
    }
    if (right.width === 1) {
      return this.combine(right.repeatedAs(this), operation);
    }
    if (this.width === 1) {
      return this.repeatedAs(right).combine(right, operation);
    }
    return Frame.error(`$!.bit-width ${this.width} ${right.width}`);
  }

  /**
   * Every bit exchanged, width and grain kept: what `-` answers in front of
   * Bits, and what `+^ 0b1` answers after them (spec a31/03). The empty Bits
   * is its own complement.
   */
  public complement(): FrameBits {
    const ones = (1n << BigInt(this.width)) - 1n;
    return new FrameBits(this.value ^ ones, this.width, this.grain);
  }

  /** Whether this is one bit, and so one side of a Contrast. */
  public isSingle(): boolean {
    return this.width === 1;
  }

  /** This single bit repeated to `other`'s width, at `other`'s grain. */
  private repeatedAs(other: FrameBits): FrameBits {
    const ones = (1n << BigInt(other.width)) - 1n;
    return new FrameBits(this.value * ones, other.width, other.grain);
  }

  /** `=` compares the bits and their width, never the print (a29/02 §3). */
  public override equals(other: Frame): Frame {
    const right = other.referent();
    return right instanceof FrameBits && right.width === this.width &&
        right.value === this.value
      ? Frame.all
      : Frame.nil;
  }

  /** The grain is part of the type, so `==` also requires the same grain. */
  public override valueType(): unknown {
    return GRAIN_TYPES[this.grain];
  }

  /** `.#` counts pieces. */
  public override sizeFor(key: string): Frame {
    if (key === Frame.kCOUNT) {
      return this.observationError() ??
        Frame.count(BigInt(this.width / this.grain));
    }
    return super.sizeFor(key);
  }

  /** `.##` is the width in bits; empty content is still a unit terminal. */
  public override nativeSize(): bigint {
    return BigInt(Math.max(1, this.width));
  }

  /** The pieces in order, first piece first; a single piece is itself. */
  public override elements(): Frame[] {
    if (this.width === this.grain) return [this];
    // A byte has no digit of its own, so it is read as two hexadecimal ones.
    const digitBits = this.grain === 8 ? 4 : this.grain;
    const perPiece = this.grain / digitBits;
    const digits = digitsOf(this.value, this.width, digitBits);
    return Array.from({ length: digits.length / perPiece }, (_, index) => {
      const at = index * perPiece;
      const piece = parseInt(digits.slice(at, at + perPiece), 2 ** digitBits);
      return new FrameBits(BigInt(piece), this.grain, this.grain);
    });
  }

  /** The unsigned numeric value, independent of width and grain. */
  public unsignedValue(): bigint {
    return this.value;
  }

  /** The exact width in bits, leading zeros included. */
  public bitLength(): number {
    return this.width;
  }

  /** How many bytes `bytes()` answers. */
  public byteLength(): number {
    return Math.ceil(this.width / 8);
  }

  /**
   * The bits as bytes, most significant first, padded with zero bits at the end
   * to a whole byte (a20/20d decision 13): `0x00ff` is `00 ff`, `0xabc` is
   * `ab c0`, `0b1` is `80`.
   */
  public bytes(): Uint8Array {
    const width = this.byteLength() * 8;
    const digits = digitsOf(
      this.value << BigInt(width - this.width),
      width,
      4,
    );
    return Uint8Array.from(
      { length: this.byteLength() },
      (_, index) => parseInt(digits.slice(index * 2, index * 2 + 2), 16),
    );
  }

  /** An exact-width slice at grain one. */
  public sliceBits(offset: number, width: number): FrameBits {
    if (
      !Number.isInteger(offset) || !Number.isInteger(width) || offset < 0 ||
      width <= 0 || offset + width > this.width
    ) {
      throw new RangeError(`Invalid bit slice: ${offset}..${offset + width}`);
    }
    const remaining = this.width - offset - width;
    const mask = (1n << BigInt(width)) - 1n;
    return new FrameBits((this.value >> BigInt(remaining)) & mask, width, 1);
  }

  public override string_prefix(): string {
    if (this.grain !== 8) return DIGIT_PREFIX[this.grain];
    const mark = FrameBits.BYTES_DELIMITER;
    return `${mark}${this.byteLength()}${mark}`;
  }

  protected override toData(): string {
    if (this.grain !== 8) return digitsOf(this.value, this.width, this.grain);
    let text = "";
    this.bytes().forEach((byte) => text += String.fromCharCode(byte));
    return text;
  }
}
