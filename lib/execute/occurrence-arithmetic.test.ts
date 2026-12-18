import { expect } from "@std/expect";
import { Frame, FrameArray, FrameCount } from "../frames.ts";
import { tryDenumState } from "../frames/fourth-hash.ts";
import { OccurrenceMultiply } from "../ops/math.ts";
import { answerOfLast as read } from "../test-helpers.test.ts";

Deno.test("002.11: joint occurrence product retains both source participants", () => {
  const x = read("[[],[[]]]");
  const y = read("[[[],[]]]");
  const result = OccurrenceMultiply(x, y);
  expect(result.sizeFor("#").toString()).toBe("2");
  expect(tryDenumState(result.sizeFor("###"))).toEqual({
    count: 2n,
    loads: [2n, 2n],
  });
  expect(result.elements()[0].get_here("left")).toBe(
    x.elements()[0].referent(),
  );
  expect(result.elements()[0].get_here("right")).toBe(
    y.elements()[0].referent(),
  );
  expect(tryDenumState(OccurrenceMultiply(y, x).sizeFor("###"))).toEqual({
    count: 2n,
    loads: [2n, 2n],
  });
  expect(OccurrenceMultiply(read("[]"), y).toString()).toBe("[]");
  expect(OccurrenceMultiply(x, read("[]")).toString()).toBe("[]");
  expect(x.toString()).toBe("[[], [[]]]");
  expect(y.toString()).toBe("[[[], []]]");
});

Deno.test("002.06: occurrence product refuses before excessive allocation", () => {
  const child = new FrameCount(1n);
  const wide = new FrameArray(Array<Frame>(1001).fill(child));
  expect(OccurrenceMultiply(wide, wide).toString()).toBe(
    "$!.repetition-size 1000000",
  );
  expect(OccurrenceMultiply(wide, child).toString()).toBe(
    "$!.occurrence-product-domain",
  );
  expect(OccurrenceMultiply(read("[1].###"), wide).toString()).toBe(
    "$!.occurrence-product-domain",
  );
  const error = Frame.error("$!.test");
  expect(OccurrenceMultiply(error, wide)).toBe(error);
  expect(OccurrenceMultiply(wide, error)).toBe(error);
});

Deno.test("002.06: full raw shadows commute with Flop and joint Star", () => {
  const specimens = [
    "[]",
    "[[]]",
    "[[],[]]",
    "[[],[[]]]",
    "[[[],[]]]",
    "[0,[0,0]]",
    "[3,1]",
  ];
  for (const x of specimens) {
    for (const y of specimens) {
      const setup = `.x ${x}; .y ${y}; .dx (x.###); .dy (y.###);\n`;
      const plus = tryDenumState(read(setup + "(x + y).###"));
      const product = tryDenumState(read(setup + "(x * y).###"));
      expect(plus).toBeDefined();
      expect(product).toBeDefined();
      expect(tryDenumState(read(setup + "dx + dy"))).toEqual(plus);
      expect(tryDenumState(read(setup + "dx * dy"))).toEqual(
        product,
      );
    }
  }
});

Deno.test("#623: a dealt Denum is an ordinary rank-zero Denum", () => {
  // A Denum stores no Count, so dealing answers one load per channel and the
  // natural operators take it as it is.
  const setup = ".d ([3,1].### / 3); .e ([1].###);\n";
  expect(tryDenumState(read(setup + "d"))).toEqual({
    count: 3n,
    loads: [2n, 1n, 1n],
  });
  expect(tryDenumState(read(setup + "d + e"))).toEqual({
    count: 4n,
    loads: [2n, 1n, 1n, 1n],
  });
  expect(tryDenumState(read(setup + "e * d"))).toEqual({
    count: 3n,
    loads: [2n, 1n, 1n],
  });
});

Deno.test("002.06a: public Denum operators implement natural arithmetic", () => {
  const setup = ".a ([3,1].###); .b ([1,2].###);\n";
  expect(tryDenumState(read(setup + "a + b"))).toEqual({
    count: 4n,
    loads: [3n, 1n, 1n, 2n],
  });
  expect(tryDenumState(read(setup + "a * b"))).toEqual({
    count: 4n,
    loads: [3n, 6n, 1n, 2n],
  });
  // Signed subtraction is ranked: rank-zero Denums refuse it.
  expect(read(setup + "a - b").toString()).toBe(
    "$!!.occurrence-denum-domain",
  );
  expect(tryDenumState(read("([1,[2,3]] * [4,5]).###"))).toEqual({
    count: 4n,
    loads: [4n, 5n, 20n, 25n],
  });
  expect(read("2 * 3").toString()).toBe("6");
});

Deno.test("002.06c: Denumeration preserves Count and Size at the zero boundary", () => {
  for (
    const x of [
      "0",
      "[]",
      "[[]]",
      "[[[]]]",
      "[[],[]]",
      "[0]",
      "[0,[0,0]]",
      "[[],[2,3]]",
      "[([].###),[]]",
    ]
  ) {
    const frame = read(x);
    const shadow = frame.sizeFor("###");
    expect(tryDenumState(shadow)).toBeDefined();
    expect(shadow.sizeFor("#").toString(), x).toBe(
      frame.sizeFor("#").toString(),
    );
    expect(shadow.sizeFor("##").toString(), x).toBe(
      frame.sizeFor("##").toString(),
    );
  }
  const empty = read("[].###");
  expect(tryDenumState(empty)).toEqual({ count: 0n, loads: [] });
  expect(tryDenumState(empty.sizeFor("###"))).toEqual({ count: 0n, loads: [] });
  expect(empty.sizeFor("##").toString()).toBe("1");
  expect(read("([0].###).##").toString()).toBe("1");
  expect(tryDenumState(read("[0].###"))).toEqual({ count: 1n, loads: [1n] });
  expect(tryDenumState(read("0.###"))).toEqual({ count: 0n, loads: [] });
  expect(read("0.#").toString()).toBe("0");
  expect(read("0.##").toString()).toBe("1");
  expect(read("[0,0].##").toString()).toBe("2");
  expect(read("(([] * [2,3]).###).##").toString()).toBe("1");
  expect(read("((([2,3].###) * ([].###))).##").toString()).toBe("1");
});
