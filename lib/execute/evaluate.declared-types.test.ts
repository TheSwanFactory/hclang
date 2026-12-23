import { describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { answerOfLast } from "../test-helpers.test.ts";

/** What the last statement of `source` answers, printed. */
const answer = (source: string): string => answerOfLast(source).toString();

/** Declares `Above`, a type made from a test, for the sources below. */
const ABOVE = ".Above <{_ .> 0}>; ";

describe("evaluate: declared types (State 002.10a)", () => {
  describe("a name declared with no value", () => {
    it("answers its schema to a fold as it does written", () => {
      expect(answer(`${ABOVE}.a Above; a.<^>`)).toBe("<{ _ .> 0 }>");
      expect(answer(`${ABOVE}.a Above; {a .<^>} | ()`)).toBe("<{ _ .> 0 }>");
    });

    it("answers a word found by walking", () => {
      const mark = ".mark (({a .<^>} & {_}) .1); .w (({a} & {_}) .0); ";
      expect(answer(`${ABOVE}${mark}.a Above; [w, mark] | ()`))
        .toBe("<{ _ .> 0 }>");
    });

    it("answers the nearest declaration", () => {
      expect(
        answer(`${ABOVE}.a Above; {.a <1, 2>; {a .<^>} | ()} ()`),
      ).toBe("<1, 2>");
      expect(answer(`${ABOVE}.a Above; {.a 7; {a .<^>} | ()} ()`))
        .toBe("$!.schema-missing .a");
    });

    it("still misses a name nothing declares", () => {
      expect(answer("{nosuch .<^>} | ()")).toMatch(/^\$!\.name-missing/);
    });
  });

  describe("a schema read followed by an operator", () => {
    it("reads the same first in a bracket as anywhere else", () => {
      const q = ".q (.a <1, 2>)^{a = a}; ";
      expect(answer(`${q}[q.^.a.<^> & {_}]`)).toBe("[[1, 2]]");
      expect(answer(`${q}[ q.^.a.<^> & {_}]`)).toBe("[[1, 2]]");
      expect(answer(`${q}[(q.^.a.<^>) & {_}]`)).toBe("[[1, 2]]");
    });

    it("goes on from the schema", () => {
      expect(answer(".x <1, 2> 1; [x.<^> 2]")).toBe("[2]");
      expect(answer(".x <1, 2> 1; [x.<^> = x.<^>]")).toBe("[<>]");
      expect(answer("[nosuch.<^> $! 5]")).toBe("[5]");
    });
  });

  describe("a bare name in a closure called with a decimal", () => {
    it("reads the name and not a unit of the decimal", () => {
      expect(answer(".k 3; {k} 2.5")).toBe("3");
      expect(answer(".k 3; {_ * k} 2.5")).toBe("7.5");
      expect(answer(".k 3; [2.5] & {_ * k}")).toBe("[7.5]");
      expect(answer(".k 3; {k} 9.8.m")).toBe("3");
      expect(answer("{pt} 2.5")).toMatch(/^\$!\.name-missing/);
    });

    it("still composes a unit selected with a dot", () => {
      expect(answer("{_ .pt} 2.5")).toBe("2.5.pt");
      expect(answer("9.8.m.s-1")).toBe("9.8.m.s-1");
    });

    it("lets a type made from an operation test a decimal", () => {
      const by = ".by (.op)^{<{_ = (op (op _))}>}; ";
      expect(answer(`${by}(by {-_}) 2.5`)).toBe("2.5");
    });
  });

  describe("the comparator ?: (spec a31)", () => {
    it("makes <?:> the type of what has an opposite that is not itself", () => {
      expect(answer("[1, -1, 2.5, 0, 0b1] & {_ ~ <?:>}"))
        .toBe("[<>, <>, <>, (), ()]");
    });

    it("declares a name whose laws can be read as words", () => {
      expect(answer(".a <?:>; ((a.<^> & {_}) .0) & {_}"))
        .toBe("[(_ = -(- _)), ?, { (_ = -_) = () }]");
    });

    it("is a value only while its left side waits for one", () => {
      expect(answer("?: 1")).toBe("<>");
      expect(answer(".c ?:; c = ?:")).toBe("<>");
      expect(answer(".x 5; x ?: 7")).toMatch(/^\$!\.name-missing/);
    });

    it("leaves other operators as themselves", () => {
      expect(answer("<+> & {_}")).toBe("[+]");
      expect(answer("(++)")).toBe("++");
    });
  });
});
