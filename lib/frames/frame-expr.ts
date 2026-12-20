import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameGroup } from "./frame-group.ts";

export class FrameExpr extends FrameArray {
  static readonly comma = new Frame(",");
  static readonly semicolon = new Frame(";");

  override apply(argument: Frame): Frame {
    const local = new Frame();
    local.names.set("_", argument);
    local.layers.push(argument, this, ...this.layers);
    return new FrameExpr(this.items).in(local);
  }

  // A sequence of values starts with its receiver. Syntax starts unbound.
  override in(scope: Frame | undefined, answer?: Frame): Frame {
    const results = new FrameGroup();
    for (const term of this.items) {
      if (term === FrameExpr.comma || term === FrameExpr.semicolon) {
        if (term === FrameExpr.comma && answer && answer !== Frame.nil) {
          results.items.push(answer);
        }
        answer = undefined;
        continue;
      }
      const value = scope ? term.in(scope) : term;
      answer = answer ? answer.call(value) : value;
    }
    if (answer && answer !== Frame.nil) results.items.push(answer);
    return results.collapse();
  }
}
