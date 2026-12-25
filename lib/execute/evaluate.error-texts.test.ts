import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { execute } from "./execute.ts";

/** Each program with the text it answers. */
type Rows = readonly (readonly [program: string, answer: string])[];

const expectRows = (rows: Rows): void => {
  for (const [program, answer] of rows) {
    expect(execute(program), program).toEqual(answer);
  }
};

describe("execute: error texts (spec a32/01, section 1)", () => {
  describe("an error names its operands as they print (1.1)", () => {
    it("and not the class of the host that holds them", () => {
      expectRows([
        ["2 .< “a”", "$!.numeric-domain < 2 “a”"],
        ["(3 - 1) .< “a”", "$!.numeric-domain < 2 “a”"],
        ["2 ** “a”", "$!.numeric-domain ** 2 “a”"],
        ["[1, 2] %% 2", "$!.numeric-domain %% [1, 2] 2"],
        ["1.5 “c”", "$!.repetition-domain 1.5"],
        ["1.5 +^ 2", "$!.bit-domain +^ 1.5 2"],
        ["0x5 +^ “a”", "$!.bit-domain +^ 0x5 “a”"],
        ["2 ** 1000000", "$!.numeric-range ** 2"],
      ]);
    });

    it("so two equal numbers give two equal errors", () => {
      expect(execute("(-(-1)) = 1")).toEqual("<>");
      expect(execute("[1 +^ 1, (-(-1)) +^ (-(-1))]")).toEqual(
        "[$!.bit-domain +^ 1 1, $!.bit-domain +^ 1 1]",
      );
    });

    it("prints each operand as the operand alone prints", () => {
      const cases: readonly (readonly [string, string, readonly string[]])[] = [
        ["1.408.555 + 1", "$!.numeric-domain +", ["1.408.555", "1"]],
        ["-1.408.555", "$!.numeric-domain unary-", ["1.408.555"]],
        ["1.408.555“Hi”", "$!.repetition-domain", ["1.408.555"]],
        ["(1 / 3.0) %% 1", "$!.numeric-domain %%", ["1 / 3.0", "1"]],
        ["3.14 %% (1 / 3.0)", "$!.numeric-domain %%", ["3.14", "1 / 3.0"]],
        ["9.8.m + 1.2.m", "$!.numeric-domain +", ["9.8.m", "1.2.m"]],
        ["1 + 9.8.m", "$!.numeric-domain +", ["1", "9.8.m"]],
        ["9.8.m“Hi”", "$!.repetition-domain", ["9.8.m"]],
        ["-(9.8.m)", "$!.numeric-domain unary-", ["9.8.m"]],
        ["%PT1H% + 1", "$!.numeric-domain +", ["%PT1H%", "1"]],
        ["%PT1S% / 3", "$!.time-inexact /", ["%PT1S%", "3"]],
        [
          "%999999-12-31T00:00:00Z% + %P1D%",
          "$!.time-range +",
          ["%999999-12-31T00:00:00Z%", "%P1D%"],
        ],
        ["%PT1H%.< %2026-08-21%", "$!.numeric-domain <", [
          "%PT1H%",
          "%2026-08-21%",
        ]],
      ];
      for (const [program, reason, operands] of cases) {
        const printed = operands.map((operand) => execute(operand));
        expect(execute(program), program).toEqual(
          [reason, ...printed].join(" "),
        );
      }
    });

    it("names a bracket as it is written", () => {
      expectRows([
        [")", "$!.parse-unmatched-structure )"],
        ["1 ]", "$!.parse-unmatched-structure ]"],
        ["(1 ]", "$!.parse-mismatched-structure ] ("],
        ["[1 }", "$!.parse-mismatched-structure } ["],
        ["{1 )", "$!.parse-mismatched-structure ) {"],
      ]);
    });

    it("names no class of the host", () => {
      const programs = [
        "2 .< “a”",
        "1.5 “c”",
        "1.5 +^ 2",
        "1.408.555 + 1",
        "-1.408.555",
        "9.8.m + 1",
        "%PT1H% + 1",
        "%PT1S% / 3",
        "2 ** 1000000",
        ")",
        "(1 ]",
        "nosuch",
        "5 .x",
        "1 +",
        "“abc",
        "$c",
      ];
      for (const program of programs) {
        expect(execute(program), program).not.toMatch(/Frame[A-Z]|\$:/);
      }
    });
  });

  describe("an operand too long to print whole (1.1, and the review of #664)", () => {
    it("prints whole up to eighty characters", () => {
      const whole = `“${"ab".repeat(39)}”`;
      expect(whole.length).toEqual(80);
      expect(execute("(39 “ab”) .< 2")).toEqual(
        `$!.numeric-domain < ${whole} 2`,
      );
    });

    it("past that prints its beginning, its end and its Count", () => {
      expect(execute("(40 “ab”) .< 2")).toEqual(
        `$!.numeric-domain < (“${"ab".repeat(27)}a…bababab” .# 80) 2`,
      );
    });

    it("whatever the operand is, and whichever error carries it", () => {
      const sevens = `[${Array(19).fill("7").join(", ")}…7, 7, 7] .# 300`;
      expect(execute("(300 [7]) .< 2")).toEqual(
        `$!.numeric-domain < (${sevens}) 2`,
      );
      expect(execute("<1, 2> (300 [7])")).toEqual(
        `$!.type-error <1, 2> (${sevens})`,
      );
    });

    it("so an error is never much longer than its operands may be", () => {
      expect(execute("(100000 [7]) .< (100000 [7])").length).toBeLessThan(
        200,
      );
    });
  });

  describe("a missing name is named as a name (1.2)", () => {
    it("with no key of the host, and no counter", () => {
      expectRows([
        ["nosuch", "$!.name-missing .nosuch"],
        ["5 .x", "$!.name-missing .x"],
        ["[1, 2] .5", "$!.name-missing .5"],
        ["@nowhere 5", "$!.name-missing @nowhere"],
        ["[nosuch, 1]", "[$!.name-missing .nosuch, 1]"],
        ["100.kg", "$!.name-missing .kg"],
      ]);
    });

    it("so one program answers one text, whatever ran before it", () => {
      const first = execute("nosuch");
      execute("[1, 2, 3] & {_ + 1}");
      expect(execute("nosuch")).toEqual(first);
    });

    it("names a parameter or an alias as it is written", () => {
      expectRows([
        [".", "$!.name-missing ."],
        ["..", "$!.name-missing .."],
        ["@", "$!.name-missing @"],
      ]);
    });

    it("is still a missing name to a handler", () => {
      expect(execute("nosuch $! {$#.#}")).toEqual("“name-missing”");
      expect(execute(".f {nosuch}; (f 1) $! {$#.#}").split("\n").at(-1))
        .toEqual("“name-missing”");
    });

    it("still names the capture a layout's field needed", () => {
      expect(execute("<[.a <4@Bit>; .b {<width@Bit>};]> 0x1a")).toEqual(
        "$!.capture-missing .b width",
      );
    });
  });

  describe("every failure begins with its namespace (1.3)", () => {
    it("when the source cannot be read", () => {
      expectRows([
        ["$c", "$!.lex-dollar-form $c"],
        ["0b", "$!.lex-blob-digit 0b"],
        ["'unterminated", "$!.lex-unterminated 'unterminated"],
      ]);
      // The text ran on to the end of the input, so the line end is in it.
      expect(execute("“abc")).toEqual("$!.lex-unterminated “abc\n");
    });

    it("and when a constant is bound again", () => {
      expect(execute(".Pi 3; .Pi 4").split("\n").at(-1)).toEqual(
        "$!.is-constant .Pi",
      );
    });

    it("so a handler reads the reason", () => {
      expect(execute(".f {.Pi 3; .Pi 4}; (f ()) $! {$#.#}").split("\n").at(-1))
        .toEqual("“is-constant”");
    });

    it("for every program the lexer refuses", () => {
      const programs = [
        "$c",
        "$!!",
        "name$x",
        "0b",
        "0t1",
        "'unterminated",
        "''",
        "'a<b'",
        "“abc",
        "abc”",
        "\\3x",
        "\\3",
        "\\nosuch\\",
        "%2026 ",
        '"abc',
        "`abc",
      ];
      for (const program of programs) {
        expect(execute(program), program).toMatch(/^\$!\.[a-z]+(-[a-z]+)+/);
      }
    });
  });

  describe("an operator waiting for its right operand (1.4)", () => {
    it("prints as it is written", () => {
      expectRows([
        ["1 +", "(1 +)"],
        ["“a” +", "(“a” +)"],
        ["[1, 2] &", "([1, 2] &)"],
        ["[1 +]", "[(1 +)]"],
      ]);
      expect(execute(".f (1 +); f 2")).toEqual(".f (1 +);\n3");
    });

    it("prints an operator that is a name as a name", () => {
      expect(execute("2 .<")).toEqual("(2 .<)");
    });

    it("reads back as what it was", () => {
      for (const [waiting, operand] of [["1 +", "2"], ["2 .<", "3"]]) {
        expect(execute(`${execute(waiting)} ${operand}`), waiting).toEqual(
          execute(`${waiting} ${operand}`),
        );
      }
    });

    it("is equal to another that prints the same, as a closure is", () => {
      expectRows([
        ["{_ + 1} = {_ + 1}", "<>"],
        ["(1 +) = (1 +)", "<>"],
        ["(1 +) = (2 +)", ""],
        ["(1 +) = (1 -)", ""],
      ]);
      expect(execute(".f (1 +); f = f").split("\n").at(-1)).toEqual("<>");
    });
  });

  describe("a field that is no layout has one name (review of #666)", () => {
    const last = (program: string): string | undefined =>
      execute(program).split("\n").at(-1);
    const guarded = ".W_ <4@Bit>; .W_.?- 0xa; ";

    it("written as the field, as when a closure answers it", () => {
      for (const field of ["<W_>", "{W_}", "<5>", "{5}", "<“x”>", "{“x”}"]) {
        expect(last(`${guarded}<[.a <4@Bit>; .b ${field};]> 0x11`), field)
          .toEqual("$!.invalid-bit-capture .b");
      }
    });

    // The layout is refused where it is written (spec a32/01, 8.9), so a
    // membership test answers the refusal and no longer a silent no.
    it("and answers that name to a membership test", () => {
      expect(last(`${guarded}[0x11 ~ <[.a <4@Bit>; .b <W_>;]>]`)).toEqual(
        "[$!.invalid-bit-capture .b]",
      );
    });

    it("while a sequence that is no layout at all is unsupported", () => {
      expect(last("<[.a <4@Bit>; 5]> 0x12")).toEqual(
        "$!.unsupported-schema-match",
      );
    });
  });
});
