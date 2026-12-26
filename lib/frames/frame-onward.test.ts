import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import { Frame, FrameArray, FrameInt, FrameLazy } from "../frames.ts";
import { placeAlong } from "./frame.ts";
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
  place: number,
): ReceiverState => Object.freeze({ receiver, mutable: false, place });

describe("FrameOnward", () => {
  it("prints as the name `..`", () => {
    const asked = new FrameArray([]);
    expect(new FrameOnward(stateOf(asked, 0), 0).toString()).toEqual(
      "..",
    );
  });

  it("answers `$!.name-missing ..` to what is not a name", () => {
    const asked = new FrameArray([]);
    const onward = new FrameOnward(stateOf(asked, 0), 0);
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
    const { asked } = chain("x", FrameInt.for("7"));
    asked.set("x", FrameInt.for("2"));
    const onward = new FrameOnward(stateOf(asked, 0), 0);
    expect(onward.followed().get("x").toString()).toEqual("7");
    // Found in `next`, there is no place further that holds it.
    const further = new FrameOnward(stateOf(asked, 1), 1);
    expect(further.followed().get("x").is.missing).toBe(true);
  });

  it("never reads an element, which belongs to the frame that holds it", () => {
    const { asked } = chain("x", FrameInt.for("7"));
    const onward = new FrameOnward(stateOf(asked, 0), 0);
    expect(onward.followed().get("0").is.missing).toBe(true);
  });

  it("binds a closure it finds to the same frame, found where it was", () => {
    const method = new CapturingLazy();
    const { asked } = chain("who", method);
    const onward = new FrameOnward(stateOf(asked, 0), 0);
    const found = onward.followed().get("who");
    expect(found).toBeInstanceOf(BoundMethod);
    found.call(Frame.nil);
    expect(method.seen?.receiver).toBe(asked);
    expect(method.seen?.place).toBe(1);
  });

  it("answers no operator when nothing further holds one", () => {
    const asked = new FrameArray([]);
    const onward = new FrameOnward(stateOf(asked, 0), 0);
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
    const { asked } = chain("+", method);
    const onward = new FrameOnward(stateOf(asked, 0), 0);
    const found = onward.declaredOperator("+");
    expect(found).toBeInstanceOf(BoundMethod);
    found?.call(Frame.nil);
    expect(method.seen?.receiver).toBe(asked);
    expect(method.seen?.place).toBe(1);
  });

  it("asks no frame again when the chain is shorter than the place", () => {
    // A call may give its frame another `.^`. Nothing is left to ask then,
    // and the walk must not start over from the front.
    const { asked } = chain("x", FrameInt.for("7"));
    asked.set("x", FrameInt.for("2"));
    const onward = new FrameOnward(stateOf(asked, 5), 5);
    expect(onward.followed().get("x").is.missing).toBe(true);
  });
});

describe("placeAlong", () => {
  it("counts the steps along `.^`, and has none for a frame not on it", () => {
    const { asked, next } = chain("x", FrameInt.for("7"));
    expect(placeAlong(asked, asked)).toBe(0);
    expect(placeAlong(asked, next)).toBe(1);
    expect(placeAlong(asked, new FrameArray([]))).toBeUndefined();
  });
});

describe("BoundMethod: the place a closure was found", () => {
  for (const key of ["who", "set_"]) {
    it(`is carried into a call of \`${key}\`, on a copy or not`, () => {
      const method = new CapturingLazy();
      const receiver = new FrameArray([]);
      new BoundMethod(method, receiver, false, methodEffect(key), undefined, 2)
        .call(Frame.nil);
      expect(method.seen?.receiver === receiver).toBe(key === "who");
      expect(method.seen?.place).toBe(2);
    });
  }

  it("is kept by a method that gives up its authority", () => {
    const method = new CapturingLazy();
    const receiver = new FrameArray([]);
    new BoundMethod(method, receiver, true, methodEffect("who"), undefined, 1)
      .withoutAuthority().call(Frame.nil);
    expect(method.seen?.place).toBe(1);
  });
});
