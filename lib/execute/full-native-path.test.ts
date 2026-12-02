import { expect } from "@std/expect";
import { weightedFoliation } from "../frames/fourth-hash.ts";
import { Frame, FrameArray, FrameCount } from "../frames.ts";
import { weightedLeaves } from "../frames/weighted-path.ts";
import { answerOfLast as read, denumOf } from "../test-helpers.test.ts";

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
  expect(grid.sizeFor("##").toString()).toBe("21");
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
  expect(weightedLeaves(cycle).toString()).toBe("$!.cyclic-aggregate .##");
  expect(weightedLeaves(new FrameArray([failure]))).toBe(failure);
  const shared = new FrameArray([new FrameCount(2n), new FrameCount(3n)]);
  const leaves = weightedLeaves(new FrameArray([shared, shared]));
  expect(Array.isArray(leaves) && leaves.map(String)).toEqual([
    "2",
    "3",
    "2",
    "3",
  ]);
  expect(weightedFoliation(failure, unaryTree(0))).toBe(failure);
  expect(weightedFoliation(unaryTree(0), failure)).toBe(failure);
});

Deno.test("Full Native bounds the product depth, not just operand depths", () => {
  const atLimit = unaryTree(128);
  const beyond = unaryTree(129);
  const leaves = weightedLeaves(atLimit);
  expect(Array.isArray(leaves) && leaves.map(String)).toEqual(["1"]);
  expect(weightedLeaves(beyond).toString()).toBe("$!.weighted-path-budget");
  const product = weightedFoliation(unaryTree(64), unaryTree(64));
  expect(product.sizeFor("##").toString()).toBe("1");
  expect(weightedFoliation(unaryTree(70), unaryTree(70)).toString())
    .toBe("$!.foliation-product-budget");
});

Deno.test("Full Native bounds occurrence nodes and preflights product size", () => {
  const unit = new FrameCount(1n);
  const row = new FrameArray(Array<Frame>(512).fill(unit));
  const shared = new FrameArray(Array<Frame>(512).fill(row));
  // 1 + 512 + 512² nodes, even though most references share objects.
  expect(weightedLeaves(shared).toString()).toBe("$!.weighted-path-budget");
  // Each operand is small, but the same node count would be materialized.
  expect(weightedFoliation(row, row).toString())
    .toBe("$!.foliation-product-budget");
});

Deno.test("Full Native refuses overwide branches", () => {
  const unit = new FrameCount(1n);
  const wide = new FrameArray(Array<Frame>(65537).fill(unit));
  expect(weightedLeaves(wide).toString()).toBe("$!.denum-kd-capacity");
});

Deno.test("14b: public pairing, Foliation and leaf iteration are distinct", () => {
  expect(read("[1,[2,3]] * [4,5]").toString())
    .toBe("[[4, 5], [[8, 10], [12, 15]]]");
  expect(read("([1,[2,3]] * [4,5]).##").toString()).toBe("54");
  expect(read("[1,[2,3]] &|& [4,5]").toString())
    .toBe("[[1, 4], [1, 5], [[2, 3], 4], [[2, 3], 5]]");
  expect(read("[1,[2,3]] |&| [4,5]").toString())
    .toBe("[[1, 4], [[2, 3], 5]]");
  expect(read("[1,[2,3]] &&& {_}").toString()).toBe("[1, 2, 3]");
  expect(read("[1,[2,3]] ||| []").toString()).toBe("[1, 2, 3]");
  expect(read("([1,[2,3]] &&& {_}) &|& [4,5]").toString())
    .toBe("[[1, 4], [1, 5], [2, 4], [2, 5], [3, 4], [3, 5]]");
  expect(read("([1,[2,3]] &&& {_}) |&| [4,5]").toString())
    .toBe("[[1, 4], [2, 5]]");
  expect(read("[“ab”,[0,3]] &&& {_}").toString()).toBe("[“ab”, 0, 3]");
  expect(read("[] &&& {_}").toString()).toBe("[[]]");
  expect(read("([].###) &&& {_}").toString()).toBe("[]");
  expect(read("([].###) ||| [9]").toString()).toBe("[9]");
  expect(read("2 * 3").toString()).toBe("6");
});

Deno.test("14b: empty Denum is a zero-occurrence branch, not a zero-weight leaf", () => {
  const empty = denumOf(0n, []);
  const unit = new FrameCount(1n);
  expect(empty.sizeFor("##").toString()).toBe("0");
  for (
    const product of [
      weightedFoliation(empty, unit),
      weightedFoliation(unit, empty),
    ]
  ) {
    expect(product.sizeFor("#").toString()).toBe("0");
    expect(product.sizeFor("##").toString()).toBe("0");
  }
  const nested = new FrameArray([empty, new FrameCount(3n)]);
  expect(nested.sizeFor("##").toString()).toBe("3");
  const leaves = weightedLeaves(nested);
  expect(Array.isArray(leaves) && leaves.map(String)).toEqual(["3"]);
  const product = weightedFoliation(new FrameArray([unit, unit]), empty);
  expect(product.elements().length).toBe(2);
  expect(product.elements().map((x) => x.sizeFor("##").toString()))
    .toEqual(["0", "0"]);
  expect(product.sizeFor("##").toString()).toBe("0");
});
