import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { evaluate } from "./evaluate.ts";

describe("evaluate: numbers", () => {
  it("multiplies numbers when applied", () => {
    const input = "3 2";
    const result = evaluate(input);
    expect(result.toString()).toEqual("[6]");
  });

  describe("unary plus", () => {
    it("does not change binary addition", () => {
      expect(evaluate("1 + 2").toString()).toEqual("[3]");
    });
  });
  describe("unary minus", () => {
    it("does not change binary subtraction", () => {
      expect(evaluate("1 - 2").toString()).toEqual("[-1]");
    });
  });
  it("uses non-dot + for addition", () => {
    const input = "3+2";
    const result = evaluate(input);
    expect(result.toString()).toEqual("[5]");
  });

  describe("binding", () => {
    it("accesses array items by index", () => {
      const input = "[9,8].0";
      const result = evaluate(input);
      expect(result.toString()).toEqual("[9]");
    });

    it("groups properties explicitly", () => {
      const input = "([9,8].0)+([7,6].1)";
      const result = evaluate(input);
      expect(result.toString()).toEqual("[15]");
    });

    it("binds expressions with initial spaces", () => {
      const input = " [9,8].0";
      const result = evaluate(input);
      expect(result.toString()).toEqual("[9]");
    });

    it("binds expressions with interior spaces", () => {
      const input = "[9,8] .0";
      const result = evaluate(input);
      expect(result.toString()).toEqual("[9]");
    });

    it("groups properties using spaces", () => {
      const input = "[9,8].0 + [7,6].1";
      const result = evaluate(input);
      expect(result.toString()).toEqual("[15]");
    });
  });
});
