import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { lastResultText as answer } from "../test-helpers.test.ts";

/** Key arithmetic in programs (spec a21/07). */
describe("evaluate: element keys", () => {
  it("promotes a number to a key, so a computed position reads", () => {
    expect(answer(".n 2;", "[10, 20, 30] (.0 + n)")).toBe("30");
    expect(answer("@k (.0 + 1);", "[10, 20, 30] k")).toBe("20");
    expect(answer("@k .1;", "k + 1")).toBe(".2");
  });

  it("misses past the end, as any unbound key does (a28/08a)", () => {
    expect(answer("[10, 20, 30] (.0 + 7)")).toContain("$!.name-missing");
  });

  it("reads only the receiver's elements, never a declared parent's (a28/10h)", () => {
    // `q & {_}` is `[9]`, so `q .1` is past the end, though `p` has a `.1`.
    expect(answer(".p [7, 8]; .q [.^ p; 9];", "q .1")).toContain(
      "$!.name-missing",
    );
    expect(answer(".p {.f 3}; .q [.^ p; 9];", "q .1")).toContain(
      "$!.name-missing",
    );
    // A number composes a key only where the lookup starts, never as a parent.
    expect(answer(".p [.^ 3; 9];", "p .1")).toContain("$!.name-missing");
    expect(answer(".n 5;", "[3 .1, n .1]")).toBe("[3.1, 5.1]");
    // The receiver's own elements, and the names it inherits, still read.
    expect(answer(".p [.a 1; 7, 8]; .q [.^ p; 9];", "[q .0, q .a, q & {_}]"))
      .toBe("[9, 1, [9]]");
  });

  it("turns a key stream into numeric positions", () => {
    expect(answer("[10, 20, 30] && {(_ .0) - .0}")).toBe("[0, 1, 2]");
  });

  it("updates one element in a tuple map", () => {
    expect(
      answer(
        "@at (.0 + 1);",
        "[10, 20, 30] && {.key (_ .0); .v (_ .1); (key = at) ? {v + 5} : {v}}",
      ),
    ).toBe("[10, 25, 30]");
  });

  it("filters by position with an ordering", () => {
    expect(answer("[5, 6, 7] && {((_ .0) .>= .1) ? {_ .1}}"))
      .toBe("[(), 6, 7]");
  });

  it("keeps a key distinct from its number", () => {
    expect(answer("[.1 = 1, .1 = .1]")).toBe("[(), <>]");
    expect(answer("@k .1;", "k .< 2")).toContain("$!.numeric-domain");
  });

  it("moves a key only by a Count (spec a21/22)", () => {
    // Key plus key, and key plus a negative Integer, text or a Real, are no
    // offset. Backward movement is `key - Count`.
    expect(answer("[.1 + .2]")).toBe("[$!.key-offset .1 +]");
    expect(answer("[.0 + (0 - 1), .2 + (0 - 3)]")).toBe(
      "[$!.key-offset .0 +, $!.key-offset .2 +]",
    );
    expect(answer("[.0 + “a”, .1 + 1.5]")).toBe(
      "[$!.key-offset .0 +, $!.key-offset .1 +]",
    );
    expect(answer("[.1 - “a”, .1 - (0 - 1)]")).toBe(
      "[$!.key-offset .1 -, $!.key-offset .1 -]",
    );
    expect(answer("@k .1;", "[k + .2]")).toBe("[$!.key-offset .1 +]");
  });

  it("answers a failed offset as it is", () => {
    expect(answer("[.1 + (1 / 0)]")).toContain("$!.division-by-zero");
  });

  it("leaves numbers and frames adding as before", () => {
    expect(answer("1 + 2")).toBe("3");
    expect(answer("[1, 2] + [3]")).toBe("[1, 2, 3]");
  });
});
