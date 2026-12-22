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
  it("refuses every operator but `+` and `-`", () => {
    const operators = "++ -- * ** / & && | || ? : = == ~ ~~ ! !! %% ^ +& +| +^";
    for (const operator of operators.split(" ")) {
      expect(answer(`${operator}(7)`)).toEqual(refused(operator));
    }
  });

  it("keeps the sign of a number", () => {
    expect(answer("+7")).toEqual("+7");
    expect(answer("-(3 + 4)")).toEqual("-7");
  });

  it("refuses a sign on anything but a number", () => {
    expect(answer("-“a”")).toEqual(refused("-"));
    expect(answer("+[1]")).toEqual(refused("+"));
  });

  it("refuses an operator that touches only its right operand", () => {
    expect(answer("0b1 +^0b1")).toEqual(refused("+^"));
    expect(answer("7 =7")).toEqual(refused("="));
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
