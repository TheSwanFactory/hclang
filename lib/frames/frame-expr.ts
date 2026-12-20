import { Frame } from "./frame.ts";

/** Each operand sees the same scope. Only the running answer changes. */
export class FrameExpr extends Frame {
  constructor(readonly terms: Frame[]) {
    super();
  }

  override in(scope: Frame): Frame {
    let answer: Frame | undefined;
    for (const term of this.terms) {
      const value = term.in(scope);
      answer = answer ? answer.call(value) : value;
    }
    return answer ?? Frame.nil;
  }

  override elements(): Frame[] {
    return this.terms;
  }

  override toString(): string {
    return this.terms.join(" ") + (this.statement ? ";" : "");
  }
}
