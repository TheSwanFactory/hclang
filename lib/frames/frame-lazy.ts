import { Frame } from "./frame.ts";
import { FrameGroup } from "./frame-group.ts";
import { FrameExpr } from "./frame-expr.ts";

/** The same terms can be handed out as data or evaluated in a fresh scope. */
export class FrameLazy extends Frame {
  static readonly delimiters = "{}";

  constructor(readonly body: Frame[], private readonly captured: Frame[] = []) {
    super();
  }

  override in(scope: Frame): Frame {
    return new FrameLazy(this.body, [scope, ...scope.layers]);
  }

  override elements(): Frame[] {
    return this.body.flatMap((expression, index) => {
      const terms = expression.elements();
      if (expression.statement) return [...terms, new Frame(";")];
      return index + 1 < this.body.length ? [...terms, new Frame(",")] : terms;
    });
  }

  /** Map the atoms in place in the expression tree. The collected view
   * resumes those mapped terms with their original scope and boundaries. */
  override map(receiver: Frame, collect: (items: Frame[]) => Frame): Frame {
    const items = this.elements().map((atom) => receiver.apply(atom));
    let offset = 0;
    const body = this.body.map((expression) => {
      const end = offset + expression.elements().length;
      const next = new FrameExpr(items.slice(offset, end));
      next.statement = expression.statement;
      offset = end + 1;
      return next;
    });
    const mapped = new FrameLazy(body, this.captured);
    for (const [key, value] of this.names) mapped.names.set(key, value);
    const result = collect(items);
    result.fold = (argument) => mapped.fold(argument);
    return result;
  }

  override fold(argument: Frame): Frame {
    const local = new Frame();
    local.names.set("_", argument);
    local.layers.push(argument, this, ...this.captured);
    const answers = new FrameGroup();
    for (const expression of this.body) {
      const value = expression.in(local);
      if (!expression.statement && value !== Frame.nil) {
        answers.items.push(value);
      }
    }
    return answers.collapse();
  }

  override apply(argument: Frame): Frame {
    return this.fold(argument);
  }

  override toString(): string {
    return this.body.length ? "{ " + this.body.join(" ") + " }" : "{}";
  }
}
