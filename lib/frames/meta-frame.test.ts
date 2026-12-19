import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import {
  type Context,
  Frame,
  FrameName,
  FrameString,
  FrameSymbol,
  type IKeyValuePair,
} from "../frames.ts";
import {
  LookupProbe,
  versionOf,
  withLookupProbe,
} from "./reference-tracking.ts";

describe("MetaFrame", () => {
  const frame = new Frame({ nil: Frame.nil });
  it("returns a copy", () => {
    const new_meta: Context = frame.meta_copy();
    expect(new_meta.nil).toEqual(Frame.nil);

    new_meta.symbol = new FrameSymbol("symbolic");
    expect(frame.toString()).toEqual("(.nil ();)");

    const new_frame = new Frame(new_meta);
    expect(new_frame.get("nil")).toEqual(Frame.nil);
    expect(new_frame.toString()).toEqual("(.nil (); .symbol symbolic;)");
  });

  it("returns list of meta_keys", () => {
    const keys = frame.meta_keys();
    expect(keys).toEqual(["nil"]);
  });

  it("returns list of meta_pairs of type IKeyValuePair[]", () => {
    const pairs: IKeyValuePair[] = frame.meta_pairs();
    expect(pairs).toEqual([["nil", Frame.nil]]);
  });

  it("stringifies meta_pairs as `.key value;`", () => {
    expect(frame.meta_string()).toEqual(".nil ();");
  });

  it("gets values from context with string key", () => {
    expect(frame.get_here("nil")).toEqual(Frame.nil);
    expect(frame.get("nil")).toEqual(Frame.nil);
  });

  it("gets values where key matches a pattern", () => {
    const pattern = "/[A-Z]/";
    const value = new FrameString("value");
    const key = "A";
    frame.set(pattern, value);
    const result = frame.get(key);
    expect(result.toString()).toEqual(value.toString());
  });

  it("rewrites nothing for a pattern match under a lookup probe", () => {
    const holder = new Frame();
    const seed = new FrameName("seed");
    holder.set("/k.*/", seed);
    const before = versionOf(holder);
    const probe = new LookupProbe();
    const found = withLookupProbe(probe, () => holder.get("kz"));
    expect(found).toBe(seed);
    expect(seed.source).toBe("seed");
    expect(probe.pattern).toBe(true);
    expect(versionOf(holder)).toBe(before);
    // Without a probe the match commits, but the template stays untouched.
    const answer = holder.get("kz") as FrameName;
    expect(answer.source).toBe("kz");
    expect(seed.source).toBe("seed");
    expect(versionOf(holder)).toBe(before + 1);
  });
  it("projects each matched spelling without changing earlier answers", () => {
    const holder = new Frame();
    const other = new Frame();
    const seed = new FrameName("seed");
    holder.set("/k.*/", seed);
    other.set("/k.*/", seed);
    const before = versionOf(holder);
    const first = holder.get("ka") as FrameName;
    const second = holder.get("kb") as FrameName;
    expect(first.source).toBe("ka");
    expect(second.source).toBe("kb");
    expect(seed.source).toBe("seed");
    expect(other.meta["/k.*/"]).toBe(seed);
    expect(versionOf(holder)).toBe(before + 2);
    holder.get("kb");
    expect(versionOf(holder)).toBe(before + 2);
  });
  it("reports the declared parent as the owner a probe sees", () => {
    const parent = new Frame({ k: new FrameString("inherited") });
    const child = new Frame();
    child.setParent(parent);
    const probe = new LookupProbe();
    withLookupProbe(probe, () => child.get("k"));
    expect(probe.owner).toBe(parent);
    expect(probe.answer?.toString()).toEqual("“inherited”");
    expect(probe.reads.has(child)).toBe(true);
    expect(probe.reads.has(parent)).toBe(true);
  });
  it("gets Frame.missing if missing key", () => {
    const value = frame.get("missing");
    expect(value.is.missing).toBe(true);
  });

  it("get searches 'up' recursively if not get_here", () => {
    const key = "has";
    const value = new FrameString("candy");
    const grand = new FrameString("Grand", { has: value });
    const parent = new FrameString("Parent");
    const child = new FrameString("Child");

    child.up = parent;
    parent.up = grand;

    expect(grand.get_here(key)).toEqual(value);
    expect(parent.get_here(key).is.missing).toBe(true);
    expect(parent.get(key)).toEqual(value);
    expect(child.get_here(key).is.missing).toBe(true);
    expect(child.get(key)).toEqual(value);
  });

  it("terminates lexical cycles and still falls back to globals", () => {
    const left = new Frame();
    const right = new Frame();
    left.up = right;
    right.up = left;

    expect(left.get("absent").is.missing).toBe(true);
    expect(left.get("&&").is.missing).not.toBe(true);
  });

  it("guards cycles spanning declared and lexical links", () => {
    const child = new Frame();
    const parent = new Frame();
    child.setParent(parent);
    parent.up = child;

    expect(child.get("absent").is.missing).toBe(true);
    expect(child.get("&&").is.missing).not.toBe(true);
  });

  it("detects parent assignments that would create a cycle", () => {
    const parent = new Frame();
    const child = new Frame();
    child.setParent(parent);

    expect(parent.wouldCreateParentCycle(child)).toBe(true);
    expect(child.wouldCreateParentCycle(parent)).toBe(false);
    expect(parent.wouldCreateParentCycle(parent)).toBe(true);
  });

  it("refuses a cyclic declared parent through its only writer", () => {
    const parent = new Frame();
    const child = new Frame();

    expect(child.setParent(parent)).toBeUndefined();
    expect(child.parent).toBe(parent);
    // setParent is the only path that attaches a declared parent, so the cycle
    // cannot be built by a caller that forgot to check first.
    const refused = parent.setParent(child);
    expect(refused?.toString()).toContain("$!.cyclic-parent");
    expect(parent.hasDeclaredParent()).toBe(false);
  });

  it("accepts any frame as a declared parent", () => {
    // Every frame can carry bindings, so nothing restricts a parent to an
    // aggregate. An atom simply has none to inherit, and lookup reports the
    // name as missing rather than failing at the declaration.
    const child = new Frame();
    const atom = new FrameString("atom", { inherited: Frame.all });

    expect(child.setParent(atom)).toBeUndefined();
    expect(child.parent).toBe(atom);
    expect(child.get("inherited")).toBe(Frame.all);
    expect(child.get("absent").is.missing).toBe(true);
  });

  it("keeps the lexical pointer independent of the declared parent", () => {
    const declared = new Frame();
    const scope = new Frame();
    const frame = new Frame();

    frame.setParent(declared);
    frame.up = scope;

    // Lexical assignment never clobbers the declared link, so no flag is
    // needed to protect it.
    expect(frame.parent).toBe(declared);
    expect(frame.up).toBe(scope);
  });

  describe("visibility", () => {
    const publicValue = new FrameString("public");
    const protectedValue = new FrameString("protected");
    const privateValue = new FrameString("private");
    const parent = new Frame();
    const owner = new Frame({
      name: publicValue,
      _protected: protectedValue,
      __private: privateValue,
    });
    const child = new Frame();
    const peer = new Frame();
    const nested = new Frame();
    // Visibility is graded against the declared chain, so these relationships
    // are declared rather than expressed through the lexical pointer.
    owner.setParent(parent);
    child.setParent(owner);
    peer.setParent(parent);
    // A frame that is merely nested inside the owner declares no parent.
    nested.up = owner;

    it("allows the owner to read every visibility", () => {
      expect(owner.get("name", owner)).toBe(publicValue);
      expect(owner.get("protected", owner)).toBe(protectedValue);
      expect(owner.get("private", owner)).toBe(privateValue);
    });

    it("allows children to read public and protected values", () => {
      expect(owner.get("name", child)).toBe(publicValue);
      expect(owner.get("protected", child)).toBe(protectedValue);
      expect(owner.get("private", child).toString()).toEqual(
        "$!.is-private .private",
      );
    });

    it("denies protected values to a merely nested frame", () => {
      expect(owner.get("name", nested)).toBe(publicValue);
      expect(owner.get("protected", nested).toString()).toEqual(
        "$!.is-protected .protected",
      );
    });

    it("denies protected and private values to parents and peers", () => {
      for (const origin of [parent, peer]) {
        expect(owner.get("name", origin)).toBe(publicValue);
        expect(owner.get("protected", origin).toString()).toEqual(
          "$!.is-protected .protected",
        );
        expect(owner.get("private", origin).toString()).toEqual(
          "$!.is-private .private",
        );
      }
    });

    it("does not fall through a denied binding to an ancestor", () => {
      parent.set("private", publicValue);
      const denied = owner.get("private", child);

      expect(denied.is.error).toBe(true);
      expect(denied.toString()).toEqual("$!.is-private .private");
    });
  });

  it("returns metadata when called with a symbol", () => {
    const frame_symbol = FrameSymbol.for("nil");
    const result = frame.call(frame_symbol);
    expect(result).toEqual(Frame.nil);
  });

  describe("Frame.set", () => {
    const value = new Frame({ frame });
    const context = new Frame();
    const new_context = context.set("key", value);

    it("returns (mutable) this", () => {
      expect(new_context).toBeInstanceOf(Frame);
      expect(new_context).toEqual(context);
    });

    it("sets metadata in a Frame", () => {
      const result = context.get("key");
      expect(result).toEqual(value);
    });
  });
});
