import { Frame } from "./frame.ts";
import { FrameExpr } from "./frame-expr.ts";
import { type Context, NilContext } from "./context.ts";

export class FrameLazy extends FrameExpr {
  public static readonly LAZY_BEGIN = "{";
  public static readonly LAZY_END = "}";

  constructor(data: Array<Frame>, meta: Context = NilContext) {
    super(data, meta);
  }

  public override string_open(): string {
    return FrameLazy.LAZY_BEGIN;
  }

  public override string_close(): string {
    return FrameLazy.LAZY_END;
  }

  public override toStringArray(): string[] {
    // Closures should not display their captured environment metadata
    // Only show the closure body, not the context it was created in
    const result = this.toStringDataArray();
    // Note: We deliberately skip adding meta_string() here
    // unlike the base FrameList implementation

    // Strip the trailing comma from the last element
    if (result.length > 0) {
      const n = result.length - 1;
      const last = result[n];
      if (last.endsWith(",")) {
        result[n] = last.substring(0, last.length - 1);
      }
    }
    return result;
  }

  public override toStringDataArray(): string[] {
    const stringify = (obj: Frame): string => {
      if (obj instanceof FrameExpr) {
        const terms = obj.asArray().map(stringify).join(" ");
        return obj.is.statement ? terms + ";" : terms;
      }
      return obj.toString();
    };
    const parts = this.data.map(stringify);
    // Closures always use space separators, not commas
    const body = parts.join(" ").trim();
    // Add padding spaces around non-empty body
    const display = body.length > 0 ? ` ${body} ` : body;
    return [display + ","];
  }

  /**
   * Evaluating the closure the program wrote answers a closure value bound to
   * the contexts it was evaluated in. The body is shared, never reparented, and
   * the written closure is left as it was. A value evaluates to itself
   * (a25/23d).
   */
  public override in(contexts: Array<Frame> = [Frame.nil]): Frame {
    if (!this.is.written) return this;
    const bound = new FrameLazy(this.data, { ...this.meta });
    bound.up = contexts[0] ?? Frame.nil;
    bound.contexts = [...contexts];
    return bound;
  }

  public override boundIn(): Frame[] | undefined {
    return this.contexts;
  }

  private contexts?: Frame[];

  public override apply(
    argument: Frame,
    _parameter: Frame = Frame.nil,
  ): Frame {
    if (this.data.length === 0) {
      const codified = new FrameExpr(
        argument.asArray(),
        this.meta_for(argument),
      );
      codified.up = this;
      return codified;
    }

    const expr = new FrameExpr(this.data, this.meta_for(argument));
    expr.up = this;
    expr.is.declares = true;
    return expr.in([argument, _parameter, this]);
  }

  /** A closure runs on nothing like any other argument (a25/23e). */
  public override apply_nil(parameter: Frame): Frame {
    return this.apply(Frame.nil, parameter);
  }

  protected meta_for(context: Frame): Context {
    const contextMeta = context.meta === NilContext ? {} : context.meta;
    const selfMeta = this.meta === NilContext ? {} : this.meta;

    const leading = Object.keys(selfMeta).filter((key) =>
      !(key in contextMeta)
    );
    const contextKeys = Object.keys(contextMeta);
    const trailing = Object.keys(selfMeta).filter((
      key,
    ) => (key in contextMeta));

    const orderedKeys = [...leading, ...contextKeys, ...trailing];
    const MetaNew: Context = {};
    orderedKeys.forEach((key) => {
      MetaNew[key] = (key in contextMeta) ? contextMeta[key] : selfMeta[key];
    });
    return MetaNew;
  }
}
