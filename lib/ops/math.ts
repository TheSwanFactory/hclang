import { Frame, FrameNumber } from "../frames.ts";

export const Add = (source: Frame, block: Frame): Frame => {
  if (source instanceof FrameNumber && block instanceof FrameNumber) {
    return source.add(block);
  }
  return Frame.nil;
};

export const Subtract = (source: Frame, block: Frame): Frame => {
  if (source instanceof FrameNumber && block instanceof FrameNumber) {
    return source.subtract(block);
  }
  return Frame.nil;
};

export const Multiply = (source: Frame, block: Frame): Frame => {
  if (source instanceof FrameNumber && block instanceof FrameNumber) {
    return source.multiply(block);
  }
  return Frame.nil;
};
