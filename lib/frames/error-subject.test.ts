import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { Frame, FrameArray, FrameString } from "../frames.ts";
import { evaluate } from "../execute/evaluate.ts";
import { execute } from "../execute/execute.ts";
import { countSubject, SUBJECT_LIMIT, subjectOf } from "./error-subject.ts";

const text = (length: number, char = "a"): FrameString =>
  new FrameString(char.repeat(length));

describe("subjectOf", () => {
  it("prints an operand as the operand alone prints", () => {
    for (const source of ["2", "“a”", "[1, 2]", "0x5", "1.5", "{ _ + 1 }"]) {
      const operand = evaluate(source).at(0);
      expect(subjectOf(operand), source).toEqual(operand.toString());
    }
  });

  it("prints whole an operand of the limit, and not one character more", () => {
    // The two quotes are printed, so the text holds two fewer.
    const whole = text(SUBJECT_LIMIT - 2);
    expect(whole.toString().length).toEqual(SUBJECT_LIMIT);
    expect(subjectOf(whole)).toEqual(whole.toString());

    const longer = text(SUBJECT_LIMIT - 1);
    expect(subjectOf(longer)).toEqual(
      `(“${"a".repeat(55)}…${"a".repeat(7)}” .# ${SUBJECT_LIMIT - 1})`,
    );
  });

  it("is shorter than the limit however long the operand is", () => {
    for (const length of [100, 10_000, 1_000_000]) {
      expect(subjectOf(text(length)).length).toBeLessThan(SUBJECT_LIMIT);
    }
  });

  it("keeps the delimiter that closes the operand", () => {
    const list = evaluate("300 [7]").at(0);
    expect(subjectOf(list)).toMatch(/^\(\[7, 7, .*…7, 7, 7\] \.# 300\)$/);
  });

  it("counts through a name to what the name holds", () => {
    const answer = execute(".xs (300 [7]); xs %% 2").split("\n").at(-1);
    expect(answer).toMatch(/^\$!\.numeric-domain %% \(\[7, /);
    expect(answer).toMatch(/ \.# 300\) 2$/);
  });

  it("never prints half of a character", () => {
    // Each of these is two UTF-16 units, so a cut by units can split one.
    for (const lead of ["", "a"]) {
      const printed = subjectOf(new FrameString(lead + "😀".repeat(60)));
      expect(printed.isWellFormed(), lead).toBe(true);
      expect(printed).toContain("…");
    }
  });

  it("leaves out the Count of an operand that has none", () => {
    const failure = Frame.error(`$!.some-reason ${"x".repeat(100)}`);
    expect(failure.sizeFor(Frame.kCOUNT).is.error).toBe(true);
    const printed = subjectOf(failure);
    expect(printed).toMatch(/^\(\$!\.some-reason x+…x{8}\)$/);
  });

  it("leaves out a Count too long to read, which a long number's is", () => {
    // The Count of a number is the number, so it would print the operand again.
    const huge = evaluate("10 .** 400").at(0);
    const short = `(1${"0".repeat(55)}…00000000)`;
    expect(subjectOf(huge)).toEqual(short);
    expect(subjectOf(huge).length).toBeLessThan(SUBJECT_LIMIT);
    expect(countSubject(10n ** 400n)).toEqual(short);
    expect(countSubject(-(10n ** 400n))).toEqual(
      `(-1${"0".repeat(54)}…00000000)`,
    );
    expect(countSubject(10n ** 79n)).toEqual(`1${"0".repeat(79)}`);
  });

  it("answers for an empty list as for any other", () => {
    expect(subjectOf(new FrameArray([]))).toEqual("[]");
  });
});
