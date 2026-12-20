import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { lastResultText as answer } from "../test-helpers.test.ts";
import { FrameArray } from "../frames/frame-array.ts";
import { FrameCount } from "../frames/frame-count.ts";
import { versionOf } from "../frames/reference-tracking.ts";
import { Frame } from "../frames/frame.ts";
import { registerEffect } from "../frames/effect-registry.ts";
import { evaluateInto } from "./evaluate.ts";

/**
 * Run `write` in a scope built by `setup`, with one callback on `managed`
 * that either writes `reentry` or throws, then answer `read` (06a S1).
 */
const afterCallback = (
  setup: string,
  managed: (scope: Frame) => Frame,
  write: string,
  reentry: string,
  read: string,
  throws: boolean,
): string => {
  const scope = new FrameArray([]);
  const host = new Frame();
  evaluateInto(setup, scope, scope, host);
  let fired = false;
  const callback = new FrameArray([]);
  callback.call = () => {
    if (fired) return Frame.nil;
    fired = true;
    if (throws) throw new Error("host callback failed");
    evaluateInto(reentry, scope, scope, host);
    return Frame.nil;
  };
  registerEffect(managed(scope), callback);
  if (throws) {
    expect(() => evaluateInto(write, scope, scope, host)).toThrow(
      "host callback failed",
    );
    evaluateInto(reentry, scope, scope, host);
  } else {
    evaluateInto(write, scope, scope, host);
  }
  const answer = new FrameArray([]);
  evaluateInto(read, answer, scope, host);
  return answer.toString();
};

/** Each case: setup, the expression read after it, and its answer. */
type Case = readonly [string, string, string];

const check = (cases: readonly Case[]): void => {
  for (const [setup, read, expected] of cases) {
    expect(answer(setup, read)).toEqual(expected);
  }
};

describe("a26 record 07: loans follow lineage, commits follow references", () => {
  it("Q16: an operand read through the loan denotes its identity in the fork", () => {
    check([
      [
        ".r [.a 1]; .p_ r; .q_ p_; .p_.self q_;",
        "[p_.self === p_, p_.self === r, q_ === p_]",
        "[<>, (), <>]",
      ],
      [
        ".r [1]; .p_ r; .q_ p_; .p_.0 q_;",
        "[(p_ .0) === p_, (p_ .0) === r, q_ === p_]",
        "[<>, (), <>]",
      ],
      [
        ".r [.child [.a 1]]; .p_ r; .q_ p_.child; .q_.root p_;",
        "[q_.root === p_, q_.root === r, p_.child === q_]",
        "[<>, (), <>]",
      ],
    ]);
  });

  it("Q16: a lender operand keeps pointing at the lender", () => {
    check([
      [
        ".r [.a 1]; .p_ r; .p_.self r;",
        "[p_.self === p_, p_.self === r]",
        "[(), <>]",
      ],
    ]);
  });

  it("Q18: storing the reference a slot holds neither forks nor splits", () => {
    check([
      [
        ".r [[.a 1]]; .p_ r; .p_.0 (r .0);",
        "[p_ === r, (p_ .0) === (r .0)]",
        "[<>, <>]",
      ],
      [
        ".x_ [[.a 1]]; .y x_; .x_.0 (x_ .0);",
        "[x_ === y, y]",
        "[<>, [[.a 1;]]]",
      ],
    ]);
  });

  it("Q18: any other store commits, equal or not, as #401 already does", () => {
    check([
      [".r [.a 1]; .p_ r; .p_.a 1;", "[p_ === r, p_.a, r.a]", "[(), 1, 1]"],
      [
        ".o [.n 0; .set_ {@n _;}]; .r (o.set_ 0);",
        "[r === o, r.n, o.n]",
        "[(), 0, 0]",
      ],
    ]);
  });

  it("Q18: a same-reference element write advances no version", () => {
    const leaf = new FrameArray([new FrameCount(1n)]);
    const list = new FrameArray([leaf]);
    const before = versionOf(list);
    expect(list.writeElement(0, leaf)).toBe(true);
    expect(versionOf(list)).toBe(before);
    const empty = new FrameArray([]);
    const emptyBefore = versionOf(empty);
    empty.reset();
    expect(versionOf(empty)).toBe(emptyBefore);
  });

  it("Q21: an element or member bound from a loan alias follows its fork", () => {
    check([
      [
        ".r [.a 1]; .p_ r; .box_ [p_]; .p_.a 9;",
        "[r.a, p_.a, (box_ .0).a]",
        "[1, 9, 9]",
      ],
      [
        ".r [.a 1]; .p_ r; .box_ [p_]; .box_.0.a 9;",
        "[r.a, p_.a, (box_ .0).a]",
        "[1, 9, 9]",
      ],
      [
        ".r [.a 1]; .p_ r; .m_ [.k p_]; .m_.k.a 9;",
        "[r.a, p_.a, m_.k.a]",
        "[1, 9, 9]",
      ],
      [
        ".r [.a 1]; .p_ r; .m_ [.k 0]; .m_.k p_; .p_.a 9;",
        "[r.a, m_.k.a]",
        "[1, 9]",
      ],
      [
        ".r [.a 1]; .p_ r; .box_ [0]; .box_.0 p_; .p_.a 9;",
        "[r.a, (box_ .0).a]",
        "[1, 9]",
      ],
    ]);
  });

  it("Q21: separate loans stay separate, though they share a referent", () => {
    check([
      [
        ".r [.a 1]; .p_ r; .q_ r; .box_ [p_, q_]; .p_.a 9;",
        "[r.a, p_.a, q_.a, (box_ .0).a, (box_ .1).a]",
        "[1, 9, 1, 9, 1]",
      ],
    ]);
  });

  it("Q21: a reader of the container keeps its answer when a slot follows", () => {
    check([
      [
        ".r [.a 1]; .p_ r; .box_ [p_]; .v box_; .p_.a 9;",
        "[(v .0).a, (box_ .0).a]",
        "[1, 9]",
      ],
      [
        ".r [.a 1]; .p_ r; .m_ [.k p_]; .v m_; .p_.a 9;",
        "[r.a, p_.a, m_.k.a, v.k.a]",
        "[1, 9, 9, 1]",
      ],
    ]);
  });

  it("Q21: a slot bound from a read-only name starts a loan of its own", () => {
    check([
      [
        ".c_ [.a 1]; .v c_; .m_ [.k v]; .m_.k.a 9;",
        "[c_.a, v.a, m_.k.a]",
        "[1, 1, 9]",
      ],
    ]);
  });

  it("Q1, Q21: a stored projection lends nothing through an unmarked path", () => {
    check([
      [".r [.a 1]; .p_ r; .box [p_];", ".box.0.a 9", "$!.not-mutable .box"],
      [
        ".y_ [.n 10]; .ys [{y_}]; .v (ys & {_ ()});",
        ".v.0.n 11",
        "$!.not-mutable .v",
      ],
      [
        ".y_ [.n 10]; .ys [{y_}]; .v_ (ys & {_ ()}); .v_.0.n 11;",
        "y_.n",
        "11",
      ],
    ]);
  });

  it("a closure writes through an enclosing loan as the scope does", () => {
    check([
      [
        ".Cell [.n 0; .set_ {@n 5}]; .cell_ Cell; " +
        ".b {cell_.set_ (); cell_.n};",
        "[b (), cell_.n, Cell.n]",
        "[5, 5, 0]",
      ],
      [
        ".r [.a 1]; .p_ r; .w {.p_.a 9; p_.a};",
        "[w (), p_.a, r.a]",
        "[9, 9, 1]",
      ],
      [
        ".r [.a 1]; .p_ r; .o {.i {.p_.a 9}; i ()}; o ();",
        "[p_.a, r.a]",
        "[9, 1]",
      ],
    ]);
  });

  it("Q17: a slot's loan publishes before its callbacks run", () => {
    for (const throws of [false, true]) {
      expect(afterCallback(
        ".source_ [.a 1]; .r source_; .p_ [.a 0];",
        (scope) => scope,
        "@p_ r;",
        ".p_.a 9;",
        "[source_.a, r.a, p_.a]",
        throws,
      )).toEqual("[[1, 1, 9]]");
      expect(afterCallback(
        ".r [.a 1]; .p_ r; .box_ [[.a 0]];",
        (scope) => scope.get("box_").referent(),
        ".box_.0 p_;",
        ".box_.0.a 9;",
        "[r.a, p_.a, (box_ .0).a]",
        throws,
      )).toEqual("[[1, 9, 9]]");
    }
  });

  it("a loan's copy of a container starts its slots in that loan (09)", () => {
    check([
      [
        ".r [.a 1]; .p_ r; .box [p_]; .b2_ box; .b2_.x 1; .p_.a 9;",
        "[r.a, p_.a, (box .0).a, (b2_ .0).a]",
        "[1, 9, 1, 1]",
      ],
      [
        ".r [.a 1]; .p_ r; .box [p_]; .b2_ box; .b2_.x 1; .b2_.0.a 7;",
        "[r.a, p_.a, (box .0).a, (b2_ .0).a]",
        "[1, 1, 1, 7]",
      ],
    ]);
  });
});
