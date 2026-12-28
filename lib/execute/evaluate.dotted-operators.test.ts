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
    expect(last(".o [.~ {99}; 1]; [o ~ 5, o .~ 5]")).toEqual("[99, 99]");
    expect(last(".o [.%% {99}; 1]; o .%% 5")).toEqual("99");
    expect(last(".P [.< {99};]; .o_ [1]; .o_.^ P; o_ .< 5")).toEqual("99");
  });

  it("when the name arrives as a value, and is not written there", () => {
    expect(last(".xs [3, 4]; [[.=] & {xs _ [3, 4]}]")).toEqual(
      "[[({ xs _ [3, 4] } =)]]",
    );
  });

  it("after a sign that waits for its value", () => {
    expect(last("[(-) - 1, (-) .- 1]")).toEqual("[1, 1]");
    expect(last("[(1 +) - 2, (1 +) .- 2]")).toEqual("[-1, -1]");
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

/** A left operand that answers what is applied to it, or waits for a value. */
const WRITTEN = ["<>", "()", "(1 +)", "7", "[3, 4]", "“ab”"];

describe("execute: a bare operator is the dotted one (#674)", () => {
  it("on every left operand written in place", () => {
    for (const operator of BARE) {
      for (const left of WRITTEN) {
        for (const [, right] of OPERANDS) {
          const bare = last(`[${left} ${operator} ${right}]`);
          const dotted = last(`[${left} .${operator} ${right}]`);
          expect(dotted, `${left} .${operator} ${right}`).toEqual(bare);
        }
      }
    }
  });

  it("so a closure the left operand holds answers either spelling", () => {
    for (const operator of BARE) {
      const held = `.o [.${operator} {99}; 1]; `;
      expect(last(held + `[o ${operator} 5, o .${operator} 5]`), operator)
        .toEqual("[99, 99]");
    }
  });

  it("and so does one found along `.^`", () => {
    const program = ".P [.~ {99};]; .o_ [1]; .o_.^ P; [o_ ~ 5, o_ .~ 5]";
    expect(last(program)).toEqual("[99, 99]");
  });

  it("with the left operand as `_^` and the right as `_`", () => {
    expect(last(".o [.n 3; .& {[_^ .n, _]};]; o & 4")).toEqual("[3, 4]");
  });

  it("but never one in the scope the operand was read from", () => {
    expect(last(".~ {99}; .o [1]; [o ~ 3, 5 ~ 3]")).toEqual("[(), ()]");
  });

  it("and a value that is no closure is read by either spelling", () => {
    expect(last(".d [.~ 2; 3, 1]; [d .~ 5, d ~ 5]")).toEqual("[10, 10]");
    expect(last(".d [.+ 2; 3, 1]; [d .+ 5, d + 5]")).toEqual("[10, 10]");
    const along = ".P [.~ 2;]; .o_ [1]; .o_.^ P; [o_ .~ 5, o_ ~ 5]";
    expect(last(along)).toEqual("[10, 10]");
  });

  it("written tight against its right side, as the bare one is", () => {
    const names = ".xs [1, 2, 3]; .o [.n 4;]; ";
    const pairs = [
      ["xs &{_ + 1}", "xs .&{_ + 1}"],
      ["xs |“”", "xs .|“”"],
      ["xs =[1, 2, 3]", "xs .=[1, 2, 3]"],
      ["5 -3", "5 .-3"],
      ["5 -3+2", "5 .-3+2"],
      ["5 -o.n", "5 .-o.n"],
    ];
    for (const [bare, dotted] of pairs) {
      expect(last(`${names}[${dotted}]`)).toEqual(last(`${names}[${bare}]`));
    }
    expect(last(names + "[xs .&{_ + 1}, 5 .-3+2, 5 .-o.n]"))
      .toEqual("[[2, 3, 4], 4, 1]");
    // It prints as it touched, so what is printed reads back the same.
    expect(last(".f {5 .-3+2}; f")).toEqual("{ 5 .-3+2 }");
    // After an operator that waits, what touches is the value it waits for,
    // and a dotted sign there is the sign: nothing is declared.
    expect(last("[(2 *) -3+2, (2 *) .-3+2, (1 +) .+2, (1 +) .&2]"))
      .toEqual("[-2, -2, 3, $!.operator-operand-missing &]");
    // With no value on its left it is a name, and declares.
    expect(last(".q [.+{7}; 1]; q + 1")).toEqual("7");
    expect(last(".y -3+2; .z .-3+2; [y, z]")).toEqual("[-1, 5]");
  });

  it("and the judge has a dotted spelling", () => {
    expect(last("[{1 = 1} ?~ (), {1 = 1} .?~ (), {1 = 2} .?~ ()]"))
      .toEqual("[<>, <>, ()]");
  });

  it("so a Denum keeps its rank under a name that is no operator", () => {
    const denum = ".D ([].###.^); .d ([.^ D; .*% 1; 3, 1].###); ";
    expect(last(denum + "[d .*%, d ~ ([].<>), d .~ ([].<>)]"))
      .toEqual("[1, <>, <>]");
  });

  it("and a closure that writes its own operator bare finds itself", () => {
    const program = ".o [.~ {_^ ~ _}; 1]; o ~ 1";
    expect(last(program)).toEqual("$!.recursion-limit");
    expect(last(".o [.+ {_^ + 1}; 1]; o + 5")).toEqual("$!.recursion-limit");
  });

  it("in a claim as outside one", () => {
    expect(last("{(a .= a)} ?~ (.a <0b0, 0b1>)")).toEqual("<>");
    expect(last("{(a = a)} ?~ (.a <0b0, 0b1>)")).toEqual("<>");
  });

  it("except after a name that waits, which takes a dotted name", () => {
    expect(last("[.a = 2]")).toEqual("[()]");
    expect(last(".o_ [1]; .o_ .~ {99}; o_ ~ 5")).toEqual("99");
    expect(last("@same .=; [3 same 3]")).toEqual("[<>]");
  });

  it("and `.^`, which reads the frame that `^` writes", () => {
    expect(last(".P [1]; .o_ [2]; .o_.^ P; [o_ .^]")).toEqual("[[1]]");
    expect(last(".P [.a 1;]; .f (P ^ {a}); f ()")).toEqual("1");
  });
});
