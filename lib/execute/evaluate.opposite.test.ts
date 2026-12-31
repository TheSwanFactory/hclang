import { describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { execute } from "./execute.ts";

/** Each program answers the text beside it. */
const expectRows = (rows: readonly (readonly [string, string])[]): void => {
  for (const [program, answer] of rows) {
    expect(execute(program).split("\n").at(-1), program).toEqual(answer);
  }
};

const COIN = [
  ".Coin (.mark <<>, []>)^{[",
  ".! {Coin ((mark = <>) ? [] : <>)}; ",
  ".- .t^{(mark = (t .0)) ? 0b0 : 0b1}; mark]}; ",
  ".heads (Coin <>); .tails (Coin []); ",
].join("");

describe("evaluate: `.!`, the other side of a value", () => {
  it("answers for nil, `<>` and Bits, touching or spaced", () => {
    expectRows([
      ["[().!, <>.!, () .!, <> .!]", "[<>, [], <>, []]"],
      ["[[].!, <>.!.!, [].!.!, ().!.!]", "[<>, <>, [], []]"],
      [
        "[<> +^ [], [] +^ <>, [] +^ [], <> +^ <>, () +^ []]",
        "[0b1, 0b1, 0b0, 0b0, 0b1]",
      ],
      ["[[1].!, [.k 1;].!]", "[$!.name-missing .!, $!.name-missing .!]"],
      ["[0b0.!, 0b01.!, 0xf0.!, \\0\\.!]", "[0b1, 0b10, 0x0f, \\0\\]"],
      [".b 0b1; b.!", "0b0"],
      [".b 0b01; [b.!, ((b.!).!) = b]", "[0b10, <>]"],
      ["(1 = 2).! ? 5 : 6", "5"],
    ]);
  });

  it("answers what an aggregate declares, with no argument", () => {
    expectRows([
      [".o [.! 7; 3]; o.!", "7"],
      [".o [.! {_^ .k}; .k 5; 3]; [o.!, o .!]", "[5, 5]"],
      [".o [.! {_^ .k}; .k 5;]; .p [.^ o; .k 6;]; p.!", "6"],
      [".o_ [.! {8}; 1]; [o_.!, o_]", "[8, [.! { 8 }; 1]]"],
      [".o [.! {nosuch};]; o.!", "$!.name-missing .nosuch"],
    ]);
  });

  it("lets a constructor say what its opposite is", () => {
    expectRows([
      [`${COIN}[(heads.!) = tails, ((heads.!).!) = heads]`, "[<>, <>]"],
      [`${COIN}[heads - tails, heads.! - tails.!]`, "[0b1, 0b1]"],
      [`${COIN}[heads, tails] & {(_ .!) .0}`, "[[], <>]"],
    ]);
  });

  it("goes on looking from `..`", () => {
    expectRows([
      [".o [.! 7;]; .p [.^ o; .! {[.. .!, 1]};]; p.!", "[7, 1]"],
      [".o [.! {5};]; .p [.^ o; .! {[.. .!, 1]};]; p.!", "[5, 1]"],
      [".p [.! {.. .!};]; p.!", "$!.name-missing .!"],
    ]);
  });

  it("is declared where it opens a statement, and nil is not asked", () => {
    expectRows([
      ["[.! {7}; 3]", "[.! { 7 }; 3]"],
      [".!", ".!"],
    ]);
  });

  it("is a missing name on a value with no other side", () => {
    expectRows([
      ["5 .!", "$!.name-missing .!"],
      ["“a”.!", "$!.name-missing .!"],
      ["[1].!", "$!.name-missing .!"],
      ["(1 / 0).!", "$!.division-by-zero /"],
    ]);
  });
});
