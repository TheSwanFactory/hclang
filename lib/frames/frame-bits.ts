import { FrameInt } from "./frame-int.ts";
import { FrameCount } from "./frame-count.ts";
import { Frame } from "./frame.ts";
import { FrameAtom } from "./frame-atom.ts";
import { hasCharacterContent } from "./frame-text.ts";
import { subjectOf } from "./error-subject.ts";
import { exceedsBudget, overBudget } from "./size-budget.ts";
import { type Context, NilContext } from "./context.ts";
import { completeAtEnd, includeOrReserve } from "./atom-syntax.ts";
import {
  type AtomSyntax,
  lexFailure,
  type ScanResult,
  type SigilStart,
} from "../scan.ts";

/**
 * The width in bits of one piece. Each has a spelling: `0b`, `0c`, `0o`, `0x`,
 * `0v` and `\n\…`. The set is closed under greatest common divisor, so every
 * join has one too.
 */
export type Grain = 1 | 2 | 3 | 4 | 5 | 8;

/** What a bitwise operator does to two unsigned numbers of the same width. */
export type BitOperation = (left: bigint, right: bigint) => bigint;

/** The grain a base sigil spells, and the digits that spell its pieces. */
const DIGIT_GRAINS: Readonly<Record<string, { grain: Grain; digit: RegExp }>> =
  {
    b: { grain: 1, digit: /[01]/ },
    c: { grain: 2, digit: /[0-3]/ },
    o: { grain: 3, digit: /[0-7]/ },
    x: { grain: 4, digit: /[0-9a-fA-F]/ },
    // The Roman numeral five, and the last of its own digits.
    v: { grain: 5, digit: /[0-9a-vA-V]/ },
  };

/** The prefix a value of each digit grain prints with. */
const DIGIT_PREFIX: Readonly<Record<Exclude<Grain, 8>, string>> = {
  1: "0b",
  2: "0c",
  3: "0o",
  4: "0x",
  5: "0v",
};

/** What `valueType()` answers: the class together with a grain (a29/02 §3). */
const GRAIN_TYPES: Readonly<Record<Grain, object>> = {
  1: Object.freeze({ grain: 1 }),
  2: Object.freeze({ grain: 2 }),
  3: Object.freeze({ grain: 3 }),
  4: Object.freeze({ grain: 4 }),
  5: Object.freeze({ grain: 5 }),
  8: Object.freeze({ grain: 8 }),
};

const commonGrain = (left: number, right: number): Grain =>
  right === 0 ? left as Grain : commonGrain(right, left % right);

/** `value` in `width` bits, written in digits of `digitBits` bits each. */
const digitsOf = (value: bigint, width: number, digitBits: number): string =>
  width === 0
    ? ""
    : value.toString(2 ** digitBits).padStart(width / digitBits, "0");

/** One digit as the bits of its piece. */
const bitsOf = (digit: string, grain: Grain): string =>
  parseInt(digit, 2 ** grain).toString(2).padStart(grain, "0");

/**
 * The number a digit literal spells. `BigInt` reads every base JavaScript
 * spells, far faster than its digits can be read one by one. Bases 4 and 32 it
 * does not, so those are written as their bits first.
 */
const valueOfLiteral = (lexeme: string, grain: Grain): bigint =>
  BigInt(
    grain === 2 || grain === 5
      ? `0b${lexeme.slice(2).replace(/./g, (digit) => bitsOf(digit, grain))}`
      : lexeme,
  );

/**
 * The bytes a text gives, one for each character as the byte spelling `\1\a`
 * reads them, or undefined when a character does not fit in a byte.
 */
const bytesOf = (text: string): number[] | undefined => {
  const bytes = Array.from(text, (character) => character.codePointAt(0)!);
  return bytes.every((byte) => byte <= 0xff) ? bytes : undefined;
};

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
   * What a leading zero reserves: any letter right after it names a base, so
   * one that spells no grain is a lexical error. Read as zero times a name, as
   * it once was, a mistyped base such as `0B1` could answer `0`.
   */
  private static readonly BASE_LETTER = /^\p{L}$/u;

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
        const isBase = Object.hasOwn(DIGIT_GRAINS, char);
        if (!isBase && FrameBits.BASE_LETTER.test(char)) {
          return lexFailure("blob-base", `${lexeme}${char}`);
        }
        return includeOrReserve(char, isBase || /\d/.test(char), lexeme);
      }

      // A base sigil with no digit is complete: the empty Bits of that grain.
      const digit = DIGIT_GRAINS[source[0]]?.digit ?? /\d/;
      return includeOrReserve(char, digit.test(char), lexeme);
    },
    finish: (): ScanResult => completeAtEnd(),
    fromSource: (source: string): Frame => {
      const lexeme = `${FrameBits.BITS_START}${source}`;
      return /^\d+$/.test(lexeme)
        ? FrameCount.for(lexeme)
        : FrameBits.fromLiteral(lexeme);
    },
  };

  /**
   * The value a digit literal such as `0x5f` spells, leading zeros kept. A
   * sigil alone, such as `0x`, spells the empty Bits of its grain.
   */
  public static fromLiteral(lexeme: string): FrameBits {
    const { grain } = DIGIT_GRAINS[lexeme[1]];
    return new FrameBits(
      lexeme.length === 2 ? 0n : valueOfLiteral(lexeme, grain),
      (lexeme.length - 2) * grain,
      grain,
    );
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

  /** The bytes with no bits, spelled `\0\`. Each digit grain has its own. */
  public static empty(): FrameBits {
    return new FrameBits(0n, 0, 8);
  }

  /**
   * Bits take in what has bits, and refuse the rest (#663 ruling 3). Bits are
   * joined. A text gives one byte for each character, as the byte spelling
   * does. A whole number that is not negative is one piece at this grain, and
   * must fit. A list gives each element in turn, so `b [x, y]` is `(b x) y`.
   * Before, anything but Bits, `0` and `1` was answered in place of the bits,
   * which were dropped with no error.
   */
  public override apply(argument: Frame, parameter: Frame): Frame {
    const value = argument.referent();
    // An error is answered as it is, as every operation answers one.
    if (value.isError()) return argument;
    // Bits applied to a grain's type are cast to that grain (spec a34).
    const cast = value.castOf(this);
    if (cast !== undefined) return cast;
    // kind test: Bits are joined. One written as the argument arrives through
    // `called_by`, and an element of a list arrives here.
    if (value instanceof FrameBits) return this.join(value);
    if (hasCharacterContent(value)) {
      const bytes = bytesOf(value.characterContent());
      return bytes === undefined
        ? this.refusalOf(argument)
        : this.join(FrameBits.fromBytes(bytes));
    }
    // kind test: a whole number is one piece.
    if (value instanceof FrameInt) {
      return this.withPiece(value.data) ?? this.refusalOf(argument);
    }
    // A list is what collects its argument. It gives its elements, each
    // applied in turn. A named member is not an element, so it gives nothing,
    // as it gives `+` nothing.
    if (value.collects()) {
      return value.elements().reduce<Frame>(
        (bits, element) =>
          bits.isError() ? bits : bits.call(element, parameter),
        this,
      );
    }
    return this.refusalOf(argument);
  }

  /**
   * The same bits at this grain, when their width is a whole number of its
   * pieces. `=` compares bits and width whatever the grain, so the cast equals
   * what it was made from.
   */
  public override castFrom(value: Frame): Frame | null | undefined {
    // kind test: only Bits have a grain to change.
    if (!(value instanceof FrameBits)) return undefined;
    if (value.width % this.grain !== 0) return null;
    return value.grain === this.grain
      ? value
      : new FrameBits(value.value, value.width, this.grain);
  }

  /** The refusal of an argument that has no bits to give these. */
  private refusalOf(argument: Frame): Frame {
    return Frame.error(
      `$!.bit-domain ${subjectOf(this)} ${subjectOf(argument)}`,
    );
  }

  /**
   * These bits followed by `piece` as one piece at this grain, or undefined
   * when it does not fit in one. A byte has no digit, so a piece on the empty
   * bytes is one bit: `\0\ 1` is `0b1`, while `0c 3` is `0c3`.
   */
  private withPiece(piece: bigint): FrameBits | undefined {
    const grain = this.width === 0 && this.grain === 8 ? 1 : this.grain;
    return piece < 0n || piece >= (1n << BigInt(grain))
      ? undefined
      : this.join(new FrameBits(piece, grain, grain));
  }

  /**
   * These bits `count` times over, at the same grain, as an integer repeats a
   * text and a list (#663 ruling 2). None of them is the empty Bits (spec
   * a32/01, 2.3), and the answer is bounded by its pieces.
   */
  public override repetitionFor(count: bigint): Frame {
    if (count === 0n || this.width === 0) {
      return new FrameBits(0n, 0, this.grain);
    }
    if (exceedsBudget(BigInt(this.width / this.grain) * count)) {
      return overBudget(count);
    }
    const times = Number(count);
    const digits = digitsOf(this.value, this.width, 1).repeat(times);
    return new FrameBits(BigInt(`0b${digits}`), this.width * times, this.grain);
  }

  /**
   * How these bits order against other Bits: place by place, and a proper
   * prefix first, as text orders (spec a32/01, 4.1). The grain does not
   * matter, as it does not to `=`.
   */
  public override orderAgainst(other: Frame): -1 | 0 | 1 | undefined {
    const right = other.referent();
    // kind test: Bits order against Bits.
    if (!(right instanceof FrameBits)) return undefined;
    const shared = Math.min(this.width, right.width);
    const mine = this.value >> BigInt(this.width - shared);
    const theirs = right.value >> BigInt(right.width - shared);
    if (mine !== theirs) return mine < theirs ? -1 : 1;
    return this.width === right.width ? 0 : this.width < right.width ? -1 : 1;
  }

  public override called_by(context: Frame, parameter: Frame): Frame {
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
   * Every bit exchanged, width and grain kept: what `.!` answers, and what
   * `+^ 0b1` answers too (spec a31/18). The empty Bits is its own complement.
   */
  public complement(): FrameBits {
    const ones = (1n << BigInt(this.width)) - 1n;
    return new FrameBits(this.value ^ ones, this.width, this.grain);
  }

  /** The opposite of Bits is their complement. */
  public override opposite(): Frame {
    return this.complement();
  }

  /** Whether a piece has a digit of its own, as a byte has not. */
  public hasDigits(): boolean {
    return this.grain !== 8;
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
