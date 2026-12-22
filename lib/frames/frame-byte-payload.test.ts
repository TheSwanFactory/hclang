import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import {
  FrameArray,
  FrameBytePayload,
  FrameDecimal,
  FrameInt,
  FrameNumber,
  FrameString,
  FrameSymbol,
  ScanDisposition,
} from "../frames.ts";

describe("FrameBytePayload", () => {
  it("completes a payload of the length it was given", () => {
    const payload = new FrameBytePayload(2);
    expect(payload.scan(FrameSymbol.for("H")).disposition).toEqual(
      ScanDisposition.Consume,
    );
    const done = payload.scan(FrameSymbol.for("i"), "H");
    expect(done.disposition).toEqual(ScanDisposition.CompleteConsume);
    expect(done.frame?.toString()).toEqual("\\2\\Hi");
  });

  it("refuses a character above one byte rather than truncating it", () => {
    expect(new FrameBytePayload(1).scan(FrameSymbol.for("€"))).toEqual({
      disposition: ScanDisposition.Error,
      message: "byte payload character does not fit in a byte: €",
    });
    const last = new FrameBytePayload(1).scan(FrameSymbol.for("\u00ff"));
    expect(last.frame?.toString()).toEqual("\\1\\\u00ff");
  });

  it("resolves a symbolic exact integer length from the supplied context", () => {
    const context = new FrameArray([]);
    context.set("size", new FrameInt(3n));

    const result = FrameBytePayload.SYNTAX.recognize(
      FrameSymbol.for("\\"),
      "size",
      context,
    );

    expect(result.disposition).toEqual(ScanDisposition.Transition);
    expect(result.frame).toBeInstanceOf(FrameBytePayload);
    expect((result.frame as FrameBytePayload).count).toEqual(3);
  });

  it("resolves a symbolic zero length to an empty byte string", () => {
    const context = new FrameArray([]);
    context.set("size", new FrameInt(0n));

    const result = FrameBytePayload.SYNTAX.recognize(
      FrameSymbol.for("\\"),
      "size",
      context,
    );

    expect(result.disposition).toEqual(ScanDisposition.CompleteConsume);
    expect(result.frame?.toString()).toEqual("\\0\\");
  });

  it("rejects a missing symbolic length", () => {
    const result = FrameBytePayload.SYNTAX.recognize(
      FrameSymbol.for("\\"),
      "missing",
      new FrameArray([]),
    );

    expect(result).toEqual({
      disposition: ScanDisposition.Error,
      message: "byte length not found: missing",
    });
  });

  it("rejects a nonnumeric symbolic length", () => {
    const context = new FrameArray([]);
    context.set("size", new FrameString("three"));

    const result = FrameBytePayload.SYNTAX.recognize(
      FrameSymbol.for("\\"),
      "size",
      context,
    );

    expect(result).toEqual({
      disposition: ScanDisposition.Error,
      message: "invalid byte length value for size: “three”",
    });
  });

  const invalidLengths = [
    new FrameInt(-1n),
    new FrameDecimal("1.5"),
    new FrameNumber(Infinity),
    new FrameInt(9007199254740992n),
  ];
  for (const invalid of invalidLengths) {
    it(`rejects the invalid numeric length ${invalid}`, () => {
      const context = new FrameArray([]);
      context.set("size", invalid);

      const result = FrameBytePayload.SYNTAX.recognize(
        FrameSymbol.for("\\"),
        "size",
        context,
      );

      expect(result).toEqual({
        disposition: ScanDisposition.Error,
        message: `invalid byte length value for size: ${invalid}`,
      });
    });
  }

  it("rejects an unsafe literal length before number conversion", () => {
    const source = "9007199254740992";
    const result = FrameBytePayload.SYNTAX.recognize(
      FrameSymbol.for("\\"),
      source,
      new FrameArray([]),
    );

    expect(result).toEqual({
      disposition: ScanDisposition.Error,
      message: `invalid byte length: \\${source}\\`,
    });
  });

  it("rejects a length character that is neither a digit, a name nor the end (#524)", () => {
    for (const [char, source] of [["x", "1"], ["\\", ""], ["!", ""]]) {
      expect(
        FrameBytePayload.SYNTAX.recognize(
          FrameSymbol.for(char),
          source,
          new FrameArray([]),
        ),
      ).toEqual({
        disposition: ScanDisposition.Error,
        message: `invalid byte length: \\${source}${char}`,
      });
    }
  });
  it("reports an unterminated symbolic length", () => {
    expect(FrameBytePayload.SYNTAX.finish("size")).toEqual({
      disposition: ScanDisposition.Error,
      message: "unterminated byte length: \\size",
    });
  });
});
