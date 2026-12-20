import { Frame } from "./frame.ts";

export class FrameCount extends Frame {
  static readonly syntax = /^\d+/;
  readonly value: bigint;

  constructor(source: string | bigint) {
    super(String(source));
    this.value = BigInt(source);
  }

  override apply(argument: Frame): Frame {
    if (argument instanceof FrameCount) {
      return new FrameCount(this.value * argument.value);
    }
    return super.apply(argument);
  }
}
