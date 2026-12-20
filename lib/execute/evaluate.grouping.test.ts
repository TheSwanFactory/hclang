import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { evaluate } from "./evaluate.ts";
import * as frame from "../frames.ts";

describe("evaluate: grouping", () => {
  it("looks up a child's own names before the parent's", () => {
    const out = evaluate(
      ".base [.a 1, .b 2];\n.child base^[.b 3];\n[child.a, child.b]",
    );
    expect(out.at(-1).toString()).toBe("[1, 3]");
    expect(out.get("child").parent).toBe(out.get("base"));
    expect(out.get_here("a").is.missing).toBe(true);
  });

  it("keeps a closure's parent available when the argument omits a name", () => {
    const out = evaluate(".f (.a 1)^{a};\n[f (), f (.a 7)]");
    expect(out.at(-1).toString()).toBe("[1, 7]");
    expect(out.get_here("a").is.missing).toBe(true);
  });

  it("returns FrameArray for empty []", () => {
    const result = evaluate("[]");
    const output = result.at(0);
    expect(output).toBeInstanceOf(frame.FrameArray);
  });

  it("returns closure for empty {}", () => {
    const result = evaluate("{}");
    const output = result.at(0);
    expect(output).toBeInstanceOf(frame.FrameLazy);
  });

  it("returns unevaluated closure for {1}", () => {
    const result = evaluate("{1}");
    const output = result.at(0);
    expect(output).toBeInstanceOf(frame.FrameLazy);
    expect(output.toString()).toEqual("{ 1 }");
  });

  it("returns unevaluated closure for {_}", () => {
    const result = evaluate("{_}");
    const output = result.at(0);
    expect(output).toBeInstanceOf(frame.FrameLazy);
    expect(output.toString()).toEqual("{ _ }");
  });

  it("returns unevaluated closure for { _ + 1 }", () => {
    const result = evaluate("{ _ + 1 }");
    const output = result.at(0);
    expect(output).toBeInstanceOf(frame.FrameLazy);
    expect(output.toString()).toEqual("{ _ + 1 }");
  });

  it("returns nil for empty ()", () => {
    const result = evaluate("()");
    const output = result.at(0);
    expect(output).toBeInstanceOf(frame.FrameNote);
  });

  it("returns FrameArray for empty [] with spaces", () => {
    const result = evaluate("  [  ]  ");
    const output = result.at(0);
    expect(output).toBeInstanceOf(frame.FrameArray);
  });

  it("returns FrameArray for empty [] with comments", () => {
    const result = evaluate("[#comment#]");
    const output = result.at(0);
    expect(output).toBeInstanceOf(frame.FrameArray);
  });

  it("returns a parse failure for mismatched brackets", () => {
    const output = evaluate("[}").at(0);
    expect(output.isFailedResult()).toBe(true);
    expect(output.toString()).toContain("$!.parse-mismatched-structure");
  });

  it("returns a parse failure for an unopened close bracket", () => {
    const output = evaluate("}").at(0);
    expect(output.isFailedResult()).toBe(true);
    expect(output.toString()).toContain("$!.parse-unmatched-structure");
  });
});
