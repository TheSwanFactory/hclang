import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import {
  Frame,
  FrameArg,
  FrameArray,
  FrameExpr,
  FrameName,
  FrameString,
  FrameSymbol,
} from "../frames.ts";
import { FrameHandle } from "./frame-handle.ts";

describe("FrameName", () => {
  const symbol = "atom";
  const frame_name = new FrameName(symbol);

  it("is created from a string", () => {
    expect(frame_name).toBeInstanceOf(FrameName);
  });

  it("stringifies with a dot prefix", () => {
    expect(frame_name.toString()).toEqual(`.${symbol}`);
  });

  it("evaluates to a setter, which is an address and prints as one", () => {
    const result = frame_name.in();

    expect(result).toBeInstanceOf(FrameSymbol);
    expect(result.toString()).toEqual(frame_name.toString());
  });

  it("extracts properties through a per-read projection", () => {
    const value = FrameSymbol.for("smasher");
    const context = new FrameString("context", { atom: value });
    const frame_expr = new FrameExpr([FrameArg.here(), frame_name]);
    const result = frame_expr.in([context]);

    expect(result).not.toBe(value);
    expect(result.toString()).toEqual(value.toString());
    expect(result.up).toBe(context);
    expect(value.up).toBe(Frame.missing);
  });

  describe("declaration target", () => {
    it("binds to the innermost frame that accepts declarations", () => {
      const statement = new FrameString("statement");
      const target = new FrameArray([]);
      target.declares = true;
      const wrapper = new FrameString("wrapper");

      const setter = frame_name.in([statement, target, wrapper]);

      expect(setter.get(Frame.kOUT)).toBe(target);
    });

    it("binds to the statement context when nothing accepts declarations", () => {
      const statement = new FrameString("statement");
      const wrapper = new FrameString("wrapper");

      const setter = frame_name.in([statement, wrapper]);

      expect(setter.get(Frame.kOUT)).toBe(statement);
    });

    it("declares a parent only on the frame under construction", () => {
      const parent = new FrameName(FrameName.PARENT_DECLARATION);
      const underConstruction = new FrameArray([]);
      underConstruction.declares = true;

      expect(parent.in([new FrameString("statement"), underConstruction]))
        .not.toHaveProperty("is.error", true);

      // Without an active bound-method invocation there is no receiver-write
      // authority, even if a handle happens to be present in the context.
      const outsideConstructionOrMethod = parent.in([
        new FrameHandle(new FrameArray([]), true),
        new FrameString("ordinary context"),
      ]);

      // It is still a name, so a path may end in it (spec a21/21); a value
      // applied to it directly is what is refused.
      expect(outsideConstructionOrMethod.is.error).not.toBe(true);
      expect(outsideConstructionOrMethod.call(new FrameArray([])).toString())
        .toEqual("$!.parent-not-declarable .^");
    });

    it("prefers the innermost of several declaration targets", () => {
      const outer = new FrameArray([]);
      const inner = new FrameArray([]);
      outer.declares = true;
      inner.declares = true;

      const setter = frame_name.in([outer, inner]);

      expect(setter.get(Frame.kOUT)).toBe(inner);
    });
  });
});
