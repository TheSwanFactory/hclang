import { Frame } from "./frame.ts";

export class FrameArg extends Frame {
  static readonly syntax = /^_(?![\w-])/;

  override in(scope: Frame): Frame {
    return scope.resolve("_");
  }
}
