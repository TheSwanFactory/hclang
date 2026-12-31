import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { execute } from "./execute.ts";

/** Each program with the text it answers. */
type Rows = readonly (readonly [program: string, answer: string])[];

/** The last line a program prints, which is its answer. */
const last = (program: string): string =>
  execute(program).split("\n").at(-1) ?? "";

const expectRows = (rows: Rows): void => {
  for (const [program, answer] of rows) {
    expect(last(program), program).toEqual(answer);
  }
};

describe("execute: counts and names (spec a32/01 2.1, 3.1, 6.1, 6.2)", () => {
  describe("where an operator wants a count, any integer is one (2.1)", () => {
    it("to repeat, as it already did", () => {
      expectRows([
        [
          "[2 “ab”, (3 - 1) “ab”, (4 / 2) “ab”]",
          "[“abab”, “abab”, “abab”]",
        ],
        ["[(3 - 1) [1], (3 - 1) 0b1, (1 - 1) “ab”]", "[[1, 1], 0b11, “”]"],
        // Two numbers still multiply.
        ["2.0 3", "6.0"],
      ]);
    });

    it("and refuses a fraction and a negative as it did", () => {
      expectRows([
        ["2.5 “ab”", "$!.repetition-domain 2.5"],
        ["(5 / 2) “ab”", "$!.repetition-domain 5/2"],
        ["(0 - 2) “ab”", "$!.repetition-count -2"],
        ["1.408.555 “ab”", "$!.repetition-domain 1.408.555"],
      ]);
    });

    it("to deal a list", () => {
      expectRows([
        [
          "[1, 2, 3, 4] & {_}; " +
          "[([1, 2, 3, 4] / 2).channels, ([1, 2, 3, 4] / (3 - 1)).channels]",
          "[[[1, 3], [2, 4]], [[1, 3], [2, 4]]]",
        ],
        ["([1, 2, 3, 4] / (4 / 2)).channels", "[[1, 3], [2, 4]]"],
        ["[1, 2, 3, 4] / 2.5", "$!.division-domain /"],
        ["[1, 2, 3, 4] / (0 - 2)", "$!.division-domain /"],
        // An integer that is zero is zero, whatever answered it.
        ["[1, 2, 3, 4] / (1 - 1)", "$!.division-by-zero /"],
      ]);
    });

    it("to offset a key", () => {
      expectRows([
        [
          "[.xs [7, 8, 9]; xs (.0 + 2), xs (.0 + (3 - 1)), xs (.0 + (4 / 2))]",
          "[.xs [7, 8, 9]; 9, 9, 9]",
        ],
        ["[.0 + (3 - 1), .2 - (3 - 2)]", "[.2, .1]"],
        [
          "[.0 + 2.5, .0 + (0 - 2)]",
          "[$!.key-offset .0 +, $!.key-offset .0 +]",
        ],
      ]);
    });

    it("to declare a size", () => {
      expectRows([
        [
          "[[.# {2}; 1].#, [.# {3 - 1}; 1].#, [.# {4 / 2}; 1].#]",
          "[2, 2, 2]",
        ],
        ["[.## {3 - 1}; 1].##", "2"],
        [
          "[[.# {2.5}; 1].#, [.# {0 - 2}; 1].#]",
          "[$!.declared-observation .#, $!.declared-observation .#]",
        ],
        // What a declared size answers is a Count, whatever rung declared it.
        ["[.# {3 - 1}; 1].# == 2", "<>"],
      ]);
    });

    it("but a whole decimal is not cast to one (ruled in the review of #669)", () => {
      expectRows([
        ["2.0 “ab”", "$!.repetition-domain 2.0"],
        ["[2.0 [1], 2.0 0b1, 0.0 “ab”].0", "$!.repetition-domain 2.0"],
        ["(0 - 2.0) “ab”", "$!.repetition-domain -2.0"],
        ["2.0 {_}", "$!.repetition-domain 2.0"],
        ["[1, 2, 3, 4] / 2.0", "$!.division-domain /"],
        ["[1, 2, 3, 4] / 0.0", "$!.division-domain /"],
        ["[.0 + 2.0, .2 - 1.0]", "[$!.key-offset .0 +, $!.key-offset .2 -]"],
        [
          "[[.# {2.0}; 1].#, [.## {2.0}; 1].##]",
          "[$!.declared-observation .#, $!.declared-observation .##]",
        ],
      ]);
    });

    it("nor to give Bits a piece", () => {
      expectRows([
        ["[0xf 10, 0xf (12 - 2), 0xf (20 / 2)]", "[0xfa, 0xfa, 0xfa]"],
        ["0xf 10.0", "$!.bit-domain 0xf 10.0"],
        ["0b101 1.0", "$!.bit-domain 0b101 1.0"],
        ["0b101 1.5", "$!.bit-domain 0b101 1.5"],
      ]);
    });

    it("and leaves the Count type and reading as they were", () => {
      expectRows([
        [
          "[2 ~ <2 .<>>, (3 - 1) ~ <2 .<>>, (4 / 2) ~ <2 .<>>, 2.0 ~ <2 .<>>]",
          "[<>, (), (), ()]",
        ],
        [
          "[2 & {_}, (3 - 1) & {_}, 2.0 & {_}, 2.5 & {_}, (0 - 2) & {_}]",
          "[[1, 0], [1, 0], [1, 0], [1, 0], [1, 0]]",
        ],
      ]);
    });
  });

  describe("nil looks a dotted operator up as every receiver does (3.1)", () => {
    it("so the dotted spelling answers what the bare one does", () => {
      expectRows([
        ["[() + 1, () .+ 1]", "[1, 1]"],
        ["[() - 1, () .- 1]", "[$!.flop-domain -, $!.flop-domain -]"],
        [
          "[() * 2, () .* 2]",
          "[$!.occurrence-product-domain, $!.occurrence-product-domain]",
        ],
        ["[() / 2, () ./ 2]", "[$!.division-domain /, $!.division-domain /]"],
        ["[() & {_}, () .& {_}]", "[[()], [()]]"],
        ["[() = (), () .= ()]", "[<>, <>]"],
        ["[() : {1}, () .: {1}]", "[1, 1]"],
        ["[() ~ <>, () .~ <>]", "[<>, <>]"],
      ]);
    });

    it("and an ordering, which has only the dotted spelling, is refused", () => {
      expectRows([
        ["() .< 1", "$!.numeric-domain < () 1"],
        ["() .>= 1", "$!.numeric-domain >= () 1"],
        ["[] .< 1", "$!.numeric-domain < [] 1"],
      ]);
    });

    it("and it binds no name", () => {
      // Each of these left a name behind: `.+ 1;`, `.< 1;`.
      expect(execute("() .+ 1")).toEqual("1");
      expect(execute("() .< 1")).toEqual("$!.numeric-domain < () 1");
      expect(execute(".y (); y .+ 1")).toEqual(".y ();\n1");
    });

    it("while any other name applied to nil is still the name", () => {
      expectRows([
        ["() .x", ".x"],
        ["[() .x 5]", "[.x 5; 5]"],
        ["[.y (); y .x]", "[.y (); .x]"],
      ]);
    });

    it("and a name that opens a statement is still declared", () => {
      // The nil a statement starts from is no receiver.
      expectRows([
        ["[.+ {_^ + _};]", "[.+ { _^ + _ };]"],
        ["[.< 1;]", "[.< 1;]"],
        ["[.# {2}; 1].#", "2"],
      ]);
    });

    it("and nil keeps its sizes and its other side", () => {
      expectRows([
        ["[() .#, () .##, () .###]", "[(), 1, ()]"],
        ["[() .!, <> .!, (1 = 2) .!]", "[<>, [], <>]"],
      ]);
    });
  });

  describe("a name spelled with slashes is a name (6.1)", () => {
    it("and answers for no other name", () => {
      // `/|/` is an operator's spelling. Read as a pattern it matched every
      // name, so each of these answered 5.
      expectRows([
        ["./|/ 5; foo", "$!.name-missing .foo"],
        ["./|/ 5; [foo, 1 + 1]", "[$!.name-missing .foo, 2]"],
        ["./-/ 5; a-b", "$!.name-missing .a-b"],
        [".o [./|/ 5;]; o.anything", "$!.name-missing .anything"],
      ]);
    });

    it("and is bound as any name is", () => {
      expectRows([
        ["[./|/ 5;]", "[./|/ 5;]"],
        ["./|/ 5", "5"],
      ]);
    });
  });

  describe("an integer prints its value (6.2)", () => {
    it("whatever it was written with", () => {
      expectRows([
        ["[0123, +5, -0]", "[123, 5, 0]"],
        ["[007, 00, -007, +007]", "[7, 0, -7, 7]"],
        ["[-0, 0 - 0]", "[0, 0]"],
        ["[.x 0123;]", "[.x 123;]"],
        ["“a” 0123", "“a123”"],
        ["[0123 .#, 0123 .<>]", "[123, (123).<>]"],
      ]);
    });

    it("as its value already compared and computed", () => {
      expectRows([
        ["[0123 = 123, +5 = 5, -0 = 0]", "[<>, <>, <>]"],
        ["[0123 == 123, +5 == 5]", "[<>, <>]"],
        ["0123 + 1", "124"],
      ]);
    });

    it("and an error names it by its value", () => {
      expectRows([
        ["(-007) “a”", "$!.repetition-count -7"],
        ["0b1 (-007)", "$!.bit-domain 0b1 -7"],
      ]);
    });

    it("while a term a closure holds prints as it was written (review of #669)", () => {
      expectRows([
        ["{0123}", "{ 0123 }"],
        ["{01.2.3}", "{ 01 .2 .3 }"],
        ["{007.5}", "{ 007 .5 }"],
        ["{f 007.5}", "{ f (007 .5) }"],
        ["{.x 007.5; x}", "{ .x (007 .5); x }"],
        ["{-007}", "{ - 007 }"],
        ["{“” 007}", "{ “” 007 }"],
        // However deep it is held.
        ["{[0123, 007.5]}", "{ [0123, (007 .5)] }"],
        ["{[.x 0123;]}", "{ [.x 0123;] }"],
        ["{(0123, 7)}", "{ (0123, 7) }"],
        ["{<007>}", "{ <007> }"],
        ["{{007.5}}", "{ { 007 .5 } }"],
        ["[{0123}]", "[{ 0123 }]"],
        [".f {0123}; f", "{ 0123 }"],
      ]);
    });

    it("so two closures that answer differently are not equal", () => {
      expectRows([
        ["{01.2.3} = {1.2.3}", ""],
        ["({01.2.3} ()) = ({1.2.3} ())", ""],
        ["{007.5} = {7.5}", ""],
        ["{[007.5]} = {[7.5]}", ""],
        ["{0123} = {0123}", "<>"],
        // A claim compares what it holds the same way.
        ["{{01.2.3} = {1.2.3}} ?~ ()", ""],
        ["{{01.2.3} = {01.2.3}} ?~ ()", "<>"],
        // With `x` a name the claim is about.
        ["[{[x, {01.2.3}] = [x, {1.2.3}]} ?~ (.x <0b0, 0b1>)]", "[()]"],
        ["[{[x, {01.2.3}] = [x, {01.2.3}]} ?~ (.x <0b0, 0b1>)]", "[<>]"],
      ]);
    });

    it("and what a closure answers is a value, which prints its value", () => {
      expectRows([
        ["{0123} ()", "123"],
        ["{[0123]} ()", "[123]"],
        ["{[.x 0123;]} ()", "[.x 123;]"],
        ["{(0123)} ()", "123"],
        ["{0123} & {_}", "[123]"],
      ]);
    });

    it("and an expression walked out of a closure is still held", () => {
      expectRows([
        // The integer is a value by now, and the expression is not.
        ["{f 0123; g 007.5} & {_}", "[f, 123, ;, g, (007 .5)]"],
        ["({g 007.5} & {_}) .1", "(007 .5)"],
      ]);
    });

    it("while a decimal and a sequence keep what they were written with", () => {
      expectRows([
        // A zero that was written negative still makes a negative fraction.
        ["[-0.5, (-0).5, -0.5 + 1]", "[-0.5, -0.5, 0.5]"],
        ["[1.50, 1.50 + 0, 007.5]", "[1.50, 1.50, 007.5]"],
        ["[1.408.055.1212, 01.02.03]", "[1.408.055.1212, 01.02.03]"],
      ]);
    });
  });
});
