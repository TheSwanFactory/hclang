import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import {
  Frame,
  FrameBlob,
  FrameCount,
  FrameInt,
  FrameSymbol,
  ScanDisposition,
  type ScanResult,
} from "../frames.ts";

/** Recognition is class-side, so no value is needed to exercise it. */
const scan = (char: string, source: string): ScanResult =>
  FrameBlob.SYNTAX.recognize(FrameSymbol.for(char), source, Frame.nil);

describe("FrameBlob", () => {
  const source = "0b10100101";
  const frame_blob = new FrameBlob(source);

  it("is exported", () => {
    expect(FrameBlob).toBeTruthy();
  });

  it("finds base from string", () => {
    const x = FrameBlob.find_base("0x00abc");
    expect(x).toEqual(16);
    const b = FrameBlob.find_base("0b01");
    expect(b).toEqual(2);
  });

  it("is created from a string", () => {
    expect(frame_blob).toBeInstanceOf(FrameBlob);
  });

  it("stringifies back to that string", () => {
    expect(frame_blob.toString()).toEqual(source);
  });

  it("defaults to hexadecimal", () => {
    const empty_blob = new FrameBlob("");
    expect(empty_blob.toString()).toEqual("0x0");
    expect(scan("F", "x0").disposition).toEqual(ScanDisposition.Consume);
  });

  it("refuses the base-32 and base-64 sigils, which build no blob", () => {
    for (const char of ["t", "s"]) {
      expect(scan(char, "")).toEqual({
        disposition: ScanDisposition.Error,
        message: `blob base not implemented: 0${char}`,
      });
    }
  });

  it("refuses a base sigil with no digit after it", () => {
    for (const sigil of ["b", "o", "x"]) {
      expect(scan(" ", sigil)).toEqual({
        disposition: ScanDisposition.Error,
        message: `blob literal needs a digit: 0${sigil}`,
      });
      expect(FrameBlob.SYNTAX.finish(sigil)).toEqual({
        disposition: ScanDisposition.Error,
        message: `blob literal needs a digit: 0${sigil}`,
      });
    }
    expect(FrameBlob.SYNTAX.finish("x1").disposition).toEqual(
      ScanDisposition.CompleteRedispatch,
    );
    expect(FrameBlob.SYNTAX.finish("12").disposition).toEqual(
      ScanDisposition.CompleteRedispatch,
    );
  });

  it("scans digits according to the selected base", () => {
    const cases = [
      ["b10", "1", "2"],
      ["o7", "7", "8"],
      ["xF", "a", "G"],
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

  it("remembers leading zeros", () => {
    const fourZeros = "0b00001";
    const padded = new FrameBlob(fourZeros);
    expect(padded.toString()).toEqual(fourZeros);
  });

  it("reports and slices its exact bit width without mutation", () => {
    const blob = new FrameBlob("0b00101");
    expect(blob.bitLength()).toEqual(5);
    expect(blob.sliceBits(0, 3).toString()).toEqual("0b001");
    expect(blob.sliceBits(3, 2).toString()).toEqual("0b01");
    expect(blob.toString()).toEqual("0b00101");
  });
  it("refuses a slice outside its bits, or of no bits (#524)", () => {
    const blob = new FrameBlob("0b00101");
    expect(() => blob.sliceBits(3, 3)).toThrow("Invalid bit slice: 3..6");
    expect(() => blob.sliceBits(-1, 2)).toThrow("Invalid bit slice: -1..1");
    expect(() => blob.sliceBits(0, 0)).toThrow("Invalid bit slice: 0..0");
    expect(() => blob.sliceBits(0.5, 1)).toThrow("Invalid bit slice: 0.5..1.5");
    expect(blob.toString()).toEqual("0b00101");
  });

  it("enumerates Count bits without changing structural access or the blob", () => {
    const blob = new FrameBlob("0x05");
    expect(blob.elements().map((bit) => bit.toString())).toEqual([
      "0",
      "0",
      "0",
      "0",
      "0",
      "1",
      "0",
      "1",
    ]);
    expect(
      blob.elements().every((bit) => bit instanceof FrameCount),
    ).toBe(true);
    expect(blob.asArray()).toEqual([blob]);
    expect(blob.unsignedValue()).toEqual(5n);
    expect(blob.toString()).toEqual("0x05");
  });

  it("handles all zeros correctly", () => {
    const fourZeros = "0b0000";
    const padded = new FrameBlob(fourZeros);
    expect(padded.toString()).toEqual(fourZeros);
  });

  it("appends computed integer bits without writing its input", () => {
    const blob = new FrameBlob("0b001");
    expect(blob.call(new FrameCount(0n)).toString()).toEqual("0b0010");
    expect(blob.call(new FrameInt(1n)).toString()).toEqual("0b0011");
    expect(blob.toString()).toEqual("0b001");
    expect(blob.call(new FrameCount(2n)).toString()).toEqual("2");
  });

  it("appends blobs on a common base", () => {
    const fifteen = "0xf";
    const left = new FrameBlob(fifteen);
    const result = left.call(frame_blob);
    expect(result.toString()).toEqual("0xfa5");
  });

  it("append tracks length properly", () => {
    const fifteen = "0xf";
    const one_l2 = "0b01";
    const right = new FrameBlob(fifteen);
    const left = new FrameBlob(one_l2);

    right.call(frame_blob);
    left.call(right);
    expect(left.toString()).toEqual("0b01111110100101");
  });
});
