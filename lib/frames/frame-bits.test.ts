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
  it("reserves every letter that spells no base or typed zero (#705, #746)", () => {
    for (
      const char of [
        "t",
        "p",
        "w",
        "B",
        "X",
        "V",
        "S",
        "D",
        "N",
        "Z",
        "F",
        "Q",
        "R",
        "é",
      ]
    ) {
      expect(scan(char, "")).toEqual({
        disposition: ScanDisposition.Error,
        message: `$!.lex-blob-base 0${char}`,
      });
    }
  });

  it("recognizes bare typed zeroes and refuses attached forms (#746)", () => {
    for (const sigil of ["n", "z", "f", "q", "r"]) {
      expect(scan(sigil, "").disposition).toEqual(ScanDisposition.Consume);
      for (const boundary of [" ", ".", "(", ")", ",", ";", "+", "-"]) {
        expect(scan(boundary, sigil).disposition).toEqual(
          ScanDisposition.CompleteRedispatch,
        );
      }
      expect(FrameBits.SYNTAX.finish(sigil).disposition).toEqual(
        ScanDisposition.CompleteRedispatch,
      );
      expect(FrameBits.SYNTAX.fromSource!(sigil).toString()).toEqual(
        `0${sigil}`,
      );
      for (const attached of ["0", "1", "a", "Z", "_", "é"]) {
        expect(scan(attached, sigil)).toEqual({
          disposition: ScanDisposition.Error,
          message: `$!.lex-typed-zero-form 0${sigil}${attached}`,
        });
      }
      expect(scan("$", sigil)).toEqual({
        disposition: ScanDisposition.Error,
        message: `$!.lex-dollar-form 0${sigil}$`,
      });
    }
  });

  it("reads a base sigil with no digit as the empty Bits of its grain", () => {
    for (const sigil of ["b", "c", "o", "x", "d", "v", "s"]) {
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
      ["d1", "9", "a"],
      ["s", "A", "+"],
      ["sQ", "-", "/"],
      ["sQ", "_", "="],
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

describe("FrameBits base 64", () => {
  it("ends at an operator, as every other base does (#717)", () => {
    for (const source of ["sQUI", "x5f"]) {
      for (const operator of ["=", "+", "/"]) {
        expect(scan(operator, source).disposition).toEqual(
          ScanDisposition.CompleteRedispatch,
        );
      }
    }
    for (const digit of ["-", "_"]) {
      expect(scan(digit, "sQUI").disposition).toEqual(ScanDisposition.Consume);
    }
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
    for (
      const lexeme of [
        "0d0027",
        "0d",
        "0sAAQUJD",
        "0sABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",
      ]
    ) expect(bits(lexeme).toString()).toEqual(lexeme);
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
      [bits("0d27"), ["0d2", "0d7"], "8"],
      [bits("0sa_"), ["0sa", "0s_"], "12"],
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
    expect(holds(bits("0d27"), bits("0x27"))).toBe(true);
    expect(holds(bits("0sQUJD"), bytes("ABC"))).toBe(true);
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
    // Two bases of one grain are two types.
    expect(holds(bits("0d27"), bits("0x27"))).toBe(false);
    expect(holds(bits("0d27").at(0), bits("0d2"))).toBe(true);
  });

  it("converts the Bits it takes in to its own type (#717)", () => {
    const cases: [FrameBits, FrameBits, string][] = [
      [bits("0b10"), bits("0b1"), "0b101"],
      [bits("0c"), bits("0b0011"), "0c03"],
      [bits("0c3"), bits("0b01"), "0c31"],
      [bits("0b"), bits("0c03"), "0b0011"],
      [bits("0b1"), bits("0x5"), "0b10101"],
      [bits("0c"), bits("0x1b"), "0c0123"],
      [bits("0x"), bits("0c03"), "0x3"],
      [bits("0o7"), bits("0o1"), "0o71"],
      [bits("0v8"), bits("0v5"), "0v85"],
      [bits("0x"), bytes("Hi"), "0x4869"],
      [bytes(""), bits("0x4142"), "\\2\\AB"],
      [bytes("H"), bytes("i"), "\\2\\Hi"],
      // Zeros on the left fill a piece, which keeps the value.
      [bits("0c"), bits("0b1"), "0c1"],
      [bits("0c"), bits("0b011"), "0c03"],
      [bits("0x"), bits("0b11011"), "0x1b"],
      [bits("0o7"), bits("0xf"), "0o717"],
      [bytes("H"), bits("0x5"), "\\2\\H\u0005"],
      // Nothing is taken in from Bits that have none.
      [bits("0x5"), bits("0b"), "0x5"],
      [bits("0x"), bits("0b"), "0x"],
    ];
    for (const [left, right, joined] of cases) {
      const before = shown([left, right]);
      expect(left.call(right).toString()).toEqual(joined);
      expect(shown([left, right])).toEqual(before);
    }
  });

  it("fills base 64 at the end, as any encoder does (#717)", () => {
    for (const text of ["", "A", "AB", "ABC", "Hi there", "\u0000\u00ff"]) {
      expect(bits("0s").call(bytes(text)).toString()).toEqual(
        `0s${btoa(text).replace(/=+$/, "")}`,
      );
    }
    expect(bits("0sQ").call(bits("0b011")).toString()).toEqual("0sQY");
  });

  it("drops the fill of base 64, so bytes come back (#717)", () => {
    for (const text of ["", "A", "AB", "ABC", "Hi there", "\u0000\u00ff"]) {
      const written = bits("0s").call(bytes(text));
      expect(bytes("").call(written).toString()).toEqual(
        bytes(text).toString(),
      );
    }
    const cases: [string, string, string][] = [
      ["0x", "0sQUJD", "0x414243"],
      ["0x", "0sQ", "0x4"],
      ["0x5", "0sQ", "0x54"],
      // What fills no piece is dropped, whatever it holds.
      ["0x", "0sB", "0x0"],
      // Four bits of fill are a whole piece of hexadecimal.
      ["0x", "0sQQ", "0x410"],
      ["0b", "0sQQ", "0b010000010000"],
      ["0sQ", "0sQ", "0sQQ"],
    ];
    for (const [left, right, answer] of cases) {
      expect(bits(left).call(bits(right)).toString()).toEqual(answer);
    }
  });

  it("keeps `0d` as a pure BCD receiver and shares `decodedNumber` (#727, #746)", () => {
    const cases: [string, string, string][] = [
      ["0d", "0x1b", "0d27"],
      ["0d", "0xf", "0d15"],
      ["0d", "0b0011", "0d3"],
      ["0d", "0sb", "0d27"],
      ["0d", "0x27", "0d39"],
      ["0d", "0d0027", "0d0027"],
      ["0d", "0b", "0d"],
      ["0d", "0d", "0d"],
      // One with digits is given more of them.
      ["0d2", "0d7", "0d27"],
      ["0d2", "0d07", "0d207"],
      ["0d1", "0xf", "0d115"],
      ["0d1", "0b", "0d1"],
      // Its own bits are what another base takes in.
      ["0x", "0d27", "0x27"],
      ["0b", "0d27", "0b00100111"],
    ];
    for (const [left, right, answer] of cases) {
      expect(bits(left).call(bits(right)).toString()).toEqual(answer);
    }
    expect(bits("0d").call(bits("0xf"))).toBeInstanceOf(FrameBits);
    expect(bits("0xf").decodedNumber()).toEqual(15n);
    expect(bits("0x27").decodedNumber()).toEqual(39n);
    expect(bits("0d0027").decodedNumber()).toEqual(27n);
    expect(bits("0d").decodedNumber()).toEqual(0n);
  });

  it("answers a bitwise operator on decimal digits in hexadecimal", () => {
    expect(bits("0d9").complement().toString()).toEqual("0x6");
    expect(
      bits("0d27").combine(bits("0d11"), (one, other) => one ^ other)
        .toString(),
    ).toEqual("0x36");
    expect(
      bits("0d9").combine(bits("0b1"), (one, other) => one ^ other).toString(),
    ).toEqual("0x6");
  });

  it("writes a whole number in the digits of its base (#663, #727)", () => {
    const cases: [string, bigint, string][] = [
      ["0b001", 0n, "0b0010"],
      ["0b001", 1n, "0b0011"],
      ["0b", 3n, "0b11"],
      ["0x5", 15n, "0x5f"],
      ["0x5", 27n, "0x51b"],
      ["0x", 27n, "0x1b"],
      ["0c", 27n, "0c123"],
      ["0v", 31n, "0vv"],
      ["0v", 32n, "0v10"],
      ["0s", 27n, "0sb"],
      ["0d", 15n, "0d15"],
      ["0d", 0n, "0d0"],
      ["0d1", 15n, "0d115"],
    ];
    for (const [left, number, answer] of cases) {
      expect(bits(left).call(new FrameCount(number)).toString()).toEqual(
        answer,
      );
    }
    expect(FrameBits.empty().call(new FrameCount(65n)).toString()).toEqual(
      "\\1\\A",
    );
    expect(bytes("a").call(new FrameInt(16706n)).toString()).toEqual(
      "\\3\\aAB",
    );
    // A negative has no digits.
    expect(bits("0x5").call(new FrameInt(-1n)).toString()).toEqual(
      "$!.bit-domain 0x5 -1",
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

  it("contrasts bits of any widths, in its own base (#733)", () => {
    const cases: [string, string, string][] = [
      ["0b101", "0b1", "0b100"],
      ["0x5", "0b0011", "0x6"],
      ["0x5", "0b10011", "0x16"],
      ["0b", "0c12", "0b0110"],
      ["0c", "0b", "0c"],
    ];
    for (const [left, right, expected] of cases) {
      expect(bits(left).contrast(bits(right)).toString()).toEqual(expected);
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
