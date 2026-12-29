import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { answerOfLast } from "../test-helpers.test.ts";

const OPEN = "$!.unsettled";
const SOME = "$!.sometimes";
const GIVEN = `.Two <0b0, 0b1>; .Pairs <.?+ {(_ & {_ ~ Two}) = (_ & {<>})};>;`;

/** What a claim about two bits and a list of them answers. */
const said = (claim: string): string =>
  answerOfLast(`${GIVEN} {${claim}} ?~ (.a Two, .b Two, .xs Pairs)`).toString();

/** Each claim, and what it answers. */
const asked = (rows: [string, string][]): void => {
  for (const [claim, expected] of rows) {
    const answer = said(claim);
    // Both of these go on with the claim, as it prints.
    const short = [OPEN, SOME].find((each) => answer.startsWith(each)) ??
      answer;
    expect([claim, short]).toEqual([claim, expected]);
  }
};

// `evaluate.claims.test.ts` holds the rules of a claim, and its sweep. These
// are the questions a rule asks of what stands for a value: whether it is one
// of several values, and what list it is.
describe("claim: what stands for a value says what it is", () => {
  it("is each value a choice may be, on either side of an operator", () => {
    asked([
      ["(((a = b) ? {[1]} : {[1]}) & {_ + 1}) = [2]", "<>"],
      ["(1 + ((a = b) ? {1} : {1})) = 2", "<>"],
      [
        "([1, 2] |&| ((a = b) ? {[1, 2]} : {[1, 2]})) = [[1, 1], [2, 2]]",
        "<>",
      ],
      // `?` is asked of each way too, and neither is nil.
      ["(((a = b) ? {a} : {b}) ? {1} : {2}) = 1", "<>"],
      ["(((a = b) ? {1} : {2}) + 1) = 2", SOME],
    ]);
  });

  it("is no list when it stands for a name, which may hold Bits", () => {
    asked([
      ["(xs + [0b1]) = (xs + [0b1])", OPEN],
      ["(((xs & {_}) + [0b1]) |&| xs) = []", SOME],
    ]);
  });

  it("is a list with no length, and then all that was appended", () => {
    asked([
      ["(((xs & {_}) + [0b1]) + [0b0]) = ((xs & {_}) + [0b1, 0b0])", "<>"],
      ["(((xs & {_}) + [0b1]) + [0b0]) = ((xs & {_}) + [0b0, 0b1])", "()"],
      [
        "((((xs & {_}) + [0b1]) |&| ((xs & {_.!}) + [0b0])) & (.x, .y)^{x +^ y}) = ((xs & {0b1}) + [0b1])",
        "<>",
      ],
    ]);
  });

  it("answers the error of an element only when no call answers", () => {
    const failing = "((xs & {_}) + [0b1]) & {1 / 0}";
    // A call answers `()`: a list that holds an error is not 1.
    expect(said(`(${failing}) = 1`)).toMatch(/^\$!\.unsettled/);
    expect(said(`(${failing}) + (1 / 0)`)).toMatch(/^\$!\.division-by-zero/);
  });
});
