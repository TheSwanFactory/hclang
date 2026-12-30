// Direct, not ../frames.ts, whose ../ops.ts needs this module loaded first.
import { Frame } from "../frames/frame.ts";
import { FrameArray } from "../frames/frame-array.ts";
import { FrameBits } from "../frames/frame-bits.ts";
import { FrameSymbol } from "../frames/frame-symbol.ts";
import { BoundMethod } from "../frames/bound-method.ts";
import { FrameLazy } from "../frames/frame-lazy.ts";
import { FrameList } from "../frames/frame-list.ts";
import { FrameResource } from "../frames/frame-resource.ts";
import { FrameScoped } from "../frames/frame-expr.ts";
import type { EvaluationScope } from "../frames/evaluation-scope.ts";
import { inquiry, Unsettled } from "../frames/inquiry.ts";
import { foldAtoms } from "../frames/reread.ts";
import type { ReceiverState } from "../frames/bound-method.ts";
import { weightedLeaves } from "../frames/weighted-path.ts";
import { exceedsBudget, overBudget } from "../frames/size-budget.ts";

/**
 * Iteration is application, twice.
 *
 * Both operators apply each streamed value to the value on their right, and
 * differ only in what becomes of each answer: a reduce keeps it as the receiver
 * for the next value, a map keeps the answers apart. Neither adds a verb, and
 * neither inspects what it was handed, so a text receiver is as ordinary as a
 * closure and there is no second calling convention to learn.
 *
 * Doubling an operator changes what is applied rather than what happens to the
 * answer: the stream widens from values to `[key, value]` tuples, where the key
 * is the symbol that addresses the member. The tuple exists only as an
 * iteration argument; no pair is stored.
 */

/** Pairs an address with the value it names, for one step of a doubled stream. */
const tuple = (key: string, value: Frame): FrameArray =>
  new FrameArray([FrameSymbol.address(key), value]);

/**
 * The complete view of a value: visible properties, then elements by index.
 *
 * Print order and iteration order are the same order, which is what keeps
 * canonical output re-readable as input.
 */
const members = (source: Frame): Frame[] => {
  // A handle (a name, or a closure's argument) lists its target's keys but
  // answers no keyed lookup of its own, so read the values from the target.
  const owner = source.referent();
  const properties = owner.visibleKeys().map((key) =>
    tuple(key, owner.get_here(key))
  );
  const elements = source.elements().map((value, index) =>
    tuple(index.toString(), value)
  );
  return [...properties, ...elements];
};

/**
 * `&` applies each element on its own and keeps the answers apart.
 *
 * A map never accumulates into its receiver (#417): each element is applied
 * to the receiver's collecting copy, a fresh aggregate sharing its members,
 * as applying through an immutable name already does. A reduce may write its
 * fresh intermediate in place because only the final answer escapes; a map
 * answers once per element, so an aggregate that no name holds would
 * otherwise collect every element and be answered each time.
 */
export const MapElements = (
  source: Frame,
  receiver: Frame,
  receiverState?: ReceiverState,
): FrameArray =>
  new FrameArray(
    source.elements().map((value) =>
      receiver.collectingCopy().call(value, Frame.nil, receiverState)
    ),
  );

/**
 * `&|` applies each element on its own, as `&` does, and splices the answers
 * into one fresh array: each answer contributes its elements, in order and
 * shared, and a nil answer contributes nothing (#421). Anything which is not
 * an aggregate is its own single element, so `xs &| {_}` concatenates the
 * aggregates xs holds, and a block that answers nil for some elements filters.
 * An answer that is over the one budget of elements, and longer than the
 * source, is `$!.size-budget &|`. A filter only shortens, so it is never
 * refused, however long its source is.
 */
export const SpliceElements = (
  source: Frame,
  receiver: Frame,
  receiverState?: ReceiverState,
): Frame => {
  const spliced: Frame[] = [];
  const elements = source.elements();
  for (const value of elements) {
    const answer = receiver.collectingCopy().call(
      value,
      Frame.nil,
      receiverState,
    );
    if (answer.is.void) continue;
    // Each answer joins as it would under `+`: a text by its characters
    // (spec a28/10 §3), a number whole (a28/11). Wrap one to keep it whole.
    const operands = answer.operands();
    // The budget is counted as the answers are gathered, so an answer too
    // large is refused before it is built (#663 ruling 1). One no longer than
    // its source multiplies nothing, as a deal of `/` does not.
    const size = spliced.length + operands.length;
    if (size > elements.length && exceedsBudget(size)) return overBudget("&|");
    for (const operand of operands) spliced.push(operand);
  }
  return new FrameArray(spliced);
};

/**
 * `|&` keeps each element its test does not deny, whole and in order (#655).
 *
 * It is `xs &| {(f _) ? {[_]}}` while no test errors: a no drops an element,
 * nil or `[]`, as it is false to `?` (spec a35/04). A test that errors has said neither yes nor no, so
 * which elements belong is not known, and its error is the whole answer. A list that
 * held the error would count it as kept. It only shortens, so it has no budget
 * to pass.
 */
export const KeepElements = (
  source: Frame,
  receiver: Frame,
  receiverState?: ReceiverState,
): Frame => {
  const kept: Frame[] = [];
  for (const value of source.elements()) {
    const answer = receiver.collectingCopy().call(
      value,
      Frame.nil,
      receiverState,
    );
    // What stands for a value may be nil or not, so a claim that turns on it is
    // not settled (spec a31/08), as `?` would leave it.
    if (inquiry()?.standsIn(answer)) throw new Unsettled("|&");
    if (answer.isError()) return answer;
    if (!answer.denies()) kept.push(value);
  }
  return new FrameArray(kept);
};

/**
 * `|` threads each element through the receiver the last step answered.
 *
 * Folding code runs it (#429). A fold applies each element to the answer so
 * far, which is what the evaluator does with terms, so a closure's body is
 * evaluated with the receiver as its first running answer, and a stream
 * holding a walked word is re-read as the closure it spells and folded the
 * same way: `{+ 1} | 5` is `5 + 1`. A fold is not a call, so nothing binds
 * `_` (spec a25/25b §5).
 */
export const ReduceElements = (
  source: Frame,
  receiver: Frame,
  receiverState?: ReceiverState,
  site?: EvaluationScope,
): Frame => {
  // A resource folded into the empty closure is read as one: parsed, not
  // evaluated, so a file can be walked before anything in it runs (#443).
  if (
    // kind test: a resource folded into the empty closure is parsed, not evaluated (#443).
    FrameLazy.quote && receiver instanceof FrameLazy &&
    receiver.size() === 0 && source.referent() instanceof FrameResource
  ) {
    return FrameLazy.quote(source.referent(), site);
  }
  // kind test: a held term resumes in its closure's scope (a25/27e F3).
  const code = source instanceof FrameScoped
    ? source.live()
    : source.referent();
  // A closure folds as its words do, through the element path below (spec
  // a28/10 §1). A method folds against its receiver, which its words alone
  // would lose, so it keeps its own fold until #639 carries the receiver.
  // kind test: a method folds against its receiver (a28/10 §1, #639).
  if (code instanceof BoundMethod) return code.foldFrom(receiver);
  // Only an aggregate is inspected: a stream's elements are produced by
  // reading it, and the read belongs to the fold.
  // kind test: only an aggregate is inspected; a stream is read by the fold itself.
  if (code instanceof FrameList) {
    // A held aggregate walks with its closure's scope, so its words resume
    // there rather than at the site.
    // kind test: a held aggregate walks with its closure's scope.
    const values = (source instanceof FrameScoped ? source : code).elements();
    // A walk is code when it holds a word or a term held with its closure's
    // scope, so `{(…)} & {_}` resumes as `{x}` does.
    if (values.some((value) => value.resumes())) {
      return foldAtoms(values, receiver, site, receiverState);
    }
  }
  // A completion-aware receiver takes the whole stream once (a20 record 20d).
  // HC's sources are finite: an aggregate, or a resource whose read is
  // already buffered within its grant's budget, so `elements()` is bounded
  // and the fold's byte budget then stops accumulation at the limit.
  const writer = receiver.referent();
  // kind test: a completion-aware resource takes the whole stream once (a20/20d).
  if (writer instanceof FrameResource && writer.writesOnCompletion()) {
    // Bits hand out their pieces, and a piece need not be a whole byte, so
    // they are written as the one value they are (20d decision 13).
    const whole = source.referent();
    return writer.foldText(
      // kind test: bits are written as the one value they are (a20/20d decision 13).
      whole instanceof FrameBits ? [whole] : source.elements(),
    );
  }
  return source.reduce(receiver, receiverState);
};

/** `&&` maps the same stream widened to `[key, value]` tuples, as `&` does. */
export const MapMembers = (
  source: Frame,
  receiver: Frame,
  receiverState?: ReceiverState,
): FrameArray =>
  new FrameArray(
    members(source).map((member) =>
      receiver.collectingCopy().call(member, Frame.nil, receiverState)
    ),
  );

/** `||` reduces that widened stream, threading exactly as `|` does. */
export const ReduceMembers = (
  source: Frame,
  receiver: Frame,
  receiverState?: ReceiverState,
): Frame => {
  // A completion-aware receiver takes the named members once as a form, and
  // refuses indexed ones rather than dropping them (a20 record 20d).
  const writer = receiver.referent();
  // kind test: a completion-aware resource takes the members once as a form (a20/20d).
  if (writer instanceof FrameResource && writer.writesOnCompletion()) {
    const owner = source.referent();
    return writer.foldForm(
      owner.visibleKeys().map((key) => [key, owner.get_here(key)] as const),
      source.elements(),
    );
  }
  return Frame.reduceInto(members(source), receiver, receiverState);
};

/** `&&&` maps actual weighted terminals, in the order Size visits them. */
export const MapLeaves = (
  source: Frame,
  receiver: Frame,
  receiverState?: ReceiverState,
): Frame => {
  const leaves = weightedLeaves(source, "&&&");
  if (leaves instanceof Frame) return leaves;
  return new FrameArray(
    leaves.map((leaf) =>
      receiver.collectingCopy().call(leaf, Frame.nil, receiverState)
    ),
  );
};

/** `|||` folds those same terminals through the receiver, without executing source code. */
export const ReduceLeaves = (
  source: Frame,
  receiver: Frame,
  receiverState?: ReceiverState,
): Frame => {
  const leaves = weightedLeaves(source, "|||");
  if (leaves instanceof Frame) return leaves;
  return Frame.reduceInto(leaves, receiver, receiverState);
};
