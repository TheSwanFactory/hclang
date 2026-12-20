import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { lastResultText as answer } from "../test-helpers.test.ts";

/** Each case: setup, the expression read after it, and its answer. */
type Case = readonly [string, string, string];

const check = (cases: readonly Case[]): void => {
  for (const [setup, read, expected] of cases) {
    expect(answer(setup, read)).toEqual(expected);
  }
};

describe("spec a25/11: a closure is a frame like any other", () => {
  it("R1-1: a name applied to a closure reads it", () => {
    check([
      [".f {a};", "[f.^]", "[()]"],
      [".f {1};", "f.#", "1"],
      [".f_ {k}; .f_.k 3;", "f_.k", "3"],
      [".f {_};", "[f 3, f [.k 1]]", "[3, [.k 1;]]"],
    ]);
  });

  it("R1-1: the read never reaches the scope the closure was written in", () => {
    expect(answer(".a 5; .f {1};", "f.a")).toContain("$!.name-missing");
  });

  it("R1-1: a closure receives a name only inside an aggregate", () => {
    check([
      [
        ".o [.x 5, .y 6]; .ks [[.x], [.y]];",
        "ks & {o (_ .0)}",
        "[5, 6]",
      ],
    ]);
  });

  it("R1-2: a marked name writes a closure's members and parent", () => {
    check([
      [".f_ {k}; .f_.k 3;", "f_.k", "3"],
      [".sig [.a 1]; .f_ {a}; .f_.^ sig;", "[f_ (), f_.^]", "[1, [.a 1;]]"],
    ]);
  });

  it("R1-2: an unmarked name refuses the write", () => {
    expect(answer(".f {k};", ".f.k 3")).toEqual("$!.not-mutable .f");
  });

  it("R1-3: a body reads its closure's members before its scope", () => {
    check([
      [".k 9; .f_ {k}; .f_.k 3;", "f_ ()", "3"],
      [
        ".Base [.a 1]; .f_ {a}; .f_.^ Base;",
        "f_ ()",
        "1",
      ],
    ]);
  });

  it("R1-4: an unsigned closure's parent is nil", () => {
    check([[".f {a};", "[f.^, [.a 1].^, 5.^]", "[(), (), ()]"]]);
  });

  it("R1-7: a bound method reads its method closure, not its receiver", () => {
    check([
      [
        ".sig [.a 1]; .m_ {a}; .m_.^ sig; .C [.m m_];",
        "[C.m.^, C.m ()]",
        "[[.a 1;], 1]",
      ],
    ]);
    expect(answer(".C [.b 2; .m {b}];", "C.m.b")).toContain(
      "$!.name-missing",
    );
  });

  it("R1-6: closure === is identity, and = stays structural", () => {
    check([
      [
        ".f {a}; .g {a}; .h f;",
        "[f === g, f === f, f === h, {a} === {a}, f = g]",
        "[(), <>, <>, (), <>]",
      ],
      [
        ".C [.m {1}]; .D [.m {1}];",
        "[C.m === C.m, C.m === D.m, C.m = D.m]",
        "[<>, (), <>]",
      ],
    ]);
  });
});
