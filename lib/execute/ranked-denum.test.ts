import { expect } from "@std/expect";
import { FrameArray, FrameCount, FrameExpr } from "../frames.ts";
import { FrameHandle } from "../frames/frame-handle.ts";
import { tryDenumState } from "../frames/fourth-hash.ts";
import { constructDenum } from "./denum-prologue.ts";
import { evaluate } from "./evaluate.ts";

const count = (n: bigint) => new FrameCount(n);
/** A ranked Denum of phase `p` and loads `w`: the loads, then p zero children. */
const denum = (p: bigint, r: bigint, w: bigint[]) =>
  constructDenum(
    [...w, ...Array.from({ length: Number(p) }, () => 0n)].map(count),
    count(r),
  );
const value = (
  source: string,
  a = denum(1n, 1n, [3n, 5n]),
  b = denum(1n, 1n, [7n, 2n]),
) => FrameExpr.answeredValue(evaluate(source, { a, b }).at(-1)).referent();
const state = (p: bigint, r: bigint, w: bigint[]) => ({
  phase: p,
  rank: r,
  loads: w,
});
Deno.test("002.11: ranked construction, normalized zero, and raw observation", () => {
  const z = denum(0n, 1n, []);
  expect(tryDenumState(z)).toEqual(state(0n, 1n, [0n, 0n]));
  expect(tryDenumState(z.sizeFor("###"))).toEqual(state(0n, 1n, [0n, 0n]));
  expect(z.sizeFor("##").toString()).toBe("0");
  expect(z.sizeFor("####").toString()).toBe("[0]");
  const a = denum(3n, 2n, [3n, 0n, 1n, 0n]);
  expect(a.sizeFor("##").toString()).toBe("4");
  expect(a.sizeFor("####").toString()).toBe("[2, 0]");
  expect(new FrameArray([a]).sizeFor("##").toString()).toBe("4");
  expect(tryDenumState(new FrameArray([a]).sizeFor("###"))).toEqual({
    count: 1n,
    loads: [4n],
  });
  expect(tryDenumState(a.sizeFor("###"))).toEqual(
    state(3n, 2n, [3n, 0n, 1n, 0n]),
  );
  // Addresses are cyclic: fewer children leave the other addresses empty.
  expect(tryDenumState(denum(0n, 2n, [1n, 0n])))
    .toEqual(state(2n, 2n, [1n, 0n, 0n, 0n]));
  // Any Count rank is a rank.
  expect(tryDenumState(constructDenum([], count(6n))))
    .toEqual(state(0n, 6n, Array.from({ length: 64 }, () => 0n)));
});
Deno.test("#623: ranked merge and BSP product answer one load per address", () => {
  // A computed result has no Apply history: whatever the operands' phases,
  // it is written as its loads, at phase zero.
  expect(tryDenumState(value("$$.a + $$.b"))).toEqual(state(0n, 1n, [10n, 7n]));
  const p = value("$$.a * $$.b");
  expect(tryDenumState(p)).toEqual(state(0n, 1n, [31n, 41n]));
  expect(p.sizeFor("##").toString()).toBe("72");
  expect(p.sizeFor("####").toString()).toBe("[-10]");
  expect(value("($$.a * $$.b).####").toString()).toBe("[-10]");
  const next = FrameExpr.answeredValue(
    new FrameHandle(p, false).call(count(1n)),
  ).referent();
  expect(tryDenumState(next)).toEqual(state(1n, 1n, [32n, 41n]));
});
Deno.test("002.11: full receiver units, merge is not replay, mixed ranks uprank", () => {
  const a = denum(0n, 1n, [3n, 5n]);
  const z = denum(0n, 1n, []);
  const e = denum(0n, 1n, [1n, 0n]);
  for (const [op, b] of [["+", z], ["*", e]] as const) {
    expect(tryDenumState(value(`$$.a ${op} $$.b`, a, b))).toEqual(
      tryDenumState(a),
    );
    expect(tryDenumState(value(`$$.b ${op} $$.a`, a, b))).toEqual(
      tryDenumState(a),
    );
  }
  expect(tryDenumState(value("$$.a * $$.b", a, z))).toEqual(tryDenumState(z));
  // Merging adds loads by address; Apply appends at the phase.
  const e1 = denum(1n, 1n, [1n, 0n]);
  expect(tryDenumState(value("$$.a + $$.b", e1, e1))).toEqual(
    state(0n, 1n, [2n, 0n]),
  );
  expect(tryDenumState(value("$$.a 1", e1, e1)))
    .toEqual(state(0n, 1n, [1n, 1n]));
  const raw = denum(0n, 1n, [0n, 0n]);
  expect(tryDenumState(value("$$.a * $$.b", raw, e))).toEqual(
    tryDenumState(raw),
  );
  // Two positive ranks combine at the higher: the lower is upranked (a33/11a).
  const higher = denum(0n, 2n, [1n, 2n, 0n, 1n]);
  expect(tryDenumState(value("$$.a + $$.b", a, higher))).toEqual(
    state(0n, 2n, [4n, 2n, 5n, 1n]),
  );
  expect(tryDenumState(value("$$.b + $$.a", a, higher))).toEqual(
    state(0n, 2n, [4n, 2n, 5n, 1n]),
  );
  expect(tryDenumState(value("$$.a * $$.b", a, higher))).toEqual(
    state(0n, 2n, [3n, 11n, 5n, 13n]),
  );
  // Rank zero has no ends, so it still refuses a ranked Denum.
  const natural = constructDenum([count(3n), count(1n)]);
  for (const op of ["+", "*"]) {
    expect(value(`$$.a ${op} $$.b`, a, natural).toString()).toContain(
      "denum-rank-domain",
    );
  }
});
Deno.test("002.11: rank two and octonion basis products use pinned BSP", () => {
  const basis = (r: bigint, i: number) =>
    denum(
      0n,
      r,
      Array.from({ length: 2 ** Number(r) }, (_, k) => k === i ? 1n : 0n),
    );
  const rank2 = value("$$.a * $$.b", basis(2n, 1), basis(2n, 1));
  expect(tryDenumState(rank2)).toEqual(state(0n, 2n, [0n, 0n, 1n, 0n]));
  const a = basis(4n, 1), b = basis(4n, 2), c = basis(4n, 4);
  const ab = value("$$.a * $$.b", a, b), bc = value("$$.a * $$.b", b, c);
  expect(tryDenumState(value("$$.a * $$.b", ab, c))).toEqual(
    tryDenumState(basis(4n, 7)),
  );
  expect(tryDenumState(value("$$.a * $$.b", a, bc))).toEqual(
    tryDenumState(basis(4n, 15)),
  );
});

Deno.test("002.11: plain operands refuse ranked Denums and rank zero has no antipode", () => {
  expect(value("[1, 2] + $$.a").toString()).toBe("$!.denum-rank-domain");
  // A plain right operand still Flops without Denum recognition.
  expect(value("[1, 2] + [3]").toString()).toBe("[1, 2, 3]");
  const natural = constructDenum([count(3n), count(1n)]);
  expect(natural.sizeFor("####").toString()).not.toBe("[2]");
  expect(value("$$.a.####", natural).toString()).not.toBe("[2]");
});

Deno.test("#623: a child's own members are its own; the type alone decides", () => {
  // Binding `{.x _; …}` on a fresh Denum names the argument inside itself.
  const bound = denum(1n, 1n, [3n, 5n]);
  bound.set("x", bound);
  expect(bound.sizeFor("####").toString()).toBe("[-2]");
  expect(tryDenumState(bound)).toEqual(state(1n, 1n, [3n, 5n]));
  // Any other member, even one that overrides a class method, is the child's.
  const edited = denum(1n, 1n, [3n, 5n]);
  edited.set("y", count(3n));
  expect(tryDenumState(edited)).toEqual(state(1n, 1n, [3n, 5n]));
  const shadowing = denum(1n, 1n, [3n, 5n]);
  shadowing.set("conjugate", shadowing);
  expect(tryDenumState(shadowing)).toEqual(state(1n, 1n, [3n, 5n]));
  // Outside the type it is no Denum: a child that is not a Count.
  const outside = denum(0n, 1n, [3n, 5n]);
  (outside as FrameArray).collect(new FrameArray([]));
  expect(tryDenumState(outside)).toBeUndefined();
});

Deno.test("a33/12d: a ranked Denum of zero has the Size 0, and rank zero keeps its floor", () => {
  const zero = denum(0n, 2n, []);
  const seven = denum(0n, 2n, [3n, 4n, 0n, 0n]);
  expect(zero.sizeFor("##").toString()).toBe("0");
  // 7 times 0 is 0: a product with zero has no entry either.
  expect(value("($$.a * $$.b).##", seven, zero).toString()).toBe("0");
  expect(value("($$.a + $$.b).##", seven, zero).toString()).toBe("7");
  // Nested, zero adds nothing to the Size of what holds it.
  expect(new FrameArray([zero, seven]).sizeFor("##").toString()).toBe("7");
  // Rank zero is an occurrence Denum, and a present frame has Size one.
  expect(constructDenum([]).sizeFor("##").toString()).toBe("1");
  expect(constructDenum([count(0n)]).sizeFor("##").toString()).toBe("1");
  // Any other aggregate that declares a Size of zero still reads one.
  expect(value("[.## 0].##").toString()).toBe("1");
  expect(value("[.*% 0; .## 0].##").toString()).toBe("1");
});

Deno.test("a34: a Denum applied to a type is cast, and appends nothing", () => {
  const a = denum(0n, 1n, [1n, 3n]);
  // It is the value of its own type, through a name or not.
  expect(tryDenumState(value("$$.a ($$.a.<>)", a))).toEqual(
    state(0n, 1n, [1n, 3n]),
  );
  expect(tryDenumState(value(".d $$.a; d (d.<>)", a))).toEqual(
    state(0n, 1n, [1n, 3n]),
  );
  // No other type has a value that equals it.
  for (const type of ["0c.<>", "0.<>", "“”.<>"]) {
    expect(value(`$$.a (${type})`, a).toString()).toMatch(/^\$!\.cast-domain /);
    expect(value(`.d $$.a; d (${type})`, a).toString()).toMatch(
      /^\$!\.cast-domain /,
    );
  }
  expect(tryDenumState(a)).toEqual(state(0n, 1n, [1n, 3n]));
  // Apply to a value is as it was: its Size is the next child, which the rank
  // routes to address 0.
  expect(tryDenumState(value("$$.a 7", a))).toEqual(state(1n, 1n, [8n, 3n]));
  // A list that collects holds a type as it holds anything else.
  expect(value("[1, 3] (0c.<>)").toString()).toBe("[1, 3, (0c).<>]");
});

Deno.test("a33/12e: the receiver's rank decides a declared zero Size, however it is reached", () => {
  // Inherited, or delegated onward to the same declaration: one answer.
  const classes = ".p [.## 0;]; .a_ [.*% 1;]; .a_.^ p; " +
    ".b_ [.*% 1; .## {.. .##};]; .b_.^ p; ";
  expect(value(classes + "[p.##, a_.##, b_.##]").toString()).toBe("[1, 0, 0]");
  // A value or a closure, with children or without: any frame that states a
  // positive rank. No frame is asked whether it is a Denum.
  expect(
    value("[[.*% 1; .## 0].##, [.*% 1; .## {0}].##, [.*% 1; .## 0; 7].##]")
      .toString(),
  ).toBe("[0, 0, 0]");
  expect(value("[[.## 0].##, [.*% 0; .## 0].##, [].##]").toString()).toBe(
    "[1, 1, 1]",
  );
  // Size adds, so a list of zero-weight children has the Size 0.
  const zero = denum(0n, 2n, []);
  expect(new FrameArray([zero]).sizeFor("##").toString()).toBe("0");
  expect(new FrameArray([zero, zero]).sizeFor("##").toString()).toBe("0");
});

Deno.test("a34: any aggregate that declares its application is cast by a type", () => {
  const rec = ".rec [.apply {7};]; ";
  expect(value(rec + "rec (rec.<>)").toString()).toBe("[.apply { 7 };]");
  expect(value(rec + "rec (0c.<>)").toString()).toMatch(/^\$!\.cast-domain /);
  expect(value(rec + "rec 3").toString()).toBe("7");
  // A Denum has the type of a list too, and the cast answers it as it is.
  const d = denum(0n, 1n, [1n, 3n]);
  expect(tryDenumState(value("$$.a ([].<>)", d))).toEqual(
    state(0n, 1n, [1n, 3n]),
  );
});
