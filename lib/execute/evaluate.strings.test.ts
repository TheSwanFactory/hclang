import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { evaluate } from "./evaluate.ts";

describe("evaluate: strings", () => {
  it("quines string literal", () => {
    const input = "“Hello, HC!”";
    const result = evaluate(input);
    expect(result.toString()).toEqual(`[${input}]`);
  });

  it("quines string before spaces", () => {
    const input = "“Hello, HC!”";
    const suffix = `${input}  `;
    const result = evaluate(suffix);
    expect(result.toString()).toEqual(`[${input}]`);
  });

  it("quines string after spaces", () => {
    const input = "“Hello, HC!”";
    const prefix = `  ${input}`;
    const result = evaluate(prefix);
    expect(result.toString()).toEqual(`[${input}]`);
  });

  it("joins multiple strings", () => {
    const input = "“Hello”“, HC!”";
    const result = evaluate(input);
    expect(result.toString()).toEqual("[“Hello, HC!”]");
  });

  it("joins around inner space", () => {
    const input = "“Hello” “, HC!”";
    const result = evaluate(input);
    expect(result.toString()).toEqual("[“Hello, HC!”]");
  });

  it("joins around comments", () => {
    const input = "“Hello”#ignore me#“, HC!”";
    const result = evaluate(input);
    expect(result.toString()).toEqual("[“Hello, HC!”]");
  });
});

