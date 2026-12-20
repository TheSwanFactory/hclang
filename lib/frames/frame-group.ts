import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";

export class FrameGroup extends FrameArray {
  static override readonly delimiters = "()";

  collapse(): Frame {
    if (!this.items.length) return Frame.nil;
    return this.items.length === 1 ? this.at(0) : this;
  }

  override toString(): string {
    return "(" + this.toStringArray().join(", ") + ")";
  }

  override in(scope: Frame): Frame {
    if (!this.items.length) return Frame.nil;
    const group = this.evaluateItems(scope);
    return group.names.size === 0 && group.items.length === 1
      ? group.at(0)
      : group;
  }
}
