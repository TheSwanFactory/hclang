import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import { Frame, FrameArray, FrameNumber, FrameString } from "../frames.ts";
import type { ReceiverState } from "../frames/bound-method.ts";
import { AndThen, IfElse, IfThen } from "./conditionals.ts";

class CapturingBlock extends Frame {
  public calls = 0;
  public seen?: ReceiverState;

  public override call(
    _argument: Frame,
    _parameter = Frame.nil,
    receiverState?: ReceiverState,
  ): Frame {
    this.calls += 1;
    this.seen = receiverState;
    return Frame.all;
  }
}

describe("conditionals", () => {
  const receiverState: ReceiverState = {
    receiver: new Frame(),
    mutable: false,
  };

  it("forwards receiver state only to a selected then block", () => {
    const selected = new CapturingBlock();
    const skipped = new CapturingBlock();

    expect(IfThen(Frame.all, selected, receiverState)).toBe(Frame.all);
    expect(selected.seen).toBe(receiverState);
    expect(IfThen(Frame.nil, skipped, receiverState)).toBe(Frame.nil);
    expect(skipped.calls).toEqual(0);
  });

  it("says by `[]` that a branch ran and answered nil, and `??` does not", () => {
    const empty = IfThen(Frame.all, Frame.nil, receiverState);
    expect(empty).not.toBe(Frame.nil);
    expect(empty.denies()).toBe(true);
    expect(AndThen(Frame.all, Frame.nil, receiverState)).toBe(Frame.nil);

    const selected = new CapturingBlock();
    expect(AndThen(Frame.all, selected, receiverState)).toBe(Frame.all);
    expect(selected.seen).toBe(receiverState);
    const skipped = new CapturingBlock();
    expect(AndThen(Frame.nil, skipped, receiverState)).toBe(Frame.nil);
    expect(skipped.calls).toEqual(0);
  });

  it("forwards receiver state only to a selected else block", () => {
    const selected = new CapturingBlock();
    const skipped = new CapturingBlock();

    expect(IfElse(Frame.nil, selected, receiverState)).toBe(Frame.all);
    expect(selected.seen).toBe(receiverState);
    expect(IfElse(Frame.all, skipped, receiverState)).toBe(Frame.all);
    expect(skipped.calls).toEqual(0);
  });

  it("answers a non-nil source itself, as the same frame", () => {
    const skipped = new CapturingBlock();
    const values = [
      new FrameNumber(1),
      new FrameString("value"),
      new FrameArray([]),
    ];
    for (const value of values) {
      expect(IfElse(value, skipped)).toBe(value);
    }
    expect(skipped.calls).toEqual(0);
  });

  it("reads `[]` as a no for `?`, and only nil for `:` (spec a35/04)", () => {
    const empty = new FrameArray([]);
    const skipped = new CapturingBlock();
    expect(IfThen(empty, skipped, receiverState)).toBe(Frame.nil);
    expect(skipped.calls).toEqual(0);
    // A list that holds something, or declares something, is not a no.
    const held = new CapturingBlock();
    IfThen(new FrameArray([new FrameNumber(0)]), held, receiverState);
    IfThen(new FrameArray([], { k: new FrameNumber(1) }), held, receiverState);
    expect(held.calls).toEqual(2);
    // `:` falls through on nil alone, so a branch may answer an empty list.
    const fallback = new CapturingBlock();
    expect(IfElse(empty, fallback, receiverState)).toBe(empty);
    expect(fallback.calls).toEqual(0);
  });
});
