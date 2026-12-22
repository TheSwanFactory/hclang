import { FrameAtom } from "./frame-atom.ts";
import { FrameBits } from "./frame-bits.ts";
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
 * here rather than in `FrameBits`.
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
  if (char !== FrameBits.BYTES_DELIMITER || source === "") {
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
      frame: FrameBits.fromBytes([]),
    }
    : {
      disposition: ScanDisposition.Transition,
      frame: new FrameBytePayload(count),
    };
};

/** Fixed-count payload state selected after `\\<length>\\`. */
export class FrameBytePayload extends FrameAtom {
  public static readonly SIGIL_STARTS = [
    { key: FrameBits.BYTES_DELIMITER, mode: "atom" },
  ] as const satisfies readonly SigilStart[];

  /** Byte values complete through an explicit payload, never from source. */
  public static readonly SYNTAX: AtomSyntax = {
    NAME: "FrameBytePayload",
    SIGIL_STARTS: FrameBytePayload.SIGIL_STARTS,
    recognize: recognizeLength,
    finish: (source = ""): ScanResult => ({
      disposition: ScanDisposition.Error,
      message: `unterminated byte length: \\${source}`,
    }),
  };

  constructor(public readonly count: number) {
    super();
    this.is.lexical = true;
  }

  /**
   * Takes one character as one byte. A character above one byte is refused
   * rather than truncated; UTF-8 payloads are a separate change (a29/03 q8).
   */
  public override scan(symbol: Frame, source = ""): ScanResult {
    const char = symbol.toString();
    if (char.charCodeAt(0) > 0xff) {
      return {
        disposition: ScanDisposition.Error,
        message: `byte payload character does not fit in a byte: ${char}`,
      };
    }
    const payload = source + char;
    if (payload.length < this.count) {
      return { disposition: ScanDisposition.Consume };
    }

    const bytes = Array.from(payload, (char) => char.charCodeAt(0));
    return {
      disposition: ScanDisposition.CompleteConsume,
      frame: FrameBits.fromBytes(bytes),
    };
  }

  public override finishInput(source = ""): ScanResult {
    return {
      disposition: ScanDisposition.Error,
      message: `byte payload shorter than ${this.count}: ${source}`,
    };
  }
}
