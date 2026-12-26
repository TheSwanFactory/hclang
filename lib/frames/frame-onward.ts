import { Frame } from "./frame.ts";
import { FrameHandle } from "./frame-handle.ts";
import { FrameNote } from "./frame-note.ts";
import { BoundMethod, type ReceiverState } from "./bound-method.ts";
import { methodEffect } from "./effect-marker.ts";
import type { MetaFrame } from "./meta-frame.ts";

/**
 * The frame a closure runs on, read from the place after the one the closure
 * was found in (#677).
 *
 * A lookup through it takes the walk every dotted name takes: the frame that
 * was asked, then along its `.^`, then HC's own table. No frame answers until
 * the walk has passed the one the running closure was found in, so the walk
 * only goes forward. A closure it finds runs on the same frame, with the
 * authority the running call was given and no more, and knows where it was
 * found in turn.
 */
class OnwardHandle extends FrameHandle {
  constructor(
    private readonly state: ReceiverState,
    private readonly after: Frame,
  ) {
    super(state.receiver, state.mutable, state.lexicalContext);
  }

  protected override lookup_resume(): Frame {
    return this.after;
  }

  /** Only along `.^`: the scope a frame was written in supplies no names. */
  protected override lookup_links(): Frame[] {
    const receiver = this.state.receiver;
    return receiver.hasDeclaredParent() ? [receiver.parent] : [];
  }

  protected override lookup_result(
    value: Frame,
    key: string,
    owner: MetaFrame = this,
  ): Frame {
    if (!value.isClosure() || Frame.isIndexKey(key)) return value;
    return new BoundMethod(
      value,
      this.state.receiver,
      this.state.mutable,
      methodEffect(key),
      this.state.lexicalContext,
      (owner as Frame).referent(),
    );
  }

  /** An operator is looked for as any name is, HC's own table included. */
  public override declaredOperator(key: string): Frame | undefined {
    const found = this.get(key);
    return found.is.missing ? undefined : found;
  }
}

/**
 * What `..` answers in a closure that a name found.
 *
 * A name applied to it, `.. .x`, is looked for from the next place along, and
 * an operator is looked for the same way. By itself it names nothing: it is
 * the name `..`, as `.` is the name `.`, and anything else that is asked of
 * it, or that stores it, gets the `$!.name-missing ..` that `..` answers
 * anywhere else.
 */
export class FrameOnward extends Frame {
  private readonly onward: OnwardHandle;

  /**
   * @param state The receiver state of the running call.
   * @param after The frame the running closure was found in.
   */
  constructor(state: ReceiverState, after: Frame) {
    super();
    this.onward = new OnwardHandle(state, after);
  }

  /** The failure of `..` where it names nothing. */
  public static unnamed(where: Frame): Frame {
    return FrameNote.key("..", where);
  }

  /** A name reads on through this; `.. 5` has nothing to apply. */
  public override apply(_argument: Frame, _parameter: Frame): Frame {
    return FrameOnward.unnamed(this);
  }

  /** `..` reads and calls, so nothing ever holds it. */
  public override forBinding(): Frame {
    return FrameOnward.unnamed(this);
  }

  public override sizeFor(_key: string): Frame {
    return FrameOnward.unnamed(this);
  }

  public override followed(): Frame {
    return this.onward;
  }

  public override declaredOperator(key: string): Frame | undefined {
    return this.onward.declaredOperator(key);
  }

  public override toString(): string {
    return "..";
  }
}
