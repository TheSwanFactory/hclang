/**
 * Whole numbers that are counted from lists with no length (spec a35/11).
 *
 * How often a value occurs in such a list is not known, and is a whole number.
 * A count is a sum of products of those: the elements of two lists joined are
 * counted by a sum, and the pairs of two lists by a product. Two counts are
 * `=` for every list when they are one sum of products, whatever order they
 * were added and multiplied in.
 *
 * A list whose elements are one of two values is a Denum, `p` of the one and
 * `m` of the other. It is held as its two readings, `p + m` and `p - m`, and
 * not as `p` and `m`. A product of either reading is one product, where in `p`
 * and `m` it is as many as there are ways to choose one from each factor. So a
 * Denum is resolved before it is multiplied, and not after (#729).
 *
 * @module
 */
import type { Term } from "./claim-term.ts";

/** A whole number times some readings, of which none is a product of all. */
type Product = { readonly times: bigint; readonly of: readonly Term[] };

/**
 * The operator of `p - m`. Its first part is the term of `p + m`, and the rest
 * are the two values.
 */
export const APART = "apart";

/** How many products a count may be a sum of. */
const MAX_PRODUCTS = 4096;

/** How many products are looked through to see that a count is never 0. */
const MAX_UNRESOLVED = 65536;

export class Count {
  /**
   * The sum of `products`, over `over`. No two are of the same readings, and
   * none is times 0. `over` is a power of 2, and the least there can be.
   */
  private constructor(
    public readonly products: readonly Product[],
    public readonly over = 1n,
  ) {}

  /** A number that is known. */
  public static known(value: bigint): Count {
    return Count.sum([{ times: value, of: [] }]);
  }

  /** How often something occurs, as `term` says. */
  public static occurs(term: Term): Count {
    return Count.sum([{ times: 1n, of: [term] }]);
  }

  /**
   * How often each of two values occurs, where `whole` is how often either does
   * and `apart` is how much more often the first does.
   */
  public static ofTwo(whole: Term, apart: Term): readonly [Count, Count] {
    const half = (times: bigint): Count =>
      Count.sum([{ times: 1n, of: [whole] }, { times, of: [apart] }], 2n);
    return [half(1n), half(-1n)];
  }

  /** The sum of `products` over `over`, with those of the same readings as one. */
  private static sum(products: readonly Product[], over = 1n): Count {
    const sums = new Map<string, Product>();
    for (const each of products) {
      const of = [...each.of].sort((a, b) => a.id - b.id);
      const key = of.map((term) => term.id).join();
      const times = each.times + (sums.get(key)?.times ?? 0n);
      sums.set(key, { times, of });
    }
    const kept = [...sums].filter(([, { times }]) => times !== 0n)
      .sort(([a], [b]) => a < b ? -1 : 1).map(([, each]) => each);
    let by = 1n;
    while (by < over && kept.every(({ times }) => times % (by * 2n) === 0n)) {
      by *= 2n;
    }
    return new Count(
      by === 1n
        ? kept
        : kept.map(({ times, of }) => ({ times: times / by, of })),
      over / by,
    );
  }

  public plus(other: Count): Count {
    const over = this.over > other.over ? this.over : other.over;
    return Count.sum(
      [this, other].flatMap((each) =>
        each.products.map(({ times, of }) => ({
          times: times * (over / each.over),
          of,
        }))
      ),
      over,
    );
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
      this.over * other.over,
    );
  }

  public opposite(): Count {
    return Count.sum(
      this.products.map(({ times, of }) => ({ times: -times, of })),
      this.over,
    );
  }

  /** The number this is, when it is known. */
  public get value(): bigint | undefined {
    if (this.products.length === 0) return 0n;
    const [only, ...more] = this.products;
    return more.length === 0 && only.of.length === 0 ? only.times : undefined;
  }

  /** This with each reading replaced by what `on` answers for it. */
  public mapped(on: (term: Term) => Term): Count {
    return Count.sum(
      this.products.map(({ times, of }) => ({ times, of: of.map(on) })),
      this.over,
    );
  }

  /**
   * Whether this is never 0. Nothing occurs less than no times, so a sum with a
   * number in it, and nothing taken from it, is not. Nor is one whose number is
   * no multiple of what all the rest is a multiple of. Both are asked of the
   * occurrences, since a difference of two may be below 0.
   */
  public isNeverZero(): boolean {
    // With no occurrences at all, both readings are 0 too.
    if (this.products.every(({ of }) => of.length > 0)) return false;
    const products = this.unresolved();
    if (!products) return false;
    const number = products.find(({ of }) => of.length === 0)!.times;
    if (products.every(({ times }) => (times > 0n) === (number > 0n))) {
      return true;
    }
    return number %
        Count.divisor(products.filter(({ of }) => of.length > 0)) !==
      0n;
  }

  /**
   * This in occurrences, unless they are too many: `p + m` for each whole and
   * `p - m` for each that is apart. The term of the whole then stands for `p`,
   * and the term of the other for `m`.
   */
  private unresolved(): readonly Product[] | undefined {
    const seconds = new Map(
      this.products.flatMap(({ of }) => of).filter(({ op }) => op === APART)
        .map((apart) => [apart.parts[0], apart]),
    );
    const isOfTwo = (term: Term): boolean =>
      term.op === APART || seconds.has(term);
    const size = this.products.reduce(
      (sum, { of }) => sum + 2 ** of.filter(isOfTwo).length,
      0,
    );
    if (size > MAX_UNRESOLVED) return undefined;
    const products = this.products.flatMap(({ times, of }) =>
      of.reduce<Product[]>((some, term) => {
        const isApart = term.op === APART;
        const first = isApart ? term.parts[0] : term;
        const second = seconds.get(first);
        return some.flatMap((each) => [
          { times: each.times, of: [...each.of, first] },
          ...(second
            ? [{
              times: isApart ? -each.times : each.times,
              of: [...each.of, second],
            }]
            : []),
        ]);
      }, [{ times, of: [] }])
    );
    // A count of occurrences is of whole numbers of them, so nothing is over.
    return Count.sum(products, this.over).products;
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
