/**
 * FOIST 19a observer contract across Frames, including zero arity, sharing,
 * exact Counts and error propagation. The old alternating residual
 * and two-load reconstruction are no longer public observers.
 */
import { expect } from "@std/expect";
import { Frame, FrameArray, FrameCount, FrameString } from "../frames.ts";
import { constructDenum } from "../execute/denum-prologue.ts";
import {
  type DenumReading,
  observeDenum,
  tryDenumState,
} from "./fourth-hash.ts";

const counts = (...ns: bigint[]): FrameArray =>
  new FrameArray(ns.map((n) => new FrameCount(n)));

const state = (frame: Frame): DenumReading => {
  const observed = tryDenumState(frame);
  if (!observed) throw new Error("not a raw Denum: " + frame);
  return observed;
};

Deno.test("FOIST 19a: immediate child Sizes construct unnormalized Denums", () => {
  const xs = new FrameArray([new FrameCount(5n), new FrameString("hello")]);
  expect(state(xs.sizeFor("###"))).toEqual({
    count: 2n,
    loads: [5n, 5n],
  });

  expect(xs.sizeFor("#").toString()).toEqual("2");
  expect(xs.sizeFor("##").toString()).toEqual("10");
});

Deno.test("FOIST 19a: Count-zero and nil are distinct from zero load", () => {
  expect(Frame.nil.sizeFor("###")).toBe(Frame.nil);
  const empty = counts();
  expect(state(empty.sizeFor("###"))).toEqual({ count: 0n, loads: [] });

  const singleZero = counts(0n);
  expect(state(singleZero.sizeFor("###"))).toEqual({
    count: 1n,
    loads: [1n],
  });
});

Deno.test("#623: a Denum's Count is its number of children, its rank apart", () => {
  const d = constructDenum([new FrameCount(3n), new FrameCount(1n)]);
  expect(state(d.sizeFor("###"))).toEqual({ count: 2n, loads: [3n, 1n] });
  expect(state(d)).toEqual({ count: 2n, loads: [3n, 1n] });
  const ranked = constructDenum(
    [new FrameCount(3n), new FrameCount(1n), new FrameCount(4n)],
    new FrameCount(1n),
  );
  expect(ranked.sizeFor("#").toString()).toEqual("3");
  expect(state(ranked)).toEqual({ phase: 1n, rank: 1n, loads: [7n, 1n] });
});

Deno.test("FOIST 19a: distinct raw loads remain distinct", () => {
  const d = counts(3n, 1n);
  const shift = counts(7n, 5n);

  expect(state(d.sizeFor("###")).loads).not.toEqual(
    state(shift.sizeFor("###")).loads,
  );
});

Deno.test("FOIST 19a: sharing is counted per occurrence, cycles propagate", () => {
  const shared = counts(3n, 1n);
  const parent = new FrameArray([shared, shared]);
  expect(parent.sizeFor("##").toString()).toEqual("8");
  expect(state(observeDenum(parent))).toEqual({ count: 2n, loads: [4n, 4n] });
  const cycle = new FrameArray([]);
  cycle.collect(cycle);
  expect(cycle.sizeFor("##").toString()).toContain("cyclic-aggregate");
  expect(cycle.sizeFor("###").toString()).toContain("cyclic-aggregate");
});
