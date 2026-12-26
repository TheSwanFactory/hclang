import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import { Frame, FrameArray, FrameInt, FrameLazy } from "../frames.ts";
import { BoundMethod, type ReceiverState } from "./bound-method.ts";
import { methodEffect } from "./effect-marker.ts";
import { FrameOnward } from "./frame-onward.ts";

/** A closure that captures the receiver state its call was given. */
class CapturingLazy extends FrameLazy {
  public seen?: ReceiverState;

  constructor() {
    super([Frame.nil]);
  }

  public override call(
    _argument: Frame,
    _parameter: Frame = Frame.nil,
    state?: ReceiverState,
  ): Frame {
    this.seen = state;
    return Frame.nil;
  }
}

/** `next` holding `key`, and `asked` with `next` as its `.^`. */
const chain = (
  key: string,
  held: Frame,
): { asked: FrameArray; next: FrameArray } => {
  const next = new FrameArray([]);
  next.set(key, held);
  const asked = new FrameArray([FrameInt.for("1")]);
  asked.setParent(next);
  return { asked, next };
};

const stateOf = (
  receiver: Frame,
  foundIn: Frame,
  mutable = false,
): ReceiverState => Object.freeze({ receiver, mutable, foundIn });

describe("FrameOnward", () => {
  it("prints as the name `..`", () => {
    const asked = new FrameArray([]);
    expect(new FrameOnward(stateOf(asked, asked), asked).toString()).toEqual(
      "..",
    );
  });

  it("answers `$!.name-missing ..` to what is not a name", () => {
    const asked = new FrameArray([]);
    const onward = new FrameOnward(stateOf(asked, asked), asked);
    for (
      const answer of [
        onward.apply(FrameInt.for("5"), Frame.nil),
        onward.forBinding(),
        onward.sizeFor(Frame.kCOUNT),
      ]
    ) {
      expect(answer.toString()).toEqual("$!.name-missing ..");
      expect(answer.isError()).toBe(true);
    }
  });

  it("reads a name from the frame after the one the closure was found in", () => {
    const { asked, next } = chain("x", FrameInt.for("7"));
    asked.set("x", FrameInt.for("2"));
    const onward = new FrameOnward(stateOf(asked, asked), asked);
    expect(onward.followed().get("x").toString()).toEqual("7");
    // Found in `next`, there is no place further that holds it.
    const further = new FrameOnward(stateOf(asked, next), next);
    expect(further.followed().get("x").is.missing).toBe(true);
  });

  it("never reads an element, which belongs to the frame that holds it", () => {
    const { asked } = chain("x", FrameInt.for("7"));
    const onward = new FrameOnward(stateOf(asked, asked), asked);
    expect(onward.followed().get("0").is.missing).toBe(true);
  });

  it("binds a closure it finds to the same frame, found where it was", () => {
    const method = new CapturingLazy();
    const { asked, next } = chain("who", method);
    const onward = new FrameOnward(stateOf(asked, asked), asked);
    const found = onward.followed().get("who");
    expect(found).toBeInstanceOf(BoundMethod);
    found.call(Frame.nil);
    expect(method.seen?.receiver).toBe(asked);
    expect(method.seen?.foundIn).toBe(next);
  });

  it("answers no operator when nothing further holds one", () => {
    const asked = new FrameArray([]);
    const onward = new FrameOnward(stateOf(asked, asked), asked);
    // A bare interpreter has no table of its own to ask.
    const table = Frame.globals;
    Frame.globals = Frame.missing;
    try {
      expect(onward.declaredOperator("+")).toBeUndefined();
    } finally {
      Frame.globals = table;
    }
  });

  it("finds an operator the next frame holds", () => {
    const method = new CapturingLazy();
    const { asked, next } = chain("+", method);
    const onward = new FrameOnward(stateOf(asked, asked), asked);
    const found = onward.declaredOperator("+");
    expect(found).toBeInstanceOf(BoundMethod);
    found?.call(Frame.nil);
    expect(method.seen?.foundIn).toBe(next);
  });
});

describe("BoundMethod: where a closure was found", () => {
  it("is carried into the call", () => {
    const method = new CapturingLazy();
    const receiver = new FrameArray([]);
    const next = new FrameArray([]);
    new BoundMethod(
      method,
      receiver,
      false,
      methodEffect("who"),
      undefined,
      next,
    )
      .call(Frame.nil);
    expect(method.seen?.foundIn).toBe(next);
  });

  it("is the copy, when a functional update runs on a copy of the receiver", () => {
    const method = new CapturingLazy();
    const receiver = new FrameArray([]);
    new BoundMethod(
      method,
      receiver,
      false,
      methodEffect("set_"),
      undefined,
      receiver,
    ).call(Frame.nil);
    expect(method.seen?.receiver).not.toBe(receiver);
    expect(method.seen?.foundIn).toBe(method.seen?.receiver);
  });

  it("stays the next frame, when a functional update runs on a copy", () => {
    const method = new CapturingLazy();
    const receiver = new FrameArray([]);
    const next = new FrameArray([]);
    new BoundMethod(
      method,
      receiver,
      false,
      methodEffect("set_"),
      undefined,
      next,
    ).call(Frame.nil);
    expect(method.seen?.foundIn).toBe(next);
  });
});
