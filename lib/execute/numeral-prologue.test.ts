import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { Frame } from "../frames.ts";
import {
  answerOfLast,
  lastResultText as results,
} from "../test-helpers.test.ts";

const answer = (source: string): string => answerOfLast(source).toString();
const text = (source: string): string => answer(`“” (${source})`);

describe("the numerical readings (spec a14/09)", () => {
  it("are read in a bare evaluator, which can import nothing", () => {
    expect(text("0c0113.#+")).toEqual("“Denum [.*% 2; 1, 2, 0, 1]”");
    expect(text("0c0113.#-")).toEqual("“Zenum [.*% 2; 1, 1]”");
    expect(text("0c0113.#=")).toEqual("“Anum [.*% 2; .squared 2; 1, 1]”");
  });

  it("answer the third hash for a frame that states no rank", () => {
    expect(text("[3, 1].#+")).toEqual(text("[3, 1].###"));
    expect(text("5.#+")).toEqual(text("5.###"));
    expect(answer("[3, 1].#-")).toEqual("$!!.zenum-rank-domain");
    expect(answer("5.#=")).toEqual("$!!.invalid-zenum");
  });

  it("answer a failure unchanged, and nothing for nil", () => {
    for (const key of Frame.NUMERALS) {
      expect(answer(`nope.${key}`)).toEqual("$!.name-missing .nope");
      expect(answer(`().${key}`)).toEqual("()");
      expect(Frame.missing.sizeFor(key).toString()).toEqual("$!.name-missing");
    }
  });

  it("are declared by a class, and are a name at the start of a statement", () => {
    expect(text("[.#- {[.*% 1; 7]}; 1].#-")).toEqual("“Zenum [.*% 1; 7]”");
    expect(text("[.#= ([.*% 1; 7].#-); 1].#="))
      .toEqual("“Anum [.*% 1; .squared 49; 1]”");
    expect(text("[.#+ 42;].#+")).toEqual(text("42.#+"));
    expect(answer("[.#+ {_^ .#+}; 1].#+"))
      .toEqual("$!.cyclic-observation .#+");
  });

  it("answer their class or a refusal, whatever was declared", () => {
    expect(answer("[.#- 42;].#-")).toEqual("$!!.invalid-zenum");
    expect(answer("[.#- 42;].#=")).toEqual("$!!.invalid-zenum");
    expect(answer("[.#= “mine”;].#=")).toEqual("$!!.invalid-zenum");
    expect(answer("[.#- {nope};].#-")).toEqual("$!.name-missing .nope");
  });

  it("refuse a Denum whose load was written over with no Count", () => {
    for (const load of ["(0 - 1)", "(1/2)", "“x”", "()"]) {
      const written = `.d_ ([.*% 2; 1, 2, 0, 0].#+); .d_.0 ${load}; `;
      for (const reading of ["d_.#+", "d_.#-", "d_.#=", "d_ * d_"]) {
        expect(results(written, reading)).toEqual("$!!.invalid-denum");
      }
    }
  });

  it("have no elements to apply, valid or not", () => {
    const write = { "#+": "0 (0 - 1)", "#-": "0 (1/2)", "#=": "squared 0" };
    for (const [key, change] of Object.entries(write)) {
      const made = `.n_ ([.*% 2; 1, 2].${key}); `;
      for (const given of [made, `${made}.n_.${change}; `]) {
        for (const left of ["1", "[1]", "“x”"]) {
          expect(results(given, `${left} + n_`))
            .toEqual("$!.denum-rank-domain");
        }
      }
    }
    // At rank zero the children are a plain list, and are applied in order.
    expect(results("1 + ([1, 2].#+)")).toEqual(results("1 + [1, 2]"));
  });

  it("leave a size operator's own contract alone", () => {
    expect(answer("[.# {“x”}; 1].#")).toEqual("$!.declared-observation .#");
    expect(Frame.SIZE_OPERATORS).toEqual(["#", "##", "###"]);
  });
});

describe("the sign rule `.*-` (spec a14/09)", () => {
  it("is computed by a class, and stored when it is stated", () => {
    expect(text("(0c01.#+).*-")).toEqual("“Zenum [.*% 3; 1, 1, 1, -1]”");
    expect(answer("[.*- 5; 1].*-")).toEqual("5");
    expect(answer("[.*% 2; 1].*-")).toEqual("$!.name-missing .*-");
  });

  it("is written by name without touching the value it was copied from", () => {
    expect(results(
      ".z ([.*% 2; 1, 1].#-);",
      ".w_ z;",
      ".w_.*- [.*% 3; 1, 1, 1, 1];",
      "[(w_ * w_) & {_}, (z * z) & {_}]",
    )).toEqual("[[2, 2], [0, 2]]");
  });
});
