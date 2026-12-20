import { Frame } from "./frame.ts";
import { FrameList } from "./frame-list.ts";
import { NilContext } from "./context.ts";

export class FrameGroup extends FrameList {
  constructor(data: Array<Frame>, meta = NilContext) {
    super(data, meta);
  }

  public override in(contexts = [Frame.nil]): Frame {
    if (this.isEmpty()) return Frame.nil;

    const result = new FrameGroup([]);
    // The outer group writes to the file. Written parentheses own their names.
    result.is.declares = this.is.written === true;
    result.data = this.array_eval(contexts, result);
    // A group of one value is that value; a group of none is nothing.
    if (result.meta_length()) return result;
    return result.size() === 1
      ? result.data[0]
      : result.size() === 0
      ? Frame.nil
      : result;
  }
}
