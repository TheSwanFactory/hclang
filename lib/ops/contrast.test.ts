import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import { evaluate } from "../mod.ts";

const answers = (cases: ReadonlyArray<readonly [string, string]>): void => {
  for (const [source, expected] of cases) {
    const text = evaluate(source).toString().slice(1, -1);
    expect(`${source} -> ${text}`).toEqual(`${source} -> ${expected}`);
  }
};

describe("contrast +^ (#733)", () => {
  it("is one bit for two single values: whether they differ", () => {
    answers([
      ["[<> +^ <>, <> +^ [], [] +^ <>, [] +^ []]", "[0b0, 0b1, 0b1, 0b0]"],
      ["[3 +^ 3, 3 +^ 5, 3 +^ 3.0, 1 +^ -1]", "[0b0, 0b1, 0b0, 0b1]"],
      ["[() +^ (), () +^ <>, () +^ []]", "[0b0, 0b1, 0b1]"],
      ["[<> +^ 0b1, 0x5 +^ 5, “a” +^ 1]", "[0b1, 0b1, 0b1]"],
    ]);
  });

  it("is a row of Bits, in the base of the left", () => {
    answers([
      ["0b0011 +^ 0b0101", "0b0110"],
      ["0x53 +^ 0x33", "0x60"],
      ["0x5 +^ 0b0011", "0x6"],
      ["0b0011 +^ 0x5", "0b0110"],
      ["\\1\\A +^ 0x20", "\\1\\a"],
      ["0d9 +^ 0d7", "0xe"],
    ]);
  });

  it("fills the shorter Bits with zeros on the left", () => {
    answers([
      ["0b101 +^ 0b1", "0b100"],
      ["0b1 +^ 0b101", "0b100"],
      ["0b +^ 0b101", "0b101"],
      ["0b +^ 0b", "0b"],
      // A last piece is filled too, so the base of the left has whole digits.
      ["0x +^ 0b011", "0x3"],
      ["0x5 +^ 0b10011", "0x16"],
    ]);
  });

  it("is of two texts by character, for as long as both last", () => {
    answers([
      ["“abc” +^ “abd”", "0b001"],
      ["“ab” +^ “abc”", "0b00"],
      ["“” +^ “a”", "0b"],
      ["“a😀” +^ “b😀”", "0b10"],
    ]);
  });

  it("is of two lists by member, for as long as both last", () => {
    answers([
      ["[<>, [], <>] +^ [<>, <>, <>]", "0b010"],
      ["[<>, [], <>] +^ [<>]", "0b0"],
      ["[1, “a”, 0b1] +^ [1, “b”, 0b1]", "0b010"],
      ["(.p^{[p, 2] +^ [1, 1]}) 1", "0b01"],
    ]);
  });

  it("keeps the shape of lists that hold lists", () => {
    answers([
      ["[[<>, []], [<>]] +^ [[<>, <>], [[]]]", "[0b01, 0b1]"],
      ["[<>, [<>, []]] +^ [[<>], <>]", "[0b1, 0b1]"],
      ["[[[<>], <>]] +^ [[[[]], <>]]", "[[0b1, 0b0]]"],
      ["[<>] +^ [<>, [<>]]", "[0b0]"],
    ]);
  });

  it("takes a text or Bits in a list as one value, whatever is beside it", () => {
    answers([
      ["[“abc”] +^ [“abd”]", "0b1"],
      ["[[<>], “abc”] +^ [[<>], “abd”]", "[0b0, 0b1]"],
      ["[0b101] +^ [0b100]", "0b1"],
      ["[[<>], 0b101] +^ [[<>], 0b100]", "[0b0, 0b1]"],
      ["[[<>], 0b101] +^ [[<>], 0b101]", "[0b0, 0b0]"],
      ["[[“abc”, 1], “a”] +^ [[“abd”, 1], [“a”]]", "[0b10, 0b1]"],
      // A list keeps an error at its place.
      ["[[<>], nosuch] +^ [[<>], 1]", "[0b0, $!.name-missing .nosuch]"],
    ]);
  });

  it("is of two whole values when their kinds are not one", () => {
    answers([
      ["[<> +^ [<>], [<>] +^ <>, [0b1] +^ 0b1]", "[0b1, 0b1, 0b1]"],
      ["[“ab” +^ [1, 2], [1, 2] +^ “ab”]", "[0b1, 0b1]"],
      // `[]` is one state, as `<>` is.
      ["[[] +^ [<>], [<>] +^ []]", "[0b1, 0b1]"],
      // So is an object, whatever it holds.
      ["[.k 1; 2] +^ [.k 1; 3]", "0b1"],
    ]);
  });

  it("is the error of a side, or of the first place that has one", () => {
    answers([
      ["(1 / 0) +^ nosuch", "$!.division-by-zero /"],
      ["3 +^ nosuch", "$!.name-missing .nosuch"],
      ["[1, nosuch] +^ [2, 3]", "$!.name-missing .nosuch"],
      ["[1, 2] +^ [2, nosuch]", "$!.name-missing .nosuch"],
    ]);
  });

  it("is what a type declares, when it declares its own", () => {
    answers([["[.+^ {42}; 1] +^ 1", "42"]]);
  });
});
