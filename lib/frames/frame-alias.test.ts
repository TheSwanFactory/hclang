import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import {
  Frame,
  FrameAlias,
  FrameArray,
  FrameExpr,
  FrameLazy,
  FrameString,
  FrameSymbol,
} from "../frames.ts";
import { BoundMethod } from "./bound-method.ts";
import { FrameHandle } from "./frame-handle.ts";
import { methodEffect } from "./effect-marker.ts";
import { EvaluationScope } from "./evaluation-scope.ts";

describe("FrameAlias", () => {
  const key = "atom";
  const frame_alias = new FrameAlias(key);
  const value_1 = new FrameString("neutron");
  const value_2 = new FrameString("proton");
  const parent = new FrameString("parent", { atom: value_1 });
  const child = new FrameString("child");
  child.up = parent;

  it("is created from a string", () => {
    expect(frame_alias).toBeInstanceOf(FrameAlias);
  });

  it("stringifies with @ prefix", () => {
    expect(frame_alias.toString()).toEqual(`@${key}`);
  });

  it("evaluates to the name, which is not a setter (spec a21/15)", () => {
    const result = frame_alias.in([child]);
    expect(result).toBeInstanceOf(FrameSymbol);
    expect(result.toString()).toEqual(`@${key}`);
    expect((result as FrameSymbol).isPendingDeclaration()).toBe(false);
    expect(result.is.error).not.toBe(true);
  });

  it("stands for no binding without failing, until it is given a value", () => {
    const result = new FrameAlias("absent").in([child]);
    expect(result.toString()).toEqual("@absent");
    expect(result.is.error).not.toBe(true);
    expect(result.call(value_2).toString()).toContain("$!.name-missing");
    expect(child.get("absent").is.missing).toBe(true);
  });

  it("holds a name it is applied to, defining itself where none exists", () => {
    const local = new FrameArray([]);
    const scope = EvaluationScope.root(local);
    const name = FrameSymbol.for("x").setter(local, scope);
    new FrameAlias("k").in(scope).call(name);
    expect(local.get_here("k").toString()).toEqual(".x");
  });

  it("holds a name in the earlier definition when there is one", () => {
    const local = new FrameArray([]);
    local.set("k", value_1);
    const scope = EvaluationScope.root(local);
    new FrameAlias("k").in(scope).call(FrameSymbol.for("y").setter(local));
    expect(local.get_here("k").toString()).toEqual(".y");
  });

  it("sets properties in ancestor", () => {
    const result_1 = child.get(key);
    expect(result_1.toString()).toContain("neutron");

    const frame_expr = new FrameExpr([frame_alias, value_2]);
    frame_expr.in([child]);

    const result_2 = child.get(key);
    expect(result_2.toString()).toContain("proton");
    const result_3 = parent.get(key);
    expect(result_3.toString()).toContain("proton");
  });

  it("writes through a logical protected name to its declaration", () => {
    const owner = new Frame({ _protected: value_1 });
    const lexical = new Frame({ _protected: new FrameString("lexical") });
    const descendant = new Frame();
    descendant.setParent(owner);
    descendant.up = lexical;

    new FrameExpr([new FrameAlias("protected"), value_2]).in([descendant]);

    expect(owner.get_here("_protected")).toBe(value_2);
    expect(lexical.get_here("_protected").toString()).toEqual("“lexical”");
    expect(descendant.get_here("_protected").is.missing).toBe(true);
    expect(owner.meta.protected).toBeUndefined();
  });

  it("denies inherited private writes without creating a shadow", () => {
    const owner = new Frame({ __private: value_1 });
    const descendant = new Frame();
    descendant.setParent(owner);
    const result = new FrameExpr([
      new FrameAlias("private"),
      value_2,
    ]).in([descendant]);

    expect(result.toString()).toEqual("$!.is-private .private");
    expect(owner.get_here("__private")).toBe(value_1);
    expect(descendant.meta.private).toBeUndefined();
  });

  it("gates receiver-owned aliases before lexical fallback", () => {
    const lexical = new Frame({ atom: value_1 });
    const receiver = new FrameArray([], { atom: value_1 });
    receiver.up = lexical;
    const method = new FrameLazy([frame_alias, value_2]);

    const result = new BoundMethod(
      method,
      receiver,
      true,
      methodEffect("write"),
    ).call(
      Frame.nil,
    );

    expect(result.toString()).toEqual("$!.method-not-mutating @atom");
    expect(receiver.get_here("atom")).toBe(value_1);
    expect(lexical.get_here("atom")).toBe(value_1);
  });

  it("writes the scope the method was written in after a receiver miss", () => {
    // Not the argument, and not whatever scope holds the receiver (#400).
    const lexical = new Frame({ atom: value_1 });
    const holder = new Frame({ atom: value_1 });
    const receiver = new FrameArray([]);
    receiver.up = holder;
    const argument = new Frame({ atom: new FrameString("argument") });
    const method = new FrameLazy([frame_alias, value_2]).bind(
      EvaluationScope.root(lexical),
    );

    new BoundMethod(method, receiver, true, methodEffect("write")).call(
      argument,
    );

    expect(lexical.get_here("atom")).toBe(value_2);
    expect(holder.get_here("atom")).toBe(value_1);
    expect(argument.get_here("atom").toString()).toEqual("“argument”");
  });

  it("does not treat an argument-only binding as an alias target", () => {
    const receiver = new FrameArray([]);
    const argument = new Frame({ atom: value_1 });
    const method = new FrameLazy([frame_alias, value_2]);

    const result = new BoundMethod(
      method,
      receiver,
      true,
      methodEffect("write"),
    ).call(
      argument,
    );

    expect(result.toString()).toContain("$!.name-missing");
    expect(argument.get_here("atom")).toBe(value_1);
  });

  it("matches symbol precedence through a contextual handle", () => {
    const parentLexical = new Frame({ atom: value_1 });
    const parent = new Frame();
    parent.up = parentLexical;
    const target = new FrameArray([]);
    target.setParent(parent);
    const readContext = new Frame({
      atom: new FrameString("read context"),
    });
    const handle = new FrameHandle(target, true, undefined, readContext);

    expect(handle.get(key).toString()).toEqual("“neutron”");
    const setter = frame_alias.in([handle]);
    setter.call(value_2);

    expect(parentLexical.get_here(key)).toBe(value_2);
    expect(readContext.get_here(key).toString()).toEqual("“read context”");
  });

  it("reassigns nothing through an immutable handle (a25/11)", () => {
    const target = new Frame({ atom: value_1 });
    const handle = new FrameHandle(target, false);

    const result = frame_alias.in([handle]).call(value_2);

    expect(result.toString()).toEqual(`$!.not-mutable @${key}`);
    expect(target.get_here(key)).toBe(value_1);
  });

  it("terminates a cyclic lexical search as missing", () => {
    const left = new Frame();
    const right = new Frame();
    left.up = right;
    right.up = left;

    const result = new FrameAlias("absent").in([left]).call(value_2);

    expect(result.toString()).toContain("$!.name-missing");
  });
});
