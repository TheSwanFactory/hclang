import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { type Frame, FrameCount, FrameInt } from "../frames.ts";
describe("FrameInt", () => {
  // The lexer builds an integer only from digits, so only a host can hand it
  // another spelling (#524).
  it("refuses a source or spelling that is not an integer", () => {
    for (const source of ["1.5", "", "-", "12a", "+-1"]) {
      expect(() => new FrameInt(source)).toThrow(
        `invalid integer source: ${source}`,
      );
    }
    expect(() => new FrameInt(5n, undefined, "five")).toThrow(
      "invalid integer source: five",
    );
  });
  it("refuses a negative range before its size (#524)", () => {
    expect(new FrameInt(-1n).range().toString())
      .toEqual("$!.repetition-count -1");
    expect(new FrameInt(-65_537n).range().toString())
      .toEqual("$!.repetition-count -65537");
    expect(new FrameInt(3n).range()).toEqual([0, 1, 2]);
  });
  it("prints its value, whatever it was written with (spec a32/01, 6.2)", () => {
    expect(new FrameInt("0123").spelling).toEqual("123");
    expect(new FrameInt("0123").copy().toString()).toEqual("123");
    expect(new FrameInt(5n, undefined, "+5").spelling).toEqual("5");
    expect(new FrameInt("-0").toString()).toEqual("0");
    expect(new FrameInt(-42n).spelling).toEqual("-42");
    expect(new FrameInt(-42n).copy().toString()).toEqual("-42");
    expect(new FrameCount(7n).multiply(new FrameCount(6n)).toString())
      .toEqual("42");
  });
  // Rendering a large integer costs more than multiplying it, so a product
  // built step by step is rendered once, when it is printed.
  it("renders a result's digits only when they are asked for", () => {
    const render = BigInt.prototype.toString;
    let rendered = 0;
    BigInt.prototype.toString = function (
      this: bigint,
      radix?: number,
    ): string {
      rendered += 1;
      return render.call(this, radix);
    };
    try {
      let product: Frame = new FrameCount(1n);
      for (let factor = 1n; factor <= 30n; factor++) {
        product = (product as FrameCount).multiply(new FrameCount(factor));
      }
      const negated =
        (new FrameCount(0n).subtract(product as FrameCount) as FrameInt)
          .multiply(new FrameInt(-1n));
      expect(rendered).toEqual(0);
      expect(negated.toString()).toEqual("265252859812191058636308480000000");
      expect(negated.toString()).toEqual("265252859812191058636308480000000");
      expect(rendered).toEqual(1);
    } finally {
      BigInt.prototype.toString = render;
    }
  });
});
