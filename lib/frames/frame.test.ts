import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import {
  Frame,
  FrameArray,
  FrameDecimal,
  FrameInt,
  NilContext,
} from "../frames.ts";
import { FrameHandle } from "./frame-handle.ts";

describe("Frame", () => {
  const frame = new Frame({ nil: Frame.nil });

  it("is constructed from a dictionary", () => {
    expect(frame).toBeInstanceOf(Frame);
  });

  it("has a unique nil for a property", () => {
    const nil = Frame.nil;
    expect(nil).toBeInstanceOf(Frame);
    expect(Frame.nil).toEqual(nil);
  });

  it("returns argument when called with non-nil", () => {
    const frame2 = new Frame(NilContext, false);
    const result = frame.call(frame2);
    expect(result).toEqual(frame2);
  });

  it("returns self when called with nil", () => {
    const result = frame.call(Frame.nil);
    expect(result).toEqual(frame);
  });

  it("stringifies to context", () => {
    expect(Frame.nil.toString()).toEqual("()");
    expect(frame.toString()).toEqual("(.nil ();)");
  });

  it("is in-dependent of context (literal)", () => {
    expect(frame.in()).toEqual(frame);
  });

  describe("all", () => {
    it("is a Frame", () => {
      const all = Frame.all;
      expect(all).toBeInstanceOf(Frame);
    });

    it("has a unique all for all Frames", () => {
      const all = Frame.all;
      expect(all).toBeInstanceOf(Frame);
      expect(Frame.all).toEqual(all);
    });

    it("returns self when called with all, nil, or any frame", () => {
      expect(Frame.all.call(Frame.all)).toEqual(Frame.all);
      expect(Frame.all.call(Frame.nil)).toEqual(Frame.all);
      expect(Frame.all.call(frame)).toEqual(Frame.all);
    });

    it("stringifies to <>", () => {
      expect(Frame.all.toString()).toEqual("<>");
    });

    it("always evaluates to itself", () => {
      expect(Frame.all.in()).toEqual(Frame.all);
    });
  });

  describe("failed results", () => {
    it("classifies errors and immediate aggregate errors without recursing", () => {
      const error = Frame.error("$!.failure");
      const aggregate = new FrameArray([error]);
      const nested = new FrameArray([aggregate]);

      expect(error.isFailedResult()).toBe(true);
      expect(aggregate.isFailedResult()).toBe(true);
      expect(nested.isFailedResult()).toBe(false);
    });
    it("answers an error itself when it is called", () => {
      // HC never calls an error: expression reduction skips the terms after a
      // failed one. `Frame.error` is public, so this reads it through the API.
      const error = Frame.error("$!.failure");
      for (const argument of [new FrameInt("3"), Frame.all, Frame.nil]) {
        const result = error.call(argument);
        expect(result).toBe(error);
        expect(result.isError()).toBe(true);
      }
      expect(error.toString()).toEqual("$!.failure");
    });
    it("observes the missing sentinel as a missing name (#524)", () => {
      // A lookup answers the sentinel for a miss, and HC reports the miss
      // rather than observing it, so this reads it through the API (011.18m).
      for (const key of Frame.SIZE_OPERATORS) {
        expect(Frame.missing.sizeFor(key).toString())
          .toEqual("$!.name-missing");
      }
      expect(Frame.missing.sizeFor("x")).toBe(Frame.nil);
    });
  });

  describe("equals", () => {
    it("returns true for identical frames", () => {
      const frame2 = new Frame({ nil: Frame.nil });
      expect(frame.isEqualTo(frame2)).toBe(true);
      expect(frame.equals(frame2)).toEqual(Frame.all);
    });

    it("returns false for different frames", () => {
      const frame2 = new Frame({ all: Frame.all });
      expect(frame.isEqualTo(frame2)).toBe(false);
      expect(frame.equals(frame2)).toEqual(Frame.nil);
    });
  });

  describe("equality ladder", () => {
    const three = new FrameInt("3");
    const threeDecimal = new FrameDecimal("3.0");
    const a = new FrameArray([three], { p: new FrameInt("1") });
    const sameShape = new FrameArray([new FrameInt("3")], {
      p: new FrameInt("1"),
    });
    const decimalChild = new FrameArray([threeDecimal], {
      p: new FrameInt("1"),
    });
    const otherProperty = new FrameArray([three], { p: new FrameInt("2") });

    const ask = (left: Frame, op: string, right: Frame): Frame =>
      left.get(op).call(right);

    it("compares values with =, across numeric rungs", () => {
      expect(ask(three, "=", threeDecimal)).toBe(Frame.all);
      expect(ask(a, "=", decimalChild)).toBe(Frame.all);
      expect(ask(a, "=", otherProperty)).toBe(Frame.nil);
    });

    it("also compares types at every node with ==", () => {
      expect(ask(three, "==", threeDecimal)).toBe(Frame.nil);
      expect(ask(a, "==", sameShape)).toBe(Frame.all);
      expect(ask(a, "==", decimalChild)).toBe(Frame.nil);
    });

    it("compares aggregates by identity with ===", () => {
      expect(ask(a, "===", a)).toBe(Frame.all);
      expect(ask(a, "===", sameShape)).toBe(Frame.nil);
      expect(ask(a, "===", a.instanceCopy())).toBe(Frame.nil);
    });

    it("falls back to == for atoms under ===", () => {
      expect(ask(three, "===", new FrameInt("3"))).toBe(Frame.all);
      expect(ask(three, "===", threeDecimal)).toBe(Frame.nil);
    });

    it("sees through handles at every rung", () => {
      const handle = new FrameHandle(a, false);
      for (const op of ["=", "==", "==="]) {
        expect(ask(handle, op, a)).toBe(Frame.all);
        expect(ask(a, op, handle)).toBe(Frame.all);
      }
      expect(ask(handle, "===", sameShape)).toBe(Frame.nil);
    });

    it("is monotone: === implies == implies =", () => {
      const values = [three, threeDecimal, a, sameShape, decimalChild];
      for (const left of values) {
        for (const right of values) {
          if (ask(left, "===", right) === Frame.all) {
            expect(ask(left, "==", right)).toBe(Frame.all);
          }
          if (ask(left, "==", right) === Frame.all) {
            expect(ask(left, "=", right)).toBe(Frame.all);
          }
        }
      }
    });

    it("terminates on frames reachable from themselves", () => {
      const left = new FrameArray([]);
      left.set("self", left);
      const right = new FrameArray([]);
      right.set("self", right);
      expect(ask(left, "=", right)).toBe(Frame.all);
      expect(ask(left, "===", right)).toBe(Frame.nil);
    });
  });
});

describe("binding counts (spec a25/27a §1)", () => {
  it("counts bindings, saturating at shared", () => {
    const value = new FrameArray([]);
    expect(value.isShared()).toBe(false);
    new FrameArray([]).set("a", value);
    expect(value.isShared()).toBe(false);
    new FrameArray([value]);
    new FrameArray([value]);
    expect(value.isShared()).toBe(true);
  });

  it("starts a write copy fresh, holding its members once more", () => {
    const inner = new FrameArray([new FrameInt(1n)]);
    const base = new FrameArray([]);
    const outer = new FrameArray([]);
    outer.set("inner", inner);
    outer.setParent(base);
    const copy = outer.writeCopy();
    expect(copy).not.toBe(outer);
    expect(copy.isShared()).toBe(false);
    expect(copy.getOwn("inner")).toBe(inner);
    expect(inner.isShared()).toBe(true);
    expect(base.isShared()).toBe(true);
  });

  it("installs a copy in the exact slot it came by, or not at all", () => {
    const member = new FrameArray([]);
    const base = new FrameArray([]);
    const holder = new FrameArray([member]);
    holder.set("m", member);
    holder.setParent(base);
    const byKey = new FrameArray([]);
    expect(holder.installCopy(member, byKey, "m")).toBe(true);
    expect(holder.getOwn("m")).toBe(byKey);
    expect(holder.at(0)).toBe(member);
    const element = new FrameArray([]);
    expect(holder.installCopy(member, element, "1")).toBe(false);
    expect(holder.installCopy(member, element, "0")).toBe(true);
    expect(holder.at(0)).toBe(element);
    expect(holder.holdsAt("0", element)).toBe(true);
    expect(holder.holdsAt("^", base)).toBe(true);
    expect(holder.installCopy(member, new FrameArray([]), "m")).toBe(false);
    const parentCopy = new FrameArray([]);
    expect(holder.installCopy(base, parentCopy, "^")).toBe(true);
    expect(holder.parent).toBe(parentCopy);
    expect(holder.installCopy(holder.parent, base, "^")).toBe(true);
    expect(new Frame().installCopy(member, element, "0")).toBe(false);
  });
});
