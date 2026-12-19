import type { Frame } from "./frame.ts";
import {
  guardAccess,
  noteWrite,
  refuseCommitUnderProbe,
  UncertifiedAccess,
} from "./reference-tracking.ts";

/**
 * The effect-boundary registry for the `A -> B` arrow (occurrence/history
 * 006.17 §3–§4).
 *
 * An arrow is an *effect boundary*, not a write-authority boundary. `A -> B`
 * registers the callback `B` on the value that `A` manages. A later *committed*
 * mutation of that value — by any actor, through any alias — is a new
 * invocation of `B`. Registration does not grant, withhold, or depend on write
 * permission; it does not freeze, copy, or convert the managed value; and it is
 * not a returned-handle permission gate.
 *
 * This module owns the registry and the single notification seam. Every
 * commit site opens with `beforeCommit` and closes with `afterCommit`, and
 * `afterCommit` notifies the written value's subscribers. So every committed
 * mutation of a value notifies its subscribers, at whichever site it lands
 * (`MetaFrame.set`, `setParent` and `match_here`, `replaceMember`, and
 * `FrameArray.collect` and `reset`). A callback registered on a value fires
 * for every actor that writes it and for none that merely fails or rolls back
 * (a refused write throws in `beforeCommit` before it lands, and a functional
 * update writes a *copy* that carries no subscribers).
 *
 * Registering a subscriber is the one commit that does not notify. It writes
 * only the subscriber list, not the value, so it closes with `afterRegister`,
 * which notes the write but fires nothing: an arrow fires on a later committed
 * mutation, never on its own declaration.
 *
 * ## Operational policy (006.17 §4 leaves these to the implementation)
 *
 * - **Registration identity.** Subscribers are keyed by the managed value's
 *   object identity. The same callback registered twice on the same value is
 *   recorded once; distinct callbacks accumulate and fire in registration
 *   order.
 * - **Delivery.** Synchronous, immediately after the write commits, in
 *   registration order. Deterministic, no queue or event loop.
 * - **Callback failure.** A callback that fails does not undo the already
 *   committed mutation and does not stop its siblings. An HC failure is a
 *   returned Frame, observed by the registry only (the mutator is not
 *   interrupted). A host exception thrown by a callback is caught so that the
 *   remaining callbacks and rounds still run; the first such exception is
 *   rethrown once delivery for the outermost commit has finished, so a host
 *   bug is never silently swallowed (PR #475 review). The one exception is a
 *   guard refusal (`UncertifiedAccess`, `reference-tracking.ts`): it is not a
 *   callback failure but the end of the event the commit belongs to, so it
 *   propagates at once and no later callback or round runs.
 * - **Registration is a write of the managed value.** The subscriber list is
 *   part of the value's state: it decides what every later committed write of
 *   the value invokes. So registering is guarded and noted as a write of the
 *   managed value, like any commit, and an event that registers an arrow
 *   conflicts with every event that reads or writes that value.
 * - **Nested mutation / reentrancy.** Every committed mutation is a new
 *   invocation, nested ones included (PR #475 review). While a value's
 *   callbacks are running, a further committed mutation of that same value
 *   does not recurse into the round in flight: it is counted, and each counted
 *   commit is delivered as one more round, in order, after the current round
 *   finishes. A callback that keeps mutating its own value would never
 *   finish, so delivery for one outermost commit is bounded at
 *   `EFFECT_DELIVERY_LIMIT` rounds; past it, delivery stops by throwing a
 *   `RangeError` (`$!.effect-delivery-limit`), as unbounded recursion stops
 *   with a stack overflow. A mutation of a *different* managed value during
 *   delivery fires that value's callbacks immediately, depth first.
 *
 * No cancellation, unsubscription, lifetime, or GC management is modeled:
 * registrations persist, matching 006.17's "defined once, lives forever" model.
 *
 * @module
 */

/** How a registered callback is invoked when its managed value mutates. */
export type EffectInvoker = (callback: Frame, managed: Frame) => Frame;

/** Subscribers registered on one managed value, in registration order. */
const subscribers = new WeakMap<Frame, Frame[]>();

/** Managed values whose callbacks are currently running, to bound reentrancy. */
const firing = new WeakSet<Frame>();

/** Committed nested mutations of a firing value, each owed one more round. */
const pending = new Map<Frame, number>();

/** The most delivery rounds one outermost commit may cause (nested included). */
export const EFFECT_DELIVERY_LIMIT = 65_536;

/**
 * The invoker is installed once by the runtime so this module need not import
 * closure machinery (which would close an import cycle through `frame.ts`).
 * Until it is installed, a registered callback is simply not called.
 */
let invoke: EffectInvoker | undefined;

/** Installs the one callback-invocation strategy (called at startup). */
export function installEffectInvoker(invoker: EffectInvoker): void {
  invoke = invoker;
}

/**
 * Registers `callback` as an effect-boundary observer of `managed`.
 *
 * Idempotent per (managed, callback) pair so re-declaring the same arrow does
 * not multiply invocations. Returns the managed value so the arrow operator can
 * answer it unchanged.
 */
export function registerEffect(managed: Frame, callback: Frame): Frame {
  // Refused before the subscriber list changes, so a refusal registers nothing.
  beforeCommit(managed);
  const existing = subscribers.get(managed);
  if (!existing) {
    subscribers.set(managed, [callback]);
    afterRegister(managed);
    return managed;
  }
  if (existing.includes(callback)) return managed;
  existing.push(callback);
  afterRegister(managed);
  return managed;
}

type PreparedValueWrite = { frame: Frame; prepare: () => void };
const preparedValueWrites: PreparedValueWrite[] = [];

/** Arm a single structural commit after its ordinary validation. */
export function withPreparedValueWrite<T>(
  frame: Frame,
  prepare: () => void,
  work: () => T,
): T {
  const entry = { frame, prepare };
  preparedValueWrites.push(entry);
  try {
    return work();
  } finally {
    const index = preparedValueWrites.indexOf(entry);
    if (index >= 0) preparedValueWrites.splice(index, 1);
  }
}

/** A validated value write, not an effect registration or lookup bookkeeping. */
export function beforeValueCommit(frame: Frame): void {
  beforeCommit(frame);
  const index = preparedValueWrites.findLastIndex((entry) =>
    entry.frame === frame
  );
  if (index >= 0) {
    const [entry] = preparedValueWrites.splice(index, 1);
    entry.prepare();
  }
}

/**
 * Opens a commit to `frame`: guards the write before it lands, so a refusal
 * changes nothing. A commit under a lookup probe throws. Every commit path
 * calls it, then `afterCommit` (or, for a registration, `afterRegister`) once
 * the write has landed (reference-tracking.ts).
 */
export function beforeCommit(frame: Frame): void {
  refuseCommitUnderProbe(frame);
  guardAccess(frame, "write");
}

/**
 * Closes a commit to `frame` after the write has landed: notes the write,
 * then runs the frame's effect subscribers, if it has any. Every commit site
 * closes through here, so every committed mutation notifies. A commit under a
 * lookup probe throws, a path that skipped `beforeCommit` included.
 */
export function afterCommit(frame: Frame): void {
  refuseCommitUnderProbe(frame);
  noteWrite(frame);
  if (hasEffectSubscribers(frame)) notifyEffect(frame);
}
/**
 * Closes a registration on `managed`: notes the write of its subscriber list,
 * and fires nothing. Declaring an arrow is not a mutation of the value it
 * observes, so neither the new callback nor any earlier one runs. A
 * registration under a lookup probe throws, as any commit does.
 */
function afterRegister(managed: Frame): void {
  refuseCommitUnderProbe(managed);
  noteWrite(managed);
}

/** Whether a value carries any effect-boundary subscribers. */
export function hasEffectSubscribers(managed: Frame): boolean {
  return subscribers.has(managed);
}

/**
 * The callbacks a committed mutation of `managed` would invoke, in order.
 * Read by the footprint walk (`access-footprint.ts`): a write to a managed
 * value runs its callbacks, so their effects belong to the writer's event.
 * The list can change only by a registration, which is a write of `managed`,
 * so a certificate that writes `managed` cannot see it change while it runs.
 */
export function effectSubscribersOf(managed: Frame): readonly Frame[] {
  return subscribers.get(managed) ?? [];
}

/**
 * Whether `observer` itself is registered on `managed` by an `A -> B` arrow,
 * so a committed mutation of `managed` invokes it. Another callback on the
 * same value does not count (PR #475 review).
 */
export function isEffectObserver(managed: Frame, observer: Frame): boolean {
  return subscribers.get(managed)?.includes(observer) ?? false;
}

/**
 * Notifies a managed value's subscribers that it committed a mutation.
 *
 * The single seam called from the mutation commit points. It is a no-op for the
 * overwhelming majority of frames, which carry no subscribers, so ordinary
 * construction and mutation pay only a `WeakMap.has` check. A commit to a value
 * already firing is deferred to a later round rather than dropped.
 */
export function notifyEffect(managed: Frame): void {
  if (!subscribers.has(managed) || !invoke) return;
  if (firing.has(managed)) {
    pending.set(managed, (pending.get(managed) ?? 0) + 1);
    return;
  }
  firing.add(managed);
  let thrown: { error: unknown } | undefined;
  try {
    let due = 1;
    for (let rounds = 1; due > 0; rounds++) {
      if (rounds > EFFECT_DELIVERY_LIMIT) {
        throw new RangeError(
          `$!.effect-delivery-limit ${EFFECT_DELIVERY_LIMIT}`,
        );
      }
      due--;
      // Snapshot each round, so an arrow registered by a callback joins the
      // next round rather than the one being delivered.
      for (const callback of [...subscribers.get(managed)!]) {
        try {
          invoke(callback, managed);
        } catch (error) {
          // A refusal ends the event here: no sibling runs after it.
          if (error instanceof UncertifiedAccess) throw error;
          thrown ??= { error };
        }
      }
      due += pending.get(managed) ?? 0;
      pending.delete(managed);
    }
  } finally {
    firing.delete(managed);
    pending.delete(managed);
  }
  if (thrown) throw thrown.error;
}
