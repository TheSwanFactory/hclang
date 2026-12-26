import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import * as frame from "../frames.ts";
import type { ReceiverState } from "./bound-method.ts";
import { isStackOverflow } from "./frame-lazy.ts";
import {
  lastResult as answer,
  lastResultText as text,
  lastTermOfLast as last,
} from "../test-helpers.test.ts";

describe("FrameLazy", () => {
  const slow = new frame.FrameString("slow");
  const space = new frame.FrameString(" ");
  const turtle = new frame.FrameString("turtle");

  const lazy_array = [
    new frame.FrameSymbol("speed"),
    new frame.FrameSymbol("gap"),
    frame.FrameArg.here(),
  ];
  const lazy = new frame.FrameLazy(lazy_array, { speed: slow });
  const context = new frame.FrameString("context", { gap: space });

  it("takes an Array<Frame>", () => {
    expect(lazy).toBeInstanceOf(frame.FrameLazy);
  });

  it("stringifies to {expr} without metadata", () => {
    const result = lazy.toString();
    // Closures don't show captured metadata in toString (use inspect() for that)
    expect(result).toEqual("{ speed gap _ }");
  });

  it("retains a live parent context and stays lazy until called", () => {
    const result = lazy.in([context]) as frame.FrameLazy;

    expect(result).not.toBe(lazy);
    expect(lazy.up).toBe(frame.Frame.missing);
    expect(result.get("speed")).toEqual(slow);
    expect(result.get("gap")).toEqual(space);
    // Closures don't show captured metadata in toString
    expect(result.toString()).toEqual("{ speed gap _ }");
    // Own metadata remains inspectable; inherited metadata is not copied.
    expect(result.inspect()).toContain(".speed");
    expect(result.meta.gap).toBeUndefined();
    expect(result.call(turtle).toString()).toEqual("\u201cslow turtle\u201d");
    context.set("gap", new frame.FrameString("-"));
    expect(result.call(turtle).toString()).toEqual("“slow-turtle”");
  });

  it("keeps captures and shared body ancestry stable across calls", () => {
    const symbol = new frame.FrameSymbol("captured");
    const body = new frame.FrameExpr([symbol]);
    const syntaxParent = new frame.FrameString("syntax parent");
    body.up = syntaxParent;
    symbol.up = syntaxParent;

    const template = new frame.FrameLazy([body]);
    const firstScope = new frame.Frame({
      captured: new frame.FrameNumber("1"),
    });
    const secondScope = new frame.Frame({
      captured: new frame.FrameNumber("2"),
    });
    const first = template.in([firstScope]) as frame.FrameLazy;
    const second = template.in([secondScope]) as frame.FrameLazy;

    expect([
      first.call(frame.Frame.nil).toString(),
      second.call(frame.Frame.nil).toString(),
      first.call(frame.Frame.nil).toString(),
    ]).toEqual(["1", "2", "1"]);
    expect(first).not.toBe(second);
    expect(template.up).toBe(frame.Frame.missing);
    expect(body.up).toBe(syntaxParent);
    expect(symbol.up).toBe(syntaxParent);
  });

  describe("Codify", () => {
    const codify = new frame.FrameLazy([]);
    const fast = new frame.FrameString("fast");

    it("is created with an empty Array", () => {
      expect(codify.toString()).toEqual("{}");
    });

    it("returns a bound copy when evaluated", () => {
      const bound = codify.in([context]);
      expect(bound).toBeInstanceOf(frame.FrameLazy);
      expect(bound).not.toBe(codify);
      expect(codify.up).toBe(frame.Frame.missing);
    });

    it("converts Array to unevaluated Expr when called", () => {
      const array = new frame.FrameArray(lazy_array, {
        speed: fast,
        gap: space,
      });
      const codified = codify.call(array);

      expect(codified).toBeInstanceOf(frame.FrameExpr);
      // Check that output contains the key elements (exact format may vary)
      const result = codified.toString();
      expect(result).toContain("speed");
      expect(result).toContain("gap");
      expect(result).toContain("_");
      expect(codified.call(turtle).toString()).toEqual("“fast turtle”");
    });

    it("does not copy caller metadata into the codified expression", () => {
      const scopedCodify = new frame.FrameLazy([], {
        "; ": new frame.FrameString("source"),
      });
      const codified = scopedCodify.call(new frame.FrameArray([turtle]));

      expect(codified.toString()).toEqual("(“turtle”)");
      expect(codified.meta_length()).toEqual(0);
    });

    it("treats other Frames as Arrays when called", () => {
      const wrap = codify.call(turtle);

      expect(wrap).toBeInstanceOf(frame.FrameExpr);
      expect(wrap.call(frame.Frame.nil).toString()).toEqual("“turtle”");
    });
  });

  describe("receiver", () => {
    const body = [new frame.FrameSymbol("field")];

    it("resolves a body against the receiver it was called with", () => {
      const method = new frame.FrameLazy([...body]);
      const receiver = new frame.FrameArray([], {
        field: new frame.FrameString("mine"),
      });

      const receiverState: ReceiverState = { receiver, mutable: false };
      const result = method.call(
        frame.Frame.nil,
        frame.Frame.nil,
        receiverState,
      );

      expect(result.toString()).toEqual("“mine”");
    });

    it("neither copies nor mutates the shared closure", () => {
      const method = new frame.FrameLazy([...body]);
      const captured = new frame.FrameString("definition scope");
      method.up = captured;
      const first = new frame.FrameArray([], {
        field: new frame.FrameString("first"),
      });
      const second = new frame.FrameArray([], {
        field: new frame.FrameString("second"),
      });

      const one = method.call(frame.Frame.nil, frame.Frame.nil, {
        receiver: first,
        mutable: false,
      });
      const two = method.call(frame.Frame.nil, frame.Frame.nil, {
        receiver: second,
        mutable: false,
      });

      // Each call sees its own receiver, and the closure keeps the scope it
      // captured at definition rather than the last receiver bound to it.
      expect(one.toString()).toEqual("“first”");
      expect(two.toString()).toEqual("“second”");
      expect(method.up).toBe(captured);
      expect(method.receiverState).toBeUndefined();
    });

    it("keeps the receiver for a scope nested inside the body", () => {
      const nested = new frame.FrameGroup([
        new frame.FrameExpr([new frame.FrameSymbol("field")]),
      ]);
      const method = new frame.FrameLazy([nested]);
      const receiver = new frame.FrameArray([], {
        field: new frame.FrameString("outer receiver"),
      });

      const receiverState: ReceiverState = { receiver, mutable: false };
      const result = method.call(
        frame.Frame.nil,
        frame.Frame.nil,
        receiverState,
      );

      expect(result.toString()).toEqual("“outer receiver”");
    });
  });

  describe("a comma expression in the body (#443)", () => {
    it("collects its terms into a group, as top level does", () => {
      // A comma, or a newline, separates the terms of one expression, and
      // that expression is the group of their values wherever it is written.
      // A closure body used to juxtapose them, so `{3, 4} ()` was 3·4.
      expect(text("{3, 4} ()")).toEqual(text("3, 4"));
      expect(text("{3, 4} ()")).toEqual("(3, 4)");
      expect(text("{3\n4} ()")).toEqual("(3, 4)");
      expect(text("{_, 1} 5")).toEqual("(5, 1)");
      expect(text("[1, 2] & {_, 0}")).toEqual("[(1, 0), (2, 0)]");
    });

    it("declares into the call's frame, as top level declares into the file", () => {
      expect(text("{.a 1, .b 2; a + b} ()")).toEqual("3");
      expect(text("{.a 1, a + 2} ()")).toEqual("(1, 3)");
    });

    it("is one statement of a sequence when `;` follows or precedes it", () => {
      expect(text("{.a 1; a, 2} ()")).toEqual("(1, 2)");
      expect(text("{1, 2; 3} ()")).toEqual("3");
      expect(text("{.a 1; a + 2} ()")).toEqual("3");
    });

    it("leaves a body assembled from bare atoms one juxtaposition", () => {
      const assembled = new frame.FrameLazy([
        new frame.FrameInt("3"),
        new frame.FrameInt("4"),
      ]);
      expect(assembled.call(frame.Frame.nil).toString()).toEqual("12");
    });
  });

  describe("size operators (#411)", () => {
    it("counts a closure's atoms rather than calling it (#429)", () => {
      // A closure is an aggregate of its body's atoms, so the operator counts
      // them as it counts any aggregate's elements. Before v0.25.0 applying
      // the closure called it, and the answer was whatever the body made of
      // the operator as its argument.
      expect(last("{_}.#").toString()).toEqual("1");
      expect(last("{_}.##").toString()).toEqual("1");
      // An empty body has no atoms, so it is one terminal, as `[]` is (010.02).
      expect(last("{}.#").toString()).toEqual("0");
      expect(last("{}.##").toString()).toEqual("1");
      // The comma is an atom since v0.27.0 (spec a16), as `;` is.
      expect(last("{5, 7}.#").toString()).toEqual("3");
      expect(last(".f {_}; f.#").toString()).toEqual("1");
      expect(last(".o [.m {_}]; o.m.#").toString()).toEqual("1");
      expect(last(".o [.m {_ + 1}]; (o.m).#").toString()).toEqual("3");
    });
  });

  describe("integer repetition (v0.22.0)", () => {
    it("refuses to repeat a closure, which has no rule (spec a32/01, 2.2)", () => {
      // A closure's terms are its body, which is code rather than elements,
      // so nothing concatenates. The count was dropped, and the closure
      // answered, until an integer refused what it cannot repeat.
      expect(answer("3 {_ + 1}").toString()).toEqual(
        "$!.repetition-domain 3 { _ + 1 }",
      );
      expect(answer("({_ + 1} 5)").toString()).toEqual("6");
    });
  });

  it("folds a template no evaluation bound, from its receiver (a25/25b §5)", () => {
    const bound = answer("{+ 1}") as frame.FrameLazy;
    // A fresh closure over the same body holds no captured scope.
    const template = new frame.FrameLazy(bound.asArray());
    expect(template.capturedScope()).toBeUndefined();
    expect(template.foldFrom(frame.Frame.count(5n)).toString()).toEqual("6");
  });
});

describe("isStackOverflow", () => {
  it("recognizes only a host stack overflow", () => {
    const internal = new Error("too much recursion");
    internal.name = "InternalError";
    const otherInternal = new Error("out of memory");
    otherInternal.name = "InternalError";
    expect(
      [
        new RangeError("Maximum call stack size exceeded"),
        internal,
        new SyntaxError(
          "Invalid regular expression: /^<-(?!\\d)/: Stack overflow",
        ),
        new SyntaxError("Invalid regular expression: /(/: Unterminated group"),
        new RangeError("count must not be negative: -1"),
        otherInternal,
        new Error("call stack"),
        "call stack",
      ].map(isStackOverflow),
    ).toEqual([true, true, true, false, false, false, false, false]);
  });
});
