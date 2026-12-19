import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { splitReaders } from "./reader-snapshot.ts";
import {
  AccessRecord,
  holdersOf,
  noteNameRoot,
  versionOf,
  withAccessRecord,
} from "./reference-tracking.ts";

describe("reader snapshot graph", () => {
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
});
