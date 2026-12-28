import { Frame, placeAlong } from "./frame.ts";
import { FrameHandle } from "./frame-handle.ts";
import { FrameNote } from "./frame-note.ts";
import { countOrRefusal } from "./declared-protocol.ts";
import { BoundMethod, type ReceiverState } from "./bound-method.ts";
import { methodEffect } from "./effect-marker.ts";
import type { MetaFrame } from "./meta-frame.ts";

/**
 * The frame a closure runs on, read from the place after the one the closure
 * was found in (#677).
 *
 * A lookup through it takes the walk every dotted name takes: the frame that
 * was asked, then along its `.^`, then HC's own table. No frame answers until
 * the walk has passed the place the running closure was found at, so the walk
 * only goes forward. A closure it finds runs on the same frame, with the
 * authority the running call was given and no more, and knows the place it was
 * found at in turn.
 *
 * The running closure is what asks, so a `_name` further along answers, as it
 * does by its bare name. A `__name` belongs to the frame that holds it, and
 * every frame asked here is another one.
 */
class OnwardHandle extends FrameHandle {
  constructor(
    private readonly state: ReceiverState,
    private readonly place: number,
  ) {
    super(state.receiver, state.mutable, state.lexicalContext);
  }

  protected override lookup_passes(): number {
    return this.place + 1;
  }

  /** Visibility is graded from the frame the closure runs on. */
  public override get(key: string, _origin?: MetaFrame): Frame {
    return super.get(key, this.state.receiver);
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
      placeAlong(this.state.receiver, owner as Frame),
    );
  }

  /**
   * A size is looked for as any name is, and then HC's own rule answers. What
   * is found runs when it is a closure of this frame. Anything else is a value,
   * another frame's closure included, as a declared size takes it.
   */
  public override sizeFor(key: string): Frame {
    const receiver = this.state.receiver;
    const found = this.get(key);
    if (found.is.missing) return receiver.referent().ownSizeFor(key);
    const runs = found instanceof BoundMethod &&
      found.receiverFrame() === receiver;
    const answer = runs ? found.call(Frame.nil) : found;
    return countOrRefusal(answer.referent(), key);
  }

  /** `.!` is looked for as any name is, and a closure found runs at once. */
  public override opposite(): Frame | undefined {
    const found = this.get("!");
    if (found.is.missing) return undefined;
    return found instanceof BoundMethod ? found.call(Frame.nil) : found;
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
 * an operator or a size is looked for the same way. By itself it names nothing:
 * it is the name `..`, as `.` is the name `.`, and anything else that is asked
 * of it, or that stores it, gets the `$!.name-missing ..` that `..` answers
 * anywhere else.
 */
export class FrameOnward extends Frame {
  private readonly onward: OnwardHandle;

  /**
   * @param state The receiver state of the running call.
   * @param place How many steps along `.^` the running closure was found.
   */
  constructor(state: ReceiverState, place: number) {
    super();
    this.onward = new OnwardHandle(state, place);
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

  public override sizeFor(key: string): Frame {
    return this.onward.sizeFor(key);
  }

  /** `?:` asks what `..` is, and not what it reads. */
  public override asContrast(): Frame {
    return FrameOnward.unnamed(this);
  }

  public override followed(): Frame {
    return this.onward;
  }

  public override declaredOperator(key: string): Frame | undefined {
    return this.onward.declaredOperator(key);
  }

  public override opposite(): Frame | undefined {
    return this.onward.opposite();
  }

  public override toString(): string {
    return "..";
  }
}
