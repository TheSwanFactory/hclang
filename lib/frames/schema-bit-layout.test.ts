import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import { Frame, FrameArray, FrameBits, FrameCount } from "../frames.ts";
import { lastResult } from "../test-helpers.test.ts";
import {
  AlternativeBitLayout,
  type BitCapture,
  BitLayout,
  BitSequenceSchemaMatcher,
  type BitStep,
  type CaptureScope,
  ChoiceBitSchemaMatcher,
  ExactBitSchemaMatcher,
  isBitLayout,
  LiteralBitLayout,
  plainWidthOf,
  RemainderBitSchemaMatcher,
  RepetitionBitLayout,
} from "./schema-bit-layout.ts";
import {
  EnumerationSchemaMatcher,
  type SchemaMatcher,
} from "./schema-matcher.ts";

/** A blob of hex digits, such as `hex("a3")` for `0xa3`. */
const hex = (digits: string): FrameBits =>
  new FrameBits(BigInt(`0x${digits}`), digits.length * 4, 4);

/** A blob of binary digits, such as `bin("1010")` for `0b1010`. */
const bin = (digits: string): FrameBits =>
  new FrameBits(BigInt(`0b${digits}`), digits.length, 1);

/** An object binding each name to its value. */
const object = (fields: Record<string, Frame>): Frame => {
  const frame = new FrameArray([]);
  for (const [name, value] of Object.entries(fields)) frame.set(name, value);
  return frame;
};

/** What a layout answers at a cursor, as text; an error is its own text. */
const at = (
  layout: BitLayout,
  value: FrameBits,
  offset = 0,
  scope: CaptureScope = new Map(),
): string => {
  const step: BitStep = layout.matchAt(value, offset, scope, ".f");
  return step instanceof Frame
    ? step.toString()
    : `${step.evidence.toString()} to ${step.end}`;
};

/** What a layout answers for a whole blob, as text. */
const whole = (layout: BitLayout, value: Frame): string => {
  const result = layout.matchWhole(value);
  return (result.matched ? result.evidence : result.error).toString();
};

const text = (frame: Frame | undefined): string | undefined =>
  frame?.toString();

/** A layout that overrides nothing and consumes nothing. */
class EmptyLayout extends BitLayout {
  public readonly terminal = false;

  public format(): string {
    return "<empty>";
  }

  public matchAt(_value: FrameBits, offset: number): BitStep {
    return { evidence: Frame.nil, end: offset };
  }
}

/** `<[.op <literal>; .w <4@Bit>;]>`, one option of an instruction set. */
const option = (opcode: string, field = "w", bits = 4): BitLayout =>
  new BitSequenceSchemaMatcher([
    { name: "op", bits: null, layout: new LiteralBitLayout([hex(opcode)]) },
    { name: field, bits },
  ]);

const choice = (...options: BitLayout[]): ChoiceBitSchemaMatcher =>
  new ChoiceBitSchemaMatcher(new AlternativeBitLayout(options));

describe("BitLayout", () => {
  const layout = new EmptyLayout();

  it("answers as a layout with no width, fields or construction", () => {
    expect(layout.plainWidth()).toBeUndefined();
    expect(layout.nested()).toBe(layout);
    expect(layout.missingField(object({}))).toBeUndefined();
    expect(layout.contradicts(object({ op: hex("a") }))).toBe(false);
    expect(layout.contradictsField(object({ op: hex("a") }), "op"))
      .toBe(false);
    expect(layout.construct).toBeUndefined();
  });

  it("refuses to be built as a capture, naming the capture", () => {
    expect(text(layout.fieldRefusal(hex("a"), ".cs"))).toEqual(
      "$!.unsupported-bit-construct .cs",
    );
  });

  it("matches a whole blob only when it consumes every bit", () => {
    expect(whole(layout, hex("a"))).toEqual("$!.unconsumed-bits 4");
    expect(whole(layout, new FrameCount(5n))).toEqual(
      "$!.bit-input-invalid 5",
    );
    expect(whole(option("a"), hex("a3"))).toEqual("[.op 0xa; .w 0b0011;]");
  });
});

describe("ExactBitSchemaMatcher", () => {
  const nibble = new ExactBitSchemaMatcher(4);

  it("is a plain run of its width", () => {
    expect(nibble.plainWidth()).toBe(4);
    expect(nibble.terminal).toBe(false);
    expect(nibble.format()).toEqual("<4@Bit>");
  });

  it("slices its width at the cursor", () => {
    expect(at(nibble, hex("a3"))).toEqual("0b1010 to 4");
    expect(at(nibble, hex("a3"), 4)).toEqual("0b0011 to 8");
    expect(at(nibble, hex("a3"), 6)).toEqual("$!.insufficient-bits .f 6");
  });
});

describe("RemainderBitSchemaMatcher", () => {
  const rest = new RemainderBitSchemaMatcher();

  it("is the plain run of every remaining bit", () => {
    expect(rest.plainWidth()).toBeNull();
    expect(rest.terminal).toBe(true);
    expect(rest.format()).toEqual("<[@Bit]>");
  });

  it("takes the rest of the input and refuses an empty rest", () => {
    expect(at(rest, hex("a3"), 2)).toEqual("0b100011 to 8");
    expect(at(rest, hex("a3"), 8)).toEqual("$!.insufficient-bits .f 8");
  });
});

describe("LiteralBitLayout", () => {
  const opcode = new LiteralBitLayout([hex("a"), bin("11")]);

  it("consumes the literal it matches and answers it as declared", () => {
    expect(at(opcode, bin("10100011"))).toEqual("0xa to 4");
    expect(at(opcode, bin("110"))).toEqual("0b11 to 2");
    expect(at(opcode, hex("b3"))).toEqual("$!.bit-literal-mismatch .f 0");
    expect(opcode.format()).toEqual("<0xa, 0b11>");
  });

  it("admits a part with a literal's bits and width when built", () => {
    expect(opcode.fieldRefusal(bin("1010"), ".op")).toBeUndefined();
    expect(text(opcode.fieldRefusal(bin("01010"), ".op"))).toEqual(
      "$!.bit-literal-mismatch .op 0",
    );
    expect(text(opcode.fieldRefusal(new FrameCount(5n), ".op"))).toEqual(
      "$!.bit-input-invalid 5",
    );
  });

  it("is contradicted by an object that binds its field to another blob", () => {
    expect(opcode.contradictsField(object({ op: hex("b") }), "op")).toBe(true);
    expect(opcode.contradictsField(object({ op: hex("a") }), "op")).toBe(false);
    expect(opcode.contradictsField(object({ op: new FrameCount(5n) }), "op"))
      .toBe(false);
    expect(opcode.contradictsField(object({}), "op")).toBe(false);
  });
});

describe("AlternativeBitLayout", () => {
  const either = new AlternativeBitLayout([option("a"), option("b", "h")]);

  it("answers the first option that matches at the cursor", () => {
    expect(at(either, hex("b3"))).toEqual("[.op 0xb; .h 0b0011;] to 8");
    expect(either.format()).toEqual(
      "<<[.op <0xa>; .w <4@Bit>;]>, <[.op <0xb>; .h <4@Bit>;]>>",
    );
  });

  it("keeps the captures of the option that matched and no other", () => {
    // The first option captures an 8-bit w before its last field fails.
    const long = new BitSequenceSchemaMatcher([
      { name: "op", bits: null, layout: new LiteralBitLayout([hex("a")]) },
      { name: "w", bits: 8 },
      { name: "z", bits: null, layout: new LiteralBitLayout([hex("f")]) },
    ]);
    const scope: CaptureScope = new Map();
    const layout = new AlternativeBitLayout([long, option("a")]);
    expect(at(layout, hex("a4c"), 0, scope)).toEqual(
      "[.op 0xa; .w 0b0100;] to 8",
    );
    expect(text(scope.get("w"))).toEqual("0b0100");
    expect(scope.has("z")).toBe(false);
  });

  it("reports the first failure past an option's opening field", () => {
    expect(at(either, hex("a"))).toEqual("$!.insufficient-bits .w 4");
    expect(at(either, hex("c3"))).toEqual("$!.no-bit-alternative .f 0");
  });

  it("is terminal when an option is", () => {
    expect(either.terminal).toBe(false);
    expect(
      new AlternativeBitLayout([option("a"), new RemainderBitSchemaMatcher()])
        .terminal,
    ).toBe(true);
  });
});

describe("ChoiceBitSchemaMatcher", () => {
  const x = option("a");
  const y = option("b", "h");
  const wide = option("a", "w", 8);

  it("matches each option against the whole input", () => {
    // x matches a prefix of 0xa12 and leaves bits, so the wide option is tried.
    expect(whole(choice(x, wide), hex("a12"))).toEqual(
      "[.op 0xa; .w 0b00010010;]",
    );
    expect(whole(choice(choice(x, wide), y), hex("a12"))).toEqual(
      "[.op 0xa; .w 0b00010010;]",
    );
    expect(whole(choice(x, y), hex("c3"))).toEqual("$!.no-bit-alternative 0");
    expect(whole(choice(x, y), hex("a"))).toEqual("$!.insufficient-bits .w 4");
  });

  it("is its one option inside a layout, and itself with more", () => {
    expect(choice(x).nested()).toBe(x);
    const both = choice(x, y);
    expect(both.nested()).toBe(both);
    expect(at(both, hex("b3"))).toEqual("[.op 0xb; .h 0b0011;] to 8");
  });

  it("lacks a field only when every option does", () => {
    const both = choice(x, y);
    expect(both.missingField(object({ op: hex("a"), w: hex("1") })))
      .toBeUndefined();
    // .op 0xb contradicts x, so the field named is y's.
    expect(text(both.missingField(object({ op: hex("b") })))).toEqual(
      "$!.property-missing .h",
    );
    expect(text(both.missingField(object({ op: hex("c") })))).toEqual(
      "$!.property-missing .w",
    );
  });

  it("is contradicted only when each of its options is", () => {
    const both = choice(x, y);
    expect(both.contradicts(object({ op: hex("b") }))).toBe(false);
    expect(both.contradicts(object({ op: hex("c") }))).toBe(true);
  });

  it("builds the first option that has every field", () => {
    const both = choice(x, y);
    expect(text(both.construct(object({ op: hex("b"), h: hex("3") }))))
      .toEqual("[0xb, 0x3]");
    expect(text(both.construct(object({ op: hex("b") })))).toEqual(
      "$!.property-missing .h",
    );
    expect(
      text(
        choice(new ExactBitSchemaMatcher(8)).construct(
          object({ op: hex("a") }),
        ),
      ),
    ).toEqual("$!.unsupported-bit-construct <8@Bit>");
  });
});

describe("RepetitionBitLayout", () => {
  const bytes = new RepetitionBitLayout(new ExactBitSchemaMatcher(8));

  it("repeats its element to the end of the input", () => {
    expect(bytes.terminal).toBe(true);
    expect(bytes.format()).toEqual("<[<8@Bit>]>");
    expect(whole(bytes, hex("1234"))).toEqual("[0b00010010, 0b00110100]");
    expect(at(bytes, hex("123"))).toEqual("$!.insufficient-bits .f.1 8");
  });

  it("refuses an element that consumes nothing", () => {
    expect(at(new RepetitionBitLayout(new EmptyLayout()), hex("a"))).toEqual(
      "$!.empty-repetition .f 0",
    );
  });

  it("refuses to be built", () => {
    expect(text(bytes.construct(object({})))).toEqual(
      "$!.unsupported-bit-construct <[<8@Bit>]>",
    );
    expect(text(bytes.fieldRefusal(hex("12"), ".cs"))).toEqual(
      "$!.unsupported-bit-construct .cs",
    );
  });
});

describe("BitSequenceSchemaMatcher", () => {
  const captures: BitCapture[] = [
    { name: "op", bits: null, layout: new LiteralBitLayout([hex("a")]) },
    { name: "w", bits: 4 },
    { name: "rest", bits: null },
  ];
  const sequence = new BitSequenceSchemaMatcher(captures);

  it("captures its fields in order and records them in the scope", () => {
    const scope: CaptureScope = new Map();
    expect(at(sequence, hex("a3f"), 0, scope)).toEqual(
      "[.op 0xa; .w 0b0011; .rest 0b1111;] to 12",
    );
    expect([...scope.keys()]).toEqual(["op", "w", "rest"]);
    expect(whole(sequence, hex("a3"))).toEqual("$!.insufficient-bits .rest 8");
    expect(sequence.format()).toEqual(
      "<[.op <0xa>; .w <4@Bit>; .rest <[@Bit]>;]>",
    );
  });

  it("is terminal when its last capture is", () => {
    expect(sequence.terminal).toBe(true);
    expect(option("a").terminal).toBe(false);
    expect(
      new BitSequenceSchemaMatcher([
        {
          name: "cs",
          bits: null,
          layout: new RepetitionBitLayout(option("a")),
        },
      ]).terminal,
    ).toBe(true);
  });

  it("names the first capture an object does not bind", () => {
    expect(text(sequence.missingField(object({ rest: hex("f") })))).toEqual(
      "$!.property-missing .op",
    );
    expect(text(sequence.missingField(object({ op: hex("a") })))).toEqual(
      "$!.property-missing .w",
    );
    expect(
      sequence.missingField(
        object({ op: hex("a"), w: hex("3"), rest: hex("f") }),
      ),
    ).toBeUndefined();
  });

  it("is contradicted only through a literal field", () => {
    expect(sequence.contradicts(object({ op: hex("b") }))).toBe(true);
    expect(sequence.contradicts(object({ op: hex("a"), w: hex("33") })))
      .toBe(false);
    expect(sequence.contradicts(object({}))).toBe(false);
  });

  it("builds its capture values in layout order", () => {
    const built = (fields: Record<string, Frame>): string | undefined =>
      text(sequence.construct(object(fields)));
    expect(
      built({ rest: hex("ff"), w: hex("3"), op: hex("a"), extra: hex("0") }),
    )
      .toEqual("[0xa, 0x3, 0xff]");
    expect(built({ op: hex("a"), w: hex("3") })).toEqual(
      "$!.property-missing .rest",
    );
    expect(built({ op: hex("b"), w: hex("3"), rest: hex("f") })).toEqual(
      "$!.bit-literal-mismatch .op 0",
    );
    expect(built({ op: hex("a"), w: hex("33"), rest: hex("f") })).toEqual(
      "$!.bit-width 4",
    );
    expect(built({ op: hex("a"), w: new FrameCount(3n), rest: hex("f") }))
      .toEqual("$!.bit-input-invalid 3");
  });

  it("refuses to build a capture that is neither plain nor literal", () => {
    const nested = new BitSequenceSchemaMatcher([
      { name: "cs", bits: null, layout: new RepetitionBitLayout(option("a")) },
    ]);
    expect(text(nested.construct(object({ cs: hex("a3") })))).toEqual(
      "$!.unsupported-bit-construct .cs",
    );
  });
});

describe("a schema's bit layout", () => {
  const matcherOf = (source: string): SchemaMatcher => {
    const schema = lastResult(source).referent();
    if (!schema.isSchema()) throw new Error(`not a schema: ${source}`);
    return schema.compiledMatcher();
  };

  it("is recognized by matching at a cursor", () => {
    expect(isBitLayout(matcherOf("<8@Bit>"))).toBe(true);
    expect(isBitLayout(matcherOf("<[.a <4@Bit>; .b {<a@Bit>};]>"))).toBe(true);
    expect(isBitLayout(new EnumerationSchemaMatcher())).toBe(false);
  });

  it("has a plain width only as an exact width or the remainder", () => {
    expect(plainWidthOf(lastResult("<8@Bit>").referent())).toBe(8);
    expect(plainWidthOf(lastResult("<[@Bit]>").referent())).toBeNull();
    expect(plainWidthOf(lastResult("<[.a <4@Bit>;]>").referent()))
      .toBeUndefined();
    expect(plainWidthOf(lastResult("<1, 2>").referent())).toBeUndefined();
    expect(plainWidthOf(new FrameCount(8n))).toBeUndefined();
  });

  it("sizes a deferred capture from the captures before it", () => {
    const sized = matcherOf("<[.n <4@Bit>; .s {<n@Bit>};]>");
    if (!isBitLayout(sized)) throw new Error("expected a bit layout");
    expect(whole(sized, hex("2c"))).toEqual("$!.unconsumed-bits 2");
    expect(whole(sized, bin("001011"))).toEqual("[.n 0b0010; .s 0b11;]");
    expect(text(sized.construct?.(object({ n: hex("2"), s: bin("11") }))))
      .toEqual("[0x2, 0b11]");
    expect(text(sized.construct?.(object({ n: hex("2"), s: bin("111") }))))
      .toEqual("$!.bit-width 2");
  });
});
