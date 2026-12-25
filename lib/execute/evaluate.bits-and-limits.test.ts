import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { execute } from "./execute.ts";

/** Each program with the text it answers. */
type Rows = readonly (readonly [program: string, answer: string])[];

/** The last line a program prints, which is its answer. */
const last = (program: string): string =>
  execute(program).split("\n").at(-1) ?? "";

const expectRows = (rows: Rows): void => {
  for (const [program, answer] of rows) {
    expect(last(program), program).toEqual(answer);
  }
};

describe("execute: Bits and limits (#663, and spec a32/01 2.2, 2.3, 4.1, 5.1)", () => {
  describe("an integer repeats Bits (#663 ruling 2)", () => {
    it("as it repeats text and a list, and keeps the grain", () => {
      expectRows([
        ["3 0b101", "0b101101101"],
        ["3 \\1\\a", "\\3\\aaa"],
        ["2 0x5f", "0x5f5f"],
        ["1 0b101", "0b101"],
        ["(3 0x5) == 0x555", "<>"],
      ]);
    });

    it("so mapping, folding and splicing Bits with a count follow", () => {
      expectRows([
        ["0b101 & 2", "[0b11, 0b00, 0b11]"],
        ["0b101 | 2", "0b1101"],
        ["0b101 &| 2", "[0b1, 0b1, 0b0, 0b0, 0b1, 0b1]"],
      ]);
    });

    it("and refuses what text refuses", () => {
      expectRows([
        ["(0 - 2) 0b101", "$!.repetition-count -2"],
        ["1.5 0b101", "$!.repetition-domain 1.5"],
        ["1000001 0b1", "$!.size-budget 1000001"],
        ["(500001 0b10) .#", "$!.size-budget 500001"],
      ]);
      expect(last("(1000000 0b1) .#")).toEqual("1000000");
    });
  });

  describe("zero of a thing is its own empty self (2.3)", () => {
    it("for text and Bits, as it was for a list", () => {
      expectRows([
        ["0 “ab”", "“”"],
        ["0 `ab`", "“”"],
        ["0 0b101", "\\0\\"],
        ["0 \\1\\a", "\\0\\"],
        ["0 [1]", "[]"],
        ["[(0 “ab”) .#, (0 0b101) .#]", "[0, 0]"],
      ]);
    });

    it("which is still nothing to the comparator", () => {
      expectRows([
        ["[(0 “ab”) ?:, (0 0b101) ?:, (0 [1]) ?:]", "[(), (), ()]"],
        ["[(0 “ab”) = “”, (0 0b101) = \\0\\]", "[<>, <>]"],
      ]);
    });
  });

  describe("Bits take in what has bits (#663 ruling 3)", () => {
    it("text, as one byte for each character", () => {
      expectRows([
        ["0b101 “a”", "0b10101100001"],
        ["\\1\\a “b”", "\\2\\ab"],
        ["\\0\\ “ab”", "\\2\\ab"],
        ["0x5 `a`", "0x561"],
        ["0b1 “”", "0b1"],
      ]);
    });

    it("a list, each element in turn", () => {
      expectRows([
        ["0b101 [1, 0]", "0b10110"],
        ["0b1 [[1, 0], 0b11, “a”]", "0b1101101100001"],
        ["0xf []", "0xf"],
      ]);
    });

    it("a Count, as one piece at the receiver's grain", () => {
      expectRows([
        ["0xf 10", "0xfa"],
        ["\\1\\a 65", "\\2\\aA"],
        ["0o7 5", "0o75"],
        ["0b101 1", "0b1011"],
        ["0b101 (2 - 1)", "0b1011"],
        // Empty Bits have no pieces, so no grain: a Count is one bit there.
        ["\\0\\ 1", "0b1"],
        ["[1, 0, 1] | \\0\\", "0b101"],
      ]);
    });

    it("so three answers that were kept change", () => {
      expectRows([
        ["0x5 1", "0x51"],
        ["0xf 0", "0xf0"],
        ["(\\1\\a 1) = \\2\\a\u0001", "<>"],
        ["(\\1\\a 1) .#", "2"],
        // One bit is appended to hexadecimal by writing the bit.
        ["0x5 0b1", "0b01011"],
      ]);
    });

    it("and what they took in before", () => {
      expectRows([
        ["0b101 0b11", "0b10111"],
        ["0b101 ()", "0b101"],
        ["0b101 (1 / 0)", "$!.division-by-zero /"],
      ]);
    });

    it("and refuse the rest, where the bits were dropped", () => {
      expectRows([
        ["0b101 3", "$!.bit-domain 0b101 3"],
        ["0xf 16", "$!.bit-domain 0xf 16"],
        ["\\1\\a 256", "$!.bit-domain \\1\\a 256"],
        ["\\0\\ 2", "$!.bit-domain \\0\\ 2"],
        ["0b101 1.5", "$!.bit-domain 0b101 1.5"],
        ["0b101 (0 - 1)", "$!.bit-domain 0b101 -1"],
        ["0b101 <>", "$!.bit-domain 0b101 <>"],
        ["0b101 {_}", "$!.bit-domain 0b101 { _ }"],
        ["0b101 <4@Bit>", "$!.bit-domain 0b101 <4@Bit>"],
        ["0b101 %PT1S%", "$!.bit-domain 0b101 %PT1S%"],
        // A character that does not fit in a byte.
        ["0b101 “€”", "$!.bit-domain 0b101 “€”"],
        ["0b101 “😀”", "$!.bit-domain 0b101 “😀”"],
        // The first element that has no bits refuses the whole list.
        ["0b101 [1, 2]", "$!.bit-domain 0b1011 2"],
      ]);
    });

    it("and refuse a list that holds a named member, which has no bits (review of #668)", () => {
      expectRows([
        ["0b101 [.a 1;]", "$!.bit-domain 0b101 [.a 1;]"],
        ["0b101 [.a 1; 1]", "$!.bit-domain 0b101 [.a 1; 1]"],
        // An element is asked as the list was.
        ["0b101 [[.b 2; 1]]", "$!.bit-domain 0b101 [.b 2; 1]"],
        ["0b101 [1, 0]", "0b10110"],
        ["0b101 []", "0b101"],
      ]);
    });

    it("where a list is what collects, held by a name or not", () => {
      expectRows([
        ["[.xs [1, 0]; 0b101 xs]", "[.xs [1, 0]; 0b10110]"],
        // A group of several terms collects nothing, and neither does an
        // object that declares its own application: each is refused whole.
        ["0b101 (1, 0)", "$!.bit-domain 0b101 (1, 0)"],
        [
          "0b101 [.apply {_}; 1, 0]",
          "$!.bit-domain 0b101 [.apply { _ }; 1, 0]",
        ],
        // `+` takes the elements of either, as it did.
        ["0b101 + (1, 0)", "0b10110"],
      ]);
    });
  });

  describe("an integer applied to what it cannot repeat (2.2)", () => {
    it("is refused, where the count was dropped", () => {
      expectRows([
        ["3 {_ + 1}", "$!.repetition-domain 3 { _ + 1 }"],
        ["3 <>", "$!.repetition-domain 3 <>"],
        ["3 'x.txt'", "$!.repetition-domain 3 'x.txt'"],
        ["0 {_ + 1}", "$!.repetition-domain 0 { _ + 1 }"],
      ]);
    });

    it("and still repeats what repeats", () => {
      expectRows([
        ["3 “ab”", "“ababab”"],
        ["3 `ab`", "“ababab”"],
        ["1 `ab`", "`ab`"],
        ["3 [1]", "[1, 1, 1]"],
        ["3 <1, 2>", "<1, 2, 1, 2, 1, 2>"],
        ["3 ()", "3"],
        ["3 (1 / 0)", "$!.division-by-zero /"],
        ["3 nosuch", "$!.name-missing .nosuch"],
        ["(3 - 1) “ab”", "“abab”"],
      ]);
    });

    it("and still applies an object that declares its application", () => {
      expectRows([
        [".K {[.n 0; .apply_ {@n (n + 1)};]}; ((3 (K ())).n)", "1"],
        [".K {[.n 0; .apply {5};]}; 3 (K ())", "$!.recursion-limit"],
      ]);
    });
  });

  describe("Bits order (4.1)", () => {
    it("place by place, a proper prefix first, as text does", () => {
      expectRows([
        ["0b01 .< 0b10", "<>"],
        ["0b10 .< 0b01", ""],
        ["\\1\\a .< \\1\\b", "<>"],
        ["0b1 .< 0b10", "<>"],
        ["0b10 .> 0b1", "<>"],
        ["0b1 .< 0b01", ""],
        ["0b101 .<= 0b101", "<>"],
        ["0b101 .>= 0b101", "<>"],
        ["0b101 .< 0b101", ""],
        ["\\0\\ .< 0b0", "<>"],
      ]);
    });

    it("whatever the grain, as equality is", () => {
      expectRows([
        ["0x1 = 0b0001", "<>"],
        ["0x1 .< 0b0010", "<>"],
        ["0x1 .<= 0b0001", "<>"],
        ["0x1 .< 0b0001", ""],
        ["\\1\\a .> 0x60", "<>"],
      ]);
    });

    it("and only against Bits", () => {
      expectRows([
        ["0b01 .< 2", "$!.numeric-domain < 0b01 2"],
        ["“a” .< 0b01", "$!.numeric-domain < “a” 0b01"],
      ]);
    });
  });

  describe("one limit and one error for an answer too large (5.1)", () => {
    it("for a repetition, which names its count", () => {
      expectRows([
        ["(70000 “a”) .#", "70000"],
        ["(70000 [1]) .#", "70000"],
        ["(1000000 “a”) .#", "1000000"],
        ["(1000001 “a”) .#", "$!.size-budget 1000001"],
        ["(1000001 [1]) .#", "$!.size-budget 1000001"],
        ["(500001 “ab”) .#", "$!.size-budget 500001"],
        ["1000001 & {_}", "[$!.size-budget 1000001]"],
        // No count is too many of nothing, though a host number holds none
        // this large.
        ["(10 .** 309) “”", "“”"],
        ["(10 .** 309) ``", "“”"],
        ["(10 .** 309) \\0\\", "\\0\\"],
        ["(10 .** 309) []", "[]"],
      ]);
    });

    it("and a count too long to read is shortened, as an operand is (review of #668)", () => {
      const short = `(1${"0".repeat(55)}…00000000)`;
      expectRows([
        ["(10 .** 400) “a”", `$!.size-budget ${short}`],
        ["(10 .** 400) [1]", `$!.size-budget ${short}`],
        ["(10 .** 400) 0b1", `$!.size-budget ${short}`],
        ["((10 .** 400) & {_}).0", `$!.size-budget ${short}`],
        [
          "(0 - (10 .** 400)) “a”",
          `$!.repetition-count (-1${"0".repeat(54)}…00000000)`,
        ],
        // The Count of a number is the number, so it is not printed again.
        ["(10 .** 400) {_}", `$!.repetition-domain ${short} { _ }`],
        ["(10 .** 30) “a”", `$!.size-budget 1${"0".repeat(30)}`],
      ]);
    });

    it("for an operator, which names the operator", () => {
      expectRows([
        ["((600 & {_}) &|& (600 & {_})) .#", "360000"],
        ["((1001 & {_}) &|& (1000 & {_})) .#", "$!.size-budget &|&"],
        ["[1, 2, 3] / 1000001", "$!.size-budget /"],
      ]);
    });

    it("which a handler matches by the one reason", () => {
      expectRows([
        [
          ".f {(1001 & {_}) &|& (1000 & {_})}; (f ()) $! {$#.#}",
          "“size-budget”",
        ],
        [".g {1000001 “a”}; (g ()) $! {$#.#}", "“size-budget”"],
      ]);
    });
  });

  describe("&| has the budget (#663 ruling 1)", () => {
    it("and refuses an answer of more than 1,000,000 elements", () => {
      expectRows([
        [".x (10 “a”); (x &| {x}).#", "100"],
        [".x (1000 “a”); (x &| {x}).#", "1000000"],
        [".x (1200 “a”); (x &| {x}).#", "$!.size-budget &|"],
      ]);
    });

    it("but not one that is no longer than its source, as a filter's", () => {
      const long = ".x (600000 “a”); .y (x + x); ";
      expect(last(long + "(y &| {[_]}).#")).toEqual("1200000");
      expect(last(long + "(y &| {(_ = “b”) ? {[_]}}).#")).toEqual("0");
      expect(last(long + "(y &| {[_, _]}).#")).toEqual("$!.size-budget &|");
    });

    it("counted as it is gathered, so a larger one is refused as soon", () => {
      const started = performance.now();
      expect(last(".x (3000 “a”); (x &| {x}).#")).toEqual("$!.size-budget &|");
      // 3,000 answers of 3,000 elements are nine million; the budget stops
      // the splice after the first 334 answers.
      expect(performance.now() - started).toBeLessThan(5000);
    });
  });

  describe("a weighted walk too deep (review of #668)", () => {
    const nested = (depth: number): string =>
      `${"[".repeat(depth)}1${"]".repeat(depth)}`;

    it("is refused for its depth, and not as a size", () => {
      expectRows([
        [`(${nested(128)} &&& {_}).#`, "1"],
        [`${nested(130)} &&& {_}`, "$!.branch-depth"],
        [`${nested(130)} ||| {_}`, "$!.branch-depth"],
      ]);
    });
  });
});
