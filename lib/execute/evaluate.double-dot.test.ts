import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { execute } from "./execute.ts";

/** The last line a program prints, which is its answer. */
const last = (program: string): string =>
  execute(program).split("\n").at(-1) ?? "";

describe("execute: `..` goes on looking (#677)", () => {
  it("keeps `_^` as the frame that was asked", () => {
    expect(last(
      ".P [.+ {(_^ .0) * 10}; 7]; .C_ [.+ {.. .+ _}; 1]; .C_.^ P; C_ + 5",
    )).toEqual("10");
  });

  it("reaches HC's own when there is no .^", () => {
    expect(last(".C [.+ {.. .+ _}; 1]; (C + 5) & {_}")).toEqual("[1, 5]");
  });

  it("does the same for &", () => {
    expect(last(".o [.& {.. .& {_}}; 1]; o .& 5")).toEqual("[1]");
  });
});
