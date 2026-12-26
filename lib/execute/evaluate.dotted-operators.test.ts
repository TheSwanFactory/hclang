import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { execute } from "./execute.ts";

/** The last line a program prints, which is its answer. */
const last = (program: string): string =>
  execute(program).split("\n").at(-1) ?? "";

/** Every operator that has a bare spelling and an entry in the same table. */
const BARE = [
  ..."+ - * / %% ** & && &&& &| &|& |& |&| | || ||| +& +| +^".split(" "),
  ..."= == === ~ ~~ ~~~ ? :".split(" "),
];

/** A left operand, and a right one the operators have an answer for. */
const OPERANDS = [
  ["[3, 4]", "{_ + 1}"],
  ["[3, 4]", "[3, 4]"],
  ["[.a 1; 5]", "[.a 1; 5]"],
  ["7", "2"],
  ["“ab”", "“ab”"],
  ["0b01", "0b11"],
  ["()", "1"],
  ["<1, 2>", "1"],
];

describe("execute: a dotted operator is the operator", () => {
  it("whether its left operand is written in place or named", () => {
    for (const operator of BARE) {
      for (const [left, right] of OPERANDS) {
        const setup = `.x ${left}; .h [.m ${left};]; `;
        const run = (expression: string) => last(setup + `[${expression}]`);
        const bare = run(`x ${operator} ${right}`);
        const program = `${left} .${operator} ${right}`;
        expect(run(`x .${operator} ${right}`), program).toEqual(bare);
        expect(run(`h.m .${operator} ${right}`), program).toEqual(bare);
      }
    }
  });

  it("for the orderings, which have no bare spelling", () => {
    expect(last(".xs [3, 4]; xs .< 2")).toEqual("$!.numeric-domain < [3, 4] 2");
    expect(last(".o [.n 3;]; [o.n .< 4, o .n .>= 4]")).toEqual("[<>, ()]");
  });

  it("read from a closure's argument", () => {
    expect(last("{_ .& {_ + 1}} [3, 4]")).toEqual("[4, 5]");
    expect(last(".xs [3, 4]; .f (xs .&); f {_ + 1}")).toEqual("[4, 5]");
  });

  it("with the state of the closure it is written in", () => {
    const counter = (operator: string, elements: string) =>
      `.o_ [.n 0; .go_ {.v ${elements}; v ${operator} {@n (n + 1)}};]; ` +
      "o_ .go_ 1; o_.n";
    for (const elements of ["[1, 2]", "()"]) {
      expect(last(counter(".&", elements))).toEqual(
        last(counter("&", elements)),
      );
    }
    expect(last(counter(".&", "[1, 2]"))).toEqual("2");
  });

  it("but a member the receiver declares wins", () => {
    expect(last(".o [.< {99}; 1]; o .< 5")).toEqual("99");
    expect(last(".o [.~ {99}; 1]; [o ~ 5, o .~ 5]")).toEqual("[(), 99]");
    expect(last(".o [.%% {99}; 1]; o .%% 5")).toEqual("99");
    expect(last(".P [.< {99};]; .o_ [1]; .o_.^ P; o_ .< 5")).toEqual("99");
  });

  it("when the name arrives as a value, and is not written there", () => {
    expect(last(".xs [3, 4]; [[.=] & {xs _ [3, 4]}]")).toEqual(
      "[[({ xs _ [3, 4] } =)]]",
    );
  });

  it("but not yet after a sign that waits for its value (#674)", () => {
    expect(last("[(-) - 1, (-) .- 1]")).toEqual("[1, $!.flop-domain -]");
  });

  it("and no binding of the scope around it does", () => {
    expect(last(".& 5; .xs [3, 4]; xs .& {_ + 1}")).toEqual("[4, 5]");
  });

  it("while a name that waits for its value still takes a name", () => {
    expect(last("[.& {_}; .a 1]")).toEqual("[.& { _ }; .a 1; 1]");
    expect(last("@plus .+; @less .<; [plus, 2 plus 3, 3 less 2]")).toEqual(
      "[.+, 5, ()]",
    );
    expect(last(".1 .< .2")).toEqual("<>");
    expect(last(".P [1]; .o_ [2]; .o_.^ P; o_ .^")).toEqual("[1]");
  });
});
