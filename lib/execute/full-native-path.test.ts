import { expect } from "@std/expect";
import { weightedFoliation } from "../frames/fourth-hash.ts";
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
