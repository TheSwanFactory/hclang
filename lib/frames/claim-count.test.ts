import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { Count } from "./claim-count.ts";
import { Terms } from "./claim-term.ts";

describe("Count", () => {
  const terms = new Terms();
  const [a, b] = [terms.name(), terms.name()];
  const [p, m] = [Count.occurs(a), Count.occurs(b)];
  const n = (value: bigint): Count => Count.known(value);

  it("is one sum of products, in whatever order it was worked out", () => {
    expect(p.plus(m)).toEqual(m.plus(p));
    expect(p.times(m)).toEqual(m.times(p));
    expect(p.plus(m).times(p)).toEqual(p.times(p)!.plus(m.times(p)!));
    expect(p.plus(m)).not.toEqual(p.plus(p));
    expect(p.times(p)).not.toEqual(p);
  });

  it("is a number when nothing in it is unknown", () => {
    expect(n(3n).value).toBe(3n);
    expect(p.plus(p.opposite()).value).toBe(0n);
    expect(p.times(n(0n))!.value).toBe(0n);
    expect(p.value).toBeUndefined();
    expect(p.times(p)!.value).toBeUndefined();
  });

  it("is never zero when a number is left over", () => {
    expect(p.plus(n(1n)).isNeverZero()).toBe(true);
    expect(p.plus(n(1n)).opposite().isNeverZero()).toBe(true);
    // Twice something is never 3, and may be 2.
    expect(p.plus(p).plus(n(-3n)).isNeverZero()).toBe(true);
    expect(p.plus(p).plus(n(-2n)).isNeverZero()).toBe(false);
    expect(p.isNeverZero()).toBe(false);
    expect(p.plus(m.opposite()).isNeverZero()).toBe(false);
    expect(n(0n).isNeverZero()).toBe(false);
  });

  it("is reduced to one of all its multiples", () => {
    const apart = p.plus(m.opposite());
    expect(apart.plus(apart).reduced()).toEqual(apart.opposite().reduced());
    expect(n(0n).reduced().value).toBe(0n);
  });

  it("is no product of more parts than are looked through", () => {
    const wide = Array.from({ length: 70 }, () => Count.occurs(terms.name()))
      .reduce((sum, each) => sum.plus(each));
    expect(wide.times(wide)).toBeUndefined();
    expect(wide.times(p)?.products.length).toBe(70);
  });

  it("is counted of other things once they are replaced", () => {
    expect(p.plus(m).mapped(() => a)).toEqual(p.plus(p));
  });
});
