/**
 * Whole numbers that are counted from lists with no length (spec a35/11).
 *
 * How often a value occurs in such a list is not known, and is a whole number.
 * A count is a sum of products of those: the elements of two lists joined are
 * counted by a sum, and the pairs of two lists by a product. Two counts are
 * `=` for every list when they are one sum of products, whatever order they
 * were added and multiplied in.
 *
 * @module
 */
import type { Term } from "./claim-term.ts";

/** A whole number times some occurrences, of which none is a product of all. */
type Product = { readonly times: bigint; readonly of: readonly Term[] };

/** How many products a count may be a sum of. */
const MAX_PRODUCTS = 4096;

export class Count {
  /** No two are of the same occurrences, and none is times 0. */
  private constructor(public readonly products: readonly Product[]) {}

  /** A number that is known. */
  public static known(value: bigint): Count {
    return Count.sum([{ times: value, of: [] }]);
  }

  /** How often something occurs, as `term` says. */
  public static occurs(term: Term): Count {
    return Count.sum([{ times: 1n, of: [term] }]);
  }

  /** The sum of `products`, with those of the same occurrences as one. */
  private static sum(products: readonly Product[]): Count {
    const sums = new Map<string, Product>();
    for (const each of products) {
      const of = [...each.of].sort((a, b) => a.id - b.id);
      const key = of.map((term) => term.id).join();
      const times = each.times + (sums.get(key)?.times ?? 0n);
      sums.set(key, { times, of });
    }
    return new Count(
      [...sums].filter(([, { times }]) => times !== 0n)
        .sort(([a], [b]) => a < b ? -1 : 1).map(([, each]) => each),
    );
  }

  public plus(other: Count): Count {
    return Count.sum([...this.products, ...other.products]);
  }

  public times(other: Count): Count | undefined {
    if (this.products.length * other.products.length > MAX_PRODUCTS) {
      return undefined;
    }
    return Count.sum(
      this.products.flatMap((one) =>
        other.products.map((two) => ({
          times: one.times * two.times,
          of: [...one.of, ...two.of],
        }))
      ),
    );
  }

  public opposite(): Count {
    return Count.sum(
      this.products.map(({ times, of }) => ({ times: -times, of })),
    );
  }

  /** The number this is, when it is known. */
  public get value(): bigint | undefined {
    if (this.products.length === 0) return 0n;
    const [only, ...more] = this.products;
    return more.length === 0 && only.of.length === 0 ? only.times : undefined;
  }

  /** This with each occurrence replaced by what `on` answers for it. */
  public mapped(on: (term: Term) => Term): Count {
    return Count.sum(
      this.products.map(({ times, of }) => ({ times, of: of.map(on) })),
    );
  }

  /**
   * Whether this is never 0. Nothing occurs less than no times, so a sum with a
   * number in it, and nothing taken from it, is not. Nor is one whose number is
   * no multiple of what all the rest is a multiple of.
   */
  public isNeverZero(): boolean {
    const number = this.products.find(({ of }) => of.length === 0)?.times ?? 0n;
    if (number === 0n) return false;
    if (this.products.every(({ times }) => (times > 0n) === (number > 0n))) {
      return true;
    }
    return number % Count.divisor(
          this.products.filter(({ of }) => of.length > 0),
        ) !== 0n;
  }

  /** This over what every product in it is a multiple of, the first above 0. */
  public reduced(): Count {
    if (this.products.length === 0) return this;
    const all = Count.divisor(this.products);
    const by = this.products[0].times < 0n ? -all : all;
    return new Count(
      this.products.map(({ times, of }) => ({ times: times / by, of })),
    );
  }

  private static divisor(products: readonly Product[]): bigint {
    let all = 0n;
    for (const { times } of products) {
      let [one, other] = [all, times < 0n ? -times : times];
      while (other !== 0n) [one, other] = [other, one % other];
      all = one;
    }
    return all;
  }
}
