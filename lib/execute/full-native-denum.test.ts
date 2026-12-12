import { expect } from "@std/expect";
import { Frame, FrameArray, FrameExpr, FrameSymbol } from "../frames.ts";
import { tryDenumState } from "../frames/fourth-hash.ts";
import { denumOf, lastTermOfLast } from "../test-helpers.test.ts";
import { evaluate } from "./evaluate.ts";
import { classOnce } from "./class-prologue.ts";

// Exercise the retained CD helpers directly, not the natural operators.
const loadKD = classOnce({
  file: "hc/denum.hc",
  names: ["kd_add", "kd_star"],
  prefix: "test-kd",
});
const kdMeta = (): Record<string, Frame> => {
  const loaded = loadKD();
  if (!Array.isArray(loaded)) throw new Error(String(loaded));
  return { kdadd: loaded[0], kdstar: loaded[1] };
};
const evaluateKD = (source: string, meta: Record<string, Frame>) =>
  evaluate(source, { ...meta, ...kdMeta() });

const unit = (n: number, ...slots: number[]): bigint[] =>
  Array.from({ length: n }, (_, i) => slots.includes(i) ? 1n : 0n);

const run = (source: string, meta: Record<string, Frame>): Frame => {
  for (const [key, input] of Object.entries(meta)) {
    if (!tryDenumState(input)) {
      throw new Error("invalid input " + key + ": " + input);
    }
  }
  const actual = FrameExpr.answeredValue(evaluateKD(source, meta).at(-1))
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
  expect(tryDenumState(run("$$.kdstar [$$.kdstar [$$.a, $$.b], $$.c]", meta)))
    .toEqual({ count: 256n, loads: unit(16, 7) });
  expect(tryDenumState(run("$$.kdstar [$$.a, $$.kdstar [$$.b, $$.c]]", meta)))
    .toEqual({ count: 256n, loads: unit(16, 15) });
});

Deno.test("spec 16: sedenion zero divisor retains uncancelled loads", () => {
  const result = run("$$.kdstar [$$.a, $$.b]", {
    a: denumOf(32n, unit(32, 3, 10)),
    b: denumOf(32n, unit(32, 6, 31)),
  });
  expect(tryDenumState(result)).toEqual({
    count: 1024n,
    loads: unit(32, 5, 12, 21, 28),
  });
});

Deno.test("spec 16c: conjugation is an ordinary method; unary minus is not", () => {
  expect(lastTermOfLast(".K [.m {(_^ .0) + 1}]; [.^ K; 7].m ()").toString())
    .toEqual("8");
  expect(lastTermOfLast("- [1, 2]").toString()).toContain(".- ");
  const d = denumOf(9n, [3n, 1n]);
  const answer = (source: string): string =>
    FrameExpr.answeredValue(evaluate(source, { d }).at(-1)).toString();
  expect(answer("- ($$.d)")).toContain(".- ");
  expect(answer("($$.d).negate")).toContain("$!.name-missing");
  expect(tryDenumState(d)).toEqual({ count: 9n, loads: [3n, 1n] });
});

Deno.test("spec 16b: the declared parent read works outside Denum", () => {
  expect(lastTermOfLast(".P [.tag 42]; .x [.^ P; 3]; (x.^).tag").toString())
    .toEqual("42");
  expect(FrameSymbol.address("^").called_by(new FrameArray([]))).toBe(
    Frame.nil,
  );
});

Deno.test("spec 16: retained CD scalar helper and public natural Star", () => {
  const a = denumOf(9n, [1n]);
  const b = denumOf(7n, [1n]);
  expect(a instanceof FrameArray).toBe(true);
  expect(tryDenumState(run("$$.kdstar [$$.a, $$.b]", { a, b })))
    .toEqual({ count: 1n, loads: [1n] });
  expect(tryDenumState(run("([1].###) * ([1].###)", {})))
    .toEqual({ count: 1n, loads: [1n] });
  expect(
    FrameExpr.answeredValue(evaluate("$$.a * [1]", { a }).at(-1)).toString(),
  )
    .toEqual("$!!.occurrence-product-domain");
});

Deno.test("spec 16: retained CD arithmetic, padding and fresh Counts", () => {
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
    expect(
      tryDenumState(run(
        op === "*"
          ? "$$.kdstar [$$.a, $$.b]"
          : op === "+"
          ? "$$.kdadd [$$.a, $$.b]"
          : "$$.a - $$.b",
        { a, b },
      )),
    )
      .toEqual({ count, loads });
    expect(tryDenumState(a)).toEqual({ count: l.length ? 9n : 0n, loads: l });
    expect(tryDenumState(b)).toEqual({ count: r.length ? 7n : 0n, loads: r });
  }
  const a = denumOf(9n, [3n, 1n, 5n]);
  const e = denumOf(0n, []);
  const singleton = denumOf(9n, [3n]);
  expect(tryDenumState(run("$$.e - $$.singleton", { e, singleton })))
    .toEqual({ count: 10n, loads: [0n, 3n] });
  expect(tryDenumState(run("$$.e - $$.a", { a, e })))
    .toEqual({ count: 10n, loads: [5n, 0n, 3n, 1n] });
  expect(tryDenumState(run("($$.a).conjugate ()", { a })))
    .toEqual({ count: 10n, loads: [3n, 0n, 5n, 1n] });
  expect(tryDenumState(run("(($$.a).conjugate ()).conjugate ()", { a })))
    .toEqual({ count: 10n, loads: [3n, 1n, 5n, 0n] });
  expect(tryDenumState(run("($$.e - $$.a) 7", { a, e })))
    .toEqual({ count: 11n, loads: [5n, 0n, 10n, 1n] });
});

Deno.test("spec 16: conjugation and magnitude identities", () => {
  const a = denumOf(9n, [1n, 1n, 0n, 0n]);
  const b = denumOf(7n, [2n, 3n, 4n, 5n]);
  const self = run("$$.kdstar [$$.a, (($$.a).conjugate ())]", { a });
  expect(tryDenumState(self)).toEqual({ count: 16n, loads: [2n, 1n, 0n, 1n] });
  const p = run("$$.kdstar [$$.a, $$.b]", { a, b });
  expect(tryDenumState(p)!.loads.reduce((sum, w) => sum + w, 0n)).toEqual(28n);
  expect(tryDenumState(run("($$.kdstar [$$.a, $$.b]).conjugate ()", { a, b })))
    .toEqual(
      tryDenumState(
        run("$$.kdstar [(($$.b).conjugate ()), (($$.a).conjugate ())]", {
          a,
          b,
        }),
      ),
    );
});

// Fixed load pairs, not an alternative signed-product algorithm.
for (const n of [8, 16, 32]) {
  Deno.test(`spec 16b: conjugation and magnitude properties at width ${n}`, () => {
    const left = Array.from({ length: n }, (_, i) => BigInt(i % 5));
    const right = Array.from({ length: n }, (_, i) => BigInt((i + 2) % 7));
    const a = denumOf(9n, left);
    const b = denumOf(7n, right);
    const meta = { a, b };
    const p = run("$$.kdstar [$$.a, $$.b]", meta);
    const total = (loads: bigint[]) => loads.reduce((sum, w) => sum + w, 0n);
    expect(total([...tryDenumState(p)!.loads])).toEqual(
      total(left) * total(right),
    );
    expect(tryDenumState(p)?.count).toEqual(BigInt(n * n));
    expect(tryDenumState(run("($$.kdstar [$$.a, $$.b]).conjugate ()", meta)))
      .toEqual(
        tryDenumState(
          run("$$.kdstar [(($$.b).conjugate ()), (($$.a).conjugate ())]", meta),
        ),
      );
    const self = tryDenumState(
      run("$$.kdstar [$$.a, (($$.a).conjugate ())]", { a }),
    )!;
    expect(self.count).toEqual(BigInt(n * n));
    expect(self.loads.length).toEqual(n);
    expect(total([...self.loads])).toEqual(total(left) ** 2n);
    // Every nonscalar direction has equal positive and negative loads.
    for (let i = 1; i < n / 2; i++) {
      expect(self.loads[i]).toEqual(self.loads[i + n / 2]);
    }
    // The scalar's net load is the signed norm: the sum, over directions,
    // of the squared difference of each pair of opposed loads (15 §4.3).
    const half = n / 2;
    const norm = total(
      left.slice(0, half).map((w, i) => (w - left[i + half]) ** 2n),
    );
    expect(self.loads[0] - self.loads[half]).toEqual(norm);
    expect(tryDenumState(run("(($$.a).conjugate ()).conjugate ()", { a })))
      .toEqual({ count: 9n, loads: left });
    expect(tryDenumState(a)).toEqual({ count: 9n, loads: left });
    expect(tryDenumState(b)).toEqual({ count: 7n, loads: right });
  });
}

Deno.test("spec 16: width cap does not limit raw Denums or mixed operations", () => {
  const a = denumOf(0n, unit(33, 32));
  const b = denumOf(0n, []);
  const answer = (source: string): string =>
    FrameExpr.answeredValue(evaluateKD(source, { a, b }).at(-1)).toString();
  for (
    const source of [
      "$$.kdstar [$$.a, $$.b]",
      "$$.kdstar [$$.b, $$.a]",
      "$$.kdadd [$$.a, $$.b]",
      "$$.kdadd [$$.b, $$.a]",
      "$$.a - $$.b",
      "$$.b - $$.a",
      "($$.a).conjugate ()",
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
  expect(mixed("$$.d * [2, 3]")).toEqual("$!!.occurrence-product-domain");
  expect(mixed("[2, 3] * $$.d")).toEqual("$!.occurrence-product-domain");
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
  const mixed = (source: string): string =>
    FrameExpr.answeredValue(evaluate(source, { d, e }).at(-1)).toString();
  expect(mixed("[2, 3] - $$.d")).toEqual("$!.flop-domain -");
  expect(mixed("1 - $$.d")).toEqual("$!.flop-domain -");
  expect(mixed("[2, 3] - $$.e")).toEqual("$!.flop-domain -");
  expect(mixed("[2, 3] + $$.e")).toEqual("[2, 3]");
  expect(mixed("$$.e * [2, 3]")).toEqual("$!!.occurrence-product-domain");
  expect(mixed("[] * $$.e")).toEqual("$!.occurrence-product-domain");
});
