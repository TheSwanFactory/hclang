import { Frame } from "./frame.ts";
import type { FrameLazy } from "./frame-lazy.ts";
import type { MethodEffect } from "./effect-marker.ts";

/** Runtime brand for receiver writes authorized only by BoundMethod. */
const RECEIVER_WRITE_AUTHORIZED = Symbol("receiverWriteAuthorized");

/**
 * Per-invocation receiver capability selected by a bound method.
 *
 * `receiver` is the exact read target, `mutable` controls how a bare sibling
 * method is rebound, and `lexicalContext` is the scope of the read that
 * produced the method, which supplies the call's evaluation roots but never its
 * names (#400). `foundIn` is the frame the lookup found the method in, the
 * receiver or one further along its walk, which is where `..` goes on looking
 * from (#677). The private symbol is present only when this invocation may
 * write its receiver.
 */
export type ReceiverState = {
  readonly receiver: Frame;
  readonly mutable: boolean;
  readonly lexicalContext?: Frame;
  readonly foundIn?: Frame;
  readonly [RECEIVER_WRITE_AUTHORIZED]?: true;
};

const receiverState = (
  receiver: Frame,
  mutable: boolean,
  lexicalContext: Frame | undefined,
  foundIn: Frame | undefined,
  writeAuthorized: boolean,
): ReceiverState => {
  const state: ReceiverState = writeAuthorized
    ? {
      receiver,
      mutable,
      lexicalContext,
      foundIn,
      [RECEIVER_WRITE_AUTHORIZED]: true,
    }
    : { receiver, mutable, lexicalContext, foundIn };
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
    private readonly lexicalContext?: Frame,
    private readonly foundIn?: Frame,
  ) {
    super();
  }

  /**
   * Where `..` goes on looking from in a call that runs on `receiver`. A
   * method found in the receiver itself is found in whatever the call runs
   * on, a functional update's copy included, which is not on the walk of the
   * frame it was copied from.
   */
  private foundFor(receiver: Frame): Frame | undefined {
    return this.foundIn === this.receiverTarget ? receiver : this.foundIn;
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
   * A method held by a name, an element or an argument holds its receiver as
   * a value, not as the place it was read through, so it carries no write
   * authority (spec a25/27a §2.3): `.m x_.set_; m 9` leaves `x_` as it was.
   */
  public override withoutAuthority(): Frame {
    return this.mutable
      ? new BoundMethod(
        this.method,
        this.receiverTarget,
        false,
        this.effect,
        this.lexicalContext,
        this.foundIn,
      )
      : this;
  }

  /** What a binding stores is the method without its receiver's authority. */
  public override forBinding(): Frame {
    return this.withoutAuthority();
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

  /** A method is a claim about its receiver (spec a31/08). */
  public override asContrast(): Frame {
    return BoundMethod.ask(this);
  }

  /** What answers a claim, installed with `FrameLazy.ask`. */
  public static ask: (claim: Frame) => Frame = () =>
    Frame.error("$!.claim-solver-unavailable");

  /** The method called with `value` as its argument, a name included. */
  public test(value: Frame): Frame {
    const state = this.receiverStateForCall();
    return this.answer(this.method.test(value, state), state);
  }

  public override call(argument: Frame, _parameter = Frame.nil): Frame {
    const state = this.receiverStateForCall();
    // The parameter slot stays the nil placeholder of an ordinary closure call.
    // Passing the method here would put the shared body ahead of the receiver in
    // the lookup order, and a shared body's captured scope is whichever instance
    // was built last, so a method would read another instance's fields.
    const result = this.method.call(argument, Frame.nil, state);
    return this.answer(result, state);
  }

  /** A method run as a branch evaluates its body there (spec a28/08 §1). */
  public override runHere(): Frame {
    return this.method.runHere(this.receiverStateForFold());
  }

  /**
   * `m | r` folds the method's body from `r` as any closure's body folds
   * (a25/25b §5): a fold is not a call, so it may read its receiver and never
   * writes it, and it answers what the body answers (spec a25/27a §2.7).
   */
  public foldFrom(receiver: Frame): Frame {
    return this.method.foldFrom(receiver, this.receiverStateForFold());
  }

  /** The receiver a fold or a branch reads, without authority to write it. */
  private receiverStateForFold(): ReceiverState {
    return receiverState(
      this.receiverTarget,
      false,
      this.lexicalContext,
      this.foundIn,
      false,
    );
  }

  /** What a call answers once the body has: the receiver, or the value. */
  private answer(result: Frame, state: ReceiverState): Frame {
    // A mutating method answers its receiver, unless it answered an error. A
    // diagnostic failure such as `$!.name-missing` carries the same flag.
    // Preserve referent checks for programmatic reference wrappers (011.20).
    if (result.isFailedResult() || result.referent().isError()) return result;
    return this.isMutating() ? state.receiver.withoutAuthority() : result;
  }

  /** Selects the one typed receiver capability this call runs with. */
  private receiverStateForCall(): ReceiverState {
    if (!this.isMutating()) {
      // A non-mutating method may read the receiver, but a bare sibling mutator
      // must remain functional even when this method was reached mutably.
      return receiverState(
        this.receiverTarget,
        false,
        this.lexicalContext,
        this.foundIn,
        false,
      );
    }
    if (this.mutable) {
      return receiverState(
        this.receiverTarget,
        true,
        this.lexicalContext,
        this.foundIn,
        true,
      );
    }

    // Only the receiver is copied now, holding its members a second time. A
    // member is copied when a write is about to land on it, so whatever the
    // call never writes keeps its identity (#401, spec a25/27a §1). Any other
    // write the body makes is decided by its own place (spec a25/27e T4).
    const target = this.receiverTarget.writeCopy();
    return receiverState(
      target,
      true,
      this.lexicalContext,
      this.foundFor(target),
      true,
    );
  }
}
