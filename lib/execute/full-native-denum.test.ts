import { expect } from "@std/expect";
import { Frame, FrameArray, FrameExpr } from "../frames.ts";
import { tryDenumState } from "../frames/fourth-hash.ts";
import { denumOf, lastTermOfLast } from "../test-helpers.test.ts";
import { evaluate } from "./evaluate.ts";

const unit = (n: number, ...slots: number[]): bigint[] =>
  Array.from({ length: n }, (_, i) => slots.includes(i) ? 1n : 0n);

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

Deno.test("spec 16: octonion associator fixed full-load witness", () => {
  const meta = {
    a: denumOf(16n, unit(16, 1)),
    b: denumOf(16n, unit(16, 2)),
    c: denumOf(16n, unit(16, 4)),
  };
  expect(tryDenumState(run("($$.a * $$.b) * $$.c", meta)))
    .toEqual({ count: 256n, loads: unit(16, 7) });
  expect(tryDenumState(run("$$.a * ($$.b * $$.c)", meta)))
    .toEqual({ count: 256n, loads: unit(16, 15) });
});

Deno.test("spec 16: sedenion zero divisor retains uncancelled loads", () => {
  const result = run("$$.a * $$.b", {
    a: denumOf(32n, unit(32, 3, 10)),
    b: denumOf(32n, unit(32, 6, 31)),
  });
  expect(tryDenumState(result)).toEqual({
    count: 1024n,
    loads: unit(32, 5, 12, 21, 28),
  });
});

Deno.test("spec 16: unary minus is a generic declared read", () => {
  expect(lastTermOfLast(".K [.negate {42}]; .x [.^ K; 3]; - x").toString())
    .toEqual("42");
  expect(lastTermOfLast(".K [.negate {42}]; [.^ K; 3].negate").toString())
    .toEqual("42");
});

Deno.test("spec 16: declared parent recognition reaches public Star", () => {
  const a = denumOf(9n, [1n]);
  const b = denumOf(7n, [1n]);
  expect(a instanceof FrameArray).toBe(true);
  expect(tryDenumState(run("$$.a * $$.b", { a, b })))
    .toEqual({ count: 1n, loads: [1n] });
  expect(tryDenumState(run("([1].###) * ([1].###)", {})))
    .toEqual({ count: 1n, loads: [1n] });
  expect(
    FrameExpr.answeredValue(evaluate("$$.a * [1]", { a }).at(-1)).toString(),
  )
    .toEqual("[[1]]");
});

Deno.test("spec 16: fixed public arithmetic, padding and fresh Counts", () => {
  const cases: [bigint[], bigint[], string, bigint, bigint[]][] = [
    [[3n], [4n], "*", 1n, [12n]],
    [[3n, 1n], [1n, 2n], "*", 4n, [5n, 7n]],
    [[1n, 2n, 0n, 0n], [3n, 4n, 0n, 0n], "*", 16n, [3n, 10n, 8n, 0n]],
    [[3n, 1n], [1n, 2n], "+", 4n, [4n, 3n]],
    [[3n, 1n, 5n], [2n, 4n, 0n, 0n], "+", 8n, [5n, 5n, 5n, 0n]],
    [[3n, 1n], [0n, 2n, 0n, 0n], "+", 8n, [3n, 2n, 1n, 0n]],
    [[3n, 1n], [1n, 2n], "-", 4n, [5n, 2n]],
    [[3n], [4n], "-", 4n, [3n, 4n]],
    [[1n, 1n, 0n, 0n], [1n, 1n, 0n, 0n], "*", 16n, [1n, 2n, 1n, 0n]],
    [[0n, 0n], [3n, 1n], "*", 4n, [0n, 0n]],
    [[], [3n, 1n], "*", 0n, []],
    [[3n, 1n], [], "+", 9n, [3n, 1n]],
  ];
  for (const [l, r, op, count, loads] of cases) {
    const a = denumOf(l.length ? 9n : 0n, l);
    const b = denumOf(r.length ? 7n : 0n, r);
    expect(tryDenumState(run("$$.a " + op + " $$.b", { a, b })))
      .toEqual({ count, loads });
    expect(tryDenumState(a)).toEqual({ count: l.length ? 9n : 0n, loads: l });
    expect(tryDenumState(b)).toEqual({ count: r.length ? 7n : 0n, loads: r });
  }
  const a = denumOf(9n, [3n, 1n, 5n]);
  expect(tryDenumState(run("- ($$.a)", { a })))
    .toEqual({ count: 10n, loads: [5n, 0n, 3n, 1n] });
  expect(tryDenumState(run("($$.a).conjugate", { a })))
    .toEqual({ count: 10n, loads: [3n, 0n, 5n, 1n] });
  expect(tryDenumState(run("($$.a).conjugate.conjugate", { a })))
    .toEqual({ count: 10n, loads: [3n, 1n, 5n, 0n] });
  expect(tryDenumState(run("(- ($$.a)) 7", { a })))
    .toEqual({ count: 11n, loads: [5n, 0n, 10n, 1n] });
});

Deno.test("spec 16: conjugation and magnitude identities", () => {
  const a = denumOf(9n, [1n, 1n, 0n, 0n]);
  const b = denumOf(7n, [2n, 3n, 4n, 5n]);
  const self = run("$$.a * ($$.a).conjugate", { a });
  expect(tryDenumState(self)).toEqual({ count: 16n, loads: [2n, 1n, 0n, 1n] });
  const p = run("$$.a * $$.b", { a, b });
  expect(p.sizeFor("##").toString()).toEqual("28");
  expect(tryDenumState(run("($$.a * $$.b).conjugate", { a, b })))
    .toEqual(
      tryDenumState(run("($$.b).conjugate * ($$.a).conjugate", { a, b })),
    );
});

Deno.test("spec 16: width cap does not limit raw Denums or mixed operations", () => {
  const a = denumOf(0n, unit(33, 32));
  const b = denumOf(0n, []);
  const answer = (source: string): string =>
    FrameExpr.answeredValue(evaluate(source, { a, b }).at(-1)).toString();
  for (
    const source of [
      "$$.a * $$.b",
      "$$.b * $$.a",
      "$$.a + $$.b",
      "$$.b + $$.a",
      "$$.a - $$.b",
      "$$.b - $$.a",
      "- ($$.a)",
      "($$.a).conjugate",
    ]
  ) {
    expect(answer(source), source).toEqual("$!!.denum-width");
  }
  expect(tryDenumState(a.sizeFor("###"))?.loads.length).toEqual(33);
  const d = denumOf(9n, [3n, 1n]);
  expect(tryDenumState(run("$$.d + [2, 3]", { d })))
    .toEqual({ count: 11n, loads: [6n, 3n] });
  expect(tryDenumState(d)).toEqual({ count: 9n, loads: [3n, 1n] });
  const mixed = (source: string): string =>
    FrameExpr.answeredValue(evaluate(source, { d }).at(-1)).toString();
  expect(mixed("$$.d * [2, 3]")).toEqual("[[6, 9], [2, 3]]");
  expect(mixed("[2, 3] * $$.d")).toEqual("[[6, 2], [9, 3]]");
  expect(mixed("[2, 3] + $$.d")).toEqual("[2, 3, 3, 1]");
  expect(mixed("$$.d - [2, 3]")).toEqual("$!.flop-domain -");
});

Deno.test("spec 16: mixed operations preserve empty and positional domains", () => {
  const d = denumOf(9n, [3n, 1n]);
  const e = denumOf(0n, []);
  expect(tryDenumState(run("$$.d + 2", { d })))
    .toEqual({ count: 10n, loads: [3n, 3n] });
  expect(tryDenumState(run("$$.d + [.tag 99; [2, 3], 4]", { d })))
    .toEqual({ count: 11n, loads: [7n, 6n] });
  expect(tryDenumState(run("$$.e + [2, 3]", { e })))
    .toEqual({ count: 2n, loads: [5n] });
  expect(tryDenumState(run("$$.e * [2, 3]", { e })))
    .toEqual({ count: 0n, loads: [] });
  expect(tryDenumState(run("[] * $$.e", { e })))
    .toEqual({ count: 0n, loads: [] });
  const mixed = (source: string): string =>
    FrameExpr.answeredValue(evaluate(source, { d, e }).at(-1)).toString();
  expect(mixed("[2, 3] - $$.d")).toEqual("[2, 3, 1, 3]");
  expect(mixed("[2, 3] + $$.e")).toEqual("[2, 3]");
  expect(mixed("$$.e * [.# {0}; [ .## {-1}; 2]]")).toContain(
    "$!.declared-observation",
  );
});
