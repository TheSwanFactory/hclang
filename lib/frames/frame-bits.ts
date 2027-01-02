import { FrameInt } from "./frame-int.ts";
import { FrameCount } from "./frame-count.ts";
import { FrameTypedZero } from "./frame-typed-zero.ts";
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
 * The width in bits of one piece. The set is closed under greatest common
 * divisor, so the bitwise operators always have a grain to answer at.
 */
export type Grain = 1 | 2 | 3 | 4 | 5 | 6 | 8;

/**
 * How a row of Bits is cut and written, which is its type: `==` tells two rows
 * apart by it, and `=` does not (a29/02 §3).
 */
interface Base {
  readonly grain: Grain;
  /** What a value prints with. Bytes print by a rule of their own. */
  readonly prefix: string;
  /** One digit of a literal. Bytes have none. */
  readonly digit?: RegExp;
  /** Whether each digit counts tens, so that not every piece is one (#727). */
  readonly decimal?: boolean;
  /**
   * Whether bits that do not fill a piece get their zeros at the end. Base 64
   * does that (RFC 4648), and every other base keeps the value (#717). Another
   * base that takes its bits drops the ones at the end that fill no piece.
   */
  readonly fillsEnd?: boolean;
}

/** The base each sigil spells, by the letter after the leading zero. */
const DIGIT_BASES: Readonly<Record<string, Base>> = {
  b: Object.freeze({ grain: 1, prefix: "0b", digit: /[01]/ }),
  c: Object.freeze({ grain: 2, prefix: "0c", digit: /[0-3]/ }),
  o: Object.freeze({ grain: 3, prefix: "0o", digit: /[0-7]/ }),
  x: Object.freeze({ grain: 4, prefix: "0x", digit: /[0-9a-fA-F]/ }),
  // Binary-coded decimal: each digit is 4 bits.
  d: Object.freeze({ grain: 4, prefix: "0d", digit: /[0-9]/, decimal: true }),
  // The Roman numeral five, and the last of its own digits.
  v: Object.freeze({ grain: 5, prefix: "0v", digit: /[0-9a-vA-V]/ }),
  // The URL-safe base 64 of RFC 4648, so zero is `A`. Its last two digits may
  // stand in a name, where the standard `+` and `/` are operators.
  s: Object.freeze({
    grain: 6,
    prefix: "0s",
    digit: /[A-Za-z0-9_-]/,
    fillsEnd: true,
  }),
};

/** The base whose every piece is a value, for each grain. */
const GRAIN_BASES: Readonly<Record<Grain, Base>> = {
  1: DIGIT_BASES.b,
  2: DIGIT_BASES.c,
  3: DIGIT_BASES.o,
  4: DIGIT_BASES.x,
  5: DIGIT_BASES.v,
  6: DIGIT_BASES.s,
  8: Object.freeze({ grain: 8, prefix: "" }),
};

/** The digits of base 64, in order. */
const BASE_64 =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/** What a bitwise operator does to two unsigned numbers of the same width. */
export type BitOperation = (left: bigint, right: bigint) => bigint;

const commonGrain = (left: number, right: number): Grain =>
  right === 0 ? left as Grain : commonGrain(right, left % right);

/** `value` in `width` bits, written in digits of `digitBits` bits each. */
const digitsOf = (value: bigint, width: number, digitBits: number): string => {
  if (width === 0) return "";
  if (digitBits === 6) {
    // `toString` has no base 64, so each digit is read as two octal ones.
    return digitsOf(value, width, 3).replace(
      /../g,
      (pair) => BASE_64[parseInt(pair, 8)],
    );
  }
  return value.toString(2 ** digitBits).padStart(width / digitBits, "0");
};

/** One digit as the bits of its piece. */
const bitsOf = (digit: string, grain: Grain): string =>
  (grain === 6 ? BASE_64.indexOf(digit) : parseInt(digit, 2 ** grain))
    .toString(2).padStart(grain, "0");

/**
 * The bits that `digits` spell, as one number. `BigInt` reads every base
 * JavaScript spells, far faster than its digits can be read one by one. Bases
 * 4, 32 and 64 it does not, so those are written as their bits first.
 */
const valueOfDigits = (digits: string, { grain, prefix }: Base): bigint => {
  if (digits === "") return 0n;
  if (grain === 4) return BigInt(`0x${digits}`);
  return BigInt(
    grain === 1 || grain === 3
      ? `${prefix}${digits}`
      : `0b${digits.replace(/./g, (digit) => bitsOf(digit, grain))}`,
  );
};

/** How many bits the pieces of `grain` that hold `width` bits have. */
const filledWidth = (width: number, grain: Grain): number =>
  Math.ceil(width / grain) * grain;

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
 * which `=` compares; the base is the type, which `==` compares too. Bits that
 * take in other Bits convert them to their own type, as a string does with what
 * it takes in (#717). It is immutable: a join answers a new value.
 */
export class FrameBits extends FrameAtom {
  public static readonly BITS_START = "0";
  public static readonly BYTES_DELIMITER = "\\";
  public static readonly SIGIL_STARTS = [
    { key: FrameBits.BITS_START, mode: "atom" },
  ] as const satisfies readonly SigilStart[];

  /**
   * What a leading zero reserves: any letter right after it names a base or a
   * scalar numeric converter, so one that spells neither is a lexical error.
   * Read as zero times a name, as it once was, a mistyped base such as `0B1`
   * could answer `0`.
   */
  private static readonly BASE_LETTER = /^\p{L}$/u;

  /**
   * Characters forbidden right after a bare typed zero (`0n`,
   * `0z`, `0f`, `0q`, `0r`): attached digits, letters, or underscores are
   * refused explicitly rather than introducing five literal grammars (#746).
   */
  private static readonly TYPED_ZERO_ATTACHED = /^[\p{L}\d_]$/u;

  /** The digit spellings; `FrameBytePayload.SYNTAX` reads the byte spelling. */
  public static readonly SYNTAX: AtomSyntax = {
    NAME: "FrameBits",
    SIGIL_STARTS: FrameBits.SIGIL_STARTS,
    recognize: (symbol: Frame, source = ""): ScanResult => {
      const char = symbol.toString();
      // The leading zero is part of the lexeme, so it is also the character an
      // adjacent anchor would abut when the body is still empty.
      const lexeme = `${FrameBits.BITS_START}${source}`;
      // The leading zero admits a base sigil, a typed zero, or a digit.
      if (source === "") {
        const isBase = Object.hasOwn(DIGIT_BASES, char);
        const isTypedZero = FrameTypedZero.hasSigil(char);
        if (!isBase && !isTypedZero && FrameBits.BASE_LETTER.test(char)) {
          return lexFailure("blob-base", `${lexeme}${char}`);
        }
        return includeOrReserve(
          char,
          isBase || isTypedZero || /\d/.test(char),
          lexeme,
        );
      }

      // Scalar typed zeroes are bare sigils only; refuse attached digits/words.
      if (FrameTypedZero.hasSigil(source)) {
        if (FrameBits.TYPED_ZERO_ATTACHED.test(char)) {
          return lexFailure("typed-zero-form", `${lexeme}${char}`);
        }
        return includeOrReserve(char, false, lexeme);
      }

      // A base sigil with no digit is complete: the empty Bits of that grain.
      const base = DIGIT_BASES[source[0]];
      const digit = base?.digit ?? /\d/;
      return includeOrReserve(char, digit.test(char), lexeme);
    },
    finish: (): ScanResult => completeAtEnd(),
    fromSource: (source: string): Frame => {
      if (FrameTypedZero.hasSigil(source)) {
        return FrameTypedZero.for(source);
      }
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
    const base = DIGIT_BASES[lexeme[1]];
    const digits = lexeme.slice(2);
    return new FrameBits(
      valueOfDigits(digits, base),
      digits.length * base.grain,
      base,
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

  /** How these bits are cut and written. */
  private readonly base: Base;

  /**
   * @param value The bits, read as one unsigned number.
   * @param width How many bits there are, a multiple of the grain.
   * @param base The base, or a grain for the base whose every piece is a value.
   */
  constructor(
    protected readonly value: bigint,
    protected readonly width: number,
    base: Grain | Base,
    meta: Context = NilContext,
  ) {
    super(meta);
    this.base = typeof base === "number" ? GRAIN_BASES[base] : base;
    if (width % this.grain !== 0) {
      throw new RangeError(`Invalid width for grain ${this.grain}: ${width}`);
    }
  }

  /** The width in bits of one piece. */
  public get grain(): Grain {
    return this.base.grain;
  }

  /** The bytes with no bits, spelled `\0\`. Each digit grain has its own. */
  public static empty(): FrameBits {
    return new FrameBits(0n, 0, 8);
  }

  /**
   * Bits take in what has bits, and refuse the rest (#663 ruling 3). Bits are
   * converted to this type and joined. A text gives one byte for each
   * character, as the byte spelling does. A whole number that is not negative is
   * written in digits of this base. A list gives each element in turn, so
   * `b [x, y]` is `(b x) y`.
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
    // kind test: a whole number is written in digits.
    if (value instanceof FrameInt) {
      return value.data < 0n
        ? this.refusalOf(argument)
        : this.withNumber(value.data);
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
   * The same bits in this base, when each of its pieces is then a digit. `=` compares bits and width whatever the base, so the cast equals
   * what it was made from.
   */
  public override castFrom(value: Frame): Frame | null | undefined {
    // kind test: only Bits have a grain to change.
    if (!(value instanceof FrameBits)) return undefined;
    if (value.base === this.base) return value;
    if (value.width % this.grain !== 0) return null;
    if (this.base.decimal && /[a-f]/.test(value.nibbles())) return null;
    return new FrameBits(value.value, value.width, this.base);
  }

  /** The bits as hexadecimal digits, for a width that is a multiple of 4. */
  private nibbles(): string {
    return digitsOf(this.value, this.width, 4);
  }

  /** A type of Bits is read at its grain, which is the rank of its Denum. */
  public override rankOfType(): bigint {
    return BigInt(this.grain);
  }

  /** The refusal of an argument that has no bits to give these. */
  private refusalOf(argument: Frame): Frame {
    return Frame.error(
      `$!.bit-domain ${subjectOf(this)} ${subjectOf(argument)}`,
    );
  }

  /**
   * These bits followed by `number`, written in as many digits of this base as
   * it needs (#727): `0x 27` is `0x1b` and `0d 27` is `0d27`.
   */
  private withNumber(number: bigint): FrameBits {
    const digits = this.base.decimal ? `${number}` : number.toString(2);
    return this.base.decimal
      ? this.followedBy(BigInt(`0x${digits}`), digits.length * 4)
      : this.followedBy(number, filledWidth(digits.length, this.grain));
  }

  /**
   * These bits `count` times over, in the same base, as an integer repeats a
   * text and a list (#663 ruling 2). None of them is the empty Bits (spec
   * a32/01, 2.3), and the answer is bounded by its pieces.
   */
  public override repetitionFor(count: bigint): Frame {
    if (count === 0n || this.width === 0) {
      return new FrameBits(0n, 0, this.base);
    }
    if (exceedsBudget(BigInt(this.width / this.grain) * count)) {
      return overBudget(count);
    }
    const times = Number(count);
    const digits = digitsOf(this.value, this.width, 1).repeat(times);
    return new FrameBits(BigInt(`0b${digits}`), this.width * times, this.base);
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
   * These bits followed by `right`'s, converted to this type (#717). They are
   * cut at this grain, and zeros fill the last piece: `0c 0b011` is `0c03`.
   * Bits from a base that fills at the end are the exception: what is left over
   * there is its fill, so it is dropped, and `\0\ 0sQQ` is `\1\A`.
   *
   * Decimal digits are not a cut of other bits, so non-decimal Bits are
   * written from the number they spell (#727, #746): `0d 0x1b` is `0d27`, and
   * `0d 0d27` keeps its decimal digits. Reading Bits as a Count belongs to
   * `0n`.
   */
  private join(right: FrameBits): Frame {
    if (this.base.decimal && !right.base.decimal && right.width > 0) {
      return this.withNumber(right.decodedNumber());
    }
    if (right.base.fillsEnd && !this.base.fillsEnd) {
      const spare = right.width % this.grain;
      return this.followedBy(right.value >> BigInt(spare), right.width - spare);
    }
    const width = filledWidth(right.width, this.grain);
    const missing = this.base.fillsEnd ? width - right.width : 0;
    return this.followedBy(right.value << BigInt(missing), width);
  }

  /** These bits followed by `width` more, which are whole pieces of this base. */
  private followedBy(value: bigint, width: number): FrameBits {
    return new FrameBits(
      (this.value << BigInt(width)) | value,
      this.width + width,
      this.base,
    );
  }

  /** The number these bits spell, which decimal digits spell in tens. */
  public override decodedNumber(): bigint {
    return this.base.decimal ? BigInt(this.nibbles() || "0") : this.value;
  }

  /**
   * These bits and `right`'s, combined position by position (spec a30).
   *
   * The widths must match, and the answer has the greatest common divisor of
   * the two grains, since neither side receives the other. It is never decimal:
   * what an operator makes of two decimal digits need not be one. A value one
   * bit wide applies to every bit of a value of another width and leaves its
   * grain alone, so `0x5 +| 0b1` is the nibble `0xf`.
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
   * The bits at which these and `right` differ, in the base of these (#733).
   * The narrower is filled with zeros on the left, and so is a last piece, since
   * a row of bits is contrasted as a number is. The grain is kept. It is never
   * decimal, as for `combine`.
   */
  public contrast(right: FrameBits): FrameBits {
    const { grain } = this;
    const width = Math.ceil(Math.max(this.width, right.width) / grain) * grain;
    return new FrameBits(this.value ^ right.value, width, grain);
  }

  /**
   * Every bit exchanged, width and grain kept: what `.!` answers, and what `+^`
   * answers for as many ones. That of a decimal digit need not be one, so
   * `0d9.!` is `0x6`. The empty Bits is its own complement.
   */
  public complement(): FrameBits {
    const ones = (1n << BigInt(this.width)) - 1n;
    return new FrameBits(this.value ^ ones, this.width, this.grain);
  }

  /** The opposite of Bits is their complement. */
  public override opposite(): Frame {
    return this.complement();
  }

  /**
   * Whether every piece of this grain has a digit in this base. A byte has none,
   * and `0xf` has none in `0d`.
   */
  public hasDigits(): boolean {
    return this.base.digit !== undefined && !this.base.decimal;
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

  /** The base is the type, so `==` also requires the same base. */
  public override valueType(): unknown {
    return this.base;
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
    // A piece is read back from digits `parseInt` knows, one or two of them.
    const digitBits = this.grain === 8 ? 4 : this.grain === 6 ? 3 : this.grain;
    const perPiece = this.grain / digitBits;
    const digits = digitsOf(this.value, this.width, digitBits);
    return Array.from({ length: digits.length / perPiece }, (_, index) => {
      const at = index * perPiece;
      const piece = parseInt(digits.slice(at, at + perPiece), 2 ** digitBits);
      return new FrameBits(BigInt(piece), this.grain, this.base);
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
    if (this.grain !== 8) return this.base.prefix;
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
