import { expect } from "@std/expect";
import { Frame, FrameArray, FrameExpr } from "../frames.ts";
import { FrameHandle } from "../frames/frame-handle.ts";
import { HC_SOURCES } from "../bundle/hc-sources.ts";
import { evaluate } from "./evaluate.ts";
import {
  constructDenum,
  DENUM_SOURCE,
  denumClass,
  loadDenumClass,
} from "./denum-prologue.ts";
import {
  type DenumReading,
  observeDenum,
  tryDenumState,
} from "../frames/fourth-hash.ts";
import {
  answerOfLast as value,
  countOf as count,
  denumOf as denum,
} from "../test-helpers.test.ts";

const state = (d: Frame): DenumReading => {
  const observed = tryDenumState(d);
  if (!observed) throw new Error("not a genuine Denum: " + d);
  return observed;
};

Deno.test("FOIST 19a: the third hash installs the HC class in a bare evaluator", () => {
  expect(evaluate("X <- './hc/denum.hc'; X").toString()).toContain("$!");
  expect(state(value("[5, 3, 7].###"))).toEqual({
    count: 3n,
    loads: [5n, 3n, 7n],
  });
  expect(denumClass().className()).toEqual("FrameLazy");
  expect(HC_SOURCES.has(DENUM_SOURCE)).toEqual(true);
});

Deno.test("#623: a Denum's Count is its number of children", () => {
  const d = denum([3n, 1n]);
  expect(state(d)).toEqual({ count: 2n, loads: [3n, 1n] });
  expect(state(d.sizeFor("###"))).toEqual(state(d));
  expect(denum([3n, 1n]).equals(d)).toBe(Frame.all);
  expect(denum([1n, 3n]).equals(d)).toBe(Frame.nil);
  expect(d.sizeFor("#").toString()).toEqual("2");
  expect(d.sizeFor("##").toString()).toEqual("4");
});

Deno.test("#623: the empty Denum, and rank-zero application appends", () => {
  const empty = denum([]);
  expect(state(empty)).toEqual({ count: 0n, loads: [] });

  const applied = FrameExpr.answeredValue(
    new FrameHandle(empty, false).call(count(3n)),
  ).referent();
  expect(state(applied)).toEqual({ count: 1n, loads: [3n] });
  const next = FrameExpr.answeredValue(
    new FrameHandle(applied, false).call(count(5n)),
  ).referent();
  expect(state(next)).toEqual({ count: 2n, loads: [3n, 5n] });
  expect(state(empty)).toEqual({ count: 0n, loads: [] });
});

Deno.test("#623: ranked application adds at the phase's address", () => {
  const d = denum([3n, 1n], 1n);
  expect(tryDenumState(d)).toEqual({ phase: 0n, rank: 1n, loads: [3n, 1n] });
  const applied = FrameExpr.answeredValue(
    new FrameHandle(d, false).call(count(5n)),
  ).referent();
  expect(tryDenumState(applied)).toEqual({
    phase: 1n,
    rank: 1n,
    loads: [8n, 1n],
  });
  const next = FrameExpr.answeredValue(
    new FrameHandle(applied, false).call(count(7n)),
  ).referent();
  expect(tryDenumState(next)).toEqual({
    phase: 0n,
    rank: 1n,
    loads: [8n, 8n],
  });
  expect(tryDenumState(d)).toEqual({ phase: 0n, rank: 1n, loads: [3n, 1n] });
});

Deno.test("#623: addresses are cyclic, so any number of children is valid", () => {
  expect(tryDenumState(denum([3n, 1n, 4n], 1n))).toEqual({
    phase: 1n,
    rank: 1n,
    loads: [7n, 1n],
  });
  expect(tryDenumState(denum([2n], 2n))).toEqual({
    phase: 1n,
    rank: 2n,
    loads: [2n, 0n, 0n, 0n],
  });
});

Deno.test("FOIST 19a: raw Denumeration preserves instances, not forged fields", () => {
  const d = denum([3n, 1n]);
  expect(state(observeDenum(d))).toEqual(state(d));
  expect(observeDenum(d)).not.toBe(d);
  const forged = new FrameArray([]);
  forged.set("count", count(4n));
  forged.set("loads", new FrameArray([count(3n), count(1n)]));
  expect(tryDenumState(forged)).toBeUndefined();
  expect(state(observeDenum(forged))).toEqual({
    count: 0n,
    loads: [],
  });
});

Deno.test("FOIST 19a: constructor and class-load failures are explicit", () => {
  expect(loadDenumClass(undefined).toString()).toEqual(
    "$!.denum-prologue-missing hc/denum.hc",
  );
  expect(loadDenumClass(".Other {[]};").toString())
    .toEqual("$!.denum-prologue-missing Denum");
  expect(constructDenum([], count(6n)).toString()).toContain("denum-width");
  expect(constructDenum([count(1n), count(0n)]).isFailedResult()).toBe(false);
});
