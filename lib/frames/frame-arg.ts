import { Frame } from "./frame.ts";
import { FrameNote } from "./frame-note.ts";
import { FrameSymbol } from "./frame-symbol.ts";
import { pinInvocationFrame } from "./invocation-lifetime.ts";
import { type Context, NilContext } from "./context.ts";
import { type EvaluationInput, EvaluationScope } from "./evaluation-scope.ts";
import { includeOrReserve } from "./atom-syntax.ts";
import {
  type AtomSyntax,
  ScanDisposition,
  type ScanResult,
  type SigilStart,
} from "../scan.ts";

/** An underscore run denotes a level; a trailing suffix names the argument. */
const completeArg = (source: string): FrameArg =>
  /^_*$/.test(source)
    ? FrameArg.level(source.length + 1)
    : new FrameArg(`_${source}`);

/** A leading caret after `_` denotes a parameter level. */
const completeLexeme = (source: string): FrameArg | FrameParam =>
  source.startsWith(FrameParam.ARG_CHAR)
    ? FrameParam.level(source.length)
    : completeArg(source);

export class FrameArg extends FrameSymbol {
  public static override readonly TAG: string = "FrameArg";
  public static readonly ARG_CHAR = "_";
  public static override readonly SIGIL_STARTS: readonly SigilStart[] = [
    { key: FrameArg.ARG_CHAR, mode: "atom" },
  ];

  public static override readonly SYNTAX: AtomSyntax = {
    NAME: "FrameArg",
    SIGIL_STARTS: FrameArg.SIGIL_STARTS,
    recognize: (symbol: Frame, source = ""): ScanResult => {
      const char = symbol.toString();

      // An underscore is an identifier continuation, so an anchor abutting the
      // run is reserved just as it is after any other word-shaped atom. A
      // caret ends the lexeme without being one, so `_^$` stays legal.
      const reserved = includeOrReserve(
        char,
        false,
        `${FrameArg.ARG_CHAR}${source}`,
      );
      if (reserved.disposition === ScanDisposition.Error) return reserved;

      // A caret immediately after the selecting `_` changes this lexeme from
      // an argument to a parameter. The source buffer carries the whole level,
      // so no runtime FrameParam is needed as a receiver.
      if (source.startsWith(FrameParam.ARG_CHAR)) {
        return char === FrameParam.ARG_CHAR
          ? { disposition: ScanDisposition.Consume }
          : {
            disposition: ScanDisposition.CompleteRedispatch,
            frame: completeLexeme(source),
          };
      }

      if (char === FrameArg.ARG_CHAR || char === FrameParam.ARG_CHAR) {
        return { disposition: ScanDisposition.Consume };
      }
      return {
        disposition: ScanDisposition.CompleteRedispatch,
        frame: completeLexeme(source),
      };
    },
    finish: (source = ""): ScanResult => ({
      disposition: ScanDisposition.CompleteConsume,
      frame: completeLexeme(source),
    }),
  };

  public static here(): FrameArg {
    return FrameArg.level();
  }

  public static level(count = 1): FrameArg {
    const symbol = Array(count + 1).join(FrameArg.ARG_CHAR);
    return FrameArg._for(symbol);
  }

  protected static args: { [key: string]: FrameArg } = {};

  protected static _for(symbol: string): FrameArg {
    const exists = FrameArg.args[symbol];
    return exists || (FrameArg.args[symbol] = new FrameArg(symbol));
  }

  /* protected constructor (data: string) {
        super(data)
    } */

  constructor(source: string, meta: Context = NilContext) {
    // Normalize empty source to a single underscore so lexer quirks still produce a usable arg token.
    const normalized = source === "" ? FrameArg.ARG_CHAR : source;
    super(normalized, meta);
  }

  public override in(input: EvaluationInput = []): Frame {
    const scope = EvaluationScope.from(input);
    const level = this.data.length;
    const target = scope.argumentRead(level);
    if (target) return target;

    // Outside a closure, an unresolved level remains an argument expression at
    // the next shallower level. Inside a closure, the requested scope is truly
    // missing and is reported as such.
    return scope.enclosing
      ? FrameNote.key(this.data, this)
      : FrameArg.level(level - 1);
  }
}

export class FrameParam extends FrameSymbol {
  public static override readonly TAG: string = "FrameParam";
  public static readonly ARG_CHAR = "^";

  public static there(): FrameParam {
    return FrameParam.level();
  }

  public static level(count = 1): FrameParam {
    const symbol = FrameArg.ARG_CHAR +
      Array(count + 1).join(FrameParam.ARG_CHAR);
    return FrameParam._for(symbol);
  }

  protected static params: { [key: string]: FrameParam } = {};

  protected static _for(symbol: string): FrameParam {
    const exists = FrameParam.params[symbol];
    return exists || (FrameParam.params[symbol] = new FrameParam(symbol));
  }

  /* protected constructor (data: string) {
        super(data)
    } */

  public override in(input: EvaluationInput = []): Frame {
    const scope = EvaluationScope.from(input);
    const level = this.data.length - 1;
    // Each caret is one enclosing lexical scope, at every level. The iterator
    // parameter (key, index, or accumulator) is not reachable here: it has its
    // own spelling, the bare name `.`, resolved by FrameName.
    const target = scope.lexicalAt(level);
    if (target) pinInvocationFrame(target.referent());
    return target ?? FrameNote.key(this.data, this);
  }
}
