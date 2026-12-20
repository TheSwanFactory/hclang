import { Frame } from "./frame.ts";
import { FrameNote } from "./frame-note.ts";
import { FrameSymbol } from "./frame-symbol.ts";
import { type Context, NilContext } from "./context.ts";

/** Where a call keeps the closure it runs; see {@link Frame.boundIn}. */
const RECEIVER = 2;

/** Whether `contexts` are a call's: its receiver was bound into them. */
const isCall = (contexts: Frame[]): boolean =>
  contexts[RECEIVER]?.boundIn() !== undefined;

/**
 * The contexts of the call `level` calls out from `contexts`, counting the
 * one running as 1; undefined when fewer calls enclose them (a25/23d).
 */
const callAt = (contexts: Frame[], level: number): Frame[] | undefined => {
  let call: Frame[] | undefined = contexts;
  for (let i = 1; call && isCall(call); i++) {
    if (i === level) return call;
    call = call[RECEIVER].boundIn();
  }
  return undefined;
};

export class FrameArg extends FrameSymbol {
  public static readonly ARG_CHAR = "_";

  public static here(): FrameArg {
    return FrameArg.level();
  }

  public static level(count = 1): FrameArg {
    const symbol = Array(count + 1).join(FrameArg.ARG_CHAR);
    return FrameArg._for(symbol);
  }

  /**
   * The lexer hands over the text after the `_` sigil. The sigil is part of
   * the level, so `__` is level 2 and `_^` is the first parameter.
   */
  public static fromSource(source: string): FrameArg {
    return FrameArg._for(FrameArg.ARG_CHAR + source);
  }

  protected static args: { [key: string]: FrameArg } = {};

  protected static _for(symbol: string): FrameArg {
    if (symbol.includes(FrameParam.ARG_CHAR)) {
      const level = symbol.length - 1;
      return FrameParam.level(level) as unknown as FrameArg;
    }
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

  public override string_start(): string {
    return FrameArg.ARG_CHAR;
  }

  public override canInclude(char: string): boolean {
    return char === FrameArg.ARG_CHAR || char === FrameParam.ARG_CHAR;
  }

  /**
   * Each underscore is one call out: `_` is the argument of the call running,
   * `__` the argument of the call its closure was evaluated in. Outside every
   * call a deeper level stays an argument expression one level shallower, and
   * a level no call answers is missing (a25/23d).
   */
  public override in(contexts = [Frame.nil]): Frame {
    const level = this.data.length;
    if (level > 1 && !isCall(contexts)) return FrameArg.level(level - 1);
    const call = callAt(contexts, level);
    return call ? call[0] : FrameNote.key(this.data, this);
  }
}

export class FrameParam extends FrameSymbol {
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

  /**
   * Each caret is one call out: `_^` is the parameter of the call running,
   * such as an iterator's index. A level no call answers is missing.
   */
  public override in(contexts = [Frame.nil]): Frame {
    const call = callAt(contexts, this.data.length - 1);
    return call ? call[1] : FrameNote.key(this.data, this);
  }
}
