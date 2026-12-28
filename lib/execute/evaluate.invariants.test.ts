import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { answerOfLast } from "../test-helpers.test.ts";

const answer = (source: string): string => answerOfLast(source).toString();

/** The two Invariants of a Contrast, written out. */
const CONTRAST = ".?+ {_ = (_.!).!}; .?- {_ = _.!};";

describe("evaluate: Invariants, .?+ and .?- (spec a31/06)", () => {
  describe("what a schema declares", () => {
    it("is read back from the schema, and is not one of its elements", () => {
      const bit = `.Bit <${CONTRAST} 0b0, 0b1>;`;
      expect(answer(`${bit} [Bit.?+, Bit.?-]`))
        .toBe("[{ _ = ((_ .!) .!) }, { _ = (_ .!) }]");
      expect(answer(`${bit} [Bit.#, Bit & {_}]`)).toBe("[2, [0b0, 0b1]]");
    });

    it("prints as it was written, and reads back", () => {
      const text = "<.?+ { _ = ((_ .!) .!) }; .?- { _ = (_ .!) }; 0b0, 0b1>";
      expect(answer(text)).toBe(text);
      expect(answer(`.x ${text}; x`)).toBe(text);
    });

    it("belongs to the schema each evaluation builds", () => {
      const made = ".at-most (.k)^{[<.lim k; {_ .<= lim}>]};";
      expect(answer(`${made} .a (at-most 5); .b (at-most 1);
[3 ~ (a .0), 3 ~ (b .0), 3 ~ (a .0), (a .0) .lim]`)).toBe(
        "[<>, (), <>, 5]",
      );
    });

    it("does not reach the scope the schema is written in", () => {
      expect(answer(`<${CONTRAST} 7>; ?+`)).toBe("?+");
      expect(answer(".T <.k 5; 7>; k")).toMatch(/^\$!\.name-missing/);
    });
  });

  describe("what a schema admits", () => {
    it("is what it lists, of which every Invariant holds", () => {
      expect(answer(`[7, <>, (), 0b0, 0, “a”, []] & {_ ~ <${CONTRAST}>}`))
        .toBe("[(), <>, <>, <>, (), (), ()]");
      expect(answer(`[0b0, 0b1, 7] & {_ ~ <${CONTRAST} 0b0, 0b1>}`))
        .toBe("[<>, <>, ()]");
      expect(answer("[0b0, 0b1] & {_ ~ <.?+ {_ = 0b0}; 0b0, 0b1>}"))
        .toBe("[<>, ()]");
    });

    it("takes a list of laws, a type or a value under either name", () => {
      const small = ".S <.?+ [{_ .> -5}, {_ .< 5}]; .?- [0, 1];>;";
      expect(answer(`${small} [-9, 0, 1, 3, 9] & {_ ~ S}`))
        .toBe("[(), (), (), <>, ()]");
      expect(answer("[1, “a”] & {_ ~ <.?+ <0.<>>;>}")).toBe("[<>, ()]");
      expect(answer("[0, 5] & {_ ~ <.?- 0;>}")).toBe("[(), <>]");
    });

    it("refuses a value whose law errors, under either name", () => {
      expect(answer("5 ~ <.?- {_ / 0};>")).toBe("()");
      expect(answer("5 ~ <.?+ {_ / 0};>")).toBe("()");
      expect(answer("<.?- {$!!.no-law};> 5")).toBe("$!!.no-law");
    });

    it("is checked wherever a type is", () => {
      const nonzero = ".N <.?- 0;>;";
      expect(answer(`${nonzero} .x N 5; x`)).toBe("5");
      expect(answer(`${nonzero} .x N 0`)).toMatch(/^\$!\.type-error \.x/);
      expect(answer(`${nonzero} .f (.a N)^{a}; f 0`))
        .toMatch(/type-error \.a/);
      expect(answer(`${nonzero} .f {_}^^N; [f 1, f 0]`))
        .toMatch(/^\[1, \$!\.type-error/);
      expect(answer(`${nonzero} [0, 1, “a”] & {_ ~ <N, “a”>}`))
        .toBe("[(), <>, <>]");
    });
  });

  describe("any object", () => {
    it("checks its Invariants when it stands on the right of ~", () => {
      expect(answer(".L [.?- {_ .> 5}; 1, 7]; [1, 7, 3] & {_ ~ L}"))
        .toBe("[<>, (), ()]");
      expect(answer(".x_ [1, 7]; .x_.?+ {_ .> 5}; [1 ~ x_, 7 ~ x_]"))
        .toBe("[(), <>]");
    });

    it("compares elements only for ~~ and ~~~", () => {
      expect(answer(".L [.?- {_ .> 5}; 1, 7]; [7 ~~ L, 7 ~~~ L]"))
        .toBe("[<>, <>]");
    });

    it("has the Invariants of its declared parents", () => {
      const odd = ".Odd [.?- {(_ %% 2) = 0};];";
      expect(answer(`${odd} .D <.^ Odd; 1, 2>; [1, 2, 3] & {_ ~ D}`))
        .toBe("[<>, (), ()]");
      expect(answer(`${odd} .D [.^ Odd; 1, 2]; [1, 2, 3] & {_ ~ D}`))
        .toBe("[<>, (), ()]");
    });
  });

  describe("bit layouts", () => {
    const pair = (field: string): string =>
      `.F ${field}; .P <[.a <F>, .b <1@Bit>]>; [0b00, 0b10] & {_ ~ P}`;

    it("ask a list of literals for its Invariants", () => {
      expect(answer(pair("<0b0, 0b1>"))).toBe("[<>, <>]");
      expect(answer(pair("<.?- 0b1; 0b0, 0b1>"))).toBe("[<>, ()]");
    });

    // The compiler can see such a field, so the layout that holds it is
    // refused where it is written and its name is not bound (a32/01, 8.9).
    it("refuse a field whose Invariants they cannot check", () => {
      expect(answer(pair("<<0b0>, <0b1>>"))).toBe("[<>, <>]");
      const refused = "(($!.invalid-bit-capture .a); " +
        "[$!.name-missing .P, $!.name-missing .P])";
      expect(answer(pair("<.?- 0b1; <0b0>, <0b1>>"))).toBe(refused);
      expect(answer(pair("<.?- 0b1; 0b1>"))).toBe(refused);
      const width = ".W_ <1@Bit>; .W_.?- 0b1;";
      expect(answer(`${width} [0b0 ~ W_, 0b1 ~ W_]`)).toBe("[<>, ()]");
      expect(answer(
        `${width} .Two <2@Bit>; [0b0, 0b1, 0b11] & {_ ~ <W_, Two>}`,
      )).toBe("[<>, (), <>]");
      expect(answer(`${width} W_ 0b1`)).toMatch(/^\$!\.type-error/);
    });
  });

  describe("a name", () => {
    it("is tested as any value is, not read from the test", () => {
      expect(answer("[.# ~ <{_ .> 5}>, .<> ~ <{_ .> 5}>]")).toBe("[(), ()]");
      expect(answer("[.x ~ <0b1>, .# ~ <0b1>, .<> ~ <0b1>]"))
        .toBe("[(), (), ()]");
      expect(answer(".is-a {_ = .a}; [.a ~ <is-a>, .b ~ <is-a>]"))
        .toBe("[<>, ()]");
      expect(
        answer(".o [.is {_ = .a};]; [.a ~ <o.is>, .b ~ <o.is>]"),
      ).toBe("[<>, ()]");
    });

    it("still reads a closure it is applied to", () => {
      expect(answer(".f {1 + 2}; f.#")).toBe("3");
    });
  });
});
