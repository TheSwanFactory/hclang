import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import { Frame, FrameCount } from "../frames.ts";
import { lastResult } from "../test-helpers.test.ts";
import {
  compileBitChoice,
  compileBitSchemaMatcher,
  isBitChoice,
} from "./schema-bit-matcher.ts";
import { isBitLayout } from "./schema-bit-layout.ts";
import {
  EnumerationSchemaMatcher,
  type SchemaMatcher,
} from "./schema-matcher.ts";

const prelude = ".X <[.op <0xa>; .w <4@Bit>;]>; .Y <[.op <0xb>; .h <4@Bit>;]>;";

/** The value the last statement answers, after the prelude's declarations. */
const valueOf = (source: string): Frame =>
  lastResult(prelude, source).referent();

/** The matcher of the schema the last statement answers. */
const matcherOf = (source: string): SchemaMatcher => {
  const schema = valueOf(source);
  if (!schema.isSchema()) throw new Error(`not a schema: ${source}`);
  return schema.compiledMatcher();
};

describe("compileBitSchemaMatcher", () => {
  it("leaves a schema without bit syntax to the enumeration", () => {
    expect(compileBitSchemaMatcher([])).toBeUndefined();
    expect(compileBitSchemaMatcher([new FrameCount(1n)])).toBeUndefined();
    expect(matcherOf("<1, 2>")).toBeInstanceOf(EnumerationSchemaMatcher);
    expect(matcherOf("<0xa>")).toBeInstanceOf(EnumerationSchemaMatcher);
  });

  it("compiles each form of bit syntax to the layout it prints as", () => {
    for (
      const source of [
        "<8@Bit>",
        "<[@Bit]>",
        "<[<8@Bit>]>",
        "<[.head <3@Bit>; .tail <[@Bit]>;]>",
        "<[.op <0xa, 0xb>; .w { <op @Bit> };]>",
      ]
    ) {
      const matcher = matcherOf(source);
      expect(isBitLayout(matcher)).toBe(true);
      expect(matcher.format?.()).toEqual(source);
    }
  });

  it("answers the refusal of a width it cannot compile", () => {
    expect(valueOf("<0@Bit>").toString()).toEqual("$!.bit-width 0");
    expect(valueOf("<1.5@Bit>").toString()).toEqual("$!.bit-width 1.5");
  });
});

describe("a capture's layout", () => {
  // A layout that is no list of literals has nowhere to check an Invariant,
  // so one that declares an Invariant is not used as a field (spec a31/06).
  // The compiler can see that, so the layout is refused where it is written
  // (spec a32/01, 8.9) and its name is never bound.
  it("is refused where written when it declares an Invariant it cannot check", () => {
    const members = (declaration: string): string =>
      lastResult(
        `${declaration} .P <[.l <W_>; .r <4@Bit>;]>;`,
        "[0x11, 0xa1] & {_ ~ P}",
      ).toString();
    expect(members(".W_ <4@Bit>;")).toEqual("[<>, <>]");
    expect(
      valueOf(".W_ <4@Bit>; .W_.?- 0xa; .P <[.l <W_>; .r <4@Bit>;]>")
        .toString(),
    ).toEqual("$!.invalid-bit-capture .l");
    expect(members(".W_ <4@Bit>; .W_.?- 0xa;")).toEqual(
      "[$!.name-missing .P, $!.name-missing .P]",
    );
  });
});

describe("compileBitChoice", () => {
  it("is the choice of candidates that are all bit layouts", () => {
    const matcher = compileBitChoice([valueOf("X"), valueOf("Y")]);
    expect(matcher && isBitChoice(matcher)).toBe(true);
    expect(matcher?.format?.()).toEqual(
      "<<[.op <0xa>; .w <4@Bit>;]>, <[.op <0xb>; .h <4@Bit>;]>>",
    );
    expect(isBitChoice(matcherOf("<X, Y>"))).toBe(true);
  });

  it("leaves blobs, mixtures and no candidates to the enumeration", () => {
    expect(compileBitChoice([])).toBeUndefined();
    expect(compileBitChoice([valueOf("X"), valueOf("0xa")])).toBeUndefined();
    expect(compileBitChoice([valueOf("<0xa>"), valueOf("<0xb>")]))
      .toBeUndefined();
    expect(isBitChoice(matcherOf("<X, 5>"))).toBe(false);
  });

  it("leaves a candidate that declares an Invariant to the enumeration", () => {
    const guarded = ".G_ <[.op <0xa>; .w <4@Bit>;]>; .G_.?- 0xa1;";
    expect(isBitChoice(matcherOf(`${guarded} <G_, Y>`))).toBe(false);
    expect(isBitChoice(matcherOf(".G_ <[.op <0xa>; .w <4@Bit>;]>; <G_, Y>")))
      .toBe(true);
  });
});

describe("isBitChoice", () => {
  it("is true only of a top-level choice", () => {
    expect(isBitChoice(matcherOf("X"))).toBe(false);
    expect(isBitChoice(new EnumerationSchemaMatcher())).toBe(false);
  });
});
