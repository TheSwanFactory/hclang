import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { lastResultText as answer } from "../test-helpers.test.ts";

/** Spec a28: what a primitive does in one position, it does in every one. */
describe("evaluate: regular primitives (spec a28)", () => {
  describe("a conditional's branch is folded where it stands (a28/08 §1)", () => {
    it("reads `_` as the code around it does", () => {
      const sole = ".sole {(_.# = 1) ? {_ .0} : {$!!.not-unique}};";
      expect(answer(sole, "sole [4]")).toBe("4");
      expect(answer(sole, "sole [4, 5]")).toBe("$!!.not-unique");
      expect(answer("{(_ = 2) ? {[_]} : {“no”}} 2")).toBe("[2]");
      expect(answer("[1, 2, 3, 4] &| {(_ = 2) ? {_}}")).toBe("[2]");
    });

    it("reads a method's receiver with one caret", () => {
      expect(answer(".o [.n 5; .get {(1 = 1) ? {_^ .n}};];", "o.get ()"))
        .toBe("5");
    });

    it("is not a caret level for a closure called inside it", () => {
      const h = ".h {.pad [9]; (1 = 1) ? {[1, 2] &| {.x _; [_^ .pad]}}};";
      expect(answer(h, "h 0")).toBe("[[9], [9]]");
    });

    it("leaves a plain operand, an aggregate included, as it is", () => {
      expect(answer("[(1 = 1) ? [1, 2], (1 = 1) ? [.a 1;], (1 = 1) ? “ab”]"))
        .toBe("[[1, 2], [.a 1;], “ab”]");
      expect(answer("[5 ? 3, () : 4, 5 ? {3} : {1}]")).toBe("[3, 4, 3]");
    });

    it("folds a named closure where it was written, as `|` does", () => {
      expect(answer(".g {.f {[_]}; [f | (), f (), (1 = 1) ? f]};", "g 7"))
        .toBe("[[7], [()], [7]]");
    });

    it("keeps a branch's declarations in the branch", () => {
      expect(answer(".x 1; (1 = 1) ? {.x 2; x};", "x")).toBe("1");
    });

    it("still falls through to `:` when the then-branch answers nil", () => {
      expect(answer("5 ? {()} : {1}")).toBe("1");
    });
  });

  describe("an index key selects what `&` hands out (a28/08 §2)", () => {
    it("selects a closure's words, signed or not", () => {
      expect(answer("[{id} .0, {a - b} .1]")).toBe("[id, -]");
      expect(answer(".f (.a, .b)^{a - b};", "[f .0, f .2]")).toBe("[a, b]");
      expect(answer("({id} .0) = (({id} & {_}) .0)")).toBe("<>");
    });

    it("selects with the key `&&` gave", () => {
      expect(answer(".f {a - b}; .k ((f && {_.0}) .1);", "f k")).toBe("-");
    });

    it("selects a group's elements and a text's characters", () => {
      expect(answer(".g (7, 8, 9);", "[g .0, g .1]")).toBe("[7, 8]");
      expect(answer(".t “héllo”;", "[t .1, t .4]")).toBe("[“é”, “o”]");
      expect(answer("0b101 .1")).toBe("0");
    });

    it("misses past the end, and an array still refuses", () => {
      expect(answer("{a} .1")).toContain("$!.name-missing");
      expect(answer("[7, 8, 9] .3")).toContain("$!.bounds-exceeded");
    });

    it("leaves a number's key composition alone", () => {
      expect(answer("5 .0")).toBe("5.0");
    });
  });
});
