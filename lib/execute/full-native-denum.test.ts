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

Deno.test("spec 16: narrow class-dispatch diagnostic", () => {
  const a = denumOf(9n, [1n]);
  const b = denumOf(7n, [1n]);
  if (!(a instanceof FrameArray)) throw new Error("constructor: " + a);
  const declared = a.declaredOperator("*");
  console.log(
    "Denum parent keys",
    a.parent.visibleKeys(),
    "declared *",
    Boolean(declared),
  );
  console.log("direct declared *", declared?.call(b).toString());
  for (
    const source of [
      "$$.a",
      "$$.a .^",
      "($$.a .^) == ($$.b .^)",
      "$$.a * $$.b",
      "($$.a) * ($$.b)",
      "([1].###) * ([1].###)",
      ".a ($$.a);\n.b ($$.b);\na * b",
      "- ($$.a)",
      "($$.a).conjugate",
    ]
  ) {
    const result = evaluate(source, { a, b });
    const value = FrameExpr.answeredValue(result.at(-1)).referent();
    console.log(
      source,
      "=>",
      value.toString().slice(0, 500),
      value.className(),
      tryDenumState(value),
    );
  }
  expect(declared).toBeDefined();
});
