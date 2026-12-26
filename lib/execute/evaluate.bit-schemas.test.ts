import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { execute } from "./execute.ts";

/** Each program with the text it answers. */
type Rows = readonly (readonly [program: string, answer: string])[];

/** The last line a program prints, which is its answer. */
const last = (program: string): string =>
  execute(program).split("\n").at(-1) ?? "";

const expectRows = (rows: Rows, prelude = ""): void => {
  for (const [program, answer] of rows) {
    expect(last(prelude + program), program).toEqual(answer);
  }
};

/** The three names the examples of spec a32/01, section 8 share. */
const XYB = ".X <[.op <0xa>; .w <4@Bit>;]>; .Y <[.op <0xb>; .h <4@Bit>;]>; " +
  ".B <8@Bit>; ";

describe("execute: bit schemas (spec a32/01 8.3 to 8.7 and 8.9)", () => {
  describe("a schema that cannot compile is refused where it is written (8.9)", () => {
    it("for a width that is no positive whole number, always as a bit width", () => {
      expectRows([
        [".S <0@Bit>", "$!.bit-width 0"],
        [".S <1.5@Bit>", "$!.bit-width 1.5"],
        [".S <(0 - 1)@Bit>", "$!.bit-width -1"],
        [".S <“a”@Bit>", "$!.bit-width “a”"],
        [".S <9007199254740992@Bit>", "$!.bit-width 9007199254740992"],
        [".S <[.a <1.5@Bit>;]>", "$!.bit-width 1.5"],
      ]);
    });

    it("for a repeated name, a remainder that is not last and a field that is no layout", () => {
      expectRows([
        [".S <[.x <1@Bit>; .x <1@Bit>;]>", "$!.duplicate-capture-name .x"],
        [
          ".S <[.a <[@Bit]>; .b <1@Bit>;]>",
          "$!.invalid-remainder-position .a",
        ],
        [".S <[.a <4@Bit>; .b <5>;]>", "$!.invalid-bit-capture .b"],
        [".S <[.a <4@Bit>; 5]>", "$!.unsupported-schema-match"],
        [".S <8@Bit, 5>", "$!.unsupported-schema-match"],
      ]);
    });

    it("for a literal of no bits, which no blob has a slice of (a32/02)", () => {
      expectRows([
        [".S <[.a <\\0\\>; .b <4@Bit>;]>", "$!.bit-width 0"],
        [".S <[<\\0\\>]>", "$!.bit-width 0"],
        [".S <[.a <\\0\\, 0xa>; .b <4@Bit>;]>", "$!.bit-width 0"],
        [".S <[.a <<\\0\\>, <0xa>>; .b <4@Bit>;]>", "$!.bit-width 0"],
        [".E <\\0\\>; .S <[.a <E>; .b <4@Bit>;]>", "$!.bit-width 0"],
      ]);
    });

    it("so no name is bound to a schema that admits nothing", () => {
      expectRows([
        [
          ".S <1.5@Bit>; [0b11 ~ S]",
          "(($!.bit-width 1.5); [$!.name-missing .S])",
        ],
        [
          ".S <[.x <1@Bit>; .x <1@Bit>;]>; [0b11 ~ S]",
          "(($!.duplicate-capture-name .x); [$!.name-missing .S])",
        ],
      ]);
    });

    it("and a width is what the terms before the unit come to", () => {
      expectRows([
        [".h [.n 4;]; <h.n@Bit> 0xa", "0xa"],
        [".h [.n 4;]; <h.n@Bit> 0xab", "$!.unconsumed-bits 4"],
        ["<1.0@Bit> 0b1", "$!.bit-width 1.0"],
        ["<2 8@Bit>", "$!.unsupported-schema-match"],
      ]);
    });

    it("and what only a call can see is still refused when applied", () => {
      expectRows([
        ["<[.n <1@Bit>; .x {42};]> 0b11", "$!.invalid-bit-capture .x"],
        [
          "<[.x {<[@Bit]>}; .y <1@Bit>;]> 0b11",
          "$!.invalid-remainder-position .x",
        ],
        ["<[.n <4@Bit>; .s {<n@Byte>};]> 0x0", "$!.bit-width 0"],
      ]);
    });
  });

  describe("a candidate written in place means what a named one means (8.3)", () => {
    it("so a choice of layouts written out parses as the named choice does", () => {
      expectRows([
        ["<X, Y> 0xb3", "[.op 0xb; .h 0b0011;]"],
        [
          "<<[.op <0xa>; .w <4@Bit>;]>, <[.op <0xb>; .h <4@Bit>;]>> 0xb3",
          "[.op 0xb; .h 0b0011;]",
        ],
        ["<<8@Bit>, <16@Bit>> 0x1234", "0x1234"],
        [
          "[0x12 ~ <<8@Bit>, <16@Bit>>, 0x1 ~ <<8@Bit>, <16@Bit>>]",
          "[<>, ()]",
        ],
        ["<<8@Bit>> 0x12", "0x12"],
        ["<<8@Bit>, 5> 5", "5"],
      ], XYB);
    });

    it("and a schema's printed form reads back as the schema", () => {
      const printed = last(XYB + "<X, Y>");
      expect(printed).toEqual(
        "<<[.op <0xa>; .w <4@Bit>;]>, <[.op <0xb>; .h <4@Bit>;]>>",
      );
      expect(last(printed)).toEqual(printed);
      expect(last(`${printed} 0xa3`)).toEqual("[.op 0xa; .w 0b0011;]");
    });

    it("and a test that names a layout is called as any test is", () => {
      expectRows([
        ["<{_ ~ <8@Bit>}> 0x12", "0x12"],
        ["<{_ ~ <8@Bit>}> 0x1", "$!.type-error <{ _ ~ <8 @Bit> }> 0x1"],
      ]);
    });

    it("and a candidate that is refused where it is written refuses the schema", () => {
      expectRows([
        [".S <<0@Bit>, <8@Bit>>", "$!.bit-width 0"],
        [".S <[<0@Bit>]>", "$!.bit-width 0"],
        [".S <<[.x <1@Bit>; .x <1@Bit>;]>>", "$!.duplicate-capture-name .x"],
      ]);
    });

    it("while a name that holds no layout keeps its meaning in a list", () => {
      expect(last("<[nope]> 0b1")).toContain(
        "$!.type-error <[$!.name-missing",
      );
    });
  });

  describe("a choice asks each option what it answers alone (8.4)", () => {
    it("so a width in a choice answers as the width does", () => {
      expectRows([
        ["[B 0x12, <B> 0x12]", "[0x12, 0x12]"],
        ["B 0x1", "$!.insufficient-bits <8@Bit> 0"],
        ["<B> 0x1", "$!.insufficient-bits <8@Bit> 0"],
        ["[B 5, <B> 5]", "[0b00000101, 0b00000101]"],
        [".W <16@Bit>; <B, W> 0x1234", "0x1234"],
        [".R <[@Bit]>; [R 5, <R> 5]", "[0b101, 0b101]"],
        ["<B, X> 300", "$!.bit-width 8"],
      ], XYB);
    });

    it("and membership stays with blobs", () => {
      expectRows([
        ["[5 ~ B, 5 ~ <B>, 0x12 ~ <B>]", "[(), (), <>]"],
      ], XYB);
    });

    it("and a choice of sequences answers as it did", () => {
      expectRows([
        ["<X, Y> 0xb3", "[.op 0xb; .h 0b0011;]"],
        ["<X, Y> 5", "$!.bit-input-invalid 5"],
        ["<X, Y> 0xc3", "$!.no-bit-alternative 0"],
        ["<X, Y> 0xa", "$!.insufficient-bits .w 4"],
      ], XYB);
    });
  });

  describe("every bit layout answers a build (8.5)", () => {
    it("and a width or a remainder refuses, as a choice of one did", () => {
      expectRows([
        ["<8@Bit> | [.a 0x12;]", "$!.unsupported-bit-construct <8@Bit>"],
        ["B | [.a 0x12;]", "$!.unsupported-bit-construct <8@Bit>"],
        ["<B> | [.a 0x12;]", "$!.unsupported-bit-construct <8@Bit>"],
        ["<[@Bit]> | [.a 0x12;]", "$!.unsupported-bit-construct <[@Bit]>"],
        ["<8@Bit> | 0x12", "$!.unsupported-bit-construct <8@Bit>"],
      ], XYB);
    });

    it("and a sequence and a choice build as they did", () => {
      expectRows([
        ["X | [.op 0xa; .w 0b0011;]", "[0xa, 0b0011]"],
        ["<X, Y> | [.op 0xb; .h 0b0011;]", "[0xb, 0b0011]"],
        ["<B, X> | [.op 0xa; .w 0b0001;]", "[0xa, 0b0001]"],
        [
          "<[<8@Bit>]> | [0x12, 0x34]",
          "$!.unsupported-bit-construct <[<8@Bit>]>",
        ],
      ], XYB);
    });
  });

  describe("a field is built by matching its blob whole against its layout (8.7)", () => {
    const nested = "<[.a <4@Bit>; .b <[<0xa, 0xb>]>;]>";

    it("so a literal answers as it was declared, as parsing answers it", () => {
      expectRows([
        ["X 0b10100011", "[.op 0xa; .w 0b0011;]"],
        ["X | [.op 0b1010; .w 0b0011;]", "[0xa, 0b0011]"],
        ["<[.a <0xa, 0xab>;]> | [.a 0xab;]", "[0xab]"],
      ], XYB);
    });

    it("and a nested layout is built from the blob it would parse", () => {
      expectRows([
        [`${nested} 0x1ab`, "[.a 0b0001; .b [0xa, 0xb];]"],
        [`${nested} | [.a 0x1; .b 0xab;]`, "[0x1, [0xa, 0xb]]"],
        [
          "<[.c <X>; .d <4@Bit>;]> | [.c 0xa3; .d 0x1;]",
          "[[0xa, 0b0011], 0x1]",
        ],
        ["<[.c <X, Y>;]> | [.c 0xb3;]", "[[0xb, 0b0011]]"],
      ], XYB);
    });

    it("and the refusal is the one the field's layout gives, naming the field", () => {
      expectRows([
        [`${nested} | [.a 0x1; .b 0xac;]`, "$!.bit-literal-mismatch .b.1 4"],
        ["X | [.op 0xb; .w 0b0011;]", "$!.bit-literal-mismatch .op 0"],
        ["X | [.op 0xa; .w 0b11;]", "$!.insufficient-bits .w 0"],
        ["X | [.op 0xa; .w 0b00011;]", "$!.unconsumed-bits .w 1"],
        ["X | [.op 0xa; .w 3;]", "$!.bit-input-invalid 3"],
        ["X | [.op 0xa;]", "$!.property-missing .w"],
      ], XYB);
    });

    it("and a width keeps the spelling the object gave it", () => {
      expectRows([
        [".N <4@Bit>; <[.a <N>; .b <N>;]> | [.a 0x1; .b 0x2;]", "[0x1, 0x2]"],
        [
          "<[.head <3@Bit>; .tail <[@Bit]>;]> | [.tail 0b111; .head 0b000;]",
          "[0b000, 0b111]",
        ],
      ]);
    });
  });

  describe("a deferred capture answers any layout a written one could be (8.6)", () => {
    it("a repetition, a literal, a choice or a sequence", () => {
      expectRows([
        ["<[.a <4@Bit>; .b {<[<4@Bit>]>};]> 0x2f", "[.a 0b0010; .b [0b1111];]"],
        ["<[.a <4@Bit>; .b {<0xf>};]> 0x2f", "[.a 0b0010; .b 0xf;]"],
        ["<[.a <4@Bit>; .b {<0xf>};]> 0x2e", "$!.bit-literal-mismatch .b 4"],
        [
          ".E <[<8@Bit>]>; <[.a <4@Bit>; .e {E};]> 0xabc",
          "[.a 0b1010; .e [0b10111100];]",
        ],
        [
          "<[.a <4@Bit>; .c {<X, Y>};]> 0x1b3",
          "[.a 0b0001; .c [.op 0xb; .h 0b0011;];]",
        ],
        [
          "<[.a <4@Bit>; .c {X};]> 0x1a3",
          "[.a 0b0001; .c [.op 0xa; .w 0b0011;];]",
        ],
      ], XYB);
    });

    it("read from the captures made before it", () => {
      expectRows([
        // A field that must repeat the field before it.
        ["<[.t <4@Bit>; .v {<t>};]> 0xaa", "[.t 0b1010; .v 0b1010;]"],
        ["<[.t <4@Bit>; .v {<t>};]> 0xab", "$!.bit-literal-mismatch .v 4"],
        ["<[.n <4@Bit>; .s {<n@Byte>};]> 0x148", "[.n 0b0001; .s 0b01001000;]"],
      ]);
    });

    it("and builds by the one rule too", () => {
      expectRows([
        ["<[.a <4@Bit>; .b {<0xf>};]> | [.a 0x2; .b 0b1111;]", "[0x2, 0xf]"],
        [
          "<[.n <4@Bit>; .s {<n@Byte>};]> | [.n 0b0001; .s 0x48;]",
          "[0b0001, 0x48]",
        ],
        [
          "<[.n <4@Bit>; .s {<n@Byte>};]> | [.n 0b0001; .s 0x4;]",
          "$!.insufficient-bits .s 0",
        ],
      ]);
    });

    it("and is refused for what no written capture could be", () => {
      expectRows([
        ["<[.n <1@Bit>; .x {42};]> 0b11", "$!.invalid-bit-capture .x"],
        ["<[.n <1@Bit>; .x {<5>};]> 0b11", "$!.invalid-bit-capture .x"],
        [
          "<[.x {<[<1@Bit>]>}; .y <1@Bit>;]> 0b11",
          "$!.invalid-remainder-position .x",
        ],
        ["<[.n <1@Bit>; .x {<\\0\\>};]> 0b11", "$!.bit-width 0"],
        [
          ".W_ <4@Bit>; .W_.?- 0xa; <[.a <4@Bit>; .b {W_};]> 0x11",
          "$!.invalid-bit-capture .b",
        ],
      ]);
    });
  });

  describe("a build answers bits at every depth, and takes what a parse answers (a32/08)", () => {
    const NEST = XYB + ".H <[.h <0x1>; .t <X>;]>; " +
      ".P <[.a <4@Bit>; .b <[<0xa, 0xb>]>;]>; " +
      ".R <[.h <0x1>; .ts <[X]>;]>; .C <[.c <X, Y>; .d <4@Bit>;]>; ";

    it("so a nested sequence is a list, and the build joins into the blob", () => {
      expectRows([
        ["H | [.h 0x1; .t 0xa3;]", "[0x1, [0xa, 0b0011]]"],
        ["R | [.h 0x1; .ts 0xa3a4;]", "[0x1, [[0xa, 0b0011], [0xa, 0b0100]]]"],
        ["C | [.c 0xb3; .d 0x1;]", "[[0xb, 0b0011], 0x1]"],
        // A join has the finest grain of its parts, and the same bits.
        ["(H | [.h 0x1; .t 0xa3;]) | \\0\\", "0b000110100011"],
        ["((H | [.h 0x1; .t 0xa3;]) | \\0\\) = 0x1a3", "<>"],
        ["((R | [.h 0x1; .ts 0xa3a4;]) | \\0\\) = 0x1a3a4", "<>"],
        ["(P | [.a 0x1; .b 0xab;]) | \\0\\", "0x1ab"],
      ], NEST);
    });

    it("and a field takes the list or the object its layout parsed", () => {
      expectRows([
        ["H | (H 0x1a3)", "[0x1, [0xa, 0b0011]]"],
        ["P | (P 0x1ab)", "[0b0001, [0xa, 0xb]]"],
        ["P | [.a 0x1; .b [0xa, 0xb];]", "[0x1, [0xa, 0xb]]"],
        ["R | (R 0x1a3a4)", "[0x1, [[0xa, 0b0011], [0xa, 0b0100]]]"],
        ["C | (C 0xb31)", "[[0xb, 0b0011], 0b0001]"],
        // Written by hand, a literal still answers as it was declared.
        ["H | [.h 0b0001; .t [.op 0b1010; .w 0x3;];]", "[0x1, [0xa, 0x3]]"],
        [
          "R | [.h 0x1; .ts [0xa3, [.op 0xa; .w 0x4;]];]",
          "[0x1, [[0xa, 0b0011], [0xa, 0x4]]]",
        ],
      ], NEST);
    });

    it("and so does a choice written in place, and a deferred capture", () => {
      const inPlace = "<[.c <<[.p <0xa>;]>, <[.q <0xb>;]>>; .d <4@Bit>;]>";
      expectRows([
        [`${inPlace} | [.c [.q 0xb;]; .d 0x1;]`, "[[0xb], 0x1]"],
        [`${inPlace} | [.c 0xb; .d 0x1;]`, "[[0xb], 0x1]"],
        [`${inPlace} | [.c [.z 0xb;]; .d 0x1;]`, "$!.property-missing .p"],
        // A literal option has no fields, so the object goes to the next one.
        [
          "<[.c <<0xc>, X>; .d <4@Bit>;]> | [.c [.op 0xa; .w 0x3;]; .d 0x1;]",
          "[[0xa, 0x3], 0x1]",
        ],
        [
          "<[.a <4@Bit>; .c {<X, Y>};]> | [.a 0x1; .c [.op 0xb; .h 0x3;];]",
          "[0x1, [0xb, 0x3]]",
        ],
        [
          "<[.n <1@Bit>; .x {42};]> | [.n 0b1; .x 0b1;]",
          "$!.invalid-bit-capture .x",
        ],
        // A later field reads a capture made inside an earlier one, as a
        // parse lets it.
        [
          "<[.o <[.n <4@Bit>;]>; .s {<n@Byte>};]> | [.o [.n 0x1;]; .s 0x48;]",
          "[[0x1], 0x48]",
        ],
      ], NEST);
    });

    it("so each of these layouts rebuilds the blob it parses", () => {
      const layouts: readonly (readonly [layout: string, blob: string])[] = [
        ["X", "0xa3"],
        ["H", "0x1a3"],
        ["P", "0x1ab"],
        ["P", "0x1"],
        ["R", "0x1a3a4"],
        ["C", "0xb31"],
        ["<X, Y>", "0xb3"],
        ["<H, C>", "0xa31"],
        ["<[.o <H>; .p <P>;]>", "0x1a31ab"],
        ["<[.o <[.i <H>;]>; .z <[@Bit]>;]>", "0x1a3ff"],
        ["<[.n <4@Bit>; .s {<[.v <n@Byte>; .x <X>;]>};]>", "0x148a3"],
        ["<[.a <4@Bit>; .c {<X, Y>};]>", "0x1b3"],
        ["<[.k <[<[.q <X>;]>]>;]>", "0xa3a4a5"],
      ];
      for (const [layout, blob] of layouts) {
        const parsed = last(`${NEST}[${layout} ${blob}]`);
        expect(parsed, `${layout} ${blob}`).not.toContain("$!");
        const rebuilt = `((${layout} | (${layout} ${blob})) | \\0\\) = ${blob}`;
        expect(last(NEST + rebuilt), `${layout} ${blob}`).toEqual("<>");
      }
    });

    it("and the refusal is the one the nested layout gives", () => {
      expectRows([
        ["H | [.h 0x1; .t [.op 0xa;];]", "$!.property-missing .w"],
        [
          "H | [.h 0x1; .t [.op 0xb; .w 0x3;];]",
          "$!.bit-literal-mismatch .op 0",
        ],
        ["H | [.h 0x1; .t [.op 0xa; .w 0b11;];]", "$!.insufficient-bits .w 0"],
        ["H | [.h 0x1; .t 5;]", "$!.bit-input-invalid 5"],
        ["P | [.a 0x1; .b [0xa, 0xc];]", "$!.bit-literal-mismatch .b.1 0"],
        ["R | [.h 0x1; .ts [0xa3, [.op 0xa;]];]", "$!.property-missing .w"],
        [
          "X | [.op 0xa; .w [0b00, 0b11];]",
          "$!.bit-input-invalid [0b00, 0b11]",
        ],
      ], NEST);
    });

    it("and a layout that names no fields still refuses a build alone (8.5)", () => {
      expectRows([
        [
          "<[<8@Bit>]> | [0x12, 0x34]",
          "$!.unsupported-bit-construct <[<8@Bit>]>",
        ],
        ["<8@Bit> | 0x12", "$!.unsupported-bit-construct <8@Bit>"],
      ], NEST);
    });
  });

  describe("a field takes what it asks for, and a choice asks each option alone (a32/09)", () => {
    const NAMES = XYB + ".R <[.h <0x1>; .ts <[X]>;]>; " +
      ".P <[.a <4@Bit>; .b <[<0xa, 0xb>]>;]>; ";

    it("so a repetition takes a part's elements and passes over a named member", () => {
      expectRows([
        // As Bits and `+` do: a named member is not an element.
        ["R | [.h 0x1; .ts [.k 0xff; 0xa3];]", "[0x1, [[0xa, 0b0011]]]"],
        ["R | [.h 0x1; .ts [.op 0xa; .w 0x3;];]", "[0x1, []]"],
        ["P | [.a 0x1; .b [.x 0xa;];]", "[0x1, []]"],
        // One parsed element is an object, and a list of it is a list.
        [".p (R 0x1a3); R | [.h 0x1; .ts p.ts.0;]", "[0x1, []]"],
        [
          ".p (R 0x1a3); R | [.h 0x1; .ts [p.ts.0];]",
          "[0x1, [[0xa, 0b0011]]]",
        ],
        // A sequence passes over what it does not name, as it did.
        ["X | [.op 0xa; .w 0x3; .k 0xff; 0xee]", "[0xa, 0x3]"],
      ], NAMES);
    });

    it("and an option that names no fields takes only a blob", () => {
      const choice = "<[.s <0xf>; .t <<[<0xb>]>, X>;]>";
      expectRows([
        [`${choice} 0xfbb`, "[.s 0xf; .t [0xb, 0xb];]"],
        [
          `${choice} | (${choice} 0xfbb)`,
          "$!.unsupported-bit-construct <[<0xb>]>",
        ],
        [`${choice} | [.s 0xf; .t 0xbb;]`, "[0xf, [0xb, 0xb]]"],
        [`${choice} | (${choice} 0xfa3)`, "[0xf, [0xa, 0b0011]]"],
      ], NAMES);
    });
  });

  describe("a choice builds by an option that names every field it is given (a32/12)", () => {
    const OPTIONS = ".A <[.a <4@Bit>;]>; .B <[.a <4@Bit>; .b <4@Bit>;]>; " +
      ".C <[.c <12@Bit>;]>; .W <[.a <8@Bit>;]>; ";
    const NESTED = OPTIONS + ".X <[.h <4@Bit>; .t <A>;]>; " +
      ".Y <[.h <4@Bit>; .t <B>;]>; .P <[.a <3@Bit>;]>; " +
      ".R <[.a <3@Bit>; .b <1@Bit>;]>; .V <[.a <8@Bit>; .b <4@Bit>;]>; " +
      ".Q <[.a <4@Bit>; .b <4@Bit>; .c <4@Bit>;]>; ";

    it("so it rebuilds what a later, wider option parsed", () => {
      expectRows([
        ["<A, B> 0x12", "[.a 0b0001; .b 0b0010;]"],
        // `A` has every field of that object too, and would pass over `.b`.
        ["<A, B> | (<A, B> 0x12)", "[0b0001, 0b0010]"],
        ["(<A, B> | (<A, B> 0x12)) | \\0\\", "0b00010010"],
        ["<B, A> | (<B, A> 0x12)", "[0b0001, 0b0010]"],
        ["<A, B> | (<A, B> 0x1)", "[0b0001]"],
        // An object written by hand is built the same way.
        ["<A, B> | [.a 0x1; .b 0x2;]", "[0x1, 0x2]"],
      ], OPTIONS);
    });

    it("through a choice that is an option, a field, or a repetition's element", () => {
      expectRows([
        ["<C, <A, B>> | (<C, <A, B>> 0x12)", "[0b0001, 0b0010]"],
        [".AB <A, B>; <AB, C> | (<AB, C> 0x12)", "[0b0001, 0b0010]"],
        [
          ".S <[.h <4@Bit>; .t <A, B>;]>; S | [.h 0xf; .t [.a 0x1; .b 0x2;];]",
          "[0xf, [0x1, 0x2]]",
        ],
        [
          ".R <[.h <4@Bit>; .ts <[<A, B>]>;]>; " +
          "R | [.h 0xf; .ts [[.a 0x1; .b 0x2;]];]",
          "[0xf, [[0x1, 0x2]]]",
        ],
      ], OPTIONS);
    });

    it("at every depth, so a field lost inside a field counts too (a32/13)", () => {
      expectRows([
        // Both options name `.h` and `.t`, and `X` passes over `.b` in `.t`.
        ["<X, Y> 0x123", "[.h 0b0001; .t [.a 0b0010; .b 0b0011;];]"],
        ["<X, Y> | (<X, Y> 0x123)", "[0b0001, [0b0010, 0b0011]]"],
        ["(<X, Y> | (<X, Y> 0x123)) | \\0\\", "0b000100100011"],
        ["<X, Y> | [.h 0x1; .t [.a 0x2; .b 0x3;];]", "[0x1, [0x2, 0x3]]"],
        // The elements of a repetition do the same.
        [
          "<<[.t <[P]>;]>, <[.t <[R]>;]>> | " +
          "(<<[.t <[P]>;]>, <[.t <[R]>;]>> 0x12)",
          "[[[0b000, 0b1], [0b001, 0b0]]]",
        ],
        // A list that names a member passes over it, and the later one builds.
        [
          "<<[.t <[P]>;]>, <[.t <[.n <4@Bit>;]>;]>> | [.t [.n 0x5;];]",
          "[[0x5]]",
        ],
        // No option builds the whole object, so the order written decides.
        ["<X, Y> | [.h 0x1; .t [.a 0x2; .z 0x3;];]", "[0x1, [0x2]]"],
        ["<A, X, Y> | [.a 0x1; .h 0x2; .t [.a 0x3; .z 0x4;];]", "[0x1]"],
      ], NESTED);
    });

    it("and not by a nested choice whose wider option does not build (a32/13)", () => {
      expectRows([
        // `Q` names both fields and lacks `.c`; `V` refuses the width of `.a`.
        ["<<A, Q>, B> 0x12", "[.a 0b0001; .b 0b0010;]"],
        ["<<A, Q>, B> | (<<A, Q>, B> 0x12)", "[0b0001, 0b0010]"],
        ["<A, Q, B> | (<A, Q, B> 0x12)", "[0b0001, 0b0010]"],
        ["<<A, V>, B> | (<<A, V>, B> 0x12)", "[0b0001, 0b0010]"],
      ], NESTED);
    });

    it("and otherwise by its first option that has every field, as it did", () => {
      expectRows([
        // No option names `.zz`, so none is asked ahead of another.
        ["<A, B> | [.a 0x1; .b 0x2; .zz 0x3;]", "[0x1]"],
        // `B` refuses the width, and `A` builds.
        ["<A, B> | [.a 0x1; .b 0x123;]", "[0x1]"],
        // Two options that name the same field: the first that takes it.
        ["<A, W> | (<A, W> 0x12)", "[0b00010010]"],
        // A choice of one option is that option, which passes over `.b`.
        ["<A> | [.a 0x1; .b 0x2;]", "[0x1]"],
        ["A | [.a 0x1; .b 0x2;]", "[0x1]"],
        // An option that names no fields refuses to build an object.
        ["<<4@Bit>, B> | [.a 0x1; .b 0x2;]", "[0x1, 0x2]"],
        ["<<4@Bit>, B> | [0x1]", "$!.unsupported-bit-construct <4@Bit>"],
      ], OPTIONS);
    });

    it("with the reason it gave, by the options as they are written", () => {
      expectRows([
        ["<A, B> | [.b 0x2;]", "$!.property-missing .a"],
        ["<A, B> | []", "$!.property-missing .a"],
        // Both refuse the width, and the first one written gives the reason.
        ["<A, Q> | [.a 0x123; .b 0x2;]", "$!.unconsumed-bits .a 8"],
        ["<Q, A> | [.a 0x123; .b 0x2;]", "$!.unconsumed-bits .a 4"],
      ], OPTIONS + ".Q <[.a <8@Bit>; .b <4@Bit>;]>; ");
    });
  });
});
