import {
  FrameArg,
  FrameArray,
  FrameCount,
  FrameGroup,
  FrameLazy,
  FrameName,
  FrameOperator,
  FrameString,
  FrameSymbol,
} from "../frames.ts";

export const atoms = [
  FrameString,
  FrameCount,
  FrameName,
  FrameArg,
  FrameSymbol,
  FrameOperator,
];

export const groups = [FrameArray, FrameGroup, FrameLazy];
