import { expect } from "@std/expect";
import { weightedFoliation } from "../frames/fourth-hash.ts";
import { kdMultiplyLoads } from "../frames/kd-signed-xor.ts";
import { Frame, FrameArray, FrameCount } from "../frames.ts";
import { readWeightedPaths } from "../frames/weighted-path.ts";
import {
  answerOfLast as read,
  denumOf,
  loadsOf,
} from "../test-helpers.test.ts";

Deno.test("Full Native routed observers read bare trees and preserve magnitude", () => {
  for (const key of ["##*", "##^"]) {
    const result = read("[1,[2,3]]." + key);
    expect(loadsOf(result).toString()).toBe("[4, 2]");
    expect(result.sizeFor("#").toString()).toBe("3");
    expect(result.sizeFor("##").toString()).toBe("6");
    expect(loadsOf(read("[30]." + key)).toString()).toBe("[30]");
    expect(loadsOf(read("[]." + key)).toString()).toBe("[1]");
    const zero = read("[0]." + key);
    expect(loadsOf(zero).toString()).toBe("[0]");
    expect(zero.sizeFor("#").toString()).toBe("1");
    expect(loadsOf(read("[[.## 7; 1],2]." + key)).toString())
      .toBe("[7, 2]");
    expect(denumOf(0n, []).sizeFor(key).toString())
      .toBe("$!.empty-denum-path");
  }
});

Deno.test("Full Native weighted Foliation keeps both shapes", () => {
  const a = read("[1,[2,3]]");
  const b = read("[4,5]");
  const tree = weightedFoliation(a, b);
  expect(tree.toString()).toBe("[[4, 5], [[8, 10], [12, 15]]]");
  expect(tree.sizeFor("##").toString()).toBe("54");
  expect(a.toString()).toBe("[1, [2, 3]]");
  expect(b.toString()).toBe("[4, 5]");
  expect(weightedFoliation(read("[0]"), b).toString()).toBe("[[0, 0]]");
  expect(weightedFoliation(read("[]"), b).toString()).toBe("[4, 5]");
  const x = read("[1,2,0,0]");
  const y = read("[3,4,0,0]");
  const grid = weightedFoliation(x, y);
  expect(loadsOf(grid.sizeFor("##*")).toString()).toBe("[11, 10, 0, 0]");
  expect(loadsOf(grid.sizeFor("##^")).toString()).toBe("[3, 10, 8, 0]");
  expect(grid.sizeFor("##").toString()).toBe("21");
});

Deno.test("Full Native path grouping first differs at width 16", () => {
  const branch = (index: number, child: FrameArray | FrameCount) =>
    new FrameArray(
      Array.from(
        { length: 16 },
        (_, i) => i === index ? child : new FrameCount(0n),
      ),
    );
  const one = new FrameCount(1n);
  const a = branch(1, one);
  const b = branch(2, branch(4, one));
  const foliation = weightedFoliation(a, b);
  const actual = loadsOf(foliation.sizeFor("##^")).elements().map(String);
  const unitAt = (i: number) =>
    Array.from({ length: 16 }, (_, j) => i === j ? "1" : "0");
  expect(actual).toEqual(unitAt(7));
  const left = loadsOf(a.sizeFor("##^")).elements().map((x) =>
    BigInt(x.toString())
  );
  const right = loadsOf(b.sizeFor("##^")).elements().map((x) =>
    BigInt(x.toString())
  );
  expect(kdMultiplyLoads(left, right).map(String)).toEqual(unitAt(15));
  expect(foliation.sizeFor("##").toString()).toBe("1");
  expect(loadsOf(foliation.sizeFor("##*")).elements().map(String))
    .toEqual(unitAt(7));
});

Deno.test("Full Native width inclusion preserves orientation addresses", () => {
  const a = read("[3,1]");
  const b = read("[1,2,0,0]");
  const f = weightedFoliation(a, b);
  expect(loadsOf(f.sizeFor("##^")).elements().map(String)).toEqual(
    kdMultiplyLoads([3n, 1n], [1n, 2n, 0n, 0n]).map(String),
  );
  expect(weightedFoliation(read("[“ab”]"), read("[1,2]")).toString())
    .toBe("[[2, 4]]");
});

/** A unary tree of exactly depth edges, with one unit terminal. */
function unaryTree(depth: number): Frame {
  let tree: Frame = new FrameCount(1n);
  for (let i = 0; i < depth; i++) tree = new FrameArray([tree]);
  return tree;
}

Deno.test("Full Native refuses containment cycles and propagates errors", () => {
  const cycle = new FrameArray([]);
  cycle.collect(cycle);
  const failure = Frame.error("$!.stored-error");
  for (const key of ["##*", "##^"]) {
    expect(cycle.sizeFor(key).toString()).toBe("$!.cyclic-aggregate .##");
    expect(new FrameArray([failure]).sizeFor(key)).toBe(failure);
    const shared = new FrameArray([new FrameCount(2n), new FrameCount(3n)]);
    const result = new FrameArray([shared, shared]).sizeFor(key);
    expect(result.sizeFor("#").toString()).toBe("4");
    expect(result.sizeFor("##").toString()).toBe("10");
  }
  expect(weightedFoliation(failure, unaryTree(0))).toBe(failure);
  expect(weightedFoliation(unaryTree(0), failure)).toBe(failure);
});

Deno.test("Full Native bounds the product depth, not just operand depths", () => {
  const atLimit = unaryTree(128);
  const beyond = unaryTree(129);
  for (const key of ["##*", "##^"]) {
    expect(loadsOf(atLimit.sizeFor(key)).toString()).toBe("[1]");
    expect(beyond.sizeFor(key).toString()).toBe("$!.weighted-path-budget");
  }
  const product = weightedFoliation(unaryTree(64), unaryTree(64));
  expect(loadsOf(product.sizeFor("##^")).toString()).toBe("[1]");
  expect(weightedFoliation(unaryTree(70), unaryTree(70)).toString())
    .toBe("$!.foliation-product-budget");
});

Deno.test("Full Native bounds occurrence nodes and preflights product size", () => {
  const unit = new FrameCount(1n);
  const row = new FrameArray(Array<Frame>(512).fill(unit));
  const shared = new FrameArray(Array<Frame>(512).fill(row));
  // 1 + 512 + 512² nodes, even though most references share objects.
  expect(shared.sizeFor("##*").toString()).toBe("$!.weighted-path-budget");
  // Each operand is small, but the same node count would be materialized.
  expect(weightedFoliation(row, row).toString())
    .toBe("$!.foliation-product-budget");
});

Deno.test("Full Native refuses overwide branches and empty Denum operands", () => {
  const unit = new FrameCount(1n);
  const wide = new FrameArray(Array<Frame>(65537).fill(unit));
  expect(wide.sizeFor("##^").toString()).toBe("$!.denum-kd-capacity");
  expect(readWeightedPaths(Array<bigint>(65537).fill(1n), false).toString())
    .toBe("$!.denum-kd-capacity");
  const empty = denumOf(0n, []);
  expect(weightedFoliation(empty, unit).toString()).toBe("$!.empty-denum-path");
  expect(weightedFoliation(unit, empty).toString()).toBe("$!.empty-denum-path");
});

Deno.test("Full Native completion preserves raw Denumeration and Count", () => {
  const source = read("[1,2,3]");
  expect(loadsOf(source.sizeFor("###")).toString()).toBe("[1, 2, 3]");
  for (const key of ["##*", "##^"]) {
    const result = source.sizeFor(key);
    expect(loadsOf(result).toString()).toBe("[1, 2, 3, 0]");
    expect(result.sizeFor("#").toString()).toBe("3");
    expect(result.sizeFor("##").toString()).toBe("6");
  }
  expect(source.toString()).toBe("[1, 2, 3]");
});
