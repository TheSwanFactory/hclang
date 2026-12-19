import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { registerEffect } from "./effect-registry.ts";
import "../ops/type-operations.ts";
import { splitReaders } from "./reader-snapshot.ts";
import {
  AccessRecord,
  holdersOf,
  noteNameRoot,
  releaseHoldings,
  versionOf,
  withAccessRecord,
} from "./reference-tracking.ts";

describe("reader snapshot graph", () => {
  it("indexes metadata, elements, and parents as separate physical slots", () => {
    const leaf = new FrameArray([]);
    leaf.set("a", Frame.all);
    const original = new FrameArray([leaf], { "0": leaf, "^": leaf });
    original.setParent(leaf);
    const scope = new Frame();
    scope.set("r", original);
    noteNameRoot(scope, "r", false);

    leaf.set("a", Frame.nil);

    const copy = scope.get_here("r");
    const oldLeaf = copy.asArray()[0];
    expect(oldLeaf).not.toBe(leaf);
    expect(copy.meta["0"]).toBe(oldLeaf);
    expect(copy.meta["^"]).toBe(oldLeaf);
    expect(copy.parent).toBe(oldLeaf);
    expect(oldLeaf.get_here("a")).toBe(Frame.all);
    expect(leaf.get_here("a")).toBe(Frame.nil);

    original.reset();
    expect(holdersOf(leaf).filter((edge) => edge.holder === original).length)
      .toBe(3);
    releaseHoldings(original);
    expect(holdersOf(leaf).some((edge) => edge.holder === original)).toBe(
      false,
    );
  });

  it("preserves a self-member cycle", () => {
    const original = new FrameArray([]);
    original.set("self", original);
    const owner = new FrameArray([]);
    owner.set("r", original);
    noteNameRoot(owner, "r", false);
    splitReaders(original);
    const snapshot = owner.get_here("r");
    expect(snapshot === original).toBe(false);
    expect(snapshot.get_here("self")).toBe(snapshot);
    expect(original.get_here("self")).toBe(original);
  });

  it("refuses an uncertified root redirect before publication", () => {
    const original = new FrameArray([]);
    original.set("a", Frame.nil);
    const owner = new FrameArray([]);
    owner.set("r", original);
    noteNameRoot(owner, "r", false);
    const before = holdersOf(original).length;
    const version = versionOf(owner);
    const record = new AccessRecord();
    record.guard = (frame, kind) => kind === "read" || frame === original;
    expect(() => withAccessRecord(record, () => splitReaders(original)))
      .toThrow();
    expect(owner.get_here("r")).toBe(original);
    expect(versionOf(owner)).toBe(version);
    expect(holdersOf(original).length).toBe(before);
  });
  it("splits immutable roots at native member and parent writes", () => {
    const original = new FrameArray([]);
    const previousParent = new FrameArray([]);
    original.set("a", Frame.all);
    original.setParent(previousParent);
    const owner = new FrameArray([]);
    owner.set("r", original);
    noteNameRoot(owner, "r", false);
    original.set("a", Frame.nil);
    const snapshot = owner.get_here("r");
    expect(snapshot === original).toBe(false);
    expect(snapshot.get_here("a")).toBe(Frame.all);
    owner.set("p", original);
    noteNameRoot(owner, "p", false);
    original.setParent(new FrameArray([]));
    expect(owner.get_here("p").parent).toBe(previousParent);
  });

  it("splits at native collect and reset, not same-reference element writes", () => {
    const item = new FrameArray([]);
    const original = new FrameArray([item]);
    const owner = new FrameArray([]);
    owner.set("r", original);
    noteNameRoot(owner, "r", false);
    original.writeElement(0, item);
    expect(owner.get_here("r")).toBe(original);
    original.collect(Frame.all);
    expect(owner.get_here("r").elements()).toEqual([item]);
    owner.set("p", original);
    noteNameRoot(owner, "p", false);
    original.reset();
    expect(owner.get_here("p").elements()).toEqual([item, Frame.all]);
    expect(original.elements()).toEqual([]);
  });

  it("refuses a native mutation if its reader redirect is not certified", () => {
    const original = new FrameArray([Frame.all]);
    const owner = new FrameArray([]);
    owner.set("r", original);
    noteNameRoot(owner, "r", false);
    const previous = versionOf(original);
    const record = new AccessRecord();
    record.guard = (frame, kind) => kind === "read" || frame === original;
    expect(() => withAccessRecord(record, () => original.reset())).toThrow();
    expect(original.elements()).toEqual([Frame.all]);
    expect(owner.get_here("r")).toBe(original);
    expect(versionOf(original)).toBe(previous);
  });
  it("replaces both planes in one value commit and effect delivery", () => {
    const member = new FrameArray([]);
    const replacement = new FrameArray([]);
    const original = new FrameArray([member, member]);
    original.set("a", member);
    const owner = new FrameArray([]);
    owner.set("r", original);
    noteNameRoot(owner, "r", false);
    const observations: Frame[][] = [];
    const callback = new FrameArray([]);
    callback.call = (managed) => {
      observations.push([managed.get_here("a"), ...managed.elements()]);
      return Frame.nil;
    };
    registerEffect(original, callback);
    const previous = versionOf(original);
    expect(original.replaceMember(member, replacement)).toBe(true);
    expect(observations).toEqual([[replacement, replacement, replacement]]);
    expect(versionOf(original)).toBe(previous + 1);
    const snapshot = owner.get_here("r");
    expect(snapshot.get_here("a")).toBe(member);
    expect(snapshot.elements()).toEqual([member, member]);
  });
});
