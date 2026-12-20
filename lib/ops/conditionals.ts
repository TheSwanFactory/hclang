// Direct, not ../frames.ts, whose ../ops.ts needs this module loaded first.
import { Frame } from "../frames/frame.ts";
import type { ReceiverState } from "../frames/bound-method.ts";

/**
 * `?` is "and then": a source that is not nil answers its right operand, and
 * nil answers nil. The operand is called with nil, never with the source,
 * because it need not be a closure: nil runs a closure's body and leaves a
 * plain value as it is, so `5 ? {3}` and `5 ? 3` both answer `3`. Any other
 * argument would be applied to a plain operand (spec a21/05).
 */
export const IfThen = (
  source: Frame,
  block: Frame,
  receiverState?: ReceiverState,
): Frame => {
  if (source !== Frame.nil) {
    return block.call(Frame.nil, Frame.nil, receiverState);
  }
  return Frame.nil;
};

/**
 * `:` is "or else": a value that is not nil answers itself, and only nil calls
 * the fallback. Composed after `?`, that makes `c ? t : e` answer `t` or `e`,
 * because the taken branch's value reaches `:` as its source.
 */
export const IfElse = (
  source: Frame,
  block: Frame,
  receiverState?: ReceiverState,
): Frame => {
  if (source === Frame.nil) {
    return block.call(Frame.nil, Frame.nil, receiverState);
  }
  return source;
};
