import { Frame } from "./frame.ts";
import type { FrameLazy } from "./frame-lazy.ts";
import type { MethodEffect } from "./effect-marker.ts";
import type { EvaluationScope } from "./evaluation-scope.ts";
import type { Loan } from "./loan.ts";
import { versionOf } from "./reference-tracking.ts";

/** Runtime brand for receiver writes authorized only by BoundMethod. */
const RECEIVER_WRITE_AUTHORIZED = Symbol("receiverWriteAuthorized");

/**
 * Per-invocation receiver capability selected by a bound method.
 *
 * `receiver` is the exact read target, `mutable` controls how a bare sibling
 * method is rebound, `copyOnWrite` records the aggregate graph isolated for an
 * outer functional update, and `lexicalContext` is the scope of the read that
 * produced the method, which supplies the call's evaluation roots but never its
 * names (#400). The private symbol is present only when this invocation may
 * write its receiver.
 */
export type ReceiverState = {
  readonly receiver: Frame;
  readonly mutable: boolean;
  readonly copyOnWrite?: WeakSet<Frame>;
  readonly lexicalContext?: Frame;
  readonly [RECEIVER_WRITE_AUTHORIZED]?: true;
};

const receiverState = (
  receiver: Frame,
  mutable: boolean,
  copyOnWrite: WeakSet<Frame> | undefined,
  lexicalContext: Frame | undefined,
  writeAuthorized: boolean,
): ReceiverState => {
  const state: ReceiverState = writeAuthorized
    ? {
      receiver,
      mutable,
      copyOnWrite,
      lexicalContext,
      [RECEIVER_WRITE_AUTHORIZED]: true,
    }
    : { receiver, mutable, copyOnWrite, lexicalContext };
  return Object.freeze(state);
};

/** Extracts the receiver only from write authority minted in this module. */
export const authorizedReceiverWriteTarget = (
  state: unknown,
): Frame | undefined => {
  if (typeof state !== "object" || state === null) return undefined;
  const candidate = state as ReceiverState;
  return candidate[RECEIVER_WRITE_AUTHORIZED] === true &&
      candidate.receiver instanceof Frame
    ? candidate.receiver
    : undefined;
};

/**
 * A method paired with the receiver it runs against.
 *
 * Binding a method to a receiver is a statement about the receiver role, not
 * about handles; a handle is merely where the binding is discovered. The
 * receiver travels to the body as an explicit argument, so the shared closure
 * is neither copied nor mutated and stays reusable across calls.
 *
 * Two rules follow from the method's declared effect and the handle's declared
 * mutability:
 *
 * - A mutating method reached through a mutable handle acts on the receiver
 *   itself, and the call evaluates to that receiver.
 * - A mutating method reached through an immutable handle is a functional
 *   update: it acts on an instance copy, leaving the original untouched at any
 *   depth, and the call evaluates to the new value.
 *
 * A non-mutating method evaluates to whatever its body produced.
 */
export class BoundMethod extends Frame {
  constructor(
    private readonly method: FrameLazy,
    private readonly receiverTarget: Frame,
    private readonly mutable: boolean,
    private readonly effect: MethodEffect,
    private readonly copyOnWrite?: WeakSet<Frame>,
    private readonly lexicalContext?: Frame,
    private readonly loan?: Loan,
  ) {
    super();
  }

  /**
   * A method walks as its closure does, the atoms of its body (#429), so a
   * method read through its receiver, `e.cells`, can be inspected without
   * being called. The receiver is not an atom, and the walk never reaches it.
   */
  public override elements(): Frame[] {
    return this.method.elements();
  }

  /** Whether this method was declared to mutate the frame it runs against. */
  public isMutating(): boolean {
    return this.effect.mutating;
  }

  /** The frame this method was bound to, before any functional-update copy. */
  public receiverFrame(): Frame {
    return this.receiverTarget;
  }

  /** Whether the handle this method was reached through claims mutability. */
  public hasMutableReceiver(): boolean {
    return this.mutable;
  }

  /** The shared closure this binding runs. */
  public methodBody(): FrameLazy {
    return this.method;
  }

  /**
   * The scope a call would run the body in, with the receiver capability a
   * call would select, without running the body (`access-footprint.ts`). The
   * selection is the real one: a functional update's scope reads its instance
   * copy as receiver, so a walk over it sees writes land on the copy.
   */
  public scopeForCall(argument: Frame): EvaluationScope | Frame {
    if (this.loan && this.mutable && this.isMutating()) {
      return Frame.error("$!.copy-on-write-boundary loan");
    }
    const state = this.receiverStateForCall();
    if (state instanceof Frame) return state;
    return this.method.scopeForCall(argument, Frame.nil, state);
  }

  /**
   * A bound method is identical to another binding of the same method to the
   * same receiver (spec a25/11, R1-6), so `C.m === C.m` holds although each
   * read binds afresh.
   */
  public override identical(other: Frame): Frame {
    const right = other.referent();
    return right instanceof BoundMethod && right.method === this.method &&
        right.receiverTarget.referent() === this.receiverTarget.referent()
      ? Frame.all
      : Frame.nil;
  }

  public override call(argument: Frame, _parameter = Frame.nil): Frame {
    if (this.loan && this.mutable && this.isMutating()) {
      const prepared = this.loan.prepare(this.receiverTarget);
      if (!prepared) return Frame.error("$!.copy-on-write-boundary loan");
      const version = versionOf(prepared.copy);
      let published = false;
      try {
        const state = receiverState(
          prepared.copy,
          true,
          new WeakSet([prepared.copy]),
          this.lexicalContext,
          true,
        );
        const result = this.method.call(argument, Frame.nil, state);
        if (versionOf(prepared.copy) !== version) {
          prepared.publish();
          published = true;
          return this.answer(result, state);
        }
        return result.isFailedResult() ? result : this.receiverTarget;
      } finally {
        if (!published) prepared.discard();
      }
    }
    const state = this.receiverStateForCall();
    if (state instanceof Frame) return state;
    // The parameter slot stays the nil placeholder of an ordinary closure call.
    // Passing the method here would put the shared body ahead of the receiver in
    // the lookup order, and a shared body's captured scope is whichever instance
    // was built last, so a method would read another instance's fields.
    const result = this.method.call(argument, Frame.nil, state);
    return this.answer(result, state);
  }

  /** `call`, one statement at a time (`FrameLazy.steps`). */
  public *steps(
    argument: Frame,
    _parameter = Frame.nil,
  ): Generator<Frame, Frame> {
    if (this.loan && this.mutable && this.isMutating()) {
      const error = Frame.error("$!.copy-on-write-boundary loan");
      yield error;
      return error;
    }
    const state = this.receiverStateForCall();
    if (state instanceof Frame) {
      yield state;
      return state;
    }
    const result = yield* this.method.steps(argument, Frame.nil, state);
    return this.answer(result, state);
  }

  /** What a call answers once the body has: the receiver, or the value. */
  private answer(result: Frame, state: ReceiverState): Frame {
    // A mutating method answers its receiver, unless it answered an error. A
    // diagnostic failure such as `$!.name-missing` carries the same flag.
    // Preserve referent checks for programmatic reference wrappers (011.20).
    if (result.isFailedResult() || result.referent().isError()) return result;
    return this.isMutating() ? state.receiver : result;
  }

  /** Selects one typed receiver capability or refuses a shared-state write. */
  private receiverStateForCall(): ReceiverState | Frame {
    if (!this.isMutating()) {
      // A non-mutating method may read the receiver, but a bare sibling mutator
      // must remain functional even when this method was reached mutably.
      return receiverState(
        this.receiverTarget,
        false,
        this.copyOnWrite,
        this.lexicalContext,
        false,
      );
    }
    if (this.mutable) {
      if (
        this.copyOnWrite && !this.copyOnWrite.has(this.receiverTarget)
      ) {
        return Frame.error(
          `$!.copy-on-write-boundary .${this.effect.name}`,
        );
      }
      return receiverState(
        this.receiverTarget,
        true,
        this.copyOnWrite,
        this.lexicalContext,
        true,
      );
    }

    // Only the receiver is copied now. A member is copied when a write is
    // about to land on it, so whatever the call never writes keeps its
    // identity (#401).
    const target = this.receiverTarget.instanceCopy();
    const copyOnWrite = this.copyOnWrite ?? new WeakSet<Frame>();
    copyOnWrite.add(target);
    return receiverState(
      target,
      true,
      copyOnWrite,
      this.lexicalContext,
      true,
    );
  }
}
