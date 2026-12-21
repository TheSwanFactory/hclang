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

describe("spec a27/03: a group of one", () => {
  it("answers the group when its term declares into it", () => {
    check([
      // An unterminated declaration is both a property and an element.
      ["", "[(.a 1)]", "[(.a 1; 1)]"],
      [".g (.a 1);", "[g.a, g.#, g.^]", "[1, 1, ()]"],
      ["", "[(.a 1).#, (.a 1, .b 2).#]", "[1, 2]"],
      ["", "[“” (.a 1)]", "[“(.a 1; 1)”]"],
      [".f {(.k 1)};", "[f ()]", "[(.k 1; 1)]"],
    ]);
  });

  it("holds a declared schema, so a name can be bound to it", () => {
    check([[".g (.a <0.<>>);", "[g]", "[(.a.<> <(0).<>>; .a)]"]]);
  });

  it("stays transparent when its term declares nothing", () => {
    check([[".x [5];", "[(x), (1 + 2)]", "[[5], 3]"]]);
  });

  it("gives a call its names only by name (a27/04)", () => {
    check([
      [".f (.m 1)^{m};", "[f (.m 5), f ()]", "[5, 1]"],
      [
        ".f (.n 1)^{n};",
        "[f (.m 5), f (.n 4), f 7, f []]",
        // A name with a default is given by name (a25/27e T2).
        "[1, 4, $!invalid-argument-list ($!unexpected-argument 7;), 1]",
      ],
      // An array is a value, so an object is bound whole.
      [".name-of .o^{o.name};", "name-of [.name “x”]", "“x”"],
    ]);
  });

  it("is a signature as any group of names is, nested or not", () => {
    check([
      [".f (.n 1)^{n};", "[f, f ()]", "[((.n 1; 1) ^ { n }), 1]"],
      [
        ".f [(.a 1), .b]^{a + b};",
        "[f (.b 2), f]",
        "[3, ([(.a 1; 1), .b] ^ { a + b })]",
      ],
      [".f [(.a 1), (.b 2)]^{[a, b]};", "f ()", "[1, 2]"],
      [
        ".counted [(.a <0.<>>)]; .g counted^{a};",
        "[g “x”, g 3]",
        "[$!invalid-argument-list ($!.type-error .a <(0).<>> “x”;), 3]",
      ],
    ]);
  });
});
