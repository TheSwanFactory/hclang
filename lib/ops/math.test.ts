import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import {
  FrameArray,
  FrameCount,
  FrameInt,
  FrameString,
  FrameSymbol,
} from "../frames.ts";
import { Add, Divide, GreaterThanOrEqual, LessThan, Subtract } from "./math.ts";
/**
 * List division before the evaluator installs its carrier (#524). Only
 * `lib/execute/router-prologue.ts` installs it, and this file imports no
 * evaluator; each test file runs in its own isolate, so no other file's
 * import reaches it.
 */
describe("list division without a carrier", () => {
  it("refuses a dealt division as the router being unavailable", () => {
    const list = new FrameArray([FrameInt.for("1"), FrameInt.for("2")]);
    expect(Divide(list, new FrameCount(2n)).toString())
      .toEqual("$!.router-unavailable /");
  });
});

/** Key arithmetic and ordering on element keys (spec a21/07). */
describe("element keys", () => {
  const key = (position: bigint) => FrameSymbol.elementKey(position);
  const count = (n: bigint) => new FrameCount(n);

  it("adds a Count to a key to reach the key that many places on", () => {
    expect(Add(key(0n), count(2n)).toString()).toBe(".2");
    expect(Add(key(3n), count(0n)).toString()).toBe(".3");
  });

  it("leaves a Count plus a key, and a named address, to the old rules", () => {
    expect(Add(count(2n), key(0n)).toString()).not.toBe(".2");
    expect(Add(FrameSymbol.address("a"), count(1n)).toString())
      .not.toBe(".a1");
  });

  it("subtracts two keys to their distance as a number", () => {
    expect(Subtract(key(2n), key(0n)).toString()).toBe("2");
    expect(Subtract(key(0n), key(2n)).toString()).toBe("-2");
  });

  it("subtracts a Count from a key, and refuses to pass the first key", () => {
    expect(Subtract(key(3n), count(1n)).toString()).toBe(".2");
    expect(Subtract(key(1n), count(3n)).toString())
      .toBe("$!.bounds-exceeded .1 - 3");
  });

  it("orders two keys by position", () => {
    expect(LessThan(key(1n), key(2n)).toString()).toBe("<>");
    expect(LessThan(key(2n), key(1n)).toString()).toBe("()");
    expect(GreaterThanOrEqual(key(2n), key(2n)).toString()).toBe("<>");
  });

  it("still refuses to order a key against a number or text", () => {
    expect(LessThan(key(1n), count(2n)).toString())
      .toBe("$!.numeric-domain < FrameSymbol FrameCount");
    expect(LessThan(key(1n), new FrameString("a")).toString())
      .toBe("$!.numeric-domain < FrameSymbol FrameString");
  });
});
