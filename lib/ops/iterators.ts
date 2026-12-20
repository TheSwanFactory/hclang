import { type Frame, FrameArray, FrameNumber } from "../frames.ts";

export const MapEnumerable = (source: Frame, block: Frame): FrameArray =>
  new FrameArray(
    source.asArray().map((value, i) =>
      block.apply(value, FrameNumber.for(i.toString()))
    ),
  );

export const ReduceEnumerable = (source: Frame, block: Frame): Frame =>
  source.asArray().reduce(
    // The evaluator's own step: evaluate the term where it was written, then
    // apply the running answer to it (a25/23b).
    (sum: Frame, value: Frame, i: number): Frame =>
      sum.call(value.in([value.up]), FrameNumber.for(i.toString())),
    block,
  );
