import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import {
  Frame,
  FrameBits,
  FrameCount,
  FrameDecimal,
  FrameInt,
  FrameNumber,
  FrameRational,
  FrameString,
  FrameTypedNumber,
  FrameTypedZero,
  type TypedZeroLetter,
} from "../frames.ts";

describe("FrameTypedZero", () => {
  it("recognizes only the five scalar typed-zero letters and caches singletons", () => {
    const letters: TypedZeroLetter[] = ["n", "z", "f", "q", "r"];
    for (const letter of letters) {
      expect(FrameTypedZero.hasSigil(letter)).toBe(true);
      const first = FrameTypedZero.for(letter);
      const second = FrameTypedZero.for(letter);
      expect(first).toBe(second);
      expect(first.toString()).toEqual(`0${letter}`);
      expect(first.dataString()).toEqual(`0${letter}`);
    }
    for (
      const other of ["b", "c", "o", "x", "d", "v", "s", "N", "Q", "t", ""]
    ) {
      expect(FrameTypedZero.hasSigil(other)).toBe(false);
    }
  });

  it("compares equal only to the same sigil and shares one FrameType", () => {
    const n = FrameTypedZero.for("n");
    const z = FrameTypedZero.for("z");
    expect(n.equals(n)).toBe(Frame.all);
    expect(n.equals(z)).toBe(Frame.nil);
    expect(n.equals(new FrameCount(0n))).toBe(Frame.nil);
    expect(n.typeEquals(n)).toBe(Frame.all);
    expect(n.typeEquals(z)).toBe(Frame.nil);
    expect(n.identical(n)).toBe(Frame.all);
    expect(n.valueType()).toBe(z.valueType());
    expect(n.elements()).toEqual([n]);
    expect(n.sizeFor(Frame.kCOUNT).toString()).toEqual("1");
  });

  it("delegates numeric arguments to a34 casts with exact result types", () => {
    const n = FrameTypedZero.for("n");
    const z = FrameTypedZero.for("z");
    const f = FrameTypedZero.for("f");
    const q = FrameTypedZero.for("q");
    const r = FrameTypedZero.for("r");

    const z27 = z.apply(new FrameCount(27n), Frame.nil);
    expect(z27).toBeInstanceOf(FrameInt);
    expect(z27).not.toBeInstanceOf(FrameCount);
    expect(z27.toString()).toEqual("27");

    const fEighth = f.apply(new FrameRational(1n, 8n), Frame.nil);
    expect(fEighth).toBeInstanceOf(FrameDecimal);
    expect(fEighth.toString()).toEqual("0.125");

    const qEighth = q.apply(new FrameDecimal("0.125"), Frame.nil);
    expect(qEighth).toBeInstanceOf(FrameRational);
    expect(qEighth.toString()).toEqual("1/8");

    const qTwo = q.apply(new FrameCount(2n), Frame.nil);
    expect(qTwo).toBeInstanceOf(FrameRational);
    expect(qTwo.toString()).toEqual("2/1");

    const rThird = r.apply(new FrameRational(1n, 3n), Frame.nil);
    expect(rThird).toBeInstanceOf(FrameNumber);
    expect(rThird.toString()).toEqual("0.3333333333333333");

    const nTwo = n.apply(new FrameDecimal("2.0"), Frame.nil);
    expect(nTwo).toBeInstanceOf(FrameCount);
    expect(nTwo.toString()).toEqual("2");

    expect(n.apply(new FrameInt(-2n), Frame.nil).toString()).toEqual(
      "$!.cast-domain -2 (0).<>",
    );
    expect(n.apply(new FrameDecimal("2.5"), Frame.nil).toString()).toEqual(
      "$!.cast-domain 2.5 (0).<>",
    );
    expect(f.apply(new FrameRational(1n, 3n), Frame.nil).toString()).toEqual(
      "$!.cast-domain 1/3 (0.0).<>",
    );
  });

  it("decodes Bits through the shared reading and casts to the target rung", () => {
    const n = FrameTypedZero.for("n");
    const z = FrameTypedZero.for("z");
    const f = FrameTypedZero.for("f");
    const q = FrameTypedZero.for("q");
    const r = FrameTypedZero.for("r");

    expect(n.apply(FrameBits.fromLiteral("0xff"), Frame.nil)).toBeInstanceOf(
      FrameCount,
    );
    expect(
      n.apply(FrameBits.fromLiteral("0xff"), Frame.nil).toString(),
    ).toEqual("255");
    expect(
      n.apply(FrameBits.fromLiteral("0d27"), Frame.nil).toString(),
    ).toEqual("27");
    expect(
      n.apply(FrameBits.fromLiteral("0x27"), Frame.nil).toString(),
    ).toEqual("39");
    expect(
      n.apply(FrameBits.fromBytes([65]), Frame.nil).toString(),
    ).toEqual("65");
    expect(
      n.apply(FrameBits.fromLiteral("0sB"), Frame.nil).toString(),
    ).toEqual("1");

    const zBits = z.apply(FrameBits.fromLiteral("0b11"), Frame.nil);
    expect(zBits).toBeInstanceOf(FrameInt);
    expect(zBits).not.toBeInstanceOf(FrameCount);
    expect(zBits.toString()).toEqual("3");

    const fBits = f.apply(FrameBits.fromLiteral("0x10"), Frame.nil);
    expect(fBits).toBeInstanceOf(FrameDecimal);
    expect(fBits.toString()).toEqual("16.0");

    const qBits = q.apply(FrameBits.fromLiteral("0d27"), Frame.nil);
    expect(qBits).toBeInstanceOf(FrameRational);
    expect(qBits.toString()).toEqual("27/1");

    const rBits = r.apply(FrameBits.fromLiteral("0xff"), Frame.nil);
    expect(rBits).toBeInstanceOf(FrameNumber);
    expect(rBits.toString()).toEqual("255");
  });

  it("passes errors through and refuses nil and non-numeric values", () => {
    const n = FrameTypedZero.for("n");
    const err = Frame.error("$!.boom");
    expect(n.apply(err, Frame.nil)).toBe(err);
    expect(n.apply(Frame.nil, Frame.nil).toString()).toEqual(
      "$!.cast-domain () (0).<>",
    );
    expect(n.apply(new FrameString("27"), Frame.nil).toString()).toEqual(
      "$!.cast-domain “27” (0).<>",
    );
    expect(
      n.apply(new FrameTypedNumber(new FrameDecimal("9.8"), "m"), Frame.nil)
        .toString(),
    ).toEqual("$!.cast-domain 9.8.m (0).<>");
  });
});
