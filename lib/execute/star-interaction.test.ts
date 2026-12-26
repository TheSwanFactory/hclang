import { expect } from "@std/expect";
import { Frame, FrameArray, FrameCount, FrameExpr } from "../frames.ts";
import { tryDenumState } from "../frames/fourth-hash.ts";
import { answerOfLast as read } from "../test-helpers.test.ts";
import { classOnce } from "./class-prologue.ts";
import { evaluate } from "./evaluate.ts";

// 002.07 is an audit of a candidate, not a public operator migration.
// The raw encounter stream retains its order, but not its factorization.
const tensor = (a: readonly bigint[], b: readonly bigint[]): bigint[] =>
  a.flatMap((x) => b.map((y) => x * y));
const total = (a: readonly bigint[]): bigint =>
  a.reduce((sum, x) => sum + x, 0n);
const ordered = (a: readonly bigint[]): bigint[] =>
  [...a].sort((x, y) => x < y ? -1 : x > y ? 1 : 0);

Deno.test("002.07: exact finite tensor laws and their equality levels", () => {
  const digits = [0n, 1n, 2n];
  const streams = [
    [],
    ...digits.map((a) => [a]),
    ...digits.flatMap((a) => digits.map((b) => [a, b])),
  ];
  for (const a of streams) {
    expect(tensor(a, [1n])).toEqual(a);
    expect(tensor([1n], a)).toEqual(a);
    expect(tensor(a, [])).toEqual([]);
    expect(tensor([], a)).toEqual([]);
    for (const b of streams) {
      const p = tensor(a, b);
      expect(p.length).toBe(a.length * b.length);
      expect(total(p)).toBe(total(a) * total(b));
      expect(ordered(p)).toEqual(ordered(tensor(b, a)));
      if (a.length === 2 && b.length === 2) {
        expect(p[0] + p[3] - p[1] - p[2]).toBe(
          (a[0] - a[1]) * (b[0] - b[1]),
        );
      }
      for (const c of streams) {
        expect(tensor(tensor(a, b), c)).toEqual(tensor(a, tensor(b, c)));
        expect(tensor([...a, ...b], c)).toEqual([
          ...tensor(a, c),
          ...tensor(b, c),
        ]);
        expect(ordered(tensor(a, [...b, ...c]))).toEqual(
          ordered([...tensor(a, b), ...tensor(a, c)]),
        );
      }
    }
  }
  // Commutativity and distribution in the right input do not preserve raw order.
  expect(tensor([1n, 2n], [3n, 4n])).toEqual([3n, 4n, 6n, 8n]);
  expect(tensor([3n, 4n], [1n, 2n])).toEqual([3n, 6n, 4n, 8n]);
  expect([...tensor([1n, 2n], [3n]), ...tensor([1n, 2n], [4n])])
    .toEqual([3n, 6n, 4n, 8n]);
});

Deno.test("002.07: HC Map-Splice of scalar encounters, not bare repetition", () => {
  const setup = ".x [3,5]; .y [7,2];\n";
  expect(read(setup + "x &| {.a _; y & {a * _}}").toString())
    .toBe("[21, 6, 35, 10]");
  expect(read(".x []; .y [7,2];\nx &| {.a _; y & {a * _}}").toString())
    .toBe("[]");
  expect(read(".x [0]; .y [2];\nx &| {.a _; y & {a * _}}").toString())
    .toBe("[0]");
  expect(read("(0 * 3).##").toString()).toBe("1");
  expect(read("(0.##) * (3.##)").toString()).toBe("3");
  // Numerical multiplication of Frame children is NOT sufficient for
  // full raw-shadow commutation at the Count-zero terminal boundary.
  expect(tryDenumState(read("[0].###"))).toEqual({ count: 1n, loads: [1n] });
  expect(tryDenumState(read("[3].###"))).toEqual({ count: 1n, loads: [3n] });
  expect(tryDenumState(read("([0] &| {.a _; [3] & {a * _}}).###")))
    .toEqual({ count: 1n, loads: [1n] });
});

Deno.test("002.07: one constructive encounter witness on positive Size children", () => {
  // Count Apply repeats a BOXED right child, preserving its Size and
  // keeping the encounter one child. This is a sufficient observation
  // witness, NOT a payload-preserving definition of general Frame Star.
  const specimens = ["[]", "[[]]", "[[],[[],[]]]", "[0,3]", "[[0,0],[2,3]]"];
  for (const x of specimens) {
    for (const y of specimens) {
      const setup = `.x ${x}; .y ${y};\n`;
      const a = tryDenumState(read(setup + "x.###"))!;
      const b = tryDenumState(read(setup + "y.###"))!;
      const product = read(setup + "(x &| {.a _; y & {(a.##) [_]}}).###");
      const loads = tensor(a.loads, b.loads);
      expect(tryDenumState(product)).toEqual({
        count: BigInt(loads.length),
        loads,
      });
    }
  }
});

Deno.test("002.07/07a: routing needs the encounter domain and orientation", () => {
  const p = tensor([3n, 5n], [7n, 2n]);
  expect(p).toEqual([21n, 6n, 35n, 10n]);
  expect([p[0] + p[2], p[1] + p[3]]).toEqual([56n, 16n]);
  const oriented = [p[0] + p[3], p[1] + p[2]];
  expect(oriented).toEqual([31n, 41n]);
  expect(oriented[0] - oriented[1]).toBe(-10n);
  expect(tensor([1n, 3n], [1n, 2n])).toEqual(tensor([1n], [1n, 2n, 3n, 6n]));
  // A flat stream's arity does not determine the operands' widths.
  const a = tensor([1n, 3n], [1n, 2n]);
  expect(a[0] + a[3] - a[1] - a[2]).toBe(2n);
  expect([a[0] - a[2], a[1] - a[3]]).toEqual([-2n, -4n]);
});

// Compare the same encounter stream with ranked Denum `*` using its sign
// law, not a proposed replacement for BSP. Each width is a whole rank.
const loadCD = classOnce({
  file: "hc/denum.hc",
  names: ["Denum", "cd_sign"],
  prefix: "test-star-interaction",
});
Deno.test("002.07: aligned tensor routing matches ranked Denum Star", () => {
  const loaded = loadCD();
  if (!Array.isArray(loaded)) throw new Error(String(loaded));
  const [denum, sign] = loaded;
  const answer = (source: string, meta: Record<string, Frame>): Frame =>
    FrameExpr.answeredValue(evaluate(source, meta).at(-1)).referent();
  for (const [rank, n] of [[1, 2], [2, 4], [3, 8], [4, 16]]) {
    const d = n / 2;
    const a = Array.from({ length: n }, (_, i) => BigInt((i + 3) % 5));
    const b = Array.from({ length: n }, (_, i) => BigInt((i + 1) % 3));
    const signs: number[][] = Array.from({ length: d }, () => []);
    for (let u = 0; u < d; u++) {
      for (let v = 0; v < d; v++) {
        const bit = answer(`$$.sgn [${u}, ${v}]`, { sgn: sign }).toString();
        expect(["0", "1"]).toContain(bit);
        signs[u].push(Number(bit));
      }
    }
    const encounters = tensor(a, b);
    const routed = Array<bigint>(n).fill(0n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const u = i % d, v = j % d;
        const orientation = Math.floor(i / d) ^ Math.floor(j / d) ^ signs[u][v];
        routed[(u ^ v) + d * orientation] += encounters[i * n + j];
      }
    }
    const loads = (xs: bigint[]) =>
      new FrameArray(xs.map((x) => new FrameCount(x)));
    const result = answer(
      "($$.D ($$.a | [.*% $$.r;])) * ($$.D ($$.b | [.*% $$.r;]))",
      {
        D: denum,
        r: new FrameCount(BigInt(rank)),
        a: loads(a),
        b: loads(b),
      },
    );
    expect(tryDenumState(result)).toEqual({
      phase: 0n,
      rank: BigInt(rank),
      loads: routed,
    });
  }
});
