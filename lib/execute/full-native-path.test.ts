import { expect } from "@std/expect";
import { Frame, FrameArray, FrameCount } from "../frames.ts";
import { weightedLeaves } from "../frames/weighted-path.ts";
import { answerOfLast as read, denumOf } from "../test-helpers.test.ts";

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
  expect(weightedLeaves(cycle, "&&&").toString()).toBe(
    "$!.cyclic-aggregate .##",
  );
  expect(weightedLeaves(new FrameArray([failure]), "&&&")).toBe(failure);
  const shared = new FrameArray([new FrameCount(2n), new FrameCount(3n)]);
  const leaves = weightedLeaves(new FrameArray([shared, shared]), "&&&");
  expect(Array.isArray(leaves) && leaves.map(String)).toEqual([
    "2",
    "3",
    "2",
    "3",
  ]);
});

Deno.test("Full Native bounds observation depth", () => {
  const atLimit = unaryTree(128);
  const beyond = unaryTree(129);
  const leaves = weightedLeaves(atLimit, "&&&");
  expect(Array.isArray(leaves) && leaves.map(String)).toEqual(["1"]);
  expect(weightedLeaves(beyond, "&&&").toString()).toBe("$!.size-budget &&&");
});

Deno.test("Full Native bounds occurrence nodes", () => {
  const unit = new FrameCount(1n);
  const row = new FrameArray(Array<Frame>(1000).fill(unit));
  const shared = new FrameArray(Array<Frame>(1001).fill(row));
  // 1 + 1001 + 1001 × 1000 nodes, even though most references share objects.
  expect(weightedLeaves(shared, "|||").toString()).toBe("$!.size-budget |||");
});

Deno.test("Full Native refuses overwide branches", () => {
  const unit = new FrameCount(1n);
  const wide = new FrameArray(Array<Frame>(65537).fill(unit));
  expect(weightedLeaves(wide, "&&&").toString()).toBe("$!.branch-width");
});

Deno.test("14b: public pairing, repetition and leaf iteration are distinct", () => {
  expect(read("([1,[2,3]] * [4,5]).#").toString()).toBe("4");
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
  // A source whose leaves cannot be read answers its failure, mapped or
  // folded.
  expect(read("[1 / 0] &&& {_}").toString()).toBe("$!.division-by-zero /");
  expect(read("[1 / 0] ||| {_}").toString()).toBe("$!.division-by-zero /");
  expect(read("([].###) &&& {_}").elements()).toHaveLength(1);
  expect(read("([].###) ||| [9]").elements()).toHaveLength(2);
  expect(read("2 * 3").toString()).toBe("6");
});

Deno.test("002.06b: empty Denum is a unit terminal", () => {
  const empty = denumOf([]);
  expect(empty.sizeFor("#").toString()).toBe("0");
  expect(empty.sizeFor("##").toString()).toBe("1");
  const nested = new FrameArray([empty, new FrameCount(3n)]);
  expect(nested.sizeFor("##").toString()).toBe("4");
  const leaves = weightedLeaves(nested, "&&&");
  expect(Array.isArray(leaves) && leaves.length).toBe(2);
  if (Array.isArray(leaves)) {
    expect(leaves[0]).toBe(empty);
    expect(leaves[1].toString()).toBe("3");
  }
});
