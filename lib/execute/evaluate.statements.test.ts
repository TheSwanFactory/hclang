import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { evaluate } from "./evaluate.ts";
import { FrameExpr, FrameInt } from "../frames.ts";

/** What a source unit answered, as `evaluate` prints its collected results. */
const text = (source: string): string => evaluate(source).toString();

/**
 * `;` is what answers nothing (#635). A statement runs for its effect, and its
 * value is never an element, a closure's result, or an operand.
 */
describe("evaluate: a statement answers nothing (#635)", () => {
  it("is not an element", () => {
    expect(text("[1; 2]")).toEqual("[[2]]");
    expect(text("[1; 2] & {_}")).toEqual("[[2]]");
    expect(text("[1; 2;] & {_}")).toEqual("[[]]");
    expect(text("[1; 2;]")).toEqual("[[]]");
  });

  it("is not a closure's result", () => {
    expect(text("{1; 2;} ()")).toEqual("[]");
    expect(text("{.a 1; .b 2;} ()")).toEqual("[]");
    expect(text("{.x 5;} ()")).toEqual("[]");
    expect(text("{_;} 3")).toEqual("[]");
    expect(text("[{1; 2;} ()]")).toEqual("[[()]]");
  });

  it("answers a run of statements alike in a body and in a group", () => {
    // `2,` is an expression and only `3;` answers nothing.
    expect(text("(2, 3;)")).toEqual("[2]");
    expect(text("{2, 3;} ()")).toEqual("[2]");
    expect(text("{1; 2, 3;} ()")).toEqual("[2]");
    expect(text("{1, 2, 3;} ()")).toEqual("[(1, 2)]");
    expect(text("[2, 3;]")).toEqual("[[2]]");
  });

  it("holds no value in what a statement leaves behind", () => {
    const [statement] = evaluate("[1 / 0; 5;]").asArray();
    expect(statement.toString()).toEqual("[($!.division-by-zero /);]");
    const pipe = new FrameExpr([new FrameInt("5")]);
    pipe.is.statement = true;
    expect(pipe.in().asArray()).toEqual([]);
    expect(pipe.in().is.statement).toBe(true);
  });

  it("leaves an unterminated last expression as the body's value", () => {
    expect(text("{1; 2} ()")).toEqual("[2]");
    expect(text("{.k {7}; k()} ()")).toEqual("[7]");
  });

  it("is not an operand", () => {
    expect(text("{1; 2;} () + 1")).toEqual("[1]");
    expect(text("(1;) + 2")).toEqual("[2]");
    expect(text("(1;) | ()")).toEqual("[]");
    expect(text("(1; 2) + 1")).toEqual("[3]");
  });

  it("gives a name nothing to bind", () => {
    const bound = evaluate(".x (1;); .f {1;}; [x, f (), f () + 1]");
    expect(bound.asArray().at(-1)?.toString()).toContain("[(), (), 1]");
  });

  it("leaves a group its other terms", () => {
    expect(text("(1; 2)")).toEqual("[2]");
    expect(text("(1; 2;)")).toEqual("[]");
    expect(text("(1;)")).toEqual("[]");
    expect(text("(1; 2, 3)")).toEqual("[(2, 3)]");
    expect(text("1; 2")).toEqual("[2]");
  });

  it("still declares", () => {
    expect(text("(.a 1;) .a")).toEqual("[1]");
    expect(text("(.a 1; 2)")).toEqual("[(.a 1; 2)]");
    expect(text("[.a 1; 2;]")).toEqual("[[.a 1;]]");
  });

  it("answers its failure, because only success answers nothing", () => {
    expect(text("{1 / 0;} ()")).toEqual("[($!.division-by-zero /);]");
    expect(text("{1 / 0;} () $!{0}")).toEqual("[0]");
    expect(text("{1 / 0; 2;} ()")).toEqual("[$!.division-by-zero /]");
    expect(text("(1 / 0;) $!{0}")).toEqual("[0]");
    // What is left decides: a group left with one failure answers it, as a
    // group written with one term and a body with the same statements do.
    expect(text("(1; 1 / 0;) $!{0}")).toEqual("[0]");
    expect(text("(1; 1 / 0) $!{0}")).toEqual("[0]");
    expect(text("{1; 1 / 0;} () $!{0}")).toEqual("[0]");
    // A group that still holds two terms collected the failure (a13/10 §4.2).
    expect(text("(1 / 0; 2) $!{0}")).toEqual("[(($!.division-by-zero /); 2)]");
  });

  it("keeps `;` as a word when a closure's source is walked (a16)", () => {
    expect(text("{3;} & {_}")).toEqual("[[3, ;]]");
  });
});
