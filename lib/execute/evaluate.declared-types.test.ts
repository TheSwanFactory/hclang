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

  describe("a name with a type and no value (a31/04)", () => {
    it("is unset, where a name nothing declares is missing", () => {
      expect(answer(`${ABOVE}.a Above; a`)).toBe("$!.name-unset .a");
      expect(answer(`${ABOVE}.a Above; {a} 5`)).toBe("$!.name-unset .a");
      expect(answer(`${ABOVE}.a Above; nosuch`)).toMatch(/^\$!\.name-missing/);
      expect(answer(`${ABOVE}.a Above; .a 7; a`)).toBe("7");
    });

    it("can be caught by its reason", () => {
      expect(answer(`${ABOVE}.a Above; a $!{$# ~ <$!.name-unset>}`)).toBe("<>");
    });

    it("is read from a member's holder and never the scope around it", () => {
      expect(answer(`${ABOVE}.q [.b Above; 1]; q.b`)).toBe("$!.name-unset .b");
      expect(answer(`${ABOVE}.b Above; .q [1]; q.b`))
        .toMatch(/^\$!\.name-missing/);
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

  describe("what a constructor makes (spec a31/18)", () => {
    const COIN = ".Coin (.mark <<>, []>)^{[.^ Coin; " +
      ".! {Coin ((mark = <>) ? [] : <>)}; mark]}; " +
      ".heads (Coin <>); .tails (Coin []);";

    it("is of <^C>, and nothing else is", () => {
      expect(answer(`${COIN} [heads, tails, heads.!] & {_ ~ <^Coin>}`))
        .toBe("[<>, <>, <>]");
      expect(
        answer(`${COIN} [[.^ heads;], [<>], 7, <>, (), Coin] & {_ ~ <^Coin>}`),
      )
        .toBe("[(), (), (), (), (), ()]");
    });

    it("is told by its parent alone, however it answers", () => {
      expect(
        answer(`${COIN} .fake [.^ Coin; .! {42}; 9]; [fake ~ <^Coin>, fake.!]`),
      )
        .toBe("[<>, 42]");
    });

    it("may be asked for by a signature, by name or in place", () => {
      const given = `${COIN} .Side <^Coin>; .f (.s Side)^{s .0}; ` +
        ".g (.s <^Coin>)^{s .0};";
      expect(answer(`${given} [f heads, g heads]`)).toBe("[<>, <>]");
      for (const call of ["f 7", "g 7", "f [.^ tails;]"]) {
        expect(answer(`${given} ${call}`)).toMatch(/^\$!/);
      }
    });

    it("is written with a constructor after the sign", () => {
      expect(answer(".C {[.^ C;]}; ((^ C) .is-frame) : 1")).not.toBe("");
      expect(answer(".C {5}; <^C>")).toBe("<^ { 5 }>");
      expect(answer("<^nosuch>")).toMatch(/\$!\.name-missing/);
    });
  });

  describe("a list of any length (spec a31/18)", () => {
    const BITS = ".Bit <0b0, 0b1>; .Strip <[Bit]>;";

    it("has elements that are each of the one schema", () => {
      expect(answer(`${BITS} [[], [0b0], [0b1, 0b0, 0b1]] & {_ ~ Strip}`))
        .toBe("[<>, <>, <>]");
      expect(answer(`${BITS} [[0b0, 7], [[0b0]], 7, “”, (), <>] & {_ ~ Strip}`))
        .toBe("[(), (), (), (), (), ()]");
    });

    it("may be of lists, of a test, or of what a constructor makes", () => {
      expect(answer(`${BITS} [[], [[0b0], []], [7]] & {_ ~ <[Strip]>}`))
        .toBe("[<>, <>, ()]");
      expect(answer("[[], [6, 7], [6, 5]] & {_ ~ <[{_ .> 5}]>}"))
        .toBe("[<>, <>, ()]");
      expect(answer(".C {[.^ C; _]}; [[C 1, C 2], [C 1, 2]] & {_ ~ <[^C]>}"))
        .toBe("[<>, ()]");
    });

    it("is still a value when what it holds is one", () => {
      expect(answer("[[1], [1, 1], []] & {_ ~ <[1]>}")).toBe("[<>, (), ()]");
      expect(answer("[[], [1]] & {_ ~ <[]>}")).toBe("[<>, ()]");
      expect(answer("[[<>], [<>, <>]] & {_ ~ <[<>]>}")).toBe("[<>, ()]");
    });

    it("prints as it is written, and still matches repeated Bits", () => {
      expect(answer(`${BITS} Strip`)).toBe("<[<0b0, 0b1>]>");
      expect(answer(`${BITS} [0b0101 ~ Strip, 0b1 ~ Strip]`)).toBe("[<>, <>]");
    });
  });

  it("has no comparator type or operator (spec a31/18)", () => {
    expect(answer("5 ?:")).toBe("$!.name-missing .?:");
    expect(answer("() ?: 7")).toBe("$!.name-missing .?:");
    // `?` and `:` are still "then" and "or else".
    expect(answer("[() : 7, 5 ? 7 : 8, () ? 7 : 8]")).toBe("[7, 7, 8]");
  });
});
