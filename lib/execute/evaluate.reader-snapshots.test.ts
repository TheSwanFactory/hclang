import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { lastResultText as answer } from "../test-helpers.test.ts";

describe("a26: reader snapshots and loans", () => {
  const cases: readonly [string, string, string][] = [
    [".x_ [.a 1]; .y x_; .x_.a 5;", "[x_.a, y.a]", "[5, 1]"],
    [".y [.a 1]; .x_ y; .x_.a 5;", "[x_.a, y.a]", "[5, 1]"],
    [".xs [[.a 1]]; .e_ (xs .0); .e_.a 5;", "[xs, e_]", "[[[.a 1;]], [.a 5;]]"],
    [".x_ [.inner [.a 1]]; .y x_; .x_.inner.a 5;", "y", "[.inner [.a 1;];]"],
    [".x_ [.a 1]; .ys [x_]; .x_.a 5;", "[x_.a, ys]", "[5, [[.a 1;]]]"],
    [".Base_ [.a 1]; .k [.^ Base_; .b 2]; .Base_.a 5;", "k.a", "1"],
    [".x_ [.a 1]; .z_ x_; .z_.a 5;", "[x_.a, z_.a]", "[5, 5]"],
    [".o [.n 0; .set_ {@n _;}]; .r (o.set_ 9);", "[o.n, r.n]", "[0, 9]"],
    [
      ".x_ [.inner [.a 1]]; .w_ (x_.inner); .w_.a 5;",
      "[x_, w_]",
      "[[.inner [.a 5;];], [.a 5;]]",
    ],
    [".x_ [.a 1]; .y x_;", "[x_.a, y.a, x_ === y]", "[1, 1, <>]"],
    [
      ".m_ [.a 1]; .r m_; .p_ r; .m_.a 2; .p_.b 9;",
      "[m_.a, r.a, p_.a, p_.b]",
      "[2, 1, 1, 9]",
    ],
    [
      ".leaf_ [.a 1]; .r [.child leaf_]; .p_ r; .p_.own 7; .leaf_.a 2;",
      "[leaf_.a, r.child.a, p_.child.a, p_.own]",
      "[2, 1, 1, 7]",
    ],
    [".a [.a 1]; .p_ a; .q_ p_; .q_.a 9;", "[a.a, p_.a, q_.a]", "[1, 9, 9]"],
    [".a [.a 1]; .p_ a; .q_ a; .q_.a 9;", "[a.a, p_.a, q_.a]", "[1, 1, 9]"],
    [".a [.a 1]; .p_ a; .q p_; .p_.a 9;", "[a.a, p_.a, q.a]", "[1, 9, 1]"],
    [
      ".source_ [.a 1]; .r source_; .p_ [.a 0]; @p_ r; .p_.a 9;",
      "[source_.a, r.a, p_.a]",
      "[1, 1, 9]",
    ],
    [
      ".r [.a 1]; .p_ r; .q_ [.a 0]; @q_ p_; .q_.a 9;",
      "[r.a, p_.a, q_.a]",
      "[1, 9, 9]",
    ],
    [".a [1]; .p_ a; .p_.4 9;", "[a === p_, a, p_]", "[<>, [1], [1]]"],
    [
      ".a [.child [.a 1]; .s [.b 2]]; .p_ a; .p_.z 7; .p_.child.a 9;",
      "[a.child.a, p_.child.a, a.s === p_.s]",
      "[1, 9, <>]",
    ],
    [
      ".a [.label 1; [.n 1]]; .p_ a; .p_.0.n 9;",
      "[(a .0).n, (p_ .0).n]",
      "[1, 9]",
    ],
    [
      ".x_ [.a 1]; .r [.left x_; .right x_]; .x_.a 7;",
      "[r.left.a, r.right.a, r.left === r.right]",
      "[1, 1, <>]",
    ],
    [
      ".x_ [.a 1]; .r x_; .s x_; .x_.a 7;",
      "[r.a, s.a, r === s, r === x_]",
      "[1, 1, <>, ()]",
    ],
    [
      ".x_ [.a 1]; .r x_; .x_.a 2; .s x_; .x_.a 3;",
      "[r.a, s.a, x_.a]",
      "[1, 2, 3]",
    ],
    [".o_ [.n 0; .bump_ {@n _}]; .r o_; o_.bump_ 5;", "[o_.n, r.n]", "[5, 0]"],
    [".o [.n 0; .bump_ {@n _;}]; .p_ o; p_.bump_ 5;", "[o.n, p_.n]", "[0, 5]"],
    [
      ".a [.child [.a 1]]; .p_ a; .q_ p_.child; .q_.a 9;",
      "[a.child.a, p_.child.a, q_.a]",
      "[1, 9, 9]",
    ],
    [
      ".leaf_ [.a 1]; .r [.left leaf_; .right leaf_]; .p_ r; .p_.left.a 9;",
      "[r.left.a, p_.left.a, p_.right.a, p_.left === p_.right]",
      "[1, 9, 9, <>]",
    ],
    [
      ".a [.child [.a 1]]; .p_ a; .q_ p_.child; .p_.child [.a 2]; .q_.a 9;",
      "[a.child.a, p_.child.a, q_.a]",
      "[1, 2, 9]",
    ],
    [
      ".leaf_ [.a 1]; .r [.child leaf_]; .p_ r; .q_ p_.child; .leaf_.a 2; .q_.a 9;",
      "[leaf_.a, r.child.a, p_.child.a, q_.a]",
      "[2, 1, 9, 9]",
    ],
    [
      ".a [.child [.a 1]]; .p_ a; .p_.own 7; .q_ p_; .v p_; .p_.child.a 9;",
      "[a.child.a, p_.child.a, q_.child.a, v.child.a, p_ === q_]",
      "[1, 9, 9, 1, <>]",
    ],
    [
      ".a [.child [1]]; .p_ a; .p_.own 7; .v p_; .p_.child.4 9;",
      "[a.child === p_.child, v === p_, v.child]",
      "[<>, <>, [1]]",
    ],
    [
      ".a [.child [.a 1]]; .p_ a; .p_.own 7; .v p_; .p_.child.a 9; .w p_; .p_.child.a 10;",
      "[a.child.a, p_.child.a, v.child.a, w.child.a]",
      "[1, 10, 1, 9]",
    ],
  ];
  for (const [setup, query, expected] of cases) {
    it(setup, () => expect(answer(setup, query)).toBe(expected));
  }

  it("does not mutate the closure's borrowed argument", () => {
    const setup = ".a [3, 1]; .SetM {.d_ _; .d_.z 9; d_}; .ra (SetM a);";
    expect(answer(setup, "[ra === a, ra.z]")).toBe("[(), 9]");
    expect(answer(setup, "a.z")).toContain("$!.name-missing");
  });

  it("refuses a parent cycle through a marked alias of the same loan", () => {
    const setup = ".r [.a 1]; .p_ r; .q_ p_;";
    expect(answer(setup, ".p_.^ q_")).toContain("$!.cyclic-parent");
    expect(answer(setup + " .p_.^ q_;", "[p_ === r, q_ === r]")).toBe(
      "[<>, <>]",
    );
  });

  it("accepts the lender as a parent through a read-only projection", () => {
    const setup = ".r [.a 1]; .p_ r; .p_.^ r;";
    expect(answer(setup, "[(p_ .^) === r, p_ === r]")).toBe("[<>, ()]");
  });

  it("forks the parent edge while preserving the elements", () => {
    const setup =
      ".K [.who {“K”}]; .a [3,1]; .SetP {.d_ _; .d_.^ K; d_}; .r (SetP a);";
    expect(answer(setup, "[(r .^) == K, (a .^) == K, r.0, r.1]")).toBe(
      "[<>, (), 3, 1]",
    );
  });
});
