import { Frame } from "./frame.ts";
import { FrameList } from "./frame-list.ts";
import { NilContext } from "./context.ts";

export class FrameExpr extends FrameList {
  constructor(data: Array<Frame>, meta = NilContext) {
    super(data, meta);
  }

  /**
   * Evaluates each term, then applies the running answer to it. A statement,
   * which `;` ends, is evaluated for its effect and answers nothing, so the
   * fold does not take it (a25/23f).
   */
  public override in(contexts = [Frame.nil]): Frame {
    contexts.push(this);
    const result = this.data.reduce((sum: Frame, item: Frame): Frame => {
      const value = item.in(contexts);
      return item.is.statement ? sum : sum.call(value);
    }, Frame.nil);
    return this.is.statement ? Frame.nil : result;
  }

  public override apply(argument: Frame, parameter = Frame.nil): Frame {
    return this.in([argument, parameter]);
  }

  public override toStringDataArray(): string[] {
    const body = this.data.map((obj: Frame) => obj.toString()).join(" ");
    // Don't add separator here - let parent FrameList handle it
    return [body];
  }
}

export class FrameBind extends FrameExpr {
}
