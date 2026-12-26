import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { answerOfLast } from "../test-helpers.test.ts";

const answer = (source: string): string => answerOfLast(source).toString();

const expectRows = (rows: [string, string][], given = ""): void => {
  for (const [source, expected] of rows) {
    expect([source, answer(given + source)]).toEqual([source, expected]);
  }
};

describe("evaluate: `xs |& f` keeps the elements `f` does not deny (#655)", () => {
  it("whole, where `&|` takes them apart", () => {
    expectRows([
      ["[1, 2, 3, 4] |& {_ .> 2}", "[3, 4]"],
      ["[0b001, 0b000, 0b100] |& {0b1 ~ _}", "[0b001, 0b100]"],
      ["[[1, 2], [3], []] |& {(_ .#) .> 0}", "[[1, 2], [3]]"],
      ["[(), 1, ()] |& {<>}", "[(), 1, ()]"],
      ["([1, 2, 3, 4] |& {_ .> 1}) .#", "3"],
      ["[1, 2, 3, 4] |& {_ .> 1} |& {_ .< 4}", "[2, 3]"],
      ["[1, 2, 3, 4] .|& {_ .> 2}", "[3, 4]"],
      ["xs .|& {_ .> 2}", "[3]"],
    ], ".xs [1, 2, 3]; ");
  });

  it("by the rule of `?`, where only nil is false", () => {
    expectRows([
      ["[1, 2, 3, 4] |& {_ %% 2}", "[1, 2, 3, 4]"],
      ["[1, 2, 3, 4] |& {(_ %% 2) ?:}", "[1, 3]"],
      ["[1, 2] |& {()}", "[]"],
      ["[1, 2] |& {[]}", "[1, 2]"],
    ]);
  });

  it("and with `-`, the ones it does", () => {
    expectRows([
      ["[1, 2, 3, 4] |& {-(_ .> 2)}", "[1, 2]"],
      ["[1, 2, 3, 4] |& {-(_ %% 2)}", "[1, 2, 3, 4]"],
      ["[1, 2, 3, 4] |& {-((_ %% 2) ?:)}", "[2, 4]"],
      // The sign takes `_` alone, so this asks whether `-_` is 2.
      ["[1, 2, 3] |& {-_ = 2}", "[]"],
    ]);
  });

  it("with an error in the place of the element it was asked of", () => {
    expectRows([
      [
        "[1, “a”, 3] |& {_ .> 2}",
        "[$!.numeric-domain > “a” 2, 3]",
      ],
      ["([1, 2, 3] |& {nosuch _}) .#", "3"],
      // A type is not a test: it refuses what is outside it.
      ["[1, 5] |& T", "[1, $!.type-error <1, 2> 5]"],
      ["[1, 5] |& {_ ~ T}", "[1]"],
    ], ".T <1, 2>; ");
  });

  it("from anything that hands out elements, as `&|` does", () => {
    const sources = [
      "[1, 2, 3]",
      "[]",
      "()",
      "<>",
      "5",
      "0b0110",
      "“abc”",
      "[.a 1; 2, 3]",
      "[[1, 2], [3, 4]]",
    ];
    const tests = [
      "{<>}",
      "{()}",
      "{_}",
      "{_ .> 1}",
      "{_ = “b”}",
      "{nosuch _}",
      "(.x, .y)^{x = 1}",
    ];
    for (const source of sources) {
      for (const test of tests) {
        const kept = answer(`${source} |& ${test}`);
        const spelled = answer(
          `.keep (.xs, .f)^{xs &| {(f _) ? {[_]}}}; keep [${source}, ${test}]`,
        );
        expect([source, test, kept]).toEqual([source, test, spelled]);
      }
    }
    expectRows([
      ["5 |& {_ .> 2}", "[4, 3]"],
      ["“abc” |& {_ = “b”}", "[“b”]"],
      ["[.a 1; 2, 3] |& {<>}", "[2, 3]"],
      ["[[1, 2], [3, 4]] |& (.x, .y)^{x = 1}", "[[1, 2]]"],
    ]);
  });

  it("asking each once, in order, where the method is that asks", () => {
    expectRows([
      [
        ".o [.k 2; .big {[1, 2, 3] |& {_ .> k}};]; o .big ()",
        "[3]",
      ],
      [
        ".n_ 0; [1, 2, 3] |& {@n_ ((n_ * 10) + _); <>}; n_",
        "123",
      ],
    ]);
  });

  it("and settles no claim that turns on a name with no value (a31/08)", () => {
    const claim = (body: string): string =>
      answer(`.Bit <0b0, 0b1>; .a Bit; {${body}} ?:`);

    // Whichever `a` is, one of the two is dropped.
    expect(claim("([0b1, 0b0] |& {_ = a}) = [0b1, 0b0]"))
      .toMatch(/^\$!\.unsettled/);
    expect(claim("([0b1, 0b0] |& {a}) = [0b1, 0b0]"))
      .toMatch(/^\$!\.unsettled/);
    expect(claim("([a] |& {<>}) = [a]")).toMatch(/^\$!\.unsettled/);
    expect(claim("([1, 2, 3] |& {_ .> 1}) = [2, 3]")).toBe("<>");
  });
});
