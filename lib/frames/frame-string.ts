import type { Frame } from "./frame.ts";
import { FrameAtom } from "./frame-atom.ts";
import {
  type CharacterContent,
  FrameText,
  hasCharacterContent,
} from "./frame-text.ts";
import {
  characterElements,
  FrameCharacter,
  FrameSymbol,
} from "./frame-symbol.ts";
import { NilContext } from "./context.ts";
import type { Context } from "./context.ts";
import { exceedsBudget, overBudget } from "./size-budget.ts";
import { sigilizer } from "../sigilizer.ts";
import { nestingDepth, unterminatedAtEnd } from "./atom-syntax.ts";
import {
  type AtomSyntax,
  lexFailure,
  type RunSyntax,
  ScanDisposition,
  type ScanResult,
  type SigilStart,
} from "../scan.ts";

/**
 * Joins one text value with a juxtaposed argument, yielding a string.
 *
 * The argument contributes what its `toText` answers, which is itself unless
 * an aggregate declared one (#398). Character content contributes its
 * characters; anything else contributes its spelling, so `“a” #c# ` keeps the
 * comment delimiters it was written with. A refusal from a declared `toText`
 * stays a refusal rather than being spelled into the text.
 */
export const concatenateText = (
  receiver: CharacterContent,
  argument: Frame,
): Frame => {
  const text = argument.referent().toText();
  if (text !== argument.referent() && text.isFailedResult()) return text;
  const value = hasCharacterContent(text)
    ? text.characterContent()
    : text.toString();

  return new FrameString(receiver.characterContent() + value);
};

/**
 * What `count` of a text answers: the text itself for one, as nil applied to
 * it is, its characters joined for more, and the empty text for none (spec
 * a32/01, 2.3). The answer is bounded by its size in UTF-16 units.
 */
export const repeatText = (
  receiver: Frame & CharacterContent,
  count: bigint,
): Frame => {
  if (count === 1n) return receiver;
  const content = receiver.characterContent();
  // The empty text passes the budget at any count, and a host number does not
  // hold every count.
  if (content === "") return new FrameString("");
  if (exceedsBudget(BigInt(content.length) * count)) return overBudget(count);
  return new FrameString(content.repeat(Number(count)));
};

/**
 * Curly quotes nest without an escape character.
 *
 * An interior open increments depth and an interior close decrements it, so only
 * a close at depth zero completes the string.
 */
const recognizeQuoted = (symbol: Frame, source = ""): ScanResult => {
  if (symbol.toString() !== FrameString.STRING_END) {
    return { disposition: ScanDisposition.Consume };
  }
  const depth = nestingDepth(
    source,
    FrameString.STRING_BEGIN,
    FrameString.STRING_END,
  );
  return {
    disposition: depth > 0
      ? ScanDisposition.Consume
      : ScanDisposition.CompleteConsume,
  };
};

/**
 * The canonical HC string.
 *
 * `“ ”` denotes its own characters and nests without escapes. `"` is the ASCII
 * input spelling of the same value: its maximal run selects nesting depth
 * rather than a second string type, and the completed value always prints with
 * curly quotes, so the alias is erased by round-tripping.
 */
export class FrameString extends FrameText implements CharacterContent {
  public static readonly STRING_BEGIN = "“";
  public static readonly STRING_END = "”";
  public static readonly ASCII_QUOTE = '"';
  public static readonly SIGIL_STARTS: readonly SigilStart[] = [
    { key: FrameString.STRING_BEGIN, mode: "atom" },
    { key: FrameString.ASCII_QUOTE, mode: "run" },
  ];
  public static readonly RUN_DELIMITER: string = FrameString.ASCII_QUOTE;
  /** String bodies are HC data, spelled two ways; they are not foreign text. */
  public static readonly RUN_OPAQUE: boolean = false;

  /** Builds one string from an ASCII-quoted body; depth is not retained. */
  public static fromRun(body: string, _runLength: number): FrameString {
    return new FrameString(body);
  }

  /** One family, two spellings: a nesting atom and a run-delimited alias. */
  public static readonly SYNTAX: AtomSyntax & RunSyntax = {
    NAME: "FrameString",
    SIGIL_STARTS: FrameString.SIGIL_STARTS,
    recognize: recognizeQuoted,
    finish: unterminatedAtEnd(FrameString.STRING_BEGIN),
    fromSource: (source: string): Frame => new FrameString(source),
    RUN_DELIMITER: FrameString.RUN_DELIMITER,
    RUN_OPAQUE: FrameString.RUN_OPAQUE,
    fromRun: FrameString.fromRun,
  };

  constructor(data: string, meta: Context = NilContext) {
    super(data, meta);
  }

  public characterContent(): string {
    return this.data;
  }

  public override apply(argument: Frame): Frame {
    return concatenateText(this, argument);
  }

  public override repetitionFor(count: bigint): Frame {
    return repeatText(this, count);
  }

  public override string_prefix(): string {
    return FrameString.STRING_BEGIN;
  }

  public override string_suffix(): string {
    return FrameString.STRING_END;
  }

  /** Ordinary iteration exposes character symbols as inert data. */
  public override elements(): FrameCharacter[] {
    return characterElements(this.data);
  }

  /**
   * Fold the same character stream into the lexical receiver. Only this
   * explicit boundary projects each character to source symbols and invokes
   * the sigilizer. Preserve the existing UTF-16 chunk and EOF protocol.
   */
  public scanInto(receiver: Frame, finish = true): Frame {
    let current = receiver;
    for (const character of this.elements()) {
      for (const symbol of character.sourceSymbols()) {
        current = sigilizer.scan(current, symbol);
      }
    }
    return finish ? sigilizer.scan(current, FrameSymbol.end()) : current;
  }
}

/**
 * A closing quote with no string to close.
 *
 * Because an interior `”` at depth zero completes its string, a later `”` can
 * only mean the string ended earlier than the author intended. Reporting it
 * keeps that mistake from silently truncating a value, or from being absorbed
 * as an argument to the string that closed too soon.
 */
export class FrameStringEnd extends FrameAtom {
  public static readonly SIGIL_STARTS: readonly SigilStart[] = [
    { key: FrameString.STRING_END, mode: "atom" },
  ];

  /** Recognition always fails, so this family never builds a value. */
  public static readonly SYNTAX: AtomSyntax = {
    NAME: "FrameStringEnd",
    SIGIL_STARTS: FrameStringEnd.SIGIL_STARTS,
    recognize: (): ScanResult => FrameStringEnd.unmatched(),
    finish: (): ScanResult => FrameStringEnd.unmatched(),
  };

  public static unmatched(): ScanResult {
    return lexFailure("unmatched", FrameString.STRING_END);
  }
}
