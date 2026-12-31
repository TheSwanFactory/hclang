import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import { FrameExpr } from "../frames.ts";
import { evaluate } from "./evaluate.ts";

/** What the last statement of `source` answers. */
const answer = (source: string): string =>
  FrameExpr.answeredValue(evaluate(source).at(-1)).toString();

const refused = (operator: string): string =>
  `$!.operator-operand-missing ${operator}`;

describe("an operator with no left operand (spec a30/05)", () => {
  it("refuses every operator but `+`, `-` and `^`", () => {
    const operators =
      "++ -- * ** / & && | || ? : = == ~ ~~ ! !! %% ?~ +& +| +^";
    for (const operator of operators.split(" ")) {
      expect(answer(`${operator}(7)`)).toEqual(refused(operator));
    }
  });

  it("answers the parent test for `^` (spec a31/18)", () => {
    expect(answer("^(7)")).toEqual("^ 7");
    expect(answer(".a [1]; [[.^ a;] ~ <^a>, a ~ <^a>]")).toEqual("[<>, ()]");
  });

  it("signs a number, and an integer prints its value (a32/01, 6.2)", () => {
    expect(answer("+7")).toEqual("7");
    expect(answer("-(3 + 4)")).toEqual("-7");
    expect(answer("[+7.5, -0.5, -0]")).toEqual("[+7.5, -0.5, 0]");
  });

  it("refuses a sign on anything but a number", () => {
    expect(answer("-“a”")).toEqual(refused("-"));
    expect(answer("+[1]")).toEqual(refused("+"));
  });

  it("takes the value on its left, however it is spaced", () => {
    expect(answer("0b1 +^0b1")).toEqual("0b0");
    expect(answer("7 =7")).toEqual("<>");
    expect(answer("0b1 +^ 0b1")).toEqual("0b0");
    expect(answer("0b1+^0b1")).toEqual("0b0");
  });

  it("answers the operand's own error first", () => {
    expect(answer("++ nosuch")).toContain("$!.name-missing");
  });

  it("leaves an operator alone a value, and a fold its left operand", () => {
    expect(answer("(++)")).toEqual("++");
    expect(answer("{* 2} | 5")).toEqual("10");
    expect(answer("{* 2} 5")).toEqual(refused("*"));
  });
});

/** Checks each `[source, answer]` pair. */
const answers = (cases: readonly (readonly [string, string])[]): void => {
  for (const [source, expected] of cases) {
    expect([source, answer(source)]).toEqual([source, expected]);
  }
};

describe("a sign (spec a30/07)", () => {
  it("is binary after a value, whatever the spacing", () => {
    answers([
      ["1 -7", "-6"],
      ["1 - 7", "-6"],
      ["1-7", "-6"],
      ["-1 -2", "-3"],
      [".k 3; k -1", "2"],
      ["[1, 2] & {_ -7}", "[-6, -5]"],
      [".o [.n 4;]; 5 -o.n", "1"],
      ["[1, 2] -1", "$!.flop-domain -"],
      [".f {_ + 1}; f -7", "$!.flop-domain -"],
      [".f {_ + 1}; f (-7)", "-6"],
    ]);
  });

  it("is unary after an operator, whatever the spacing", () => {
    answers([
      ["5 - -3", "8"],
      ["5 - - 3", "8"],
      ["5 - - - 3", "2"],
      ["- - 5", "5"],
      ["2 ** -1", "1/2"],
      ["2 ** - 1", "1/2"],
      ["2 * -3 ** 2", "36"],
      ["[1, 2] | -1", "-2"],
    ]);
  });

  it("is unary after a name being bound, whatever the spacing", () => {
    answers([
      [".x -7; x", "-7"],
      [".x - 7; x", "-7"],
      [".x +7; x", "7"],
      [".x + 7; x", "7"],
      [".y 3; .x - y; x", "-3"],
      [".a_ [.x 1;]; .a_.x -5; a_.x", "-5"],
      ["[.x -7;]", "[.x -7;]"],
    ]);
  });

  it("is binary after an element key alone, which is a value", () => {
    answers([
      [".3 -1", ".2"],
      [".0 + 1", ".1"],
      ["[1, 2] (.0 + 1)", "2"],
    ]);
  });

  it("is unary after a path that ends in an element key (a30/07c)", () => {
    answers([
      [".a_ [1, 2]; .a_.1 -5; a_", "[1, -5]"],
      [".a_ [1, 2]; .a_.1 - 5; a_", "[1, -5]"],
      [".a_ [1, 2]; .i 1; .a_ (.0 + i) -5; a_", "[1, -5]"],
    ]);
    expect(answer(".a [1, 2]; [.a.1 -1]")).toEqual("[$!.not-mutable .a]");
    expect(answer(".a_ [1, 2]; [.a_.5 -1]")).toEqual("[$!.bounds-exceeded .5]");
  });

  it("signs all that abuts it, up to the next operator (a30/07d)", () => {
    const o = ".o [.n 3;]; ";
    answers([
      [o + "-o.n", "-3"],
      [o + "[1, -o.n]", "[1, -3]"],
      [o + "[1,-o.n,-o.n]", "[1, -3, -3]"],
      [o + "-o.n+1", "-2"],
      [o + "-o.n + 1", "-2"],
      [o + "5 -o.n", "2"],
      [o + "5 - -o.n", "8"],
      [o + ".y -o.n; y", "-3"],
      [o + "<> ? {-o.n}", "-3"],
      [o + "{+o.n} | 5", "8"],
      [".a [4, 5]; -a.0", "-4"],
      [".f {_ + 1}; -f(3)", "-4"],
      ["-3+2", "-1"],
      ["[1, -3+2]", "[1, -1]"],
    ]);
  });

  it("goes on from a value on the left, with all that touches (a30/07g)", () => {
    answers([
      ["5 -3+2", "4"],
      ["5 -3-2", "0"],
      ["5 -3*2", "4"],
      ["5 *3+2", "17"],
      ["5 - 3+2", "0"],
      [".o [.n 3;]; 5 -o.n+1", "3"],
      ["[4, 5] & {_ -3+2}", "[3, 4]"],
      [".o [.n 9;]; {.n -3+2} | o", "8"],
      ["{-3+2} | 5", "4"],
    ]);
  });

  it("is the value a waiting left side is given, whole (a30/07g)", () => {
    answers([
      [".y -3+2; y", "-1"],
      [".y -3-2; y", "-5"],
      [".y -2**2; y", "4"],
      ["5 - -3+2", "6"],
      ["2 ** -1+3", "4"],
      ["<> ? -3+2 : 1", "-1"],
      [".y_ 1; .f {@y_ -3+2; y_}; f ()", "-1"],
      [".a_ [1, 2]; .i 1; .a_ (.0 + i) -3+2; a_", "[1, -1]"],
    ]);
  });

  it("leaves a tight catcher on the operand it follows (a30/07g)", () => {
    answers([
      ["5 - nosuch $!{3}", "2"],
      ["5 -nosuch $!{3}", "2"],
    ]);
  });

  it("keeps the scope of a walk that is resumed (a30/07g)", () => {
    const made = ".n 100; .mk {.n 7; {5 -n+2}}; .w (mk ()); ";
    answers([
      [made + "w ()", "0"],
      [made + "w | {_}", "0"],
      [made + "w | ()", "0"],
    ]);
  });

  it("prints terms that touch so that they read back (a30/07g)", () => {
    for (const source of ["{ a -1 }", "{ a -3+2 }", "{ .x -7; x +1 }"]) {
      expect(answer(source)).toEqual(source);
    }
  });

  it("is refused before Bits, which `.!` complements (spec a31/18)", () => {
    answers([
      ["-0b1", refused("-")],
      ["-0xf0", refused("-")],
      ["-\\0\\", refused("-")],
      ["0o17.!", "0o60"],
      ["0b1 - 0b1", "$!.flop-domain -"],
      [".x 0b01; x -0b1", "$!.flop-domain -"],
      ["+0b1", refused("+")],
    ]);
  });

  it("is refused before <> and (), which are each other's `.!` (spec a31/18)", () => {
    answers([
      ["-<>", refused("-")],
      ["-()", refused("-")],
      ["-(1 = 2)", refused("-")],
      [".x (); -x", refused("-")],
      ["(1 = 2).!", "<>"],
      ["5 - ()", "$!.flop-domain -"],
      ["5 - + ()", refused("+")],
    ]);
  });

  it("is of two numbers, and between two states is refused (#733)", () => {
    const states = ["0b1 - 0b0", "0b1 - 0b1", "<> - ()", "<> - []", "[] - []"];
    const others = ["0b01 - 0b10", "\\0\\ - \\0\\", "0b1 - <>", "0b1 - 1"];
    answers([
      ...[...states, ...others, "() - 1"].map((each): [string, string] => [
        each,
        "$!.flop-domain -",
      ]),
      ["[1 - -1, 1 - 1]", "[2, 0]"],
      ["(([<>, ()] |&| [(), ()]) & (.a, .b)^{a +^ b}) | 0b", "0b10"],
      // A type may still say what its own difference is.
      [".o [.- {42}; 1]; o - o", "42"],
    ]);
  });

  it("is refused on anything without a negative, wherever it waits", () => {
    answers([
      ["5 - -“a”", refused("-")],
      ["5 - - nosuch $! {“caught”}", "“caught”"],
    ]);
    expect(answer("[.x -“a”]")).toContain(refused("-"));
  });

  it("prints what it is still waiting on", () => {
    expect(answer("(* -)")).toEqual("* -");
  });
});

describe("a branch has nothing on its left (spec a30/07)", () => {
  it("negates, as a call does", () => {
    answers([
      ["<> ? {-1} : {1}", "-1"],
      ["() ? {1} : {-1}", "-1"],
      [".x -5; (x .< 0) ? {-x} : {x}", "5"],
      [".x 5; <> ? {.y 1; -x}", "-5"],
    ]);
  });

  it("refuses an operator that opens it", () => {
    expect(answer("<> ? {* 2} : {1}")).toEqual(refused("*"));
  });

  it("leaves a written fold its left operand, nil included", () => {
    answers([
      ["{-1} | 5", "4"],
      ["{- 1} | 5", "4"],
      ["{-1} | ()", "$!.flop-domain -"],
    ]);
  });

  it("runs a method as a branch on its receiver", () => {
    expect(answer(".o [.n 4; .neg {-n}]; <> ? (o.neg)")).toEqual("-4");
  });
});
