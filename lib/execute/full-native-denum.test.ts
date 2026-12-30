import { expect } from "@std/expect";
import {
  Frame,
  FrameArray,
  FrameCount,
  FrameExpr,
  FrameSymbol,
} from "../frames.ts";
import { tryDenumState } from "../frames/fourth-hash.ts";
import { denumOf, lastTermOfLast } from "../test-helpers.test.ts";
import { evaluate } from "./evaluate.ts";
import { classOnce } from "./class-prologue.ts";

// Signed arithmetic is ranked Denum arithmetic; there is no CD helper.
const loadDenum = classOnce({
  file: "hc/denum.hc",
  names: ["Denum", "opposite"],
  prefix: "test-ranked",
});
const denumMeta = (): Record<string, Frame> => {
  const loaded = loadDenum();
  if (!Array.isArray(loaded)) throw new Error(String(loaded));
  return { D: loaded[0], opposite: loaded[1] };
};
const evaluateRanked = (source: string, meta: Record<string, Frame>) =>
  evaluate(source, { ...meta, ...denumMeta() });
const answerRanked = (source: string, meta: Record<string, Frame>): string =>
  FrameExpr.answeredValue(evaluateRanked(source, meta).at(-1)).toString();

const unit = (n: number, ...slots: number[]): bigint[] =>
  Array.from({ length: n }, (_, i) => slots.includes(i) ? 1n : 0n);

/**
 * A ranked Denum of the loads' width, built by the shipped constructor: the
 * loads, then `phase` zero children, which wrap onto the first addresses.
 */
const ranked = (loads: readonly bigint[], phase = 0n): Frame => {
  const rank = BigInt(Math.log2(loads.length));
  const children = [
    ...loads,
    ...Array.from({ length: Number(phase) }, () => 0n),
  ];
  return FrameExpr.answeredValue(
    evaluateRanked("$$.D ($$.l | [.*% $$.r;])", {
      r: new FrameCount(rank),
      l: new FrameArray(children.map((w) => new FrameCount(w))),
    }).at(-1),
  ).referent();
};

/** CD conjugation on loads: every nonscalar direction swaps its halves. */
const conjugate = (loads: readonly bigint[]): bigint[] => {
  const half = loads.length / 2;
  return loads.map((_, i) =>
    i % half === 0 ? loads[i] : loads[i < half ? i + half : i - half]
  );
};

const run = (source: string, meta: Record<string, Frame>): Frame => {
  for (const [key, input] of Object.entries(meta)) {
    if (!tryDenumState(input)) {
      throw new Error("invalid input " + key + ": " + input);
    }
  }
  const actual = FrameExpr.answeredValue(evaluateRanked(source, meta).at(-1))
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
    a: ranked(unit(16, 1)),
    b: ranked(unit(16, 2)),
    c: ranked(unit(16, 4)),
  };
  expect(tryDenumState(run("($$.a * $$.b) * $$.c", meta)))
    .toEqual({ phase: 0n, rank: 4n, loads: unit(16, 7) });
  expect(tryDenumState(run("$$.a * ($$.b * $$.c)", meta)))
    .toEqual({ phase: 0n, rank: 4n, loads: unit(16, 15) });
});

Deno.test("spec 16: sedenion zero divisor retains uncancelled loads", () => {
  const result = run("$$.a * $$.b", {
    a: ranked(unit(32, 3, 10)),
    b: ranked(unit(32, 6, 31)),
  });
  expect(tryDenumState(result)).toEqual({
    phase: 0n,
    rank: 5n,
    loads: unit(32, 5, 12, 21, 28),
  });
});

Deno.test("spec 16c: conjugation is an ordinary method; unary minus is not", () => {
  expect(lastTermOfLast(".K [.m {(_^ .0) + 1}]; [.^ K; 7].m ()").toString())
    .toEqual("8");
  // A prefix `-` negates numbers alone, so it is refused, not dropped (a30/05).
  const refused = "$!.operator-operand-missing -";
  expect(FrameExpr.answeredValue(evaluate("- [1, 2]").at(-1)).toString())
    .toEqual(refused);
  const d = denumOf([3n, 1n]);
  const answer = (source: string): string =>
    FrameExpr.answeredValue(evaluate(source, { d }).at(-1)).toString();
  expect(answer("- ($$.d)")).toEqual(refused);
  expect(answer("($$.d).negate")).toContain("$!.name-missing");
  expect(tryDenumState(d)).toEqual({ count: 2n, loads: [3n, 1n] });
});

Deno.test("spec 16b: the declared parent read works outside Denum", () => {
  expect(lastTermOfLast(".P [.tag 42]; .x [.^ P; 3]; (x.^).tag").toString())
    .toEqual("42");
  expect(FrameSymbol.address("^").called_by(new FrameArray([]))).toBe(
    Frame.nil,
  );
});

Deno.test("spec 16: rank-one scalar Star and public natural Star", () => {
  const a = ranked([1n, 0n], 1n);
  const b = ranked([1n, 0n], 1n);
  expect(tryDenumState(run("$$.a * $$.b", { a, b })))
    .toEqual({ phase: 0n, rank: 1n, loads: [1n, 0n] });
  expect(tryDenumState(run("([1].###) * ([1].###)", {})))
    .toEqual({ count: 1n, loads: [1n] });
  const natural = denumOf([1n]);
  expect(
    FrameExpr.answeredValue(evaluate("$$.a * [1]", { a: natural }).at(-1))
      .toString(),
  )
    .toEqual("$!!.occurrence-product-domain");
});

Deno.test("spec 16: ranked signed arithmetic answers one load per address", () => {
  const cases: [bigint[], bigint[], string, bigint[]][] = [
    [[3n, 0n], [4n, 0n], "*", [12n, 0n]],
    [[3n, 1n], [1n, 2n], "*", [5n, 7n]],
    [[1n, 2n, 0n, 0n], [3n, 4n, 0n, 0n], "*", [3n, 10n, 8n, 0n]],
    [[3n, 1n], [1n, 2n], "+", [4n, 3n]],
    [[3n, 1n, 5n, 0n], [2n, 4n, 0n, 0n], "+", [5n, 5n, 5n, 0n]],
    [[3n, 1n], [1n, 2n], "-", [5n, 2n]],
    [[1n, 1n, 0n, 0n], [1n, 1n, 0n, 0n], "*", [1n, 2n, 1n, 0n]],
    [[0n, 0n], [3n, 1n], "*", [0n, 0n]],
  ];
  for (const [l, r, op, loads] of cases) {
    const rank = BigInt(Math.log2(l.length));
    const a = ranked(l, 1n);
    const b = ranked(r, 1n);
    const source = op === "*"
      ? "$$.a * $$.b"
      : op === "+"
      ? "$$.a + $$.b"
      : "$$.a + ($$.opposite ($$.b))";
    // The operands' phases do not reach the result (#623).
    expect(tryDenumState(run(source, { a, b })), source)
      .toEqual({ phase: 0n, rank, loads });
    expect(tryDenumState(a)).toEqual({ phase: 1n, rank, loads: l });
    expect(tryDenumState(b)).toEqual({ phase: 1n, rank, loads: r });
  }
});

Deno.test("spec 16: subtraction refuses outside the opposite, and a rank has a conjugate", () => {
  const a = denumOf([3n, 1n, 5n]);
  const e = denumOf([]);
  const s = ranked([3n, 1n]);
  for (const source of ["$$.e - $$.a", "($$.a).conjugate ()"]) {
    expect(answerRanked(source, { a, e }), source)
      .toEqual("$!!.occurrence-denum-domain");
  }
  expect(answerRanked("$$.s - $$.s", { s }))
    .toEqual("$!!.denum-rank-domain");
  // A ranked Denum has a conjugate (a33/11b): at rank one it is the Denum.
  expect(tryDenumState(run("($$.s).conjugate ()", { s })))
    .toEqual({ phase: 0n, rank: 1n, loads: [3n, 1n] });
  const plane = ranked([3n, 4n, 5n, 6n]);
  expect(tryDenumState(run("($$.p).conjugate ()", { p: plane }))?.loads)
    .toEqual(conjugate([3n, 4n, 5n, 6n]));
  expect(answerRanked("$$.opposite $$.a", { a }))
    .toEqual("$!!.denum-rank-domain");
  expect(tryDenumState(run("$$.opposite $$.s", { s })))
    .toEqual({ phase: 0n, rank: 1n, loads: [1n, 3n] });
});

Deno.test("spec 16: conjugation and magnitude identities", () => {
  const left = [1n, 1n, 0n, 0n];
  const right = [2n, 3n, 4n, 5n];
  const self = run("$$.a * $$.c", {
    a: ranked(left),
    c: ranked(conjugate(left)),
  });
  expect(tryDenumState(self)?.loads).toEqual([2n, 1n, 0n, 1n]);
  const p = run("$$.a * $$.b", { a: ranked(left), b: ranked(right) });
  expect(tryDenumState(p)!.loads.reduce((sum, w) => sum + w, 0n)).toEqual(28n);
  const reversed = run("$$.b * $$.a", {
    a: ranked(conjugate(left)),
    b: ranked(conjugate(right)),
  });
  expect(conjugate(tryDenumState(p)!.loads))
    .toEqual(tryDenumState(reversed)!.loads);
});

// Fixed load pairs, not an alternative signed-product algorithm.
for (const n of [8, 16, 32]) {
  Deno.test(`spec 16b: conjugation and magnitude properties at width ${n}`, () => {
    const left = Array.from({ length: n }, (_, i) => BigInt(i % 5));
    const right = Array.from({ length: n }, (_, i) => BigInt((i + 2) % 7));
    const a = ranked(left);
    const b = ranked(right);
    const p = run("$$.a * $$.b", { a, b });
    const total = (loads: readonly bigint[]) =>
      loads.reduce((sum, w) => sum + w, 0n);
    expect(total(tryDenumState(p)!.loads)).toEqual(
      total(left) * total(right),
    );
    expect(tryDenumState(p)).toMatchObject({ phase: 0n });
    const reversed = run("$$.b * $$.a", {
      a: ranked(conjugate(left)),
      b: ranked(conjugate(right)),
    });
    expect(conjugate(tryDenumState(p)!.loads))
      .toEqual(tryDenumState(reversed)!.loads);
    const self = tryDenumState(
      run("$$.a * $$.c", { a, c: ranked(conjugate(left)) }),
    )!;
    expect(self.loads.length).toEqual(n);
    expect(total(self.loads)).toEqual(total(left) ** 2n);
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
    expect(tryDenumState(a)?.loads).toEqual(left);
    expect(tryDenumState(b)?.loads).toEqual(right);
  });
}

Deno.test("spec 16: raw Denums of any width and mixed operations", () => {
  const a = denumOf(unit(33, 32));
  expect(tryDenumState(a.sizeFor("###"))?.loads.length).toEqual(33);
  const d = denumOf([3n, 1n]);
  expect(tryDenumState(run("$$.d + [2, 3]", { d })))
    .toEqual({ count: 4n, loads: [3n, 1n, 2n, 3n] });
  expect(tryDenumState(d)).toEqual({ count: 2n, loads: [3n, 1n] });
  const mixed = (source: string): string =>
    FrameExpr.answeredValue(evaluate(source, { d }).at(-1)).toString();
  expect(mixed("$$.d * [2, 3]")).toEqual("$!!.occurrence-product-domain");
  expect(mixed("[2, 3] * $$.d")).toEqual("$!.occurrence-product-domain");
  expect(mixed("[2, 3] + $$.d")).toEqual("[2, 3, 3, 1]");
  expect(mixed("$$.d - [2, 3]")).toEqual("$!.flop-domain -");
});

Deno.test("spec 16: mixed operations preserve empty and positional domains", () => {
  const d = denumOf([3n, 1n]);
  const e = denumOf([]);
  expect(tryDenumState(run("$$.d + 2", { d })))
    .toEqual({ count: 3n, loads: [3n, 1n, 2n] });
  expect(tryDenumState(run("$$.d + [.tag 99; [2, 3], 4]", { d })))
    .toEqual({ count: 4n, loads: [3n, 1n, 5n, 4n] });
  expect(tryDenumState(run("$$.e + [2, 3]", { e })))
    .toEqual({ count: 2n, loads: [2n, 3n] });
  const mixed = (source: string): string =>
    FrameExpr.answeredValue(evaluate(source, { d, e }).at(-1)).toString();
  expect(mixed("[2, 3] - $$.d")).toEqual("$!.flop-domain -");
  expect(mixed("1 - $$.d")).toEqual("$!.flop-domain -");
  expect(mixed("[2, 3] - $$.e")).toEqual("$!.flop-domain -");
  expect(mixed("[2, 3] + $$.e")).toEqual("[2, 3]");
  expect(mixed("$$.e * [2, 3]")).toEqual("$!!.occurrence-product-domain");
  expect(mixed("[] * $$.e")).toEqual("$!.occurrence-product-domain");
});
