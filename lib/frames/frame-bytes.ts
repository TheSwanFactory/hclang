import { FrameAtom } from "./frame-atom.ts";
import { type Context, NilContext } from "./context.ts";
import { Frame } from "./frame.ts";
import { FrameNumeric } from "./frame-numeric.ts";
import {
  type AtomSyntax,
  ScanDisposition,
  type ScanResult,
  type SigilStart,
} from "../scan.ts";

/** Whether `source` may still grow into a byte length by taking `char`. */
const canIncludeLengthCharacter = (source: string, char: string): boolean => {
  if (/^\d*$/.test(source)) {
    return /\d/.test(char) || (source === "" && /[a-zA-Z]/.test(char));
  }
  return /^[a-zA-Z][-\w]*$/.test(source) && /[-\w]/.test(char);
};

/**
 * Resolves a literal or symbolic byte count, or reports why it cannot.
 *
 * A symbolic length is looked up in the live evaluation context, so `\size\`
 * reads whatever `size` denotes at that point in the source.
 */
const resolveLength = (source: string, context: Frame): number | string => {
  if (/^\d+$/.test(source)) {
    const exact = BigInt(source);
    return exact <= BigInt(Number.MAX_SAFE_INTEGER)
      ? Number(exact)
      : `invalid byte length: \\${source}\\`;
  }
  if (!/^[a-zA-Z][-\w]*$/.test(source)) {
    return `invalid byte length: \\${source}\\`;
  }

  const value = context.get(source, context);
  if (value.is.missing) {
    return `byte length not found: ${source}`;
  }
  if (!(value instanceof FrameNumeric)) {
    return `invalid byte length value for ${source}: ${value.toString()}`;
  }

  const exact = value.exactInt(BigInt(Number.MAX_SAFE_INTEGER));
  if (typeof exact !== "bigint" || exact < 0n) {
    return `invalid byte length value for ${source}: ${value.toString()}`;
  }
  return Number(exact);
};

/**
 * Recognizes `\<length>\` and hands the payload to a counting receiver.
 *
 * The recognized length is not the byte value, which is why this rule lives
 * beside `FrameBytes` rather than inside it.
 */
const recognizeLength = (
  symbol: Frame,
  source = "",
  context: Frame = Frame.nil,
): ScanResult => {
  const char = symbol.toString();
  if (canIncludeLengthCharacter(source, char)) {
    return { disposition: ScanDisposition.Consume };
  }
  if (char !== FrameBytes.BYTES_END || source === "") {
    return {
      disposition: ScanDisposition.Error,
      message: `invalid byte length: \\${source}${char}`,
    };
  }

  const count = resolveLength(source, context);
  if (typeof count === "string") {
    return {
      disposition: ScanDisposition.Error,
      message: count,
    };
  }
  return count === 0
    ? {
      disposition: ScanDisposition.CompleteConsume,
      frame: new FrameBytes([]),
    }
    : {
      disposition: ScanDisposition.Transition,
      frame: new FrameBytePayload(count),
    };
};

export class FrameBytes extends FrameAtom {
  public static readonly BYTES_BEGIN = "\\";
  public static readonly BYTES_END = "\\";
  public static readonly SIGIL_STARTS = [
    { key: FrameBytes.BYTES_BEGIN, mode: "atom" },
  ] as const satisfies readonly SigilStart[];

  /** Byte values complete through an explicit payload, never from source. */
  public static readonly SYNTAX: AtomSyntax = {
    NAME: "FrameBytes",
    SIGIL_STARTS: FrameBytes.SIGIL_STARTS,
    recognize: recognizeLength,
    finish: (source = ""): ScanResult => ({
      disposition: ScanDisposition.Error,
      message: `unterminated byte length: \\${source}`,
    }),
  };

  protected data: Uint8Array;
  protected length: number;

  constructor(values: number[], meta: Context = NilContext) {
    super(meta);
    this.data = new Uint8Array(values);
    this.length = values.length;
  }

  public override sizeFor(key: string): Frame {
    if (key === Frame.kCOUNT) {
      return this.observationError() ?? Frame.count(BigInt(this.data.length));
    }
    return super.sizeFor(key);
  }

  public override nativeSize(): bigint {
    return BigInt(Math.max(1, this.data.length));
  }

  /** A copy of the bytes this bytestring holds. */
  public bytes(): Uint8Array {
    return new Uint8Array(this.data);
  }

  public override string_prefix(): string {
    return FrameBytes.BYTES_BEGIN;
  }

  public override string_suffix(): string {
    return FrameBytes.BYTES_END;
  }

  public override toStringData(): string {
    return this.string_prefix() + this.length + this.string_suffix() +
      this.toData();
  }

  protected override toData(): string {
    let s = "";
    this.data.forEach((value) => {
      s = s + String.fromCharCode(value);
    });
    return s;
  }
}

/** Fixed-count payload state selected after `\\<length>\\`. */
export class FrameBytePayload extends FrameAtom {
  constructor(public readonly count: number) {
    super();
    this.is.lexical = true;
  }

  public override scan(symbol: Frame, source = ""): ScanResult {
    const payload = source + symbol.toString();
    if (payload.length < this.count) {
      return { disposition: ScanDisposition.Consume };
    }

    const bytes = Array.from(payload, (char) => char.charCodeAt(0));
    return {
      disposition: ScanDisposition.CompleteConsume,
      frame: new FrameBytes(bytes),
    };
  }

  public override finishInput(source = ""): ScanResult {
    return {
      disposition: ScanDisposition.Error,
      message: `byte payload shorter than ${this.count}: ${source}`,
    };
  }
}
