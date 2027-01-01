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

    it("runs a walked term, and a method, where it stands", () => {
      // A walked closure folds where its closure was bound; a walked
      // aggregate answers itself, read-only.
      expect(answer(".f {{2}};", "(1 = 1) ? ((f & {_}) .0)")).toBe("2");
      expect(answer(".f {[1]};", "(1 = 1) ? ((f & {_}) .0)")).toBe("[1]");
      // A method folds against its receiver.
      expect(answer(".o [.n 5; .m {_^ .n}];", "(1 = 1) ? o.m")).toBe("5");
      expect(answer(".o [.n 5; .m {n}];", "[(1 = 1) ? o.m, () : o.m]"))
        .toBe("[5, 5]");
    });

    it("runs an argument as its value would run", () => {
      // A closure handed in folds where it was written; an aggregate answers
      // itself through the name that holds it.
      expect(answer(".h {(1 = 1) ? _};", "[h {5}, h [5]]")).toBe("[5, [5]]");
      expect(answer(".k {.f _; (1 = 1) ? f};", "k {7}")).toBe("7");
    });

    it("runs one branch, where `??` falls through on a nil", () => {
      expect(answer("[5 ? {()} : {1}, 5 ?? {()} : {1}]")).toBe("[[], 1]");
      const writes = (op: string) =>
        answer(`.o_ [.n 1;]; 5 ${op} {.o_.n 2;} : {.o_.n 3;};`, "o_.n");
      expect([writes("?"), writes("??")]).toEqual(["2", "3"]);
    });

    it("answers nil for a no, and a second test as it is after `??`", () => {
      expect(answer("[() ? {1}, [] ? {1}, () ?? {1}, [] ?? {1}]"))
        .toBe("[(), (), (), ()]");
      expect(answer("[5 ? {1 = 2}, 5 ?? {1 = 2}]")).toBe("[[], ()]");
      expect(answer("[5 ? {1 = 1}, 5 ?? {1 = 1}]")).toBe("[<>, <>]");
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
      expect(answer("[0b101 .1, 0x5f .1, \\2\\Hi .0]")).toBe(
        "[0b0, 0xf, \\1\\H]",
      );
    });

    it("misses past the end, an array included (a28/08a)", () => {
      expect(answer("{a} .1")).toContain("$!.name-missing");
      expect(answer("[7, 8, 9] .3")).toContain("$!.name-missing");
    });

    it("leaves a number's key composition alone", () => {
      expect(answer("5 .0")).toBe("5.0");
    });
  });

  describe("one rule per reader (a28/10)", () => {
    it("folds a closure as its words fold", () => {
      expect(answer("[{+ 1} | 5, ({+ 1} & {_}) | 5]")).toBe("[6, 6]");
      expect(answer(".g {[({[_]} | ()), (({[_]} & {_}) | ())]};", "g 7"))
        .toBe("[[7], [7]]");
    });

    it("finds a member among the elements `&` hands out, for every value", () => {
      expect(answer("[“a” ~ “a”, “abc” ~ “abc”, “abc” ~ [“abc”], 5 ~ 5]"))
        .toBe("[<>, (), <>, ()]");
      expect(answer("[“b” ~ “abc”, 0b1 ~ 0b101, 5 ~ <0.<>>]"))
        .toBe("[<>, <>, <>]");
    });

    it("splices a text answer into its characters", () => {
      expect(answer("[[1, 2] &| {“ab”}, [1, 2] &| {[“ab”]}]"))
        .toBe("[[“a”, “b”, “a”, “b”], [“ab”, “ab”]]");
    });
  });
});
