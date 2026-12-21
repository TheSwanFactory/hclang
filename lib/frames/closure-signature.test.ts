import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import * as frame from "../frames.ts";
import { answeredBeyond, ClosureSignature } from "./closure-signature.ts";
import { FrameHandle } from "./frame-handle.ts";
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
      // With no closure to look through, the default is read from the frame
      // that holds it, and bound in the call's own frame (spec a25/16).
      const local = signatureOf("(.n 1)").supply(frame.Frame.nil);
      expect(local.getOwn("n").toString()).toBe("1");
    });

    it("reads a signature held under a name through its handle", () => {
      const held = new FrameHandle(value("[.a <0.<>>, .b 2]"), false);
      const signature = ClosureSignature.from(held);
      expect(signature).toBeDefined();
      expect(signature!.supply(value("[7]")).getOwn("a").toString()).toBe("7");
      expect(signature!.supply(value("[7]")).getOwn("b").toString()).toBe("2");
      expect(signature!.supply(value("[“x”]")).toString()).toBe(
        "$!invalid-argument-list ($!.type-error .a <(0).<>> “x”;)",
      );
      expect(
        ClosureSignature.duplicateName(
          new FrameHandle(value("[.a, .a]"), false),
        ),
      ).toBe("a");
    });

    it("is no signature when nothing declares a name", () => {
      expect(ClosureSignature.from(count(5n))).toBeUndefined();
      expect(ClosureSignature.from(frame.Frame.nil)).toBeUndefined();
      expect(ClosureSignature.from(new frame.FrameArray([]))).toBeUndefined();
      expect(ClosureSignature.from(new frame.FrameGroup([count(1n)])))
        .toBeUndefined();
    });
  });

  describe("supply, with one name", () => {
    const one = ClosureSignature.from(name("n"))!;

    it("binds the whole argument, as it was passed", () => {
      const five = count(5n);
      expect(one.supply(five).getOwn("n")).toBe(five);
      const list = value("[5, 6]");
      expect(one.supply(list).getOwn("n")).toBe(list);
    });

    it("declares the name apart from the argument, which it leaves alone", () => {
      const list = value("[5, 6]");
      const local = one.supply(list);
      expect(local).not.toBe(list);
      expect(list.getOwn("n").is.missing).toBe(true);
    });

    it("declares nothing when the argument gives the name", () => {
      const local = one.supply(value("[.n 5]"));
      expect(local.is.error).not.toBe(true);
      expect(local.getOwn("n").is.missing).toBe(true);
    });

    it("takes nothing from nil or from a lone declaration", () => {
      expect(one.supply(frame.Frame.nil).toString()).toBe(
        "$!invalid-argument-list ($!missing-required-argument .n;)",
      );
      expect(one.supply(value("(.m 5;)")).toString()).toBe(
        "$!invalid-argument-list (.m 5, $!missing-required-argument .n;)",
      );
    });
  });

  describe("supply, with several names", () => {
    const two = signatureOf("(.s, .ways)");
    const defaulted = signatureOf("(.a, .b 2, .c)");
    /** The declared names as text, with `-` for one left to the argument. */
    const read = (local: frame.Frame, ...keys: string[]): string =>
      keys.map((key) => local.getOwn(key))
        .map((found) => found.is.missing ? "-" : found.toString()).join(" ");

    it("fills the names from the elements, in written order", () => {
      expect(read(two.supply(value("[10, 3]")), "s", "ways")).toBe("10 3");
      expect(read(two.supply(value("(10, 3)")), "s", "ways")).toBe("10 3");
    });

    it("fills only the names the argument did not give", () => {
      const local = two.supply(value("(.ways 3; 10)"));
      expect(read(local, "s", "ways")).toBe("10 -");
    });

    it("fills positions only, leaving a default standing (a25/27e T2)", () => {
      expect(read(defaulted.supply(value("[1, 3]")), "a", "b", "c"))
        .toBe("1 2 3");
      expect(read(defaulted.supply(value("(.c 3; 1)")), "a", "b", "c"))
        .toBe("1 2 -");
      expect(defaulted.supply(value("[1, 9, 3]")).toString()).toBe(
        "$!invalid-argument-list ($!unexpected-argument 3;)",
      );
    });

    it("reports the names no position reached", () => {
      expect(two.supply(value("[10]")).toString()).toBe(
        "$!invalid-argument-list ($!missing-required-argument .ways;)",
      );
    });

    it("refuses positions beyond the names", () => {
      expect(two.supply(value("[10, 3, 99]")).toString()).toBe(
        "$!invalid-argument-list ($!unexpected-argument 99;)",
      );
      expect(two.supply(value("(.s 1, .ways 2, 7)")).toString()).toBe(
        "$!invalid-argument-list (.s 1, .ways 2, $!unexpected-argument 7;)",
      );
    });

    it("takes no position from a value that is not a list", () => {
      const refusal = "$!invalid-argument-list " +
        "($!missing-required-argument .s;, $!missing-required-argument .ways;)";
      expect(two.supply(count(10n)).toString()).toBe(refusal);
      expect(two.supply(frame.Frame.nil).toString()).toBe(refusal);
    });

    it("counts a nil element as a position", () => {
      const local = two.supply(value("[(), 3]"));
      expect(local.getOwn("s")).toBe(frame.Frame.nil);
      expect(local.getOwn("ways").toString()).toBe("3");
    });
  });

  describe("supply, with declared schemas", () => {
    const counted = signatureOf("(.a <0.<>>, .b)");
    const defaulted = signatureOf("(.n <0.<>> 2)");

    it("admits values that match the declared schema", () => {
      const local = counted.supply(value("[7, “x”]"));
      expect(local.is.error).not.toBe(true);
      expect(local.getOwn("a").toString()).toBe("7");
    });

    it("refuses a positional value that does not match", () => {
      expect(counted.supply(value("[“x”, 1]")).toString()).toBe(
        "$!invalid-argument-list ($!.type-error .a <(0).<>> “x”;)",
      );
    });

    it("refuses a value given by name that does not match", () => {
      expect(counted.supply(value("(.a “x”, .b 1)")).toString()).toBe(
        "$!invalid-argument-list " +
          "(.a “x”, .b 1, $!.type-error .a <(0).<>> “x”;)",
      );
    });

    it("checks the one name of a one-name signature", () => {
      expect(defaulted.supply(value("(.n 5)")).is.error).not.toBe(true);
      expect(defaulted.supply(count(5n)).toString()).toBe(
        "$!invalid-argument-list ($!unexpected-argument 5;)",
      );
      expect(defaulted.supply(value("(.n “x”)")).toString()).toBe(
        "$!invalid-argument-list (.n “x”, $!.type-error .n <(0).<>> “x”;)",
      );
    });

    it("admits a default, which its declaration already checked", () => {
      expect(defaulted.supply(frame.Frame.nil).getOwn("n").toString())
        .toBe("2");
    });

    it("reports a missing name as missing, not mismatched", () => {
      expect(counted.supply(value("[]")).toString()).toBe(
        "$!invalid-argument-list ($!missing-required-argument .a;, " +
          "$!missing-required-argument .b;)",
      );
    });
  });

  describe("supply, with a closure to look through", () => {
    it("binds the default lookup finds, over the one the signature holds", () => {
      const local = signatureOf("(.n 1)").supply(
        frame.Frame.nil,
        (key) => key === "n" ? count(5n) : frame.Frame.missing,
      );
      expect(local.getOwn("n").toString()).toBe("5");
    });

    it("reads a nested group's default and schema (spec a25/16)", () => {
      const nested = signatureOf("[(.a 1), (.b <0.<>>)]");
      const local = nested.supply(value("(.b 2)"));
      expect(local.getOwn("a").toString()).toBe("1");
      // A name the argument gave is read from it, not declared here.
      expect(local.getOwn("b").is.missing).toBe(true);
      expect(nested.supply(value("(.b “x”)")).toString()).toBe(
        "$!invalid-argument-list (.b “x”, $!.type-error .b <(0).<>> “x”;)",
      );
      expect(ClosureSignature.render(value("[(.a 1), .c]"))).toBe(
        "[(.a 1; 1), .c]",
      );
    });
  });

  describe("answeredBeyond", () => {
    it("answers the elements beyond one for each member", () => {
      expect(answeredBeyond(value("(.a 1, .b 2)"))).toEqual([]);
      expect(answeredBeyond(value("(.a 1, .b 2, 7)")).map(String))
        .toEqual(["7"]);
      expect(answeredBeyond(count(7n))).toEqual([]);
    });
  });

  describe("render", () => {
    const render = (source: string): string | undefined =>
      ClosureSignature.render(value(source));

    it("prints members with their schemas, then elements as written", () => {
      expect(render("(.b, .c 0)")).toBe("(.c 0; .b, 0)");
      expect(render("[.a <0.<>> 2, .b]")).toBe("[.a <(0).<>> 2; 2, .b]");
      expect(render("(.n 1)")).toBe("(.n 1; 1)");
      expect(render("(.a <0.<>>)")).toBe("(.a <(0).<>>)");
      expect(render("(.c 0; .b, .c)")).toBe("(.c 0; .b, .c)");
    });

    it("leaves anything but a list of its own to the ordinary printer", () => {
      // A single name prints as itself.
      expect(ClosureSignature.render(name("a"))).toBeUndefined();
      // An element that declares no name prints as it is.
      expect(render("[.t 1; 5]")).toBe("[.t 1; 5]");
      // A parent of its own.
      const parented = value("[.a 1]");
      parented.setParent(value("[.t 1]"));
      expect(ClosureSignature.render(parented)).toBeUndefined();
      // A schema with no member and no name to print it at.
      const stray = value("[.a 1]");
      stray.set("k.<>", value("<0.<>>"));
      expect(ClosureSignature.render(stray)).toBeUndefined();
    });
  });
});
