// Direct, not ../frames.ts, whose ../ops.ts needs this module loaded first.
import { Frame } from "../frames/frame.ts";
import type { ReceiverState } from "../frames/bound-method.ts";
import { inquiry } from "../frames/inquiry.ts";

/**
 * `??` is "and then": a source that is not a no answers its right operand run
 * where it stands, and a no, nil or `[]`, answers nil (spec a35/04). The
 * operand need not be a closure: a closure folds its body from nil, so `_` in a
 * branch reads what it reads around it, and any other value answers itself, so
 * `5 ?? {3}` and `5 ?? 3` both answer `3` (spec a21/05, a28/08 §1).
 */
export const AndThen = (
  source: Frame,
  block: Frame,
  receiverState?: ReceiverState,
): Frame => {
  if (!source.denies()) return block.runHere(receiverState);
  return Frame.nil;
};

/**
 * `?` is `??` that says whether its branch ran: a branch that answers nil
 * answers `[]`, so nil means only that the source was a no. A `:` after it
 * therefore runs for a no and for nothing else, and `c ? t : e` runs one branch.
 * In a claim the branch may answer what stands for nil and for other values, so
 * the claim is asked what is caught.
 */
export const IfThen = (
  source: Frame,
  block: Frame,
  receiverState?: ReceiverState,
): Frame => {
  if (source.denies()) return Frame.nil;
  const answer = block.runHere(receiverState);
  if (answer === Frame.nil) return Frame.no();
  return inquiry()?.caught(answer) ?? answer;
};

/**
 * `:` is "or else": a value that is not nil answers itself, and only nil runs
 * the fallback where it stands, so `[]` answers itself. After `?` it runs only
 * when the condition was a no. After `??` it also runs when the branch answered
 * nil.
 */
export const IfElse = (
  source: Frame,
  block: Frame,
  receiverState?: ReceiverState,
): Frame => {
  if (source === Frame.nil) return block.runHere(receiverState);
  return source;
};
