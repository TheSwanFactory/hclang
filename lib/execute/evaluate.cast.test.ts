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

describe("execute: a type of Bits answers its grain as the rank `.*%` (#730)", () => {
  it("answers for every base, and for a type read from any row", () => {
    expectRows([
      [
        "[(0b.<>).*%, (0c.<>).*%, (0o.<>).*%, (0x.<>).*%, (0d.<>).*%, (0v.<>).*%, (0s.<>).*%, (\\0\\.<>).*%]",
        "[1, 2, 3, 4, 4, 5, 6, 8]",
      ],
      ["[(0x5f.<>).*%, (0sQQ.<>).*%, (\\2\\Hi.<>).*%]", "[4, 6, 8]"],
      [".g {(_.<>).*%}; [g 0x, g 0b, g 0d27]", "[4, 1, 4]"],
    ]);
  });

  it("is missing of a type with no rank, and of a row itself", () => {
    expectRows([
      ["(0.<>).*%", "$!.name-missing .*%"],
      ["(“”.<>).*%", "$!.name-missing .*%"],
      ["([].<>).*%", "$!.name-missing .*%"],
      ["0x5.*%", "$!.name-missing .*%"],
      ["(0x.<>).!", "$!.name-missing .!"],
    ]);
  });

  it("cannot be set", () => {
    expectRows([
      [".t (0x.<>); .t.*% 9; t.*%", "(($!.not-mutable .t); 4)"],
    ]);
  });
});

describe("execute: a value applied to a type is cast to it (spec a34)", () => {
  describe("a number", () => {
    it("goes up the ladder to the type's rung", () => {
      expectRows([
        ["2 (0.0.<>)", "2.0"],
        ["2 ((0 - 1).<>)", "2"],
        ["(2 ((0 - 1).<>)) == (5 - 3)", "<>"],
        ["(0 - 2) (0.0.<>)", "-2.0"],
        ["0.5 ((1 / 3).<>)", "1/2"],
        ["2 ((1 / 3).<>)", "2/1"],
        ["2.0 ((1 / 3).<>)", "2/1"],
        ["(2 ((1 / 3).<>)) = (4 / 2)", "<>"],
        ["(2 ((1 / 3).<>)) + (1 / 3)", "7/3"],
        ["(2 ((1 / 3).<>)) (0.<>)", "2"],
      ]);
    });

    it("comes down when a value of the lower rung equals it", () => {
      expectRows([
        ["2.0 (0.<>)", "2"],
        ["(2.0 (0.<>)) == 2", "<>"],
        ["(4 / 2) (0.<>)", "2"],
        ["(0 - 2.0) ((0 - 1).<>)", "-2"],
        ["(4 / 8) (0.0.<>)", "0.5"],
      ]);
    });

    it("stays itself at its own rung", () => {
      expectRows([
        ["2 (7.<>)", "2"],
        ["2.50 (0.5.<>)", "2.50"],
        ["(1 / 3) ((2 / 3).<>)", "1/3"],
      ]);
    });

    it("is refused when no value of the type equals it", () => {
      expectRows([
        ["2.5 (0.<>)", "$!.cast-domain 2.5 (0).<>"],
        ["(0 - 2) (0.<>)", "$!.cast-domain -2 (0).<>"],
        ["(1 / 3) (0.0.<>)", "$!.cast-domain 1/3 (0.0).<>"],
      ]);
    });

    it("takes as many decimal places as the ratio needs, and no more", () => {
      expectRows([
        ["(1 / 8) (0.0.<>)", "0.125"],
        ["(0 - (3 / 40)) (0.0.<>)", "-0.075"],
        ["(1 / 7) (0.0.<>)", "$!.cast-domain 1/7 (0.0).<>"],
        [
          "(((0.5 ** 1001) ((1 / 3).<>)) (0.0.<>)) == (0.5 ** 1001)",
          "<>",
        ],
      ]);
    });

    it("goes to the inexact rung as the nearest number, which may round", () => {
      expectRows([
        [".N (1 / 1.0).<>; 9007199254740993 N", "9007199254740992"],
        [".N (1 / 1.0).<>; (9007199254740993 N) = 9007199254740993", "<>"],
        [".N (1 / 1.0).<>; (2 ** 2000) N", "Infinity"],
        [".N (1 / 1.0).<>; (1 / 3) N", "0.3333333333333333"],
      ]);
    });

    it("comes down from the inexact rung by the number's exact value", () => {
      expectRows([
        ["(2 / 1.0) (0.<>)", "2"],
        ["(1 / 2.0) (0.0.<>)", "0.5"],
        ["(1 / 2.0) ((1 / 3).<>)", "1/2"],
        ["(2 / 1.0) ((1 / 3).<>)", "2/1"],
        ["(1 / 3.0) (0.<>)", "$!.cast-domain 0.3333333333333333 (0).<>"],
        [
          ".N (1 / 1.0).<>; ((2 ** 2000) N) (0.<>)",
          "$!.cast-domain Infinity (0).<>",
        ],
        [
          ".N (1 / 1.0).<>; (0.1 N) (0.0.<>)",
          "0.1000000000000000055511151231257827021181583404541015625",
        ],
      ]);
    });

    it("always equals the value it was cast from", () => {
      expectRows([
        ["(2 (0.0.<>)) = 2", "<>"],
        ["(2.0 (0.<>)) = 2.0", "<>"],
        ["((4 / 8) (0.0.<>)) = (1 / 2)", "<>"],
      ]);
    });
  });

  describe("Bits", () => {
    it("are regrouped at the type's grain", () => {
      expectRows([
        ["0b0111 (0c0.<>)", "0c13"],
        ["0c13 (0b0.<>)", "0b0111"],
        ["0b001111101111 (0o0.<>)", "0o1757"],
        ["0xff (0c0.<>)", "0c3333"],
        ["0b0100000101 (0v.<>)", "0v85"],
        ["0v85 (0b.<>)", "0b0100000101"],
        ["\\5\\Bytes (0v.<>)", "0v89sn8pbj"],
        ["(0xff (\\0\\.<>)) == \\1\\ÿ", "<>"],
        ["0c13 (0c0.<>)", "0c13"],
        ["\\3\\ABC (0s.<>)", "0sQUJD"],
        ["0sQUJD (\\0\\.<>)", "\\3\\ABC"],
        ["0x27 (0d.<>)", "0d27"],
        ["0d27 (0x.<>)", "0x27"],
        ["0b (0d.<>)", "0d"],
      ]);
    });

    it("are refused when their width is no whole number of pieces", () => {
      expectRows([
        ["0b111 (0c0.<>)", "$!.cast-domain 0b111 (0c0).<>"],
        ["0b111 (0v.<>)", "$!.cast-domain 0b111 (0v).<>"],
        ["0b1 (\\0\\.<>)", "$!.cast-domain 0b1 (\\0\\).<>"],
        ["\\1\\A (0s.<>)", "$!.cast-domain \\1\\A (0s).<>"],
        // `b` is no decimal digit (#727).
        ["0x1b (0d.<>)", "$!.cast-domain 0x1b (0d).<>"],
      ]);
    });

    it("become the empty Bits of the type when empty, which read back", () => {
      expectRows([
        ["\\0\\ (0c0.<>)", "0c"],
        ["\\0\\ (0c.<>)", "0c"],
        ["[\\0\\ (0b.<>), \\0\\ (0o.<>), \\0\\ (0x.<>)]", "[0b, 0o, 0x]"],
        ["\\0\\ (0v.<>)", "0v"],
        ["0c (\\0\\.<>)", "\\0\\"],
        ["(\\0\\ (0c.<>)) == 0c", "<>"],
        ["(\\0\\ (0c.<>)) = \\0\\", "<>"],
        ["0b0111 (0c.<>)", "0c13"],
      ]);
    });

    it("keep their bits, so the cast equals them and differs only in grain", () => {
      expectRows([
        ["(0b0111 (0c0.<>)) = 0b0111", "<>"],
        ["(0b0111 (0c0.<>)) == 0b0111", ""],
        ["(0b0111 (0c0.<>)) == 0c13", "<>"],
      ]);
    });
  });

  it("works through a name that holds the type", () => {
    expectRows([
      [".T 0.0.<>; .f {_ T}; [f 3, 1 T]", "[3.0, 1.0]"],
    ]);
  });

  it("leaves every other application as it was", () => {
    expectRows([
      ["3 (0c0.<>)", "$!.repetition-domain 3 (0c0).<>"],
      ["2 (“”.<>)", "$!.repetition-domain 2 (“”).<>"],
      ["0c13 (0.<>)", "$!.bit-domain 0c13 (0).<>"],
      ["3 <1, 2>", "<1, 2, 1, 2, 1, 2>"],
      ["2 3", "6"],
      ["0c1 3", "0c13"],
      ["(0.0.<>) 2", "2"],
    ]);
  });
});

describe("execute: typed zeroes 0n, 0z, 0f, 0q, 0r acting as scalar converters (#746)", () => {
  it("evaluates all acceptance examples with exact target rung types", () => {
    expectRows([
      ["0n 0xff", "255"],
      ["(0n 0xff) == 255", "<>"],
      ["0z 27", "27"],
      ["(0z 27) == (28 - 1)", "<>"],
      ["(0z 27) == 27", ""],
      ["0f (1 / 8)", "0.125"],
      ["(0f (1 / 8)) == 0.125", "<>"],
      ["0q 0.125", "1/8"],
      ["(0q 0.125) == (1 / 8)", "<>"],
      ["0r (1 / 3)", "0.3333333333333333"],
      ["(0r (1 / 3)) == (1 / 3.0)", "<>"],
      ["0n 0d27", "27"],
      ["0n 0x27", "39"],
      ["0n (0x 27)", "27"],
      ["0n (0d 27)", "27"],
      ["0q 2", "2/1"],
      ["(0q 2) == (2 ((1 / 3).<>))", "<>"],
      ["(0q 2) == 2", ""],
    ]);
  });

  it("distinguishes raw bit equality from equality of numerical readings", () => {
    expectRows([
      ["0d27 = 0x27", "<>"],
      ["(0n 0d27) = (0n 0x27)", ""],
      ["0n 0d0027", "27"],
      ["0n 0x0027", "39"],
      ["[0n 0b, 0n 0x, 0n 0d, 0n \\0\\]", "[0, 0, 0, 0]"],
      ["0n \\1\\A", "65"],
      ["0n 0sB", "1"],
      ["(0n 0sB) == 1", "<>"],
      ["0d 0sB", "0d1"],
      ["(0n (0d 0sB)) == 1", "<>"],
      ["(0z 0b11) == (5 - 2)", "<>"],
      ["(0z 0b11) == 3", ""],
      ["(0f 0x10) == 16.0", "<>"],
      ["(0q 0d27) == (27 ((1 / 3).<>))", "<>"],
      ["(0r 0xff) == (255 / 1.0)", "<>"],
    ]);
  });

  it("refuses unrepresentable exact casts and preserves a34 inexact rounding", () => {
    expectRows([
      ["0n (-2)", "$!.cast-domain -2 (0).<>"],
      ["0n 2.5", "$!.cast-domain 2.5 (0).<>"],
      ["0f (1 / 3)", "$!.cast-domain 1/3 (0.0).<>"],
      ["0z 2.5", "$!.cast-domain 2.5 (-1).<>"],
      ["0n (1 / 3.0)", "$!.cast-domain 0.3333333333333333 (0).<>"],
      ["0r 9007199254740993", "9007199254740992"],
      ["0r (2 ** 2000)", "Infinity"],
      ["0q (0r (2 ** 2000))", "$!.cast-domain Infinity (0/1).<>"],
      ["0n (2.0)", "2"],
      ["(0n (2.0)) == 2", "<>"],
    ]);
  });

  it("treats typed zeroes as ordinary first-class applicable values", () => {
    expectRows([
      ["[0n, 0z, 0f, 0q, 0r]", "[0n, 0z, 0f, 0q, 0r]"],
      [
        "[0n = 0n, 0n = 0z, 0n == 0n, 0n == 0z, 0z ~ <0n.<>>]",
        "[<>, (), <>, (), <>]",
      ],
      ["[0n.#, 0n & {_}]", "[1, [0n]]"],
      [".c 0q; c 2", "2/1"],
      ["[1, 2] & 0q", "[1/1, 2/1]"],
      ["[0n, 0z, 0f, 0q, 0r] & {_ 0xff}", "[255, 255, 255.0, 255/1, 255]"],
      ["0n ()", "0n"],
      ["0n “27”", "$!.cast-domain “27” (0).<>"],
      ["0n [1, 2]", "$!.cast-domain [1, 2] (0).<>"],
      ["0n $!!.boom", "$!!.boom"],
    ]);
  });

  it("rejects unsupported attached forms and treats 0d as a pure BCD receiver", () => {
    expectRows([
      ["0n1", "$!.lex-typed-zero-form 0n1"],
      ["0z27", "$!.lex-typed-zero-form 0z2"],
      ["0f0", "$!.lex-typed-zero-form 0f0"],
      ["0q1", "$!.lex-typed-zero-form 0q1"],
      ["0r3", "$!.lex-typed-zero-form 0r3"],
      ["0na", "$!.lex-typed-zero-form 0na"],
      ["0n_", "$!.lex-typed-zero-form 0n_"],
      ["0n$", "$!.lex-dollar-form 0n$"],
      ["0N", "$!.lex-blob-base 0N"],
      ["0d 0x1b", "0d27"],
      ["0d 0d27", "0d27"],
      ["0d 0x", "0d"],
      ["0n (0d 0x1b)", "27"],
      ["0d (0n 0x1b)", "0d27"],
      ["0d 27", "0d27"],
      ["0x 0d27", "0x27"],
    ]);
  });
});
