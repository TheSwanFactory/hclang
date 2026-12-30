import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import {
  Frame,
  FrameArray,
  FrameBits,
  FrameCount,
  FrameInt,
  FrameSymbol,
  ScanDisposition,
  type ScanResult,
} from "../frames.ts";

/** Recognition is class-side, so no value is needed to exercise it. */
const scan = (char: string, source: string): ScanResult =>
  FrameBits.SYNTAX.recognize(FrameSymbol.for(char), source, Frame.nil);

const bits = (lexeme: string): FrameBits => FrameBits.fromLiteral(lexeme);
const bytes = (text: string): FrameBits =>
  FrameBits.fromBytes(Array.from(text, (char) => char.charCodeAt(0)));
const shown = (frames: Frame[]): string[] => frames.map((f) => f.toString());

describe("FrameBits syntax", () => {
  it("reserves every letter that spells no base (#705)", () => {
    for (const char of ["t", "s", "q", "w", "B", "X", "V", "é"]) {
      expect(scan(char, "")).toEqual({
        disposition: ScanDisposition.Error,
        message: `$!.lex-blob-base 0${char}`,
      });
    }
  });

  it("reads a base sigil with no digit as the empty Bits of its grain", () => {
    for (const sigil of ["b", "c", "o", "x", "v"]) {
      expect(scan(" ", sigil).disposition).toEqual(
        ScanDisposition.CompleteRedispatch,
      );
      expect(FrameBits.SYNTAX.finish(sigil).disposition).toEqual(
        ScanDisposition.CompleteRedispatch,
      );
      expect(FrameBits.fromLiteral(`0${sigil}`).toString()).toEqual(
        `0${sigil}`,
      );
    }
    expect(FrameBits.SYNTAX.finish("x1").disposition).toEqual(
      ScanDisposition.CompleteRedispatch,
    );
    expect(FrameBits.SYNTAX.finish("12").disposition).toEqual(
      ScanDisposition.CompleteRedispatch,
    );
  });

  it("scans digits according to the selected base", () => {
    const cases = [
      ["b10", "1", "2"],
      ["c13", "3", "4"],
      ["o7", "7", "8"],
      ["xF", "a", "G"],
      ["v8", "v", "w"],
      ["vv", "V", "W"],
      ["v", "0", "."],
    ];

    cases.forEach(([source, valid, invalid]) => {
      const accepted = scan(valid, source);
      const rejected = scan(invalid, source);

      expect(accepted.disposition).toEqual(ScanDisposition.Consume);
      expect(rejected.disposition).toEqual(
        ScanDisposition.CompleteRedispatch,
      );
    });
  });
});

describe("FrameBits", () => {
  it("prints every grain as it is written, leading zeros included", () => {
    for (
      const lexeme of [
        "0b00001",
        "0b0000",
        "0c0013",
        "0o017",
        "0x00abc",
        "0xDEAD",
        "0v00v",
        "0v0123456789ABCDEFGHIJKLMNOPQRSTUV",
      ]
    ) {
      expect(bits(lexeme).toString()).toEqual(lexeme.toLowerCase());
    }
    expect(bytes("Hi").toString()).toEqual("\\2\\Hi");
    expect(bytes("\u0000\u00ff").toString()).toEqual("\\2\\\u0000\u00ff");
    expect(bytes("").toString()).toEqual("\\0\\");
  });

  it("refuses a width its grain does not divide", () => {
    expect(() => new FrameBits(1n, 5, 4)).toThrow(
      "Invalid width for grain 4: 5",
    );
  });

  it("acts as an array of pieces of its own grain (a29/02 §2)", () => {
    const cases: [FrameBits, string[], string][] = [
      [bits("0b101"), ["0b1", "0b0", "0b1"], "3"],
      [bits("0c13"), ["0c1", "0c3"], "4"],
      [bits("0o17"), ["0o1", "0o7"], "6"],
      [bits("0x5f"), ["0x5", "0xf"], "8"],
      [bits("0v5v"), ["0v5", "0vv"], "10"],
      [bytes("Hi"), ["\\1\\H", "\\1\\i"], "16"],
      [bytes("\u0000\u00ff"), ["\\1\\\u0000", "\\1\\\u00ff"], "16"],
    ];
    for (const [value, pieces, width] of cases) {
      expect(shown(value.elements())).toEqual(pieces);
      expect(
        value.elements().every((piece) =>
          piece instanceof FrameBits && piece.grain === value.grain &&
          piece.bitLength() === value.grain
        ),
      ).toBe(true);
      expect(value.sizeFor("#").toString()).toEqual(`${pieces.length}`);
      expect(value.sizeFor("##").toString()).toEqual(width);
      expect(value.at(0).toString()).toEqual(pieces[0]);
      expect(value.at(-1).toString()).toEqual(pieces.at(-1));
      expect(value.at(pieces.length).is.missing).toBe(true);
    }
  });

  it("hands out itself when it is a single piece, and nothing when empty", () => {
    for (const piece of [bits("0b0"), bits("0x5"), bytes("H")]) {
      expect(piece.elements()).toEqual([piece]);
      expect(piece.elements()[0]).toBe(piece);
    }
    expect(bytes("").elements()).toEqual([]);
    expect(bytes("").sizeFor("#").toString()).toEqual("0");
  });

  it("compares bits and width with `=`, never the print", () => {
    const holds = (left: Frame, right: Frame) =>
      left.equals(right) === Frame.all;
    expect(holds(bits("0x5"), bits("0b0101"))).toBe(true);
    expect(holds(bits("0c13"), bits("0b0111"))).toBe(true);
    expect(holds(bits("0b01001000"), bytes("H"))).toBe(true);
    expect(holds(bits("0v85"), bits("0b0100000101"))).toBe(true);
    expect(holds(bits("0v1"), bits("0b1"))).toBe(false);
    expect(holds(bits("0b01"), bits("0b1"))).toBe(false);
    // Five bits used to print, and so to compare, as the eight of `0x0b`.
    const five = bits("0x5").call(bits("0b1"));
    expect(holds(five, bits("0x0b"))).toBe(false);
    expect(holds(five, bits("0b01011"))).toBe(true);
    expect(holds(bits("0b1"), new FrameCount(1n))).toBe(false);
  });

  it("requires the same grain for `==`", () => {
    const holds = (left: Frame, right: Frame) =>
      left.typeEquals(right) === Frame.all;
    expect(holds(bits("0x5"), bits("0x5"))).toBe(true);
    expect(holds(bits("0x5"), bits("0b0101"))).toBe(false);
    expect(holds(bits("0c13"), bits("0c13"))).toBe(true);
    expect(holds(bits("0c13"), bits("0x7"))).toBe(false);
    expect(holds(bits("0vv"), bits("0vV"))).toBe(true);
    expect(holds(bits("0vv"), bits("0b11111"))).toBe(false);
    expect(holds(bits("0x5f").at(0), bits("0x5"))).toBe(true);
  });

  it("joins at the greatest common divisor of the grains (a29/04)", () => {
    const cases: [FrameBits, FrameBits, string][] = [
      [bits("0b10"), bits("0b1"), "0b101"],
      [bits("0x5"), bits("0b1"), "0b01011"],
      [bits("0b1"), bits("0x5"), "0b10101"],
      [bytes("H"), bits("0x5"), "0x485"],
      [bits("0o7"), bits("0xf"), "0b1111111"],
      [bits("0o7"), bits("0o1"), "0o71"],
      [bits("0c1"), bits("0c3"), "0c13"],
      [bits("0c1"), bits("0xf"), "0c133"],
      [bytes("H"), bits("0c1"), "0c10201"],
      [bits("0c1"), bits("0o7"), "0b01111"],
      [bits("0c1"), bits("0b1"), "0b011"],
      [bits("0v8"), bits("0v5"), "0v85"],
      [bits("0v1"), bits("0b1"), "0b000011"],
      [bits("0v1"), bits("0c3"), "0b0000111"],
      [bits("0o7"), bits("0v1"), "0b11100001"],
      [bits("0v1"), bits("0xf"), "0b000011111"],
      [bits("0v1"), bytes("H"), "0b0000101001000"],
      [bytes("H"), bytes("i"), "\\2\\Hi"],
      [bytes(""), bytes("i"), "\\1\\i"],
    ];
    for (const [left, right, joined] of cases) {
      const before = shown([left, right]);
      expect(left.call(right).toString()).toEqual(joined);
      expect(shown([left, right])).toEqual(before);
    }
  });

  it("appends a whole number as one piece at its grain (#663)", () => {
    const value = bits("0b001");
    expect(value.call(new FrameCount(0n)).toString()).toEqual("0b0010");
    expect(value.call(new FrameInt(1n)).toString()).toEqual("0b0011");
    expect(bits("0x5").call(new FrameCount(1n)).toString()).toEqual("0x51");
    expect(bits("0x5").call(new FrameCount(15n)).toString()).toEqual("0x5f");
    expect(bits("0v").call(new FrameCount(31n)).toString()).toEqual("0vv");
    expect(bits("0v").call(new FrameCount(32n)).toString()).toEqual(
      "$!.bit-domain 0v 32",
    );
    expect(value.toString()).toEqual("0b001");
    // One that does not fit in a piece is refused, and so is a negative.
    expect(value.call(new FrameCount(2n)).toString()).toEqual(
      "$!.bit-domain 0b001 2",
    );
    expect(bits("0x5").call(new FrameInt(-1n)).toString()).toEqual(
      "$!.bit-domain 0x5 -1",
    );
    // The empty Bits have no grain, so a piece there is one bit.
    expect(FrameBits.empty().call(new FrameCount(1n)).toString()).toEqual(
      "0b1",
    );
  });

  it("repeats by its own rule, and orders against Bits alone", () => {
    expect(bits("0x5f").repetitionFor(2n).toString()).toEqual("0x5f5f");
    expect(bits("0x5f").repetitionFor(0n).toString()).toEqual("0x");
    expect(FrameBits.empty().repetitionFor(3n).toString()).toEqual("\\0\\");
    expect(bits("0b1").repetitionFor(1_000_001n).toString()).toEqual(
      "$!.size-budget 1000001",
    );
    expect(bits("0b01").orderAgainst(bits("0b10"))).toEqual(-1);
    expect(bits("0x1").orderAgainst(bits("0b0001"))).toEqual(0);
    expect(bits("0b10").orderAgainst(bits("0b1"))).toEqual(1);
    expect(bits("0b1").orderAgainst(new FrameCount(1n))).toBeUndefined();
    expect(new FrameCount(1n).orderAgainst(bits("0b1"))).toBeUndefined();
  });

  it("is collected whole by an array", () => {
    expect(new FrameArray([]).call(bits("0b10")).toString()).toEqual("[0b10]");
  });

  it("reads as bytes, padded at the end to a whole byte", () => {
    const cases: [FrameBits, number[]][] = [
      [bits("0x00ff"), [0x00, 0xff]],
      [bits("0xabc"), [0xab, 0xc0]],
      [bits("0b1"), [0x80]],
      [bytes("Hi"), [0x48, 0x69]],
      [bytes(""), []],
    ];
    for (const [value, expected] of cases) {
      expect([...value.bytes()]).toEqual(expected);
      expect(value.byteLength()).toEqual(expected.length);
    }
  });

  it("reports and slices its exact bit width without mutation", () => {
    const value = bits("0b00101");
    expect(value.bitLength()).toEqual(5);
    expect(value.unsignedValue()).toEqual(5n);
    expect(value.sliceBits(0, 3).toString()).toEqual("0b001");
    expect(value.sliceBits(3, 2).toString()).toEqual("0b01");
    expect(value.toString()).toEqual("0b00101");
  });

  it("refuses a slice outside its bits, or of no bits (#524)", () => {
    const value = bits("0b00101");
    expect(() => value.sliceBits(3, 3)).toThrow("Invalid bit slice: 3..6");
    expect(() => value.sliceBits(-1, 2)).toThrow("Invalid bit slice: -1..1");
    expect(() => value.sliceBits(0, 0)).toThrow("Invalid bit slice: 0..0");
    expect(() => value.sliceBits(0.5, 1)).toThrow(
      "Invalid bit slice: 0.5..1.5",
    );
  });
});
