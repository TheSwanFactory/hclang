import { Frame } from "./frame.ts";
import { FrameExpr } from "./frame-expr.ts";

export class FrameLazy extends FrameExpr {
  static override readonly delimiters = "{}";

  constructor(expressions: FrameExpr[]) {
    const terms: Frame[] = [];
    for (const expression of expressions) {
      terms.push(...expression.items);
      if (expression.statement) terms.push(FrameExpr.semicolon);
      else if (expression !== expressions.at(-1)) terms.push(FrameExpr.comma);
    }
    super(terms);
  }

  override in(scope: Frame): Frame {
    const closure = new FrameLazy([this]);
    closure.layers.push(scope, ...scope.layers);
    return closure;
  }

  override toString(): string {
    return this.items.length ? "{ " + this.items.join(" ") + " }" : "{}";
  }
}
