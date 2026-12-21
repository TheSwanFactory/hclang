import { describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { Frame } from "../frames.ts";
import { RefusedWrite, withWriteGuard, WriteGuard } from "./write-guard.ts";

describe("write guard (spec a25/24h §4)", () => {
  it("refuses a write to a frame the guarded work did not create", () => {
    const shared = new Frame();
    const guard = new WriteGuard();
    let refused: unknown;
    try {
      withWriteGuard(guard, () => shared.set("k", Frame.nil));
    } catch (error) {
      refused = error;
    }
    expect(refused).toBeInstanceOf(RefusedWrite);
    expect((refused as RefusedWrite).guard).toBe(guard);
    expect((refused as RefusedWrite).frame).toBe(shared);
    expect(shared.get_here("k").is.missing).toBe(true);
  });

  it("lets the guarded work write what it created", () => {
    const made = withWriteGuard(new WriteGuard(), () => {
      const fresh = new Frame();
      fresh.set("k", Frame.nil);
      return fresh;
    });
    expect(made.get_here("k").is.void).toBe(true);
  });

  it("refuses for the outer guard what only the inner guard created", () => {
    const outer = new WriteGuard();
    const inner = new WriteGuard();
    const made = new Frame();
    inner.created.add(made);
    let refused: unknown;
    try {
      withWriteGuard(
        outer,
        () => withWriteGuard(inner, () => made.set("k", Frame.nil)),
      );
    } catch (error) {
      refused = error;
    }
    expect((refused as RefusedWrite).guard).toBe(outer);
  });

  it("guards nothing once the work has finished", () => {
    const shared = new Frame();
    withWriteGuard(new WriteGuard(), () => Frame.nil);
    shared.set("k", Frame.nil);
    expect(shared.get_here("k").is.void).toBe(true);
  });
});
