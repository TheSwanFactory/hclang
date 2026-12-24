// Direct, not ../frames.ts, whose ../ops.ts needs this module loaded first.
import { Frame } from "../frames/frame.ts";
import type { ReceiverState } from "../frames/bound-method.ts";

/**
 * `?` is "and then": a source that is not nil answers its right operand run
 * where it stands, and nil answers nil. The operand need not be a closure: a
 * closure folds its body from nil, so `_` in a branch reads what it reads
 * around it, and any other value answers itself, so `5 ? {3}` and `5 ? 3`
 * both answer `3` (spec a21/05, a28/08 §1).
 */
export const IfThen = (
  source: Frame,
  block: Frame,
  receiverState?: ReceiverState,
): Frame => {
  if (source !== Frame.nil) return block.runHere(receiverState);
  return Frame.nil;
};

/**
 * `x ?:` is `x ? <> : ()`: the ternary with its two canonical answers. Only nil
 * is false, so `0 ?:` is `<>` (spec a31/04).
 */
export const Truth = (source: Frame): Frame =>
  source === Frame.nil ? Frame.nil : Frame.all;

/**
 * `:` is "or else": a value that is not nil answers itself, and only nil runs
 * the fallback where it stands. Composed after `?`, `c ? t : e` answers `t` or
 * `e`, except that a `t` answering nil falls through to `e`; the bundled
 * `either` takes both branches at once (spec a28/05).
 */
export const IfElse = (
  source: Frame,
  block: Frame,
  receiverState?: ReceiverState,
): Frame => {
  if (source === Frame.nil) return block.runHere(receiverState);
  return source;
};
