import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { APART, Count } from "./claim-count.ts";
import { type Term, Terms } from "./claim-term.ts";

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

  describe("of two values", () => {
    const denum = (): {
      sides: readonly [Count, Count];
      whole: Term;
      apart: Term;
    } => {
      const whole = terms.name();
      const apart = terms.of(APART, whole, a, b);
      return { sides: Count.ofTwo(whole, apart), whole, apart };
    };
    const value = ([one, other]: readonly [Count, Count]): Count =>
      one.plus(other.opposite());

    it("is held as its two readings", () => {
      const { sides, whole, apart } = denum();
      expect(sides[0].plus(sides[1])).toEqual(Count.occurs(whole));
      expect(value(sides)).toEqual(Count.occurs(apart));
      expect(sides[0].plus(sides[0].opposite()).value).toBe(0n);
      expect(sides[0]).not.toEqual(sides[1]);
    });

    it("is one product for each reading, however many are multiplied", () => {
      const each = Array.from({ length: 20 }, denum);
      const all = (of: (sides: readonly [Count, Count]) => Count): Count =>
        each.reduce((so, { sides }) => so.times(of(sides))!, n(1n));
      expect(all(value).products.length).toBe(1);
      expect(all(([one, other]) => one.plus(other)).products.length).toBe(1);
    });

    it("is never zero by its occurrences, as a difference may be below 0", () => {
      const { sides } = denum();
      const [one, other] = sides;
      expect(one.plus(n(1n)).isNeverZero()).toBe(true);
      expect(one.plus(one).plus(n(-3n)).isNeverZero()).toBe(true);
      expect(value(sides).plus(n(1n)).isNeverZero()).toBe(false);
      expect(value(sides).times(value(sides))!.plus(n(1n)).isNeverZero())
        .toBe(false);
      expect(one.times(other)!.plus(n(1n)).isNeverZero()).toBe(true);
      // Too many to look through, so it is not said.
      const many = Array.from({ length: 17 }, () => value(denum().sides))
        .reduce((so, each) => so.times(each)!);
      expect(many.plus(many).plus(n(1n)).isNeverZero()).toBe(false);
    });

    it("says what the occurrences say, for any sums and products", () => {
      let seed = 729;
      const below = (limit: number): number => {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        return Math.floor(seed / 65536) % limit;
      };
      const rows = [denum(), denum()];
      const numbers = [0n, 1n, 2n, 3n];
      const given = numbers.flatMap((p) =>
        numbers.flatMap((m) =>
          numbers.flatMap((q) => numbers.map((o) => [[p, m], [q, o]]))
        )
      );
      type Both = { count: Count; at: bigint[] };
      const leaf = (): Both => {
        const [row, side] = [below(2), below(3)];
        const known = BigInt(below(5) - 2);
        return side === 2 ? { count: n(known), at: given.map(() => known) } : {
          count: rows[row].sides[side],
          at: given.map((g) => g[row][side]),
        };
      };
      const made = (depth: number): Both => {
        if (depth === 0) return leaf();
        const [one, other] = [made(depth - 1), made(depth - 1)];
        const op = below(3);
        return {
          count: op === 0
            ? one.count.plus(other.count)
            : op === 1
            ? one.count.plus(other.count.opposite())
            : one.count.times(other.count)!,
          at: one.at.map((x, i) =>
            op === 0
              ? x + other.at[i]
              : op === 1
              ? x - other.at[i]
              : x * other.at[i]
          ),
        };
      };
      /** What `count` is, where the rows have these. */
      const called = (count: Count, g: bigint[][]): bigint => {
        const sum = count.products.reduce(
          (so, { times, of }) =>
            so + of.reduce((product, term) => {
              const row = rows.findIndex(({ whole, apart }) =>
                term === whole || term === apart
              );
              const [p, m] = g[row];
              return product * (term === rows[row].whole ? p + m : p - m);
            }, times),
          0n,
        );
        expect(sum % count.over).toBe(0n);
        return sum / count.over;
      };
      let never = 0;
      for (let at = 0; at < 600; at++) {
        const { count, at: values } = made(1 + below(3));
        expect(given.map((g) => called(count, g))).toEqual(values);
        if (count.value !== undefined) {
          expect(values.every((each) => each === count.value)).toBe(true);
        } else expect(new Set(values).size).toBeGreaterThan(1);
        if (count.isNeverZero()) {
          never++;
          expect(values).not.toContain(0n);
        }
      }
      expect(never).toBeGreaterThan(50);
    });
  });
});
