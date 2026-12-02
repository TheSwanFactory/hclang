// Temporary spec 16 Stage B differential. Delete after a successful checkpoint.
import { expect } from "@std/expect";
import { Frame, FrameExpr } from "../frames.ts";
import { tryDenumState } from "../frames/fourth-hash.ts";
import { kdMultiplyLoads, kdNegateLoads } from "../frames/kd-signed-xor.ts";
import { denumOf } from "../test-helpers.test.ts";
import { evaluate } from "./evaluate.ts";

const run = (source: string, meta: Record<string, Frame>): Frame => {
  for (const [key, input] of Object.entries(meta)) {
    if (!tryDenumState(input)) {
      throw new Error("invalid input " + key + ": " + input);
    }
  }
  const actual = FrameExpr.answeredValue(evaluate(source, meta).at(-1))
    .referent();
  if (!tryDenumState(actual)) {
    throw new Error(
      source + " returned " + actual + " (" + actual.className() + ")",
    );
  }
  return actual;
};

const unit = (n: number, ...slots: number[]): bigint[] =>
  Array.from({ length: n }, (_, i) => slots.includes(i) ? 1n : 0n);

const width = (n: number): number => 2 ** Math.ceil(Math.log2(n));
const check = (a: bigint[], b: bigint[]): void => {
  const n = width(Math.max(a.length, b.length));
  const actual = run("$$.a * $$.b", {
    a: denumOf(9007199254740993n, a),
    b: denumOf(9007199254740997n, b),
  });
  const state = tryDenumState(actual);
  expect(state?.count).toEqual(BigInt(n * n));
  expect(state?.loads).toEqual(kdMultiplyLoads(a, b));
};

Deno.test("spec 16 checkpoint: every ordered signed basis pair, widths 1 through 32", () => {
  for (const n of [1, 2, 4, 8, 16, 32]) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) check(unit(n, i), unit(n, j));
    }
  }
});

Deno.test("spec 16 checkpoint: seeded loads and incomplete/mixed ranks", () => {
  let seed = 576;
  const random = (): bigint => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return BigInt(seed % 17);
  };
  for (const n of [1, 2, 4, 8, 16, 32]) {
    for (let i = 0; i < 3; i++) {
      check(
        Array.from({ length: n }, random),
        Array.from({ length: n }, random),
      );
    }
    check(Array<bigint>(n).fill(0n), unit(n, n - 1));
  }
  for (
    const [a, b] of [
      [[3n], [2n, 4n, 1n]],
      [[3n, 1n, 5n], [2n, 4n, 0n, 0n]],
      [[1n, 2n, 3n, 4n, 5n], unit(32, 31)],
      [unit(16, 7), [0n, 1n, 2n]],
      [[9007199254740993n, 1n], [9007199254740997n, 2n]],
    ]
  ) {
    check(a, b);
    check(b, a);
  }
  for (const a of [[3n], [3n, 1n, 5n], unit(32, 31)]) {
    const expected = kdNegateLoads(a);
    const actual = tryDenumState(run("- $$.a", { a: denumOf(9n, a) }));
    expect(actual?.loads).toEqual(expected);
    expect(actual?.count).toEqual(9n + BigInt(expected.length - a.length));
  }
});
