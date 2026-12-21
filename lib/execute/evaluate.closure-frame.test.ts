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
      [".f {_};", "[f 3, f [.k 1;]]", "[3, [.k 1;]]"],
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
      [".sig [.a 1;]; .f_ {a}; .f_.^ sig;", "[f_ (), f_.^]", "[1, [.a 1;]]"],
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
        ".sig [.a 1;]; .m_ {a}; .m_.^ sig; .C [.m m_];",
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

describe("spec a25/13: `^` is the parent write", () => {
  it("R4: a closure's signature is its parent, read at each call", () => {
    check([
      [
        ".f (.a 1, .b)^{a + b};",
        "[f (.b 2), f [5, 6], f.^, f (.a 3, .b 4)]",
        // A name with a default is given by name (a25/27e T2).
        "[3, $!invalid-argument-list ($!unexpected-argument 6;), (.a 1; 1, .b), 7]",
      ],
      [".double .n^{n * 2};", "[double.^, double 4]", "[.n, 8]"],
      [
        ".f_ {a + b}; .f_.^ (.a 1, .b);",
        "[f_ (.b 6), f_ [1, 7]]",
        "[7, $!invalid-argument-list ($!unexpected-argument 7;)]",
      ],
    ]);
  });

  it("R4: a default is found by lookup, never copied into the call", () => {
    check([
      // The closure's own member beats its parent's default, and the
      // argument beats both.
      [".f_ (.a 1)^{a}; .f_.a 3;", "[f_ (), f_ (.a 4)]", "[3, 4]"],
      // The parent is shared, so a later write through `s_` lands in the
      // writer's copy and leaves the signature as it was (a25/27a §1).
      [".s_ [.a 1;]; .f s_^{a}; .s_.a 5;", "[f ()]", "[1]"],
      // The parent is a read, so a path through it writes nothing.
      [".f_ (.a 1)^{a}; .f_.^.a 5;", "[f_ ()]", "[1]"],
    ]);
  });

  it("R4 (C3): a call refuses a required name before the body runs", () => {
    expect(answer(".f (.a 1, .b)^{a + b};", "f (.a 2;)")).toContain(
      "$!",
    );
  });

  it("F8: `^` with a frame on the right sets that frame's parent", () => {
    check([
      [".B [.t 1];", "[(B ^ [.b 3]).t]", "[1]"],
      [".B [.t 1;];", "[B ^ [.b 3;]]", "[[.b 3; .^ [.t 1;];]]"],
      // Through a marked name the frame is changed in place.
      [".B [.t 1]; .x_ [.b 3]; B ^ x_;", "[x_.t]", "[1]"],
      // Through an unmarked name a copy is changed and answered.
      [".B [.t 1]; .x [.b 3]; .y (B ^ x);", "[y.t, x.^]", "[1, ()]"],
      // An atom has no identity to share, so its copy takes the parent.
      [".B [.t 1];", "[B ^ 5, (B ^ 5).t]", "[5, 1]"],
    ]);
    // Binding shares (a25/27a §2.2), so a frame given itself as parent
    // would be a cycle, and is refused.
    expect(answer(".x_ [.b 3];", "x_ ^ x_")).toContain("$!.cyclic-parent");
  });

  it("R1-5b: a signed closure prints as `(P ^ { body })`, which reads back", () => {
    check([
      [".f (.a 1, .b)^{a + b};", "[f]", "[((.a 1; 1, .b) ^ { a + b })]"],
      [
        ".f ((.a 1; .b) ^ { a + b });",
        "[f (.b 2), f.^]",
        "[3, (.a 1; .b)]",
      ],
      // Its own members do not print.
      [
        ".f_ (.b, .c 0)^{b}; .f_.k 3;",
        "[f_, f_.k]",
        "[((.c 0; .b, 0) ^ { b }), 3]",
      ],
      // Members print first, with their schemas, and elements as written,
      // so positions read back as they were written (a25/27e T2).
      [
        ".f ((.c 0; .b, 0) ^ { b + c }); .g ((.c 0; .b, .c) ^ { b + c });",
        "[f [1], f (.b 1, .c 7), g [1, 7]]",
        "[1, 8, 8]",
      ],
      [
        ".z (.a <0.<>> 2)^{a}; .y (.n 1)^{n}; .x (.a <0.<>>)^{a};",
        "[z, y, x]",
        "[((.a <(0).<>> 2; 2) ^ { a }), ((.n 1; 1) ^ { n }), ((.a <(0).<>>) ^ { a })]",
      ],
      [
        ".z ((.a <(0).<>> 2; 2) ^ { a });",
        "[z (), z (.a 5), z (.a (0 - 1))]",
        "[2, 5, $!invalid-argument-list (.a -1, $!.type-error .a <(0).<>> -1;)]",
      ],
      [".f {_ + 1};", "[f]", "[{ _ + 1 }]"],
    ]);
  });

  it("R1-5: a frame prints the parent a program set, where it reads back", () => {
    check([
      [".y [.b 3; .^ [.t 1;];];", "[y.t, y]", "[1, [.b 3; .^ [.t 1;];]]"],
    ]);
  });

  it("R1-5a: a parent the runtime attached does not print", () => {
    check([["", "[5.###]", "[[5]]"]]);
  });
});

describe("spec a25/16: Shannon's review of 14", () => {
  it("reads a default or schema written in a nested group", () => {
    check([
      [".f [(.a 1)]^{a};", "[f (), f]", "[1, ([(.a 1; 1)] ^ { a })]"],
      [".f [(.a 1), .b]^{a + b};", "f (.b 2)", "3"],
      [".f [(.a 1), (.b 2)]^{[a, b]};", "f ()", "[1, 2]"],
      [
        ".counted [(.a <0.<>>)]; .g counted^{a};",
        "[g “x”, g 3]",
        "[$!invalid-argument-list ($!.type-error .a <(0).<>> “x”;), 3]",
      ],
    ]);
  });

  it("binds a default in the call's own frame, where `@` reassigns it", () => {
    check([
      [".f (.k 1)^{@k 2; k};", "f ()", "2"],
      [".s_ [.k 1]; .f s_^{@k 2; k};", "[f (), s_.k]", "[2, 1]"],
      [".f_ (.k 1)^{@k 2; k}; .f_.k 5;", "[f_ (), f_.k]", "[2, 5]"],
    ]);
  });
});
