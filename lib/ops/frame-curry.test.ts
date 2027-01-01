import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import { Frame, FrameLazy } from "../frames.ts";
import { evaluate } from "../execute/evaluate.ts";
import type { ReceiverState } from "../frames/bound-method.ts";
import { FrameCurry } from "./frame-curry.ts";

const stateFor = (receiver = new Frame()): ReceiverState => ({
  receiver,
  mutable: true,
});

const inlineCallback = (
  state: ReceiverState,
  source = new FrameLazy([Frame.nil]),
): Frame => {
  const invocation = new Frame();
  invocation.receiverState = state;
  return source.in([invocation]);
};

describe("FrameCurry", () => {
  it("forwards state to a callback evaluated in the same invocation", () => {
    const state = stateFor();
    const original = new FrameLazy([Frame.nil]);
    const callback = inlineCallback(state, original);
    let seen: ReceiverState | undefined;
    const curry = new FrameCurry(
      (_source, _block, receiverState) => {
        seen = receiverState;
        return Frame.nil;
      },
      Frame.all,
      "?",
    ).withReceiverState(state);

    curry.call(callback);

    expect(callback).not.toBe(original);
    expect(seen).toBe(state);
  });

  it("withholds state from an unrelated named helper", () => {
    const state = stateFor();
    const helper = new FrameLazy([Frame.nil]);
    let seen: ReceiverState | undefined;
    const curry = new FrameCurry(
      (_source, _block, receiverState) => {
        seen = receiverState;
        return Frame.nil;
      },
      Frame.all,
      "?",
    ).withReceiverState(state);

    curry.call(helper);

    expect(seen).toBeUndefined();
  });

  it("withholds state from a callback marked by another invocation", () => {
    const captured = stateFor();
    const other = stateFor();
    const callback = inlineCallback(other);
    let seen: ReceiverState | undefined;
    const curry = new FrameCurry(
      (_source, _block, receiverState) => {
        seen = receiverState;
        return Frame.nil;
      },
      Frame.all,
      "?",
    ).withReceiverState(captured);

    curry.call(callback);

    expect(seen).toBeUndefined();
  });
});

describe("a curry, walked (a36/09)", () => {
  const answer = (source: string): string => evaluate(source).at(-1).toString();

  it("walks as its left operand and its operator", () => {
    expect(answer("(1 +) & {_}")).toEqual("[1, +]");
    expect(answer("(1 +) && {_}")).toEqual("[[.0, 1], [.1, +]]");
    expect(answer("((1 +) & {_}) & {“” _}")).toEqual("[“1”, “+”]");
  });

  it("folds back into the curry it was", () => {
    expect(answer("((1 +) & {_}) | ()")).toEqual("(1 +)");
    expect(answer("(((1 +) & {_}) | ()) 2")).toEqual("3");
  });

  it("walks an operator that is written as a name as that name", () => {
    expect(answer("(1 .<) & {_}")).toEqual("[1, .<]");
    expect(answer("(((1 .<) & {_}) | ()) 2")).toEqual("<>");
  });

  it("stays one value where it is counted or joined", () => {
    expect(answer("(1 +).#")).toEqual("1");
    expect(answer("[5, 6] + (1 +)")).toEqual("[5, 6, (1 +)]");
  });
});
