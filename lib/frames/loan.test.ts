import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { Loan } from "./loan.ts";
import { prepareReaderSplit, readerSplitAccess } from "./reader-snapshot.ts";
import { noteNameRoot } from "./reference-tracking.ts";

/** An aggregate that refuses to be copied, as no real one does. */
class Uncopyable extends FrameArray {
  public override instanceCopy(): Frame {
    return this;
  }
}

/** A scope whose marked name `p` is a loan alias of `target`. */
const lent = (target: Frame): { scope: Frame; loan: Loan } => {
  const scope = new Frame();
  scope.set("p", target);
  const loan = new Loan();
  loan.bind(scope, "p", target);
  return { scope, loan };
};

describe("Loan", () => {
  it("lends no parent slot", () => {
    const value = new FrameArray([]);
    expect(Loan.atSlot(new Frame(), "parent", "^", value)).toBeUndefined();
  });

  it("drops an alias whose slot was rebound, and then lends nothing", () => {
    const target = new FrameArray([]);
    const { scope, loan } = lent(target);
    expect(Loan.at(scope, "p", target)).toBe(loan);
    scope.set("p", new FrameArray([]));
    expect(Loan.at(scope, "p", target)).toBeUndefined();
    expect(loan.prepare(target)).toBeUndefined();
  });

  it("forks the target, remaps only what it copied, and publishes", () => {
    const target = new FrameArray([]);
    const { scope, loan } = lent(target);
    const prepared = loan.prepare(target)!;
    const other = new FrameArray([]);
    expect(prepared.copy).not.toBe(target);
    expect(prepared.remap(target)).toBe(prepared.copy);
    expect(prepared.remap(other)).toBe(other);
    prepared.publish();
    expect(scope.get_here("p")).toBe(prepared.copy);
    // The fork is owned now, so a second write prepares it in place.
    const again = loan.prepare(prepared.copy)!;
    expect(again.copy).toBe(prepared.copy);
    expect(again.remap(other)).toBe(other);
    again.publish();
    again.discard();
  });

  it("refuses to publish when an alias slot changed after preparation", () => {
    const target = new FrameArray([]);
    const { scope, loan } = lent(target);
    const prepared = loan.prepare(target)!;
    scope.set("p", new FrameArray([]));
    expect(() => prepared.publish()).toThrow(
      "loan binding changed during preparation",
    );
    prepared.discard();
  });

  it("refuses a target that cannot be copied", () => {
    const target = new Uncopyable([]);
    const { loan } = lent(target);
    expect(() => loan.prepare(target)).toThrow(
      "loan requires an instance copy",
    );
  });
});

describe("reader split", () => {
  it("reads a shared descendant once", () => {
    const leaf = new FrameArray([]);
    const left = new FrameArray([leaf]);
    const right = new FrameArray([leaf]);
    const root = new FrameArray([left, right]);
    const scope = new Frame();
    scope.set("r", root);
    noteNameRoot(scope, "r", false);
    const { reads, writes } = readerSplitAccess(leaf);
    expect([...reads]).toContain(leaf);
    expect(reads.has(root)).toBe(true);
    expect(writes.has(scope)).toBe(true);
  });

  it("refuses to publish over a reader slot that changed", () => {
    const target = new FrameArray([]);
    const scope = new Frame();
    scope.set("r", target);
    noteNameRoot(scope, "r", false);
    const split = prepareReaderSplit([target]);
    scope.set("r", new FrameArray([]));
    expect(() => split.publish()).toThrow("stale reader slot");
    split.discard();
  });

  it("refuses a reader target that cannot be copied", () => {
    const target = new Uncopyable([]);
    const scope = new Frame();
    scope.set("r", target);
    noteNameRoot(scope, "r", false);
    expect(() => prepareReaderSplit([target])).toThrow(
      "snapshot requires an instance copy",
    );
  });
});

describe("FrameArray slot redirects", () => {
  it("replaces a member with itself without committing", () => {
    const member = new FrameArray([]);
    const holder = new FrameArray([member]);
    expect(holder.replaceMember(member, member)).toBe(true);
  });

  it("refuses a stale element redirect", () => {
    const holder = new FrameArray([new FrameArray([])]);
    expect(() =>
      holder.redirectElementSlot(0, new FrameArray([]), new FrameArray([]))
    ).toThrow("stale element redirect");
  });
});
