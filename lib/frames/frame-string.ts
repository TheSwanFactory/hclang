import { Frame } from "./frame.ts";

export class FrameString extends Frame {
  static readonly syntax = /^(?:“[^”]*”|"[^"]*")/;

  constructor(source: string) {
    super("“" + source.slice(1, -1) + "”");
  }

  override apply(argument: Frame): Frame {
    if (argument instanceof FrameString) {
      return new FrameString(this.text.slice(0, -1) + argument.text.slice(1));
    }
    return super.apply(argument);
  }
}
