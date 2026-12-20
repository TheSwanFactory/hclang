import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { evaluate } from "./evaluate.ts";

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
    expect(text("{1, 2;} ()")).toEqual("[]");
    expect(text("[{1; 2;} ()]")).toEqual("[[()]]");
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
    // A group that collected a failure is not one (a13/10 §4.2), with or
    // without the successful statements beside it.
    expect(text("(1 / 0; 2) $!{0}")).toEqual("[(($!.division-by-zero /); 2)]");
    expect(text("(1; 1 / 0) $!{0}")).toEqual("[($!.division-by-zero /)]");
  });

  it("keeps `;` as a word when a closure's source is walked (a16)", () => {
    expect(text("{3;} & {_}")).toEqual("[[3, ;]]");
  });
});
