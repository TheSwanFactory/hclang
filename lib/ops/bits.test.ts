import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import { evaluate } from "../mod.ts";

const answer = (source: string): string => {
  const text = evaluate(source).toString();
  return text.slice(1, -1);
};

const answers = (cases: ReadonlyArray<readonly [string, string]>): void => {
  for (const [source, expected] of cases) {
    expect(`${source} -> ${answer(source)}`).toEqual(
      `${source} -> ${expected}`,
    );
  }
};

describe("bit operators +&, +| and +^ (a30)", () => {
  it("combine two values of the same width", () => {
    answers([
      ["0b0011 +& 0b0101", "0b0001"],
      ["0b0011 +| 0b0101", "0b0111"],
      ["0b0011 +^ 0b0101", "0b0110"],
      ["0b1 +^ 0b1", "0b0"],
    ]);
  });

  it("answer the common grain, as a join does", () => {
    answers([
      ["0x5 +^ 0x3", "0x6"],
      ["0x5 +^ 0b0011", "0b0110"],
      ["0x5 +^ 0c13", "0c02"],
      ["\\1\\H +^ 0c0000", "0c1020"],
      ["\\1\\A +^ 0x20", "0x61"],
      ["\\1\\A +^ \\1\\\u0020", "\\1\\a"],
    ]);
  });

  it("apply a single bit to every bit, on either side", () => {
    answers([
      ["0b0011 +^ 0b1", "0b1100"],
      ["0b1 +^ 0b0011", "0b1100"],
      ["0x5f +& 0b0", "0x00"],
      ["0x5f +& 0b1", "0x5f"],
      ["0b0 +| 0x5f", "0x5f"],
    ]);
  });

  it("leave the grain alone when a single bit is applied", () => {
    answers([
      ["0x5 +^ 0b1", "0xa"],
      ["0o52 +^ 0b1", "0o25"],
    ]);
  });

  it("answer empty bits for empty bits", () => {
    answers([
      ["\\0\\ +^ \\0\\", "\\0\\"],
      ["0b1 +^ \\0\\", "\\0\\"],
      ["\\0\\ +| 0b1", "\\0\\"],
    ]);
  });

  it("refuse two widths, naming both", () => {
    answers([
      ["0b01 +& 0b001", "$!.bit-width 2 3"],
      ["0x5 +| \\1\\A", "$!.bit-width 4 8"],
      ["0b01 +^ \\0\\", "$!.bit-width 2 0"],
    ]);
  });

  it("refuse an operand that is not bits", () => {
    answers([
      ["0x5 +& 1", "$!.bit-domain +& 0x5 1"],
      ["1 +| 0x5", "$!.bit-domain +| 1 0x5"],
      ["0x5 +^ “a”", "$!.bit-domain +^ 0x5 “a”"],
    ]);
  });

  it("answer an operand that is already an error, left first", () => {
    const left = "0b1 +^ (0b01 +& 0b001)";
    const both = "(0b01 +& 0b001) +^ (0x5 +& 1)";
    answers([[left, "$!.bit-width 2 3"], [both, "$!.bit-width 2 3"]]);
  });

  it("apply from left to right, before a comparison that follows", () => {
    answers([["0b0011 +^ 0b0101 = 0b0110", "<>"]]);
  });
});
