import { type Frame, FrameArray, FrameNumber } from "../frames.ts";

export const MapEnumerable = (source: Frame, block: Frame): FrameArray => {
  let i = 0;
  const array: Frame[] = source.asArray().map((value): Frame => {
    const param = FrameNumber.for(i.toString());
    i += 1;
    return block.apply(value, param);
  });
  return new FrameArray(array);
};

export const ReduceEnumerable = (source: Frame, block: Frame): Frame => {
  let i = 0;
  const FrameReducer = (sum: Frame, value: Frame): Frame => {
    const param = FrameNumber.for(i.toString());
    i += 1;
    // The evaluator's own step: evaluate the term where it was written, then
    // apply the running answer to it (a25/23b).
    return sum.call(value.in([value.up]), param);
  };
  const result: Frame = source.asArray().reduce(FrameReducer, block);
  return result;
};
