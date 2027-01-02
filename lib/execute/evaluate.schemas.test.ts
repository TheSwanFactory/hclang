import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { evaluate } from "./evaluate.ts";
import * as frame from "../frames.ts";

describe("evaluate: schemas", () => {
  it("evaluates negative schemas and installs their metadata", () => {
    const schema = evaluate("<-1>");
    const declaration = evaluate(".t <[-1] | 2>");

    expect(schema.at(0)).toBeInstanceOf(frame.FrameSchema);
    expect(schema.at(0).toString()).toEqual("<-1>");
    expect(declaration.meta["t.<>"]).toBeInstanceOf(frame.FrameSchema);
    expect(declaration.meta["t.<>"]?.toString()).toEqual("<-2>");
    expect(declaration.toString()).not.toContain("resource-import-syntax");
  });

  it("binds value with schema and reports assignment", () => {
    const result = evaluate(".one <1> 1");
    expect(result.toString()).toEqual("[.one.<> <1>; .one 1; 1]");
  });

  it("rejects values that do not match the schema", () => {
    const result = evaluate(".one <1> 1; @one 2");
    expect(result.toString()).toEqual(
      "[.one.<> <1>; .one 1; $!.type-error .one <1> 2]",
    );
  });

  // Empty schema tests
  it("accepts any value with empty schema", () => {
    const result = evaluate(".x <> 42");
    // Empty schema stores differently than full schemas: `x` holds `<>`,
    // and the declaration answers what it binds.
    expect(result.toString()).toEqual("[.x <>; <>]");
  });

  it("allows reassignment with empty schema", () => {
    const result = evaluate('.x <> 42; @x "hello"');
    expect(result.toString()).toContain(".x “hello”");
  });

  it("rejects values not in string enumeration", () => {
    const result = evaluate(
      '.color <"red","green","blue"> "red"; @color "yellow"',
    );
    expect(result.toString()).toContain("$!.type-error");
  });

  it("rejects numbers not in enumeration", () => {
    const result = evaluate(".option <1,2,3> 2; @option 4");
    expect(result.toString()).toContain("$!.type-error");
  });

  // Single-value schema tests (constants)
  it("rejects different value for single value schema", () => {
    const result = evaluate(".const <42> 42; @const 43");
    expect(result.toString()).toContain("$!.type-error");
  });

  // Reassignment tests
  it("returns the assigned value when reassigning a variable", () => {
    const result = evaluate(".variable 42; .variable 113");
    expect(result.at(-1).toString()).toEqual("113");
    expect(result.meta.variable.toString()).toEqual("113");
  });

  it("rejects reassignment of a constant without changing its value", () => {
    const result = evaluate(".Constant 21; .Constant 7");
    expect(result.at(-1).toString()).toEqual(
      "$!.is-constant .Constant",
    );
    expect(result.meta.Constant.toString()).toEqual("21");
  });

  it("binds an operator name once in a frame (spec a37)", () => {
    expect(evaluate("[.+ 1; .+ 2;]").toString())
      .toContain("[.+ 1; ($!.is-constant .+);]");
    expect(evaluate("[.+ <1>; .+ <2>;]").toString())
      .toContain("$!.is-constant .+");
    expect(evaluate(".p_ [.*% 1; 5]; .p_.*% 2; p_").at(-1).toString())
      .toEqual("(($!.is-constant .*%); [.*% 1; 5])");
  });

  it("binds an operator name that a frame does not hold yet", () => {
    expect(evaluate(".p_ [5]; .p_.*% 2; p_").at(-1).toString())
      .toEqual("[.*% 2; 5]");
  });

  it("lets a child bind an operator name its parent holds", () => {
    expect(
      evaluate(".P [.+ {1}; 5]; .c [.^ P; .+ {2}; 5]; [P + 0, c + 0]")
        .at(-1).toString(),
    ).toEqual("[1, 2]");
  });

  it("writes the contents of an operator name, which rebinds nothing", () => {
    expect(
      evaluate(".p_ [.*- [1, 2]; 5]; .p_.*-.0 9; p_").at(-1).toString(),
    ).toEqual("[.*- [9, 2]; 5]");
  });

  it("keeps a name of digits a variable, and lets `.^` be set again", () => {
    expect(evaluate("[._1 5; ._1 6;]").toString()).toContain("[._1 6;]");
    expect(evaluate(".p_ [5]; .p_.^ [9]; .p_.^ [8]; p_.^").at(-1).toString())
      .toEqual("[8]");
  });

  it("allows multiple valid assignments", () => {
    const result = evaluate(".x <1,2> 1; @x 2; @x 1");
    expect(result.toString()).not.toContain("$!.type-error");
  });

  it("maintains schema across assignments", () => {
    const result = evaluate(".x <1> 1; @x 1; @x 1");
    const lines = result.toStringArray();

    // Properties come first, and the schema prints beside the value it
    // grades rather than after the statements.
    expect(lines[0]).toEqual(".x.<> <1>; .x 1;");
    expect(lines[1]).toEqual("1");
  });

  describe("minimal deconstruction", () => {
    it("aligns membership with evidence-producing application", () => {
      const cases = [
        ["2", "<1,2>", "2"],
        ["[.x 1;]", "<.x>", "[1]"],
        ["0b101", "<3@Bit>", "0b101"],
        ["0b101", "<[@Bit]>", "0b101"],
        [
          "0b10101",
          "<[.head <3@Bit>; .tail <[@Bit]>;]>",
          "[.head 0b101; .tail 0b01;]",
        ],
      ];

      for (const [value, schema, evidence] of cases) {
        expect(evaluate(`${value} ~ ${schema}`).at(0)).toBe(frame.Frame.all);
        expect(evaluate(`${schema} ${value}`).at(0).toString()).toEqual(
          evidence,
        );

        const binding = evaluate(`.value ${schema} ${value}`);
        expect(binding.meta.value).toBeDefined();
        expect(binding.toString()).not.toContain("$!.type-error");
      }
      expect(evaluate("0b10 ~ <3@Bit>").toString()).toEqual("[]");
      expect(evaluate("<3@Bit> 0b10").at(0).toString()).toEqual(
        "$!.insufficient-bits <3@Bit> 0",
      );

      const rejected = evaluate(".value <3@Bit> 0b10");
      expect(rejected.meta.value).toBeUndefined();
      expect(rejected.at(0).toString()).toEqual(
        "$!.type-error .value <3@Bit> 0b10",
      );
    });

    it("composes named schema and runtime-type candidates", () => {
      const nested = evaluate(
        ".Small <1,2>; .value <Small> 2; @value 3",
      );
      expect(nested.meta.value.toString()).toEqual("2");
      expect(nested.at(0).toString()).toContain(
        "$!.type-error .value <<1, 2>> 3",
      );

      const runtime = evaluate(
        ".Text <(“”).<>>; .value <Text> “Q”; @value 1",
      );
      expect(runtime.meta.value.toString()).toEqual("“Q”");
      expect(runtime.at(0).toString()).toContain(
        "$!.type-error .value <<(“”).<>>> 1",
      );
    });

    it("keeps ordinary aggregate values available to enumeration", () => {
      expect(evaluate("<[1,2]> [1,2]").toString()).toEqual("[[1, 2]]");
    });

    it("retrieves the schema attached to a binding after reassignment", () => {
      const result = evaluate(".x <1,2> 1; @x 2; x.<^>");
      expect(result.at(0).toString()).toContain("<1, 2>");
      expect(result.meta.x.toString()).toEqual("2");
    });

    it("reports a missing binding schema", () => {
      const result = evaluate(".plain 1; plain.<^>");
      expect(result.at(0).toString()).toContain("$!.schema-missing .plain");
    });

    it("retrieves a member's schema through a path (spec a25/31)", () => {
      const o = ".o [.x <1,2> 1; .y 3; .i [.k <(“”).<>> “q”;];];";
      expect(evaluate(`${o} [o.x.<^>, o.i.k.<^>]`).at(-1).toString())
        .toEqual("[<1, 2>, <(“”).<>>]");
      expect(evaluate(`${o} o.y.<^>`).at(-1).toString())
        .toEqual("$!.schema-missing .y");
      // Through a declared parent, but never the holder's lexical scope.
      expect(
        evaluate(".P [.n <0.<>> 1;]; .c [.^ P;]; c.n.<^>").at(-1).toString(),
      ).toEqual("<(0).<>>");
      expect(evaluate(".a <0.<>> 5; .o [.z 1;]; o.a.<^>").at(-1).toString())
        .toEqual("$!.name-missing .a");
      expect(evaluate("(1 / 0).a.<^>").at(-1).toString())
        .toEqual("$!.division-by-zero /");
    });

    it("takes the term before `.<^>` as the key, written or folded (spec a25/31a)", () => {
      const h = ".h [.a <0.<>> 1; .b 2;];";
      // A symbol names the key as `.a` does; it is not evaluated.
      expect(evaluate(`${h} .a “x”; [h a .<^>, h.a.<^>]`).at(-1).toString())
        .toEqual("[<(0).<>>, <(0).<>>]");
      // A fold's running answer is the holder.
      expect(
        evaluate(`${h} [{.a .<^>} | h, {.b .<^>} | h, {.z .<^>} | h]`).at(-1)
          .toString(),
      ).toEqual("[<(0).<>>, $!.schema-missing .b, $!.name-missing .z]");
      // Nil is no holder, so it reads the scope's schema, written or folded.
      expect(
        evaluate(".a <0.<>> 1; [() a .<^>, {a .<^>} | (), a.<^>]").at(-1)
          .toString(),
      ).toEqual("[<(0).<>>, <(0).<>>, <(0).<>>]");
    });

    it("selects direct properties in schema order without mutation", () => {
      const result = evaluate("<.x, .z> [.x 1; .y 2; .z 3;]");
      expect(result.toString()).toEqual("[[1, 3]]");
    });

    it("rejects invalid, missing, and inaccessible selector inputs", () => {
      expect(evaluate("<.x> 1").toString()).toEqual(
        "[$!.selector-input-invalid 1]",
      );
      expect(evaluate("<.x> [.y 2;]").toString()).toEqual(
        "[$!.property-missing .x]",
      );
      expect(evaluate("<.secret> [.__secret 1;]").toString()).toEqual(
        "[$!.is-private .secret]",
      );
    });

    // A bad width has one name, and it is answered where the schema is
    // written (spec a32/01, 8.9).
    it("requires exact safe integers for bit widths", () => {
      expect(evaluate("<1.0@Bit> 0b1").toString()).toEqual(
        "[$!.bit-width 1.0]",
      );
      expect(
        evaluate("<9007199254740992@Bit> 0b1").toString(),
      ).toEqual("[$!.bit-width 9007199254740992]");
    });

    it("distinguishes invalid, short, and long bit inputs", () => {
      expect(evaluate("<3@Bit> 5").toString()).toEqual(
        "[0b101]",
      );
      expect(evaluate("<3@Bit> 0b10").toString()).toEqual(
        "[$!.insufficient-bits <3@Bit> 0]",
      );
      expect(evaluate("<3@Bit> 0b1010").toString()).toEqual(
        "[$!.unconsumed-bits 1]",
      );
    });
    it("constructs a remainder from Counts and refuses text", () => {
      expect(evaluate("<[@Bit]> 5").toString()).toEqual(
        "[0b101]",
      );
      expect(evaluate("<[@Bit]> “101”").toString()).toEqual(
        "[$!.bit-input-invalid “101”]",
      );
    });

    it("constructs exact and minimal blobs without broadening membership", () => {
      for (
        const [source, expected] of [
          ["<8@Bit> 5", "[0b00000101]"],
          ["<8@Bit> 0", "[0b00000000]"],
          ["<8@Bit> 255", "[0b11111111]"],
          ["<8@Bit> 256", "[$!.bit-width 8]"],
          ["<2@Bit> 5", "[$!.bit-width 2]"],
          ["<[@Bit]> 0", "[0b0]"],
          ["<64@Bit> 18446744073709551615", "[0b" + "1".repeat(64) + "]"],
          ["<9007199254740991@Bit> 1", "[$!.bit-width 9007199254740991]"],
        ]
      ) expect(evaluate(source).toString()).toEqual(expected);
      for (const value of ["-1", "1.5", "1.0", "“101”"]) {
        for (const schema of ["<8@Bit>", "<[@Bit]>"]) {
          expect(evaluate(`${schema} (${value})`).toString()).toContain(
            "$!.bit-input-invalid",
          );
        }
      }
      for (const schema of ["<8@Bit>", "<[@Bit]>"]) {
        expect(evaluate(`5 ~ ${schema}`).toString()).toEqual("[]");
        const rejected = evaluate(`.x ${schema} 5`);
        expect(rejected.meta.x).toBeUndefined();
        expect(rejected.toString()).toContain("$!.type-error");
      }
    });

    it("hands out pieces in significance order and decodes with HC", () => {
      expect(evaluate("[0b00101 | [], 0b00101 & {_}, 0x0a | []]").toString())
        .toEqual(
          "[[[0b0, 0b0, 0b1, 0b0, 0b1], [0b0, 0b0, 0b1, 0b0, 0b1], [0x0, 0xa]]]",
        );
      expect(
        evaluate(
          "(0b101 | [.n 0; .apply_ {@n (n * 2 + ((_ = 0b1) ? {1} : {0})); }]).n",
        ).toString(),
      ).toEqual("[5]");
      expect(evaluate("0b101 = 5").toString()).toEqual("[]");
    });

    it("constructs an ordered capture sequence and validates its fields", () => {
      const schema = "<[.head <3@Bit>; .tail <[@Bit]>;]>";
      expect(evaluate(`${schema} | [.tail 0b111; .head 0b000;]`).toString())
        .toEqual("[[0b000, 0b111]]");
      // A field is built by matching its blob whole against the field's
      // layout, so the refusal is the layout's own (spec a32/01, 8.7).
      expect(evaluate(`${schema} | [.head 0b00; .tail 0b1;]`).toString())
        .toEqual("[$!.insufficient-bits .head 0]");
      expect(evaluate(`${schema} | [.head 0b0000; .tail 0b1;]`).toString())
        .toEqual("[$!.unconsumed-bits .head 1]");
      expect(evaluate(`${schema} | [.head 3; .tail 0b1;]`).toString()).toEqual(
        "[$!.bit-input-invalid 3]",
      );
      expect(evaluate(`${schema} | [.head 0b000;]`).toString()).toEqual(
        "[$!.property-missing .tail]",
      );
      expect(evaluate(`${schema} | [.__head 0b000; .tail 0b1;]`).toString())
        .toContain("$!.is-private .head");
    });

    it("resolves deferred capture schemas from each call's earlier captures", () => {
      const schema = "<[.n <4@Bit>; .string {<n@Byte>};]>";
      const parsed = evaluate(`${schema} 0x548656c6c6f`).at(0);
      expect(parsed.get_here("n").toString()).toEqual("0b0101");
      expect(parsed.get_here("string").toString()).toEqual(
        "0b0100100001100101011011000110110001101111",
      );
      expect(evaluate(`${schema} | [.n 0b0001; .string 0x48;]`).toString())
        .toEqual("[[0b0001, 0x48]]");
      expect(evaluate(`${schema} 0x548`).toString()).toEqual(
        "[$!.insufficient-bits .string 4]",
      );
      expect(evaluate(`${schema} 0x14800`).toString()).toEqual(
        "[$!.unconsumed-bits 8]",
      );
      const twice = evaluate(`.Net ${schema}; [Net 0x148, Net 0x24869]`)
        .toString();
      expect(twice).toContain(".string 0b01001000;");
      expect(twice).toContain(".string 0b0100100001101001;");
    });

    it("preserves dynamic width scope when a schema is repeated once", () => {
      expect(evaluate(".n 3; (1 <n@Bit>) 5").toString()).toContain("0b101");
      const result = evaluate(
        ".Net <[.n <4@Bit>; .string {<n@Byte>};]>; (1 Net) 0x148",
      );
      expect(result.toString()).toContain("[.n 0b0001; .string 0b01001000;]");
    });

    it("refuses invalid and effectful deferred captures atomically", () => {
      expect(evaluate("<[.n <1@Bit>; .x {42};]> 0b11").toString()).toEqual(
        "[$!.invalid-bit-capture .x]",
      );
      expect(evaluate("<[.x {<[@Bit]>}; .y <1@Bit>;]> 0b11").toString())
        .toEqual("[$!.invalid-remainder-position .x]");
      const result = evaluate(
        ".tally 0; <[.n <1@Bit>; .x {@tally 1; <1@Bit>};]> 0b11",
      );
      expect(result.meta.tally.toString()).toEqual("0");
      expect(result.toString()).toContain("$!.schema-predicate-effect");
    });

    it("constructs computed nonnegative integers while keeping membership blob-only", () => {
      for (
        const [source, expected] of [
          ["<8@Bit> (5 - 3)", "[0b00000010]"],
          ["<[@Bit]> (5 - 3)", "[0b10]"],
          ["<[@Bit]> (3 - 3)", "[0b0]"],
          ["<2@Bit> (8 - 3)", "[$!.bit-width 2]"],
          ["<8@Bit> (3 - 5)", "[$!.bit-input-invalid -2]"],
          ["<[@Bit]> (3 - 5)", "[$!.bit-input-invalid -2]"],
        ]
      ) expect(evaluate(source).toString()).toEqual(expected);
      expect(evaluate("(5 - 3) ~ <8@Bit>").toString()).toEqual("[]");
      const rejected = evaluate(".x <8@Bit> (5 - 3)");
      expect(rejected.meta.x).toBeUndefined();
      expect(rejected.toString()).toContain("$!.type-error");
    });

    it("refuses width effects during construction, sequences, and repetition", () => {
      for (
        const source of [
          ".S <(@x (x + 1); 3)@Bit>;",
          ".R (1 <(@x (x + 1); 3)@Bit>);",
          "<[.a <(@x 1; 2)@Bit>; .b <[@Bit]>;]> 0b111;",
        ]
      ) {
        const result = evaluate(`.x 0; ${source} [x]`);
        expect(result.meta.x.toString()).toEqual("0");
        expect(result.toString()).toContain("$!.schema-predicate-effect");
      }
      expect(evaluate("<(2 + 1)@Bit> 5").toString()).toEqual("[0b101]");
    });

    it("honors an explicit Byte unit and diagnoses zero widths", () => {
      expect(evaluate("<1@Byte> 0x12").toString()).toEqual("[0x12]");
      expect(evaluate(".Byte <16@Bit>; <1@Byte> 0x1234").at(-1).toString())
        .toEqual("0x1234");
      expect(evaluate(".Byte <16@Bit>; <1@Byte> 0x12").toString()).toContain(
        "$!.insufficient-bits <16@Bit> 0",
      );
      expect(evaluate(".Byte 3; <1@Byte> 0x12").toString()).toContain(
        "$!.invalid-bit-unit @Byte",
      );
      expect(evaluate("<0@Bit> 0").toString()).toEqual("[$!.bit-width 0]");
      expect(evaluate("<[.n <4@Bit>; .string {<n@Byte>};]> 0x0").toString())
        .toEqual("[$!.bit-width 0]");
    });

    it("projects extra fields and round-trips three ordered captures", () => {
      const schema = "<[.a <1@Bit>; .b <2@Bit>; .c <2@Bit>;]>";
      const object = "[.c 0b11; .a 0b1; .b 0b00; .extra 9;]";
      expect(evaluate(`${schema} | ${object}`).toString()).toEqual(
        "[[0b1, 0b00, 0b11]]",
      );
      const result = evaluate(
        `.S ${schema}; .parts (S | ${object}); S ([parts.1, parts.2] | parts.0)`,
      );
      expect(result.toString()).toContain("[.a 0b1; .b 0b00; .c 0b11;]");
      expect(evaluate(`${schema} 0b100110`).toString()).toEqual(
        "[$!.unconsumed-bits 1]",
      );
      expect(
        evaluate("<[.n <4@Bit>; .string {<n@Byte>}; .rest <[@Bit]>;]> 0x148ff")
          .at(0).get_here("rest").toString(),
      ).toEqual("0b11111111");
    });

    it("streams pieces consistently to structural operators and size observers", () => {
      for (
        const [source, expected] of [
          ["0b1 + 0b1", "[0b11]"],
          ["0b10 + 0b1", "[0b101]"],
          ["0b101 + 0b011", "[0b101011]"],
          ["0b001 | 0b0", "[0b0001]"],
          [
            "0b101 &|& 0b11",
            "[[[0b1, 0b1], [0b1, 0b1], [0b0, 0b1], [0b0, 0b1], [0b1, 0b1], [0b1, 0b1]]]",
          ],
          ["0b101 |&| 0b011", "[[[0b1, 0b0], [0b0, 0b1], [0b1, 0b1]]]"],
          ["0b101 |&| [7, 8, 9]", "[[[0b1, 7], [0b0, 8], [0b1, 9]]]"],
          ["[] + 0b101", "[[0b1, 0b0, 0b1]]"],
          ["[1, 2] &|& 0b11", "[[[1, 0b1], [1, 0b1], [2, 0b1], [2, 0b1]]]"],
          // Bit strings are not a native Star domain (Shtuka 002.11).
          ["0b101 * 0b11", "[$!.occurrence-product-domain]"],
          ["1 + 0b101", "[0b101]"],
          ["“a” + 0b101", "[“a0b10b00b1”]"],
          ["“a” 0b101", "[“a0b101”]"],
          ["[1, 0, 1] | 0b1", "[0b1101]"],
          ["\\2\\Hi | []", "[[\\1\\H, \\1\\i]]"],
          ["\\1\\H \\1\\i", "[\\2\\Hi]"],
          ["\\1\\H + 0x5", "[\\2\\H\u0005]"],

          // A zero bit is a unit-Size terminal (Shtuka 002.06c).
          ["0b101.### & {_}", "[[1, 1, 1]]"],
          ["0x5f.### & {_}", "[[4, 4]]"],
          // `0 0b1` is nil, as `0 x` is, so the fold continues from nothing.
          ["0b101 | 0", "[0b01]"],
        ]
      ) expect(evaluate(source).toString()).toEqual(expected);
      const held = evaluate(".bits 0b101; bits + 0b011; bits");
      expect(held.meta.bits.toString()).toEqual("0b101");
    });

    it("defines and reuses a named bit splitter with exact-width results", () => {
      const result = evaluate(
        ".Split <[.head <3@Bit>; .tail <[@Bit]>;]>; " +
          "Split 0b00101, Split 0b11000, Split.<^>",
      );
      const output = result.at(0).toString();
      expect(output).toContain("[.head 0b001; .tail 0b01;]");
      expect(output).toContain("[.head 0b110; .tail 0b00;]");
      expect(output).toContain(
        "<[.head <3@Bit>; .tail <[@Bit]>;]>",
      );
    });

    it("fails sequences atomically for empty remainder and leftovers", () => {
      expect(
        evaluate("<[.head <3@Bit>; .tail <[@Bit]>;]> 0b101").toString(),
      ).toEqual("[$!.insufficient-bits .tail 3]");
      expect(evaluate("<[.head <3@Bit>;]> 0b1010").toString()).toEqual(
        "[$!.unconsumed-bits 1]",
      );
    });

    it("rejects misplaced remainders, duplicate names, and mixed forms", () => {
      expect(
        evaluate(
          "<[.tail <[@Bit]>; .head <1@Bit>;]> 0b1",
        ).toString(),
      ).toEqual("[$!.invalid-remainder-position .tail]");
      expect(
        evaluate("<[.x <1@Bit>; .x <1@Bit>;]> 0b11").toString(),
      ).toEqual("[$!.duplicate-capture-name .x]");
      expect(evaluate("<1,.x> 1").toString()).toEqual(
        "[$!.unsupported-schema-match]",
      );
    });
  });

  describe("literal fields, ordered choice and repetition (#311)", () => {
    const prelude = ".op [.x 0xa; .y 0xb;]; " +
      ".X <[.op <op.x>; .w <4@Bit>;]>; .Y <[.op <op.y>; .h <4@Bit>;]>; " +
      ".D <[.op <0xc>; .d {<(w)@Bit>};]>; .C <X, Y, D>; ";
    // The answer of the last statement after the prelude's declarations.
    const answer = (source: string) =>
      evaluate(prelude + source).asArray().at(-1)
        ?.toString();

    it("matches literal fields by bits and answers the declared blob", () => {
      expect(answer("X 0xa3")).toEqual("[.op 0xa; .w 0b0011;]");
      expect(answer("X 0b10100011")).toEqual("[.op 0xa; .w 0b0011;]");
      expect(answer("X 0xb3")).toEqual("$!.bit-literal-mismatch .op 0");
      expect(answer("<[.op <0xa, 0xb>; .w <4@Bit>;]> 0xb3")).toEqual(
        "[.op 0xb; .w 0b0011;]",
      );
      expect(answer("X")).toEqual("<[.op <0xa>; .w <4@Bit>;]>");
    });

    it("keeps a schema of blobs an enumeration, which compares with `=`", () => {
      expect(evaluate("[0xa ~ <0xa>, 0b1010 ~ <0xa>]").toString()).toEqual(
        "[[<>, <>]]",
      );
      expect(evaluate("0b01010 ~ <0xa>").toString()).toEqual("[]");
    });

    it("repeats a layout to the end of the input", () => {
      expect(evaluate("<[<8@Bit>]> 0x1234").toString()).toEqual(
        "[[0b00010010, 0b00110100]]",
      );
      expect(evaluate("<[<0xa, 0xb>]> 0xabba").toString()).toEqual(
        "[[0xa, 0xb, 0xb, 0xa]]",
      );
      expect(answer("<[C]> 0xa3b2")).toEqual(
        "[[.op 0xa; .w 0b0011;], [.op 0xb; .h 0b0010;]]",
      );
      expect(answer("<[C]> 0xa30")).toEqual(
        "$!.no-bit-alternative .1 8",
      );
      expect(evaluate("<[<8@Bit>]> 0x123").toString()).toEqual(
        "[$!.insufficient-bits .1 8]",
      );
      expect(evaluate("<[<8@Bit>]> 5").toString()).toEqual(
        "[$!.bit-input-invalid 5]",
      );
    });

    it("lets a deferred capture read captures of earlier elements", () => {
      expect(answer("<[.s <0xf>; .cs <[C]>;]> 0xfa4c5")).toEqual(
        "[.s 0xf; .cs [[.op 0xa; .w 0b0100;], [.op 0xc; .d 0b0101;]];]",
      );
      // The width is captured after the data command, so the data command's
      // deferred capture cannot read it; the field and capture are named.
      expect(answer("<[.s <0xf>; .cs <[C]>;]> 0xfc5a4")).toEqual(
        "$!.capture-missing .d w",
      );
      // A deferred name bound outside the layout still resolves there.
      expect(answer(".n 2; <[.d <0b1>; .v {<n@Bit>};]> 0b110")).toEqual(
        "[.d 0b1; .v 0b10;]",
      );
      // P captures an 8-bit w before failing; D must size by X's w.
      expect(
        answer(
          ".P <[.op <0xa>; .w <8@Bit>; .z <0xf>;]>; " +
            "<[.cs <[<P, X, D>]>;]> 0xa4c5",
        ),
      ).toEqual(
        "[.cs [[.op 0xa; .w 0b0100;], [.op 0xc; .d 0b0101;]];]",
      );
    });

    it("requires repetitions last, and builds one as a field from its blob", () => {
      expect(answer("<[.cs <[C]>; .t <4@Bit>;]> 0xa3")).toEqual(
        "$!.invalid-remainder-position .cs",
      );
      expect(answer("X | [.op 0xa; .w 0b0011;]")).toEqual(
        "[0xa, 0b0011]",
      );
      expect(answer("X | [.op 0xb; .w 0b0011;]")).toEqual(
        "$!.bit-literal-mismatch .op 0",
      );
      // A repetition is built as any field is, by matching its blob whole
      // (spec a32/01, 8.7), and answers its bits alone. It takes the list it
      // parsed too, an empty one included (spec a32/08).
      expect(answer("<[.s <0xf>; .cs <[C]>;]> | [.s 0xf; .cs 0xa3b4;]"))
        .toEqual("[0xf, [[0xa, 0b0011], [0xb, 0b0100]]]");
      expect(answer("<[.s <0xf>; .cs <[C]>;]> | [.s 0xf; .cs 0xa3e4;]"))
        .toEqual("$!.no-bit-alternative .cs.1 8");
      expect(answer("<[.s <0xf>; .cs <[C]>;]> | [.s 0xf; .cs [];]"))
        .toEqual("[0xf, []]");
      expect(answer("<[.s <0xf>; .cs <[C]>;]> | [.s 0xf; .cs 5;]"))
        .toEqual("$!.bit-input-invalid 5");
      expect(evaluate("<[<8@Bit>]> | [0x12, 0x34]").toString()).toEqual(
        "[$!.unsupported-bit-construct <[<8@Bit>]>]",
      );
    });

    it("reports why a repetition element fails to compile", () => {
      expect(evaluate("<[<0@Bit>]> 0b0").toString()).toEqual(
        "[$!.bit-width 0]",
      );
      const effect = evaluate(".x 0; <[<(@x 1; 4)@Bit>]> 0xf; [x]");
      expect(effect.meta.x.toString()).toEqual("0");
      expect(effect.toString()).toContain("$!.schema-predicate-effect");
      expect(evaluate(".R <[<0@Bit>]>;").toString()).toContain(
        "$!.bit-width 0",
      );
    });

    // A choice none of whose options opened did not apply, so an enclosing
    // choice reports the later option that opened and then failed.
    it("keeps the deeper failure through a nested choice", () => {
      const nested = ".A <[.op <0xa>;]>; .B <[.op <0xb>;]>; " +
        ".N <[.first <A, B>;]>; .P <[.op <0xc>; .payload <8@Bit>;]>; ";
      expect(answer(nested + "<[<N, P>]> 0xc1")).toEqual(
        "$!.insufficient-bits .payload 4",
      );
      expect(answer(nested + "<[<<A, B>, P>]> 0xc1")).toEqual(
        "$!.insufficient-bits .payload 4",
      );
      expect(answer(nested + "<[<N, P>]> 0xd1")).toEqual(
        "$!.no-bit-alternative .0 0",
      );
    });

    it("mixes literal and layout options and unwraps a single option", () => {
      expect(answer("<[<X>]> 0xa3")).toEqual("[[.op 0xa; .w 0b0011;]]");
      expect(answer("<[<0xf, X>]> 0xfa3")).toEqual(
        "[0xf, [.op 0xa; .w 0b0011;]]",
      );
      expect(answer("<[.s <0xf>; .t <[<0xa, 0xb>]>;]> 0xfab")).toEqual(
        "[.s 0xf; .t [0xa, 0xb];]",
      );
      expect(answer("<[.n <4@Bit>; .s {$!!.bad};]> | [.n 0b0001; .s 0x1;]"))
        .toEqual("$!!.bad");
    });

    // Each answer matches master before #311: none of these is a bit layout.
    it("leaves schemas without bit layouts as enumerations", () => {
      for (
        const [source, expected] of [
          ["<[.d {_};]> 5", "[$!.type-error <[.d { _ };]> 5]"],
          ["<[0xa]> 0xa", "[$!.type-error <[0xa]> 0xa]"],
          ["<[<1, 2>]> 1", "[$!.type-error <[<1, 2>]> 1]"],
          ["<[<>]> 0b1", "[$!.type-error <[<>]> 0b1]"],
          [
            "<[.a <1, 2>; .d {_};]> 1",
            "[$!.type-error <[.a <1, 2>; .a.<> <1, 2>; .d { _ };]> 1]",
          ],
        ]
      ) expect(evaluate(source).toString()).toEqual(expected);
      // One that fails as it is built is no schema (spec a31/21).
      for (const source of ["<[.a <1, 2>; .b <nope>;]> 1", "<[nope]> 0b1"]) {
        expect(evaluate(source).toString()).toBe("[$!.name-missing .nope]");
      }
    });
  });

  describe("a schema of bit layouts on its own (#312)", () => {
    const prelude = ".X <[.op <0xa>; .w <4@Bit>;]>; " +
      ".Y <[.op <0xb>; .h <4@Bit>;]>; .L <[.op <0xa>; .w <8@Bit>;]>; " +
      ".C <X, Y>; ";
    const answer = (source: string) =>
      evaluate(prelude + source).asArray().at(-1)
        ?.toString();

    it("parses with the first option that matches the whole input", () => {
      expect(answer("C 0xb3")).toEqual("[.op 0xb; .h 0b0011;]");
      expect(answer("<C> 0xa3")).toEqual("[.op 0xa; .w 0b0011;]");
      // X matches a prefix of 0xa12 and leaves bits, so L is tried.
      expect(answer("<X, L> 0xa12")).toEqual("[.op 0xa; .w 0b00010010;]");
      expect(answer("<L, X> 0xa1")).toEqual("[.op 0xa; .w 0b0001;]");
    });

    // Review of #584: a choice option is applied alone, so its own options
    // are matched whole too, as the wrapping enumeration did on master.
    it("matches a choice option's options against the whole input", () => {
      const wide = ".V <X, L>; ";
      expect(answer(wide + "[0xa12 ~ V, 0xa12 ~ <V>]")).toEqual("[<>, <>]");
      expect(answer(wide + "<V> 0xa12")).toEqual(
        "[.op 0xa; .w 0b00010010;]",
      );
      expect(answer(wide + ".v <V> 0xa12; [v]")).toEqual("[0xa12]");
      // A nested choice none of whose options opened did not apply either.
      expect(answer("<C, L> 0xc1")).toEqual("$!.no-bit-alternative 0");
      expect(answer(".Z <[.op <0xc>; .z <8@Bit>;]>; <C, Z> 0xc1")).toEqual(
        "$!.insufficient-bits .z 4",
      );
    });

    it("reports the first failure past an option's opening field", () => {
      expect(answer("C 0xa")).toEqual("$!.insufficient-bits .w 4");
      expect(answer("C 0xc3")).toEqual("$!.no-bit-alternative 0");
      expect(answer("C 5")).toEqual("$!.bit-input-invalid 5");
    });

    it("keeps membership, binding and size as the enumeration had them", () => {
      expect(answer("[0xa3 ~ C, 0xc3 ~ C]")).toEqual("[<>, ()]");
      expect(answer(".x <C> 0xa3; [x]")).toEqual("[0xa3]");
      expect(answer("[C.#, (2 C).#, (2 C) 0xb1]")).toEqual(
        "[2, 4, [.op 0xb; .h 0b0001;]]",
      );
      expect(answer("C")).toEqual(
        "<<[.op <0xa>; .w <4@Bit>;]>, <[.op <0xb>; .h <4@Bit>;]>>",
      );
      // Schemas of blobs, values and mixtures stay enumerations.
      expect(answer("<<0xa>, <0xb>> 0b1010")).toEqual("0b1010");
      expect(answer("<<0xa>, <0xb>> 0xc")).toEqual(
        "$!.type-error <<0xa>, <0xb>> 0xc",
      );
      expect(answer("<X, 5> 5")).toEqual("5");
    });

    it("keeps a nested choice cursor-based and one option unwrapped", () => {
      expect(answer("<[.c <C>; .d <X>;]> 0xb1a2")).toEqual(
        "[.c [.op 0xb; .h 0b0001;]; .d [.op 0xa; .w 0b0010;];]",
      );
      expect(answer("<[.n <4@Bit>; .c <[C]>;]> 0x1a1b2")).toEqual(
        "[.n 0b0001; .c [[.op 0xa; .w 0b0001;], [.op 0xb; .h 0b0010;]];]",
      );
      expect(answer(".N <4@Bit>; <[.a <N>; .b <N>;]> | [.a 0x1; .b 0x2;]"))
        .toEqual("[0x1, 0x2]");
    });

    it("constructs with the first option that has every field", () => {
      expect(answer("C | [.op 0xb; .h 0b0011;]")).toEqual("[0xb, 0b0011]");
      expect(answer("C | [.op 0xa; .w 0b0011; .h 0b0001;]")).toEqual(
        "[0xa, 0b0011]",
      );
      // Y has every field, so its refusal is the reason, not X's.
      expect(answer("<X, Y> | [.op 0xa; .h 0b0011;]")).toEqual(
        "$!.bit-literal-mismatch .op 0",
      );
      expect(answer("C | [.z 1;]")).toEqual("$!.property-missing .op");
      // Review of #584: fields are checked before building, so X's opcode
      // refusal cannot hide that X lacks .w while Y has every field.
      expect(answer("C | [.op 0xb; .h 0b11;]")).toEqual(
        "$!.insufficient-bits .h 0",
      );
      // When every option lacks a field, the one named belongs to the first
      // option whose literal fields the object does not contradict: .op 0xb
      // picks Y, so Y's .h is named rather than X's .w.
      expect(answer("C | [.op 0xb;]")).toEqual("$!.property-missing .h");
      expect(answer("<C, L> | [.op 0xb;]")).toEqual(
        "$!.property-missing .h",
      );
      expect(answer("<X, Y> | [.op 0xa;]")).toEqual(
        "$!.property-missing .w",
      );
      // L has every field, so its refusal still wins over Y's missing field.
      expect(answer("<L, Y> | [.op 0xb; .w 0b1;]")).toEqual(
        "$!.bit-literal-mismatch .op 0",
      );
      // A choice is contradicted only when each of its options is.
      expect(answer("<<X, L>, Y> | [.op 0xb;]")).toEqual(
        "$!.property-missing .h",
      );
      // An opcode no option admits falls back to the first option's field.
      expect(answer("C | [.op 0xc;]")).toEqual("$!.property-missing .w");
      expect(answer("C | [.op 5;]")).toEqual("$!.property-missing .w");
      expect(answer("<C, L> | [.op 0xa; .w 0b0001; .h 0b1;]")).toEqual(
        "[0xa, 0b0001]",
      );
      expect(answer("<<[.op <0xb>;]>, C> | [.op 0xa; .w 0b0001;]"))
        .toEqual("[0xa, 0b0001]");
      expect(answer(".R <[C]>; <R> | [.op 0xa;]")).toEqual(
        "$!.unsupported-bit-construct <[<<[.op <0xa>; .w <4@Bit>;]>, " +
          "<[.op <0xb>; .h <4@Bit>;]>>]>",
      );
      expect(answer(".B <8@Bit>; <B, X> | [.op 0xa; .w 0b0001;]")).toEqual(
        "[0xa, 0b0001]",
      );
      expect(answer(".B <8@Bit>; <B> | 0b1")).toEqual(
        "$!.unsupported-bit-construct <8@Bit>",
      );
    });
  });

  describe("a layout builds from an object a name holds (spec a32/01, 8.1)", () => {
    const prelude = ".X <[.op <0xa>; .w <4@Bit>;]>; " +
      ".Y <[.op <0xb>; .h <4@Bit>;]>; ";
    const answer = (source: string) =>
      evaluate(prelude + source).asArray().at(-1)?.toString();

    it("as it does from the object written in place", () => {
      expect(answer("X | [.op 0xa; .w 0b0011;]")).toEqual("[0xa, 0b0011]");
      expect(answer(".o [.op 0xa; .w 0b0011;]; X | o")).toEqual(
        "[0xa, 0b0011]",
      );
      expect(answer(".o_ [.op 0xa; .w 0b0011;]; X | o_")).toEqual(
        "[0xa, 0b0011]",
      );
      expect(answer(".h [.o [.op 0xa; .w 0b0011;];]; X | h.o")).toEqual(
        "[0xa, 0b0011]",
      );
    });

    it("from what the layout itself parsed", () => {
      expect(answer(".r (X 0xa3); X | r")).toEqual("[0xa, 0b0011]");
    });

    it("by the first option of a choice that has every field", () => {
      expect(answer(".o [.op 0xb; .h 0b0011;]; <X, Y> | o")).toEqual(
        "[0xb, 0b0011]",
      );
    });

    it("refusing it for the reasons it refuses one written in place", () => {
      expect(answer(".o [.w 0b0011;]; X | o")).toEqual(
        "$!.property-missing .op",
      );
      expect(answer(".o [.op 0xb; .w 0b0011;]; X | o")).toEqual(
        "$!.bit-literal-mismatch .op 0",
      );
    });

    it("leaving the object as it was", () => {
      expect(answer(".o [.op 0xa; .w 0b0011;]; X | o; o")).toEqual(
        "[.op 0xa; .w 0b0011;]",
      );
    });
  });

  describe("a deferred capture does not pass over an Invariant (spec a32/01, 8.2)", () => {
    const guarded = ".W_ <4@Bit>; .W_.?- 0xa; ";
    const answer = (source: string) =>
      evaluate(source).asArray().at(-1)?.toString();

    it("which the layout it answers declares", () => {
      expect(answer(guarded + "[0xa ~ W_, 0x1 ~ W_]")).toEqual("[(), <>]");
      // Written as the field, the layout is refused (spec a31/06).
      expect(answer(guarded + "<[.a <4@Bit>; .b <W_>;]> 0x11")).toEqual(
        "$!.invalid-bit-capture .b",
      );
      expect(answer(guarded + "<[.a <4@Bit>; .b {W_};]> 0x1a")).toEqual(
        "$!.invalid-bit-capture .b",
      );
      expect(answer(guarded + "<[.a <4@Bit>; .b {W_};]> 0x11")).toEqual(
        "$!.invalid-bit-capture .b",
      );
    });

    it("when it builds, as when it parses", () => {
      expect(
        answer(guarded + "<[.a <4@Bit>; .b {W_};]> | [.a 0x1; .b 0xa;]"),
      ).toEqual("$!.invalid-bit-capture .b");
    });

    it("and refuses the layout whole, for a value it admits too", () => {
      // `0x2` is not `0xa`, so the Invariant admits it. The layout is still
      // not used as a field, as when it is written as one (review of #666).
      expect(answer(guarded + "[0x12 ~ <[.a <4@Bit>; .b {W_};]>]")).toEqual(
        "[()]",
      );
      expect(
        answer(guarded + "<[.a <4@Bit>; .b {W_};]> | [.a 0x1; .b 0x2;]"),
      ).toEqual("$!.invalid-bit-capture .b");
    });

    it("and still takes a layout that declares none", () => {
      const plain = ".W <4@Bit>; ";
      expect(answer(plain + "<[.a <4@Bit>; .b {W};]> 0x1a")).toEqual(
        "[.a 0b0001; .b 0b1010;]",
      );
      expect(answer(plain + "<[.a <4@Bit>; .b {W};]> | [.a 0x1; .b 0xa;]"))
        .toEqual("[0x1, 0xa]");
    });
  });

  describe("a field that lists a literal of no bits (spec a32/02)", () => {
    const answer = (source: string) =>
      evaluate(source).asArray().at(-1)?.toString();

    it("is refused, and never with a host error", () => {
      expect(answer("<[<\\0\\>]> 0x12")).toEqual("$!.bit-width 0");
      expect(answer("<[.a <\\0\\>; .b <4@Bit>;]> 0xa")).toEqual(
        "$!.bit-width 0",
      );
      expect(answer("<[.a <\\0\\>;]> \\0\\")).toEqual("$!.bit-width 0");
      expect(answer("<[.a <\\0\\, 0xa>; .b <4@Bit>;]> 0xa1")).toEqual(
        "$!.bit-width 0",
      );
      expect(answer(".E <\\0\\>; <[.a <E>; .b <4@Bit>;]> 0xa")).toEqual(
        "$!.bit-width 0",
      );
    });

    // Step 6 moves the refusal to where the layout is written (spec a32/02),
    // so a membership test answers it and no name is bound to the layout.
    it("is refused where the layout is written", () => {
      expect(answer("[0x12 ~ <[<\\0\\>]>, 0xa ~ <[.a <\\0\\>;]>]"))
        .toEqual("[$!.bit-width 0, $!.bit-width 0]");
      expect(answer(".P <[.a <\\0\\>; .b <4@Bit>;]>; P")).toEqual(
        "(($!.bit-width 0); $!.name-missing .P)",
      );
    });

    it("is refused when it builds", () => {
      expect(
        answer("<[.a <\\0\\>; .b <4@Bit>;]> | [.a \\0\\; .b 0xa;]"),
      ).toEqual("$!.bit-width 0");
    });

    it("refuses a field's choice that holds it as an option", () => {
      expect(answer("<[.a <<\\0\\>, <0xa>>; .b <4@Bit>;]> 0xa1")).toEqual(
        "$!.bit-width 0",
      );
      // Outside a layout the same choice lists two values, and admits both.
      expect(answer("[\\0\\ ~ <<\\0\\>, <0xa>>, 0xa ~ <<\\0\\>, <0xa>>]"))
        .toEqual("[<>, <>]");
    });

    it("leaves the empty blob a value a schema may list", () => {
      expect(answer("[<\\0\\> \\0\\, \\0\\ ~ <\\0\\>]")).toEqual(
        "[\\0\\, <>]",
      );
    });
  });

  describe("edge cases", () => {
    it("binds a declaration applied to nil under the void schema", () => {
      // A pending declaration takes nil as its value (spec a21/03), so the
      // schema installs and the name binds to nil.
      const result = evaluate(".x <()> ()");
      expect(result.toString()).toEqual("[.x.<> <()>; .x ();]");
      expect(result.meta.x).toBe(frame.Frame.nil);
    });

    it("binds a plain declaration applied to nil", () => {
      // Pins doc/LANGUAGE.md "Nil (False)": `.nil ()` binds `nil` to nil.
      const result = evaluate(".nil ()");
      expect(result.toString()).toEqual("[.nil ();]");
      expect(result.meta.nil).toBe(frame.Frame.nil);
    });

    it("refuses nil where the schema does not admit it", () => {
      // Nil is a value a schema judges like any other, so a miss is a type
      // error and no longer a declaration left silently unbound.
      const result = evaluate(".x <1> ()");
      expect(result.toString()).toContain("$!.type-error .x <1> ()");
      expect(result.meta.x).toBeUndefined();
    });

    it("refuses a value under the void schema", () => {
      // The old HLIR "void" intent: only nil fits `<()>`.
      const result = evaluate(".void <()> 1");
      expect(result.toString()).toContain("$!.type-error .void <()> 1");
      expect(result.meta.void).toBeUndefined();
    });

    it("copies the value of a schema-bound name, not its schema", () => {
      // `@x` is the write alias of `x`, not its value, so the lookup `x`
      // reads the value (spec/a15-closure-inspection.md).
      const result = evaluate(".x <1> 1; .y x");
      expect(result.toString()).toEqual(
        "[.x.<> <1>; .x 1; .y 1; 1]",
      );
      expect(result.meta["y.<>"]).toBeUndefined();
    });

    it("reports clear error with schema details", () => {
      const result = evaluate(".num <1,2,3> 1; @num 5");
      const error = result.toString();
      expect(error).toContain("$!.type-error");
      expect(error).toContain(".num");
    });

    it("handles nested structure access", () => {
      const result = evaluate(".arr <[1,2]> [1,2]");
      // Array structure type checking
      expect(result.toString()).toContain(".arr");
    });
  });

  // Schema storage and retrieval
  describe("schema storage", () => {
    it("stores schema under name.<> key", () => {
      const result = evaluate(".x <1> 1");
      expect(result.toString()).toContain(".x.<> <1>");
    });

    it("retrieves schema for validation", () => {
      // `x.<^>` reads the binding's schema; binding a schema to a name
      // installs it as that name's schema.
      const result = evaluate(".x <1> 1; .schema x.<^>");
      expect(result.meta["schema.<>"]).toBe(result.meta["x.<>"]);
      expect(result.meta["schema.<>"]?.toString()).toEqual("<1>");
    });

    it("allows schema definition without initial value", () => {
      const result = evaluate(".x <1,2,3>; @x 2");
      // Schema-only binding support
      expect(result.toString()).toContain(".x 2");
    });
    // A one-term closure or array is a value, not a wrapper around its schema,
    // so declaring one binds it rather than defining a schema (#428).
    it("binds a one-term closure of a schema as the closure", () => {
      const result = evaluate(".s {<_, 1>}; [s 1, s 2]");
      expect(result.meta["s.<>"]).toBeUndefined();
      expect(result.toString()).toEqual(
        "[.s { <_, 1> }; [<1, 1>, <2, 1>]]",
      );
    });
    it("binds a one-term array of a schema as the array", () => {
      const result = evaluate(".u [<.x>]; [u, u.#]");
      expect(result.meta["u.<>"]).toBeUndefined();
      expect(result.toString()).toEqual(
        "[.u [<.x>]; [[<.x>], 1]]",
      );
    });
    it("prints a declared one-term closure of a schema as the closure", () => {
      // `c` prints as the literal `{<.x>}` prints outside a declaration.
      expect(evaluate("{<.x>}").toString()).toEqual("[{ <.x> }]");
      expect(evaluate(".c {<.x>}; c").toString()).toEqual(
        "[.c { <.x> }; { <.x> }]",
      );
    });
  });

  // A closure inside a schema is a predicate candidate (#536); the HC-level
  // claims live in the "Predicate schema candidates" section of hc/testdoc.hc.
  describe("predicate schema candidates (#536)", () => {
    it("admits a value the predicate answers and refuses one it nils", () => {
      expect(evaluate("[5 ~ <{_.< 10}>, 50 ~ <{_.< 10}>]").toString())
        .toEqual("[[<>, ()]]");
    });
    it("binds an admitted value and refuses a later write", () => {
      const result = evaluate(".small <{_.< 10}> 5; @small 50");
      expect(result.toString()).toContain(
        "$!.type-error .small <{ _ .< 10 }> 50",
      );
      expect(result.meta["small"]?.toString()).toEqual("5");
    });
    it("composes with other candidates in a union", () => {
      expect(
        evaluate(
          "[0 ~ <0, {_.> 100}>, 101 ~ <0, {_.> 100}>, 50 ~ <0, {_.> 100}>]",
        )
          .toString(),
      ).toEqual("[[<>, <>, ()]]");
    });
    it("refuses a value a negated test answers `[]` for (spec a35/04)", () => {
      const other = ".Other <{(_ = 2).!}>; ";
      const said = (source: string): string =>
        evaluate(source).at(0).toString();
      expect(said("2 ~ <{(_ = 2).!}>")).toEqual("()");
      expect(said("1 ~ <{(_ = 2).!}>")).toEqual("<>");
      expect(said("2 ~ <{[]}>")).toEqual("()");
      expect(evaluate(`${other} .f (.x Other)^{x}; f 2`).toString())
        .toContain("$!.type-error");
      expect(evaluate(`${other} .f (.x Other)^{x}; f 1`).toString())
        .not.toContain("$!");
    });

    it("treats a predicate's error as a failure and its reason", () => {
      expect(evaluate("<{$!!.too-big}> 5").toString()).toEqual(
        "[$!!.too-big]",
      );
      expect(evaluate("[“a” ~ <{_.< 10}>]").toString()).toEqual("[[()]]");
    });
    it("binds the value unchanged", () => {
      expect(evaluate(".d <{_ ~ 1.5.<>}> 3; 1 / d").toString()).toEqual(
        "[.d.<> <{ _ ~ (1 .5 .<>) }>; .d 3; 1/3]",
      );
    });
    it("admits a closure read from an aggregate", () => {
      expect(evaluate(".n [.p {_.< 10};]; 5 ~ <n.p>").toString()).toEqual(
        "[.n [.p { _ .< 10 };]; <>]",
      );
    });
    it("refuses an effectful predicate when the schema is built", () => {
      expect(
        evaluate(".tally 0; .bump {@tally (tally + 1); <>}; <bump>")
          .toString(),
      ).toContain("$!.schema-predicate-effect");
      const result = evaluate(
        ".tally 0; .bump {@tally (tally + 1); <>}; 5 ~ <bump>",
      );
      expect(result.meta["tally"]?.toString()).toEqual("0");
    });
    // Building a schema predicts no call (spec a25/25b §7): a predicate
    // that calls a writing closure builds, and the guard refuses the write.
    it("refuses a predicate's call that writes when it matches", () => {
      const source = ".tally 0; .bump {@tally (tally + 1); <>}; .p {bump _}; ";
      expect(evaluate(source + "<p>").toString()).toContain("<{ bump _ }>");
      const result = evaluate(source + "[5 ~ <p>, <p> 5]");
      expect(result.toString()).toContain("[(), $!.schema-predicate-effect]");
      expect(result.meta["tally"]?.toString()).toEqual("0");
    });
    it("refuses a marked member call on an undeclared name", () => {
      const source = ".c_ [.n 0; .set_ {@n _;}]; ";
      expect(evaluate(source + "<{c_.set_ 1; <>}>").toString()).toContain(
        "$!.schema-predicate-effect",
      );
      expect(
        evaluate("<{.d_ [.n 0; .set_ {@n _;}]; d_.set_ 1; <>}>").toString(),
      ).not.toContain("$!.schema-predicate-effect");
    });
    it("lets a predicate set a name it declared", () => {
      expect(evaluate("5 ~ <{.v 0; @v _; v.< 10}>").toString()).toEqual(
        "[<>]",
      );
    });
    // The construction-time walk cannot see these writes, so the call's
    // guard refuses them and the match fails with nothing written.
    it("refuses a write through the matched value", () => {
      const source = ".tally 0; .bump {@tally (tally + 1); <>}; ";
      const called = evaluate(source + ".p {_ (); <>}; [bump ~ <p>, <p> bump]");
      expect(called.toString()).toContain("[(), $!.schema-predicate-effect]");
      expect(called.meta["tally"]?.toString()).toEqual("0");
      const iterated = evaluate(
        source + ".q {_ & {_ ()}; <>}; [[bump] ~ <q>, <q> [bump]]",
      );
      expect(iterated.toString()).toContain(
        "[(), $!.schema-predicate-effect]",
      );
      expect(iterated.meta["tally"]?.toString()).toEqual("0");
    });
    it("refuses a write through an iterated aggregate of closures", () => {
      const result = evaluate(
        ".tally 0; .bump {@tally (tally + 1); <>}; .fns [bump]; " +
          ".p {fns & {_ ()}; <>}; [5 ~ <p>, 6 ~ <p>, <p> 7]",
      );
      expect(result.toString()).toContain(
        "[(), (), $!.schema-predicate-effect]",
      );
      expect(result.meta["tally"]?.toString()).toEqual("0");
    });
    it("lets a predicate write frames it creates", () => {
      expect(evaluate("5 ~ <{.v _; v.< 10}>").toString()).toEqual("[<>]");
    });
    it("admits a read-only closure over a file name", () => {
      expect(evaluate(".limit 10; 5 ~ <{_.< limit}>").toString()).toEqual(
        "[.limit 10; <>]",
      );
    });
  });
});
