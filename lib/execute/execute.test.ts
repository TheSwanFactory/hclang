import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import { execute } from "../mod.ts";

describe("execute", () => {
  const input_string = "“Watson I need you”";
  const other_string = "“Holmes I need you”";
  const both_strings = `${input_string}\n${other_string}`;
  const inline_comment = "#Inline comment#";
  const endline_comment = "#End-of-line\n";
  const spaces = "  ";

  describe("terminators", () => {
    it("evaluates spaces to nothing", () => {
      const result = execute(spaces);
      expect(result).toEqual("");
    });

    describe("newline", () => {
      it("evaluates to nothing", () => {
        const result = execute("\n");
        expect(result).toEqual("");
      });

      it("does not break strings", () => {
        const source = "“Hello,\n World”";
        const result = execute(source);
        expect(result).toEqual(source);
      });

      it("breaks expressions", () => {
        const result = execute(both_strings);
        expect(result).toEqual(both_strings);
      });
    });

    describe("a carriage return before a newline (spec a32/01, 6.3)", () => {
      it("ends the line as the newline alone does", () => {
        expect(execute("1 + 1\r\n")).toEqual("2");
        expect(execute("1 + 1\r\n2 + 2\r\n")).toEqual("2\n4");
        expect(execute(".a 1;\r\n.b 2;\r\na + b\r\n")).toEqual(
          ".a 1; .b 2;\n3",
        );
        expect(execute("\r\n\r\n1\r\n")).toEqual("1");
      });

      it("ends a term inside an open structure, as the newline does", () => {
        expect(execute("[1,\r\n2]\r\n")).toEqual(execute("[1,\n2]\n"));
        expect(execute("<\r\n1>\r\n")).toEqual(execute("<\n1>\n"));
      });

      it("follows every kind of term", () => {
        const terms = "b [1, 2] {_} .x “a” 0b101 <> @b 1.5 %PT1S% \\1\\a"
          .split(" ");
        for (const term of terms) {
          expect(execute(`.b 2; ${term}\r\n`)).toEqual(
            execute(`.b 2; ${term}\n`),
          );
        }
      });

      it("is dropped at the end of the input", () => {
        expect(execute("1 + 1\r")).toEqual("2");
      });

      it("stays in a string and in a comment", () => {
        expect(execute("“x\r\ny”")).toEqual("“x\r\ny”");
        expect(execute("“x\r\ny” .#")).toEqual("4");
        expect(execute("#a\r\n#\r\n1 + 1\r\n")).toEqual("2");
      });

      it("is read as before when no newline follows it", () => {
        expect(execute("1 \r+ 1\n")).toMatch(/^\$!\.name-missing/);
      });

      it("is read as before when a string or a comment follows it", () => {
        // The carriage return is replayed before the next term is scanned,
        // so it never reaches the string or the comment that follows.
        expect(execute("\r“a”")).toMatch(/^\$!\.name-missing/);
        expect(execute("“a”\r“b”")).toMatch(/^\$!\.name-missing/);
        expect(execute("1 + 1\r# c\n")).toMatch(/^\$!\.name-missing/);
        expect(execute("\r# c #\n3")).toMatch(/^\$!\.name-missing.*\n3$/s);
        expect(execute("\r\r\n2")).toMatch(/^\$!\.name-missing.*\n2$/s);
      });

      it("opens a text on its own line when a newline follows it", () => {
        expect(execute("1\r\n“a”\r\n")).toEqual("1\n“a”");
        expect(execute("\r\n“a\r\nb” .#")).toEqual("4");
        expect(execute("1\r\n#c#\r\n2")).toEqual("1\n2");
      });
    });
  });

  describe("tokens.strings", () => {
    it("quines FrameStrings", () => {
      const result = execute(input_string);
      expect(result).toEqual(input_string);
    });

    it("evaluates inline comments to nothing", () => {
      const result = execute(inline_comment);
      expect(result).toEqual("");
    });

    it("evaluates end-of-line comments to nothing", () => {
      const result = execute(endline_comment);
      expect(result).toEqual("");
    });

    it("keeps terminal characters inside comments", () => {
      const result = execute("#commas, semicolons; and spaces");
      expect(result).toEqual("");
    });

    it("lexes both FrameStrings and comments", () => {
      const input = input_string + inline_comment;
      const result = execute(input);

      expect(result).toEqual(input_string);
    });

    it("handles spaces after string", () => {
      const space_suffix = other_string + spaces;
      const result = execute(space_suffix);
      expect(result).toEqual(other_string);
    });
  });

  describe("numbers", () => {
    it("returns numbers", () => {
      const input = "123";
      const result = execute(input);
      expect(result.toString()).toEqual(input);

      const digit = "9";
      const result2 = execute(digit);
      expect(result2.toString()).toEqual(digit);
    });

    it("returns numbers after inline comment", () => {
      const input = "#abc#123";
      const result = execute(input);
      expect(result.toString()).toEqual("123");
    });

    it("returns numbers before inline comment", () => {
      const input = "123#abc#";
      const result = execute(input);
      expect(result.toString()).toEqual("123");
    });

    it("returns numbers before endcomment", () => {
      const input = "123#abc";
      const result = execute(input);
      expect(result.toString()).toEqual("123");
    });

    it("joins blobs", () => {
      const bithex = execute("0b1 0x5");
      expect(bithex.toString()).toEqual("0b10101");

      const dual0 = execute("0b00 0b00");
      expect(dual0.toString()).toEqual("0b0000");

      const right0 = execute("0b01 0b00");
      expect(right0.toString()).toEqual("0b0100");

      const left0 = execute("0b00 0b01");
      expect(left0.toString()).toEqual("0b0001");
    });
  });

  describe("identifiers", () => {
    it("allows hyphens", () => {
      // Properties first, then elements: the unterminated declaration answers
      // its value, so 3 is an element twice.
      const result = execute(".a-b 3\na-b");
      expect(result).toEqual(".a-b 3;\n3\n3");
    });

    it("allows multiple hyphens", () => {
      const result = execute(".a-long-name 4\na-long-name");
      expect(result).toEqual(".a-long-name 4;\n4\n4");
    });
  });

  describe("operators", () => {
    it("accepts them as symbols", () => {
      const input = ".&";
      const result = execute(input);
      expect(result.toString()).toContain("&");
    });

    it("curries", () => {
      const input = "[`a`].&";
      const result = execute(input);
      expect(result).toContain("FrameCurry");
    });
  });

  describe("testdoc marker lines", () => {
    it("keeps a comment line out of the results", () => {
      expect(execute("# a comment\n3")).toEqual("3");
    });

    it("answers an example line's value and nothing else", () => {
      expect(execute("; 1 + 1\n# 2")).toEqual("2");
    });
  });

  describe("names the host's objects also have", () => {
    it("misses an unbound one as any unbound name", () => {
      for (const name of ["constructor", "toString", "valueOf"]) {
        expect(execute(name)).toContain(`$!.name-missing`);
        expect(execute(`[1, 2] .${name}`)).toContain(`$!.name-missing`);
        expect(execute(`5 + ${name}`)).toContain(`$!.name-missing`);
      }
    });

    it("binds and reads one as any name", () => {
      // A source unit's declarations are rendered before its results.
      const last = (source: string): string =>
        execute(source).split("\n").at(-1)!;
      expect(last(".constructor 5;\nconstructor + 1")).toEqual("6");
      expect(last(".a [.toString 7];\na.toString")).toEqual("7");
      expect(last(".__proto__ 5;\n__proto__")).toEqual("5");
      // Binding `__proto__` binds a name: it does not make the value's own
      // host fields names of the scope.
      expect(last(".__proto__ [1];\ncopy")).toContain("$!.name-missing");
    });
  });

  describe("operator names spelled with slashes", () => {
    it("bind as names, never as patterns for every other name", () => {
      expect(execute(".// 5;\nfoo")).toContain("$!.name-missing");
      expect(execute("./*/ 5;\nfoo")).toContain("$!.name-missing");
    });
  });

  describe("a schema written with a leading minus sign", () => {
    it("prints, unevaluated, as text that reads back", () => {
      // `<-` followed by anything but a digit is the import arrow.
      for (const source of ["{ <-5> }", "{ <-5, 3> }", "{ [<-1.5>] }"]) {
        const printed = execute(source);
        expect(printed).not.toContain("<- ");
        expect(execute(printed)).toEqual(printed);
        expect(execute(`${printed} ()`)).toEqual(execute(`${source} ()`));
      }
      expect(execute("<-5>")).toEqual("<-5>");
    });
  });

  describe("byte.strings", () => {
    it("reads n characters", () => {
      const input = "\\1\\a";
      const result = execute(input);
      expect(result.toString()).toEqual(input);
    });

    it("resolves a computed symbolic length to canonical numeric output", () => {
      const result = execute(
        ".v 4\n.h 2\n.size (v * h)\n\\size\\01234567",
      );

      expect(result).toContain("\\8\\01234567");
    });
  });
});
