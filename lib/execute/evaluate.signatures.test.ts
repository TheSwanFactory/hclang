import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { lastResultText as answer } from "../test-helpers.test.ts";

/** How a call supplies the names a `^` signature declares (spec a21/08). */
describe("evaluate: closure signatures", () => {
  describe("the shape of a signature", () => {
    const refusal =
      "$!invalid-argument-list (.a 1, $!missing-required-argument .b;)";

    it("records a group and an array alike", () => {
      expect(answer(".f (.a, .b)^{a + b};", "f (.a 1;)")).toBe(refusal);
      expect(answer(".f [.a, .b]^{a + b};", "f (.a 1;)")).toBe(refusal);
      // `(.a 1)` is `(.a 1; 1)`: its element fills the name left open
      // (a25/27a §2.8).
      expect(answer(".f (.a, .b)^{a + b};", "f (.a 1)")).toBe("2");
    });

    it("records a single name, written in parentheses", () => {
      expect(answer(".f .n^{n + n};", "f (.m 5;)")).toBe(
        "$!invalid-argument-list (.m 5, $!missing-required-argument .n;)",
      );
      expect(answer(".f .n^{n + n};", "f 5")).toBe("10");
    });

    it("reads a bare name after the declaration as its member (a21/14)", () => {
      // `.f .n` is the path to member `n` of `f`, and no `f` is bound yet.
      expect(answer(".f .n ^ {n + n}")).toContain("$!.name-missing");
    });

    it("reads a signature held under a name (spec a25/04)", () => {
      const counted = ".counted [.a <0.<>>];";
      expect(answer(counted, ".numeric (counted ^ {a - a});", "numeric 7"))
        .toBe("0");
      expect(answer(counted, "(counted ^ {0}) “x”")).toBe(
        "$!invalid-argument-list ($!.type-error .a <(0).<>> “x”;)",
      );
      expect(answer(".pair [.s, .ways 2];", "(pair ^ {[s, ways]}) [1]"))
        .toBe("[1, 2]");
    });

    it("records a single name with a default, given by name (a25/27e T2)", () => {
      expect(answer(".f (.n 1)^{n + n};", "[f (), f (.n 4), f 4]")).toBe(
        "[2, 8, $!invalid-argument-list ($!unexpected-argument 4;)]",
      );
      expect(answer("((.n 1)^{n + n}) (.n 4)")).toBe("8");
    });

    it("gives a name both a default and a position when it states both", () => {
      expect(answer(".f (.n 1; .n)^{n + n};", "[f (), f 4]")).toBe("[2, 8]");
      expect(answer(".f (.c 0; .b, .c)^{b + c};", "[f [1], f [1, 7]]"))
        .toBe("[1, 8]");
    });
  });

  describe("one name names the argument", () => {
    it("binds a lone value", () => {
      expect(answer(".double .n^{n + n};", "double 5")).toBe("10");
    });

    it("binds a whole array, and does not unwrap one of length one", () => {
      const size = ".size .xs^{xs.#};";
      expect(answer(size, "[size [1, 2, 3], size [7], size []]"))
        .toBe("[3, 1, 0]");
    });

    it("still takes the argument by name", () => {
      expect(answer(".double .n^{n + n};", "double (.n 5)")).toBe("10");
      expect(answer(".double .n^{n + n};", "double [.n 5]")).toBe("10");
    });

    it("binds an object, and a mutable one stays mutable", () => {
      expect(answer(".name-of .o^{o.name};", "name-of [.name “x”]"))
        .toBe("“x”");
      expect(answer(
        ".Y_ [.n 1; .set_ {@n _;}];",
        ".poke .t_^{t_.set_ 5;};",
        "poke Y_;",
        "Y_.n",
      )).toBe("5");
    });

    it("leaves other values of the argument alone", () => {
      expect(answer(".double .n^{n + n};", "[double 5, 5]"))
        .toBe("[10, 5]");
    });
  });

  describe("the argument reaches the body as it was passed", () => {
    it("shows `_` without the names the signature supplied", () => {
      expect(answer(".show .n^{_};", "show 5")).toBe("5");
      expect(answer(".show (.a, .b 2)^{_};", "show [1]")).toBe("[1]");
    });

    it("lands a write through `_` on a mutable argument", () => {
      const cell = ".Y_ [.a 1; .b 2; .n 0; .set_ {@n _;}];";
      expect(answer(cell, ".poke (.a, .b)^{_.set_ 9;};", "poke Y_;", "Y_.n"))
        .toBe("9");
      expect(answer(cell, ".poke .t^{_.set_ 9;};", "poke Y_;", "Y_.n"))
        .toBe("9");
    });

    it("keeps the supplied names out of a mutable argument", () => {
      expect(answer(
        ".Y_ [10, 3];",
        ".spread (.s, .ways)^{[s, ways]};",
        "spread Y_;",
        "Y_",
      )).toBe("[10, 3]");
    });
  });

  describe("several names name the elements", () => {
    const spread = ".spread (.s, .ways)^{[s, ways]};";

    it("fills the names in written order", () => {
      expect(answer(spread, "spread [10, 3]")).toBe("[10, 3]");
      expect(answer(spread, "spread (10, 3)")).toBe("[10, 3]");
      expect(answer(spread, "spread (.ways 3; 10)")).toBe("[10, 3]");
    });

    it("reads an argument held under a name", () => {
      expect(answer(spread, ".args [10, 3];", "spread args")).toBe("[10, 3]");
      expect(answer(spread, ".args [.s 10; .ways 3];", "spread args"))
        .toBe("[10, 3]");
      expect(answer(spread, ".X_ [10, 3];", "spread X_")).toBe("[10, 3]");
    });

    it("reads a name the argument inherits", () => {
      expect(answer(
        spread,
        ".Base [.ways 3];",
        "spread [.^ Base; .s 10]",
      )).toBe("[10, 3]");
    });

    it("maps over a list of argument lists", () => {
      expect(answer(".add (.a, .b)^{a + b};", "[[1, 2], [3, 4]] & add"))
        .toBe("[3, 7]");
    });

    it("refuses too few, too many, and a value that is not a list", () => {
      expect(answer(spread, "spread [10]")).toBe(
        "$!invalid-argument-list ($!missing-required-argument .ways;)",
      );
      expect(answer(spread, "spread [10, 3, 99]")).toBe(
        "$!invalid-argument-list ($!unexpected-argument 99;)",
      );
      expect(answer(spread, "spread 10")).toContain(
        "$!missing-required-argument .s;",
      );
    });

    it("refuses an element passed beside every name (changelog v0.63.0)", () => {
      expect(answer(".f (.a, .b)^{a + b};", "[f (.a 1, .b 2, 7)]")).toBe(
        "[$!invalid-argument-list (.a 1, .b 2, $!unexpected-argument 7;)]",
      );
    });

    it("refuses a signature that declares a name twice (spec a21/22)", () => {
      expect(answer("[(.a, .a)^{a}]")).toBe(
        "[$!.duplicate-argument-name .a]",
      );
      expect(answer("[(.a, .b, .a)^{a}]")).toBe(
        "[$!.duplicate-argument-name .a]",
      );
      expect(answer("[.f (.a, .a)^{a}]")).toContain(
        "$!.duplicate-argument-name .a",
      );
      expect(answer("[[.a, .a]^{a}]")).toBe(
        "[$!.duplicate-argument-name .a]",
      );
    });

    it("skips a signature term that declares no name", () => {
      expect(answer(".f (.a, 3)^{a};", "f 5")).toBe("5");
    });

    it("reads a bare name beside a declaration in a nested group", () => {
      expect(answer(".f [(.a 1, .b), .c]^{a + b + c};", "f [2, 3]"))
        .toBe("6");
    });

    it("needs an array argument wrapped or named", () => {
      const len = ".len (.xs, .scale 1)^{(xs.#) * scale};";
      expect(answer(len, "len [1, 2, 3]")).toBe(
        "$!invalid-argument-list ($!unexpected-argument 2;, $!unexpected-argument 3;)",
      );
      expect(answer(len, "[len [[1, 2, 3]], len (.xs [1, 2, 3])]"))
        .toBe("[3, 3]");
    });

    it("gives a default by name, never by position (a25/27e T2)", () => {
      const join = ".join-name (.first “Jane”, .last)^{last “, ” first};";
      expect(answer(join, "join-name [“Doe”]")).toBe("“Doe, Jane”");
      expect(answer(join, "join-name (.first “John”, .last “Doe”)"))
        .toBe("“Doe, John”");
      expect(answer(join, "join-name [“John”, “Doe”]")).toBe(
        "$!invalid-argument-list ($!unexpected-argument “Doe”;)",
      );
      expect(answer(join, "join-name (.last “Doe”)")).toBe("“Doe, Jane”");
    });
  });

  describe("a name declared with a schema", () => {
    const span = ".span (.lo <0.<>>, .hi <0.<>>)^{hi - lo};";

    it("admits a value that matches", () => {
      expect(answer(span, "span [2, 7]")).toBe("5");
    });

    it("refuses a value that does not, before the body runs", () => {
      expect(answer(span, "span [2, “x”]")).toBe(
        "$!invalid-argument-list ($!.type-error .hi <(0).<>> “x”;)",
      );
      expect(answer(span, "span (.lo “a”, .hi 7)")).toBe(
        "$!invalid-argument-list (.lo “a”, .hi 7, " +
          "$!.type-error .lo <(0).<>> “a”;)",
      );
    });

    it("checks a one-name signature, with or without a default", () => {
      const zero = ".zero (.a <0.<>>)^{a - a};";
      expect(answer(zero, "[zero 7, zero “x”]")).toBe(
        "[0, $!invalid-argument-list ($!.type-error .a <(0).<>> “x”;)]",
      );
      const echo = ".echo (.a <0.<>> 2)^{a};";
      expect(answer(echo, "[echo (), echo (.a “x”)]")).toBe(
        "[2, $!invalid-argument-list (.a “x”, $!.type-error .a <(0).<>> “x”;)]",
      );
    });

    it("refuses as the body it replaces, when the body is replaced by {0}", () => {
      // The symbolic rewrite {a - a} to {0} keeps the input contract, so the
      // reduced closure refuses exactly where the original does (#628).
      const both = ".zero (.a <0.<>>)^{a - a}; .reduced (.a <0.<>>)^{0};";
      for (const call of ["7", "“x”", "()", "(.a 7)", "(.q 7)"]) {
        expect(answer(both, `reduced ${call}`))
          .toBe(answer(both, `zero ${call}`));
      }
      expect(answer(both, "[reduced 7, reduced “x”, reduced ()]")).toBe(
        "[0, $!invalid-argument-list ($!.type-error .a <(0).<>> “x”;), " +
          "$!invalid-argument-list ($!missing-required-argument .a;)]",
      );
    });

    it("is the name's schema in the body, however the value arrived", () => {
      const reflect = ".f (.a <0.<>>)^{a.<^>};";
      expect(answer(reflect, "[f 7, f (.a 7), f (.a <0, {_ .> 5}> 7)]"))
        .toBe("[<(0).<>>, <(0).<>>, <(0).<>>]");
      expect(answer(".v <0, {_ .> 5}> 7;", reflect, "f v")).toBe("<(0).<>>");
    });

    it("is read from outside through the closure's parent (spec a25/31)", () => {
      const typed = ".f (.a <0.<>>, .b <(“”).<>> “x”)^{a};";
      expect(answer(typed, "[f.^.a.<^>, f.^.b.<^>]"))
        .toBe("[<(0).<>>, <(“”).<>>]");
      expect(answer(typed, ".s (f.^); s.a.<^>")).toBe("<(0).<>>");
      expect(answer(typed, "f.^.c.<^>")).toBe("$!.name-missing .c");
      // The signature is a declared parent, so the closure answers too.
      expect(answer(typed, "f.a.<^>")).toBe("<(0).<>>");
    });

    it("is read for a word the closure's own walk yields (spec a25/31a)", () => {
      // A rule that walks a closure folds each word beside `.<^>` from the
      // closure, so it is generic in the symbol's name (#642).
      const typed = ".g (.x <0.<>>, .s <(“”).<>>)^{x - s};" +
        ".mark (({a .<^>} & {_}) .1); .schemaOf {[_, mark] | g};";
      expect(answer(typed, "(g & {_}) & schemaOf"))
        .toBe("[<(0).<>>, $!.name-missing .-, <(“”).<>>]");
      expect(answer(typed, "[{.x .<^>} | g, {s .<^>} | g]"))
        .toBe("[<(0).<>>, <(“”).<>>]");
    });

    it("checks an empty body before it codifies the argument", () => {
      expect(answer(".e (.a <0.<>>)^{};", "[e 7, e “x”, e ()]")).toBe(
        "[(7), $!invalid-argument-list ($!.type-error .a <(0).<>> “x”;), " +
          "$!invalid-argument-list ($!missing-required-argument .a;)]",
      );
      expect(answer(".e {};", "e “x”")).toBe("“x”");
    });
  });
});
