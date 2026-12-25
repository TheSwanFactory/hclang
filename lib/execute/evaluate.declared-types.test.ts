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

  describe("the comparator ?: (spec a31)", () => {
    it("makes <?:> the type of what has an opposite that is not itself", () => {
      expect(answer("[1, -1, 2.5, 0] & {_ ~ <?:>}")).toBe("[<>, <>, <>, ()]");
      expect(answer("[0b0, 0b1, 0b0110, \\0\\] & {_ ~ <?:>}"))
        .toBe("[<>, <>, <>, ()]");
      expect(answer("[<>, (), “a”, []] & {_ ~ <?:>}"))
        .toBe("[<>, <>, (), ()]");
    });

    it("declares a name whose Invariants can be read (a31/06)", () => {
      expect(answer(".a <?:>; [a.<^>.?+, a.<^>.?-]"))
        .toBe("[{ _ = -(- _) }, { _ = -_ }]");
      expect(answer("[?:.?+ 7, ?:.?- 7, ?:.?- 0]")).toBe("[<>, (), <>]");
      expect(answer("?:.?+ & {_}")).toBe("[_, =, (- (- _))]");
      expect(answer("?:.nope")).toMatch(/^\$!\.name-missing/);
      expect(answer("+.?+")).toMatch(/^\$!\.name-missing/);
    });

    it("answers a value as a contrast, on either side of it (a31/05)", () => {
      const there = "[7, -3, 0.5, 1 / 3, 0.5.m, 0b1, “a”, [0], [()], {5}, <>]";
      const nothing = "[0, 0.0, 0 / 5, 0.0.m, \\0\\, “”, [], {}, ()]";
      const all = `[${Array(11).fill("<>").join(", ")}]`;
      const nil = `[${Array(9).fill("()").join(", ")}]`;
      for (const as of ["{_ ?:}", "{?: _}"]) {
        expect(answer(`${there} & ${as}`)).toBe(all);
        expect(answer(`${nothing} & ${as}`)).toBe(nil);
      }
    });

    it("reads a named value and a failure as any operator does", () => {
      expect(answer(".x []; [x ?:, ?: x]")).toBe("[(), ()]");
      // No bit set is nothing, as zero is (a31/07).
      expect(answer("[0b0, 0b1, 0b00, 0b010, 0x00] & {_ ?:}"))
        .toBe("[(), <>, (), <>, ()]");
      expect(answer("[0b0, 0b1] & {(-_ ?:) = -(_ ?:)}")).toBe("[<>, <>]");
      expect(answer("{?:} | ()")).toBe("()");
      expect(answer("1 = 2 ?:")).toBe("()");
      expect(answer("(1 / 0) ?:")).toMatch(/^\$!\.division-by-zero/);
      expect(answer("?: nosuch")).toMatch(/^\$!\.name-missing/);
    });

    it("converts what a name is bound to, and checks it in a type", () => {
      expect(answer(".x ?: 7; x")).toBe("<>");
      expect(answer(".x ?: 0; x")).toBe("()");
      expect(answer(".x <?:> 7; x")).toBe("7");
    });

    it("declares its name, as a named type does (a31/04)", () => {
      expect(answer(".a <?:>; a")).toBe("$!.name-unset .a");
      expect(answer(".a (<?:>); a")).toBe("$!.name-unset .a");
      expect(answer(".a <?:>; .a (); [a, -a]")).toBe("[(), <>]");
      expect(answer(".a <?:>; .a 0b0; [a, -a]")).toBe("[0b0, 0b1]");
      expect(answer(".a <?:>; .a 0")).toMatch(/^\$!\.type-error \.a/);
      expect(answer(".Bit <0b0, 0b1>; Bit")).toBe("<0b0, 0b1>");
    });

    it("leaves other operators as themselves", () => {
      expect(answer("<+> & {_}")).toBe("[+]");
      expect(answer("(++)")).toBe("++");
    });
  });
});
