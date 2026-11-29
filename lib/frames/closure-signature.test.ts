import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import * as frame from "../frames.ts";
import { ClosureSignature } from "./closure-signature.ts";
import { lastResult as value } from "../test-helpers.test.ts";

const name = (key: string): frame.FrameSymbol => frame.FrameSymbol.address(key);
const count = (n: bigint): frame.Frame => new frame.FrameCount(n);

/** The signature of a source expression, which must declare one. */
const signatureOf = (source: string): ClosureSignature => {
  const signature = ClosureSignature.from(value(source));
  if (!signature) throw new Error(`${source} declares no name`);
  return signature;
};

describe("ClosureSignature", () => {
  describe("from", () => {
    it("reads names from a group, an array or a single name", () => {
      const names = [name("a"), name("b")];
      expect(ClosureSignature.from(new frame.FrameGroup(names))).toBeDefined();
      expect(ClosureSignature.from(new frame.FrameArray(names))).toBeDefined();
      expect(ClosureSignature.from(name("a"))).toBeDefined();
    });

    it("reads a lone declaration as one name with a default", () => {
      const prepared = signatureOf("(.n 1)").prepare(frame.Frame.nil);
      expect(prepared.getOwn("n").toString()).toBe("1");
    });

    it("is no signature when nothing declares a name", () => {
      expect(ClosureSignature.from(count(5n))).toBeUndefined();
      expect(ClosureSignature.from(frame.Frame.nil)).toBeUndefined();
      expect(ClosureSignature.from(new frame.FrameArray([]))).toBeUndefined();
      expect(ClosureSignature.from(new frame.FrameGroup([count(1n)])))
        .toBeUndefined();
    });
  });

  describe("prepare, with one name", () => {
    const one = ClosureSignature.from(name("n"))!;

    it("binds the whole argument, as it was passed", () => {
      const five = count(5n);
      expect(one.prepare(five).getOwn("n")).toBe(five);
      const list = value("[5, 6]");
      expect(one.prepare(list).getOwn("n")).toBe(list);
    });

    it("leaves the caller's argument as it was", () => {
      const list = value("[5, 6]");
      one.prepare(list);
      expect(list.getOwn("n").is.missing).toBe(true);
    });

    it("prefers the name when the argument gives it", () => {
      expect(one.prepare(value("[.n 5]")).getOwn("n").toString()).toBe("5");
    });

    it("takes nothing from nil or from a lone declaration", () => {
      expect(one.prepare(frame.Frame.nil).toString()).toBe(
        "$!invalid-argument-list ($!missing-required-argument .n;)",
      );
      expect(one.prepare(value("(.m 5)")).toString()).toBe(
        "$!invalid-argument-list (.m 5, $!missing-required-argument .n;)",
      );
    });
  });

  describe("prepare, with several names", () => {
    const two = signatureOf("(.s, .ways)");
    const defaulted = signatureOf("(.a, .b 2, .c)");
    const read = (prepared: frame.Frame, ...keys: string[]): string =>
      keys.map((key) => prepared.getOwn(key).toString()).join(" ");

    it("fills the names from the elements, in written order", () => {
      expect(read(two.prepare(value("[10, 3]")), "s", "ways")).toBe("10 3");
      expect(read(two.prepare(value("(10, 3)")), "s", "ways")).toBe("10 3");
    });

    it("fills only the names the argument did not give", () => {
      const prepared = two.prepare(value("(.ways 3, 10)"));
      expect(read(prepared, "s", "ways")).toBe("10 3");
    });

    it("fills a default in its written place, or leaves it standing", () => {
      expect(read(defaulted.prepare(value("[1, 9, 3]")), "a", "b", "c"))
        .toBe("1 9 3");
      expect(read(defaulted.prepare(value("(.c 3, 1)")), "a", "b", "c"))
        .toBe("1 2 3");
    });

    it("reports the names no position reached", () => {
      expect(two.prepare(value("[10]")).toString()).toBe(
        "$!invalid-argument-list ($!missing-required-argument .ways;)",
      );
    });

    it("refuses positions beyond the names", () => {
      expect(two.prepare(value("[10, 3, 99]")).toString()).toBe(
        "$!invalid-argument-list ($!unexpected-argument 99;)",
      );
      expect(two.prepare(value("(.s 1, .ways 2, 7)")).toString()).toBe(
        "$!invalid-argument-list (.s 1, .ways 2, $!unexpected-argument 7;)",
      );
    });

    it("takes no position from a value that is not a list", () => {
      const refusal = "$!invalid-argument-list " +
        "($!missing-required-argument .s;, $!missing-required-argument .ways;)";
      expect(two.prepare(count(10n)).toString()).toBe(refusal);
      expect(two.prepare(frame.Frame.nil).toString()).toBe(refusal);
    });

    it("counts a nil element as a position", () => {
      const prepared = two.prepare(value("[(), 3]"));
      expect(prepared.getOwn("s")).toBe(frame.Frame.nil);
      expect(prepared.getOwn("ways").toString()).toBe("3");
    });
  });
});
