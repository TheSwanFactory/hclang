/**
 * Path readings and weighted Foliation, as spec a23 records 11, 12a and 13
 * define them. Experimental: nothing in the shipped runtime calls this module.
 *
 * A tree is a counting-number leaf or an ordered list of trees. The readings
 * deposit each leaf's weight at the load named by its path, under one of two
 * address laws on a common width of `n` loads:
 *
 * - untwisted: `i ⋆ j = i ⊕ j`;
 * - twisted (KD): `i ⋆ j = (u ⊕ v) + (s ⊕ t ⊕ θ(u, v))·d`, as
 *   `kdMultiplyLoads` routes slot pairs.
 *
 * @module
 */
import { kdCdSign } from "../../lib/frames/kd-signed-xor.ts";

/** A weighted occurrence tree: a counting-number leaf or a list of trees. */
export type Tree = bigint | readonly Tree[];

/** Which address law a reading composes path indices with. */
export type Routing = "untwisted" | "twisted";

/** The least power of two that is at least `n`. */
export function powerOfTwo(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

/** The length of the longest list in a tree, or 1 for a bare leaf. */
export function longestList(tree: Tree): number {
  if (typeof tree === "bigint") return 1;
  return Math.max(tree.length, ...tree.map(longestList));
}

/** The common width of trees: the least power of two, at least 2, holding every list. */
export function commonWidth(...trees: Tree[]): number {
  return Math.max(2, ...trees.map((tree) => powerOfTwo(longestList(tree))));
}

/**
 * The load that index `i` of a list of `length` occupies at width `width`.
 * The list is read as a Denum of `length` loads, completed to a power of two,
 * and each half is embedded separately, as `kdEmbedLoads` does.
 */
export function embedIndex(i: number, length: number, width: number): number {
  const own = Math.max(2, powerOfTwo(length));
  return i < own / 2 ? i : i - own / 2 + width / 2;
}

/** The product of two loads under an address law, at width `width`. */
export function composeLoads(
  x: number,
  y: number,
  width: number,
  routing: Routing,
): number {
  const d = width / 2;
  const u = x % d;
  const v = y % d;
  const s = x >= d ? 1 : 0;
  const t = y >= d ? 1 : 0;
  const twist = routing === "twisted" ? kdCdSign(BigInt(u), BigInt(v)) : 0;
  return (u ^ v) + (s ^ t ^ twist) * d;
}

/**
 * Read a tree: deposit each leaf's weight at the left fold of its path's
 * embedded indices. This is `.##*` (untwisted) or `.##^` (twisted).
 */
export function readTree(
  tree: Tree,
  routing: Routing,
  width: number = commonWidth(tree),
): bigint[] {
  const loads = Array<bigint>(width).fill(0n);
  const walk = (node: Tree, slot: number): void => {
    if (typeof node === "bigint") {
      loads[slot] += node;
      return;
    }
    node.forEach((child, i) =>
      walk(
        child,
        composeLoads(slot, embedIndex(i, node.length, width), width, routing),
      )
    );
  };
  walk(tree, 0);
  return loads;
}

/** Magnitude: the sum of a tree's leaf weights, `.##`. */
export function magnitude(tree: Tree): bigint {
  if (typeof tree === "bigint") return tree;
  return tree.reduce<bigint>((sum, child) => sum + magnitude(child), 0n);
}

/** Keep `tree`'s shape and multiply every leaf weight by `factor`. */
export function scale(factor: bigint, tree: Tree): Tree {
  if (typeof tree === "bigint") return factor * tree;
  return tree.map((child) => scale(factor, child));
}

/** Weighted Foliation (record 12a §2.2): scale a copy of `b` into every leaf of `a`. */
export function foliate(a: Tree, b: Tree): Tree {
  if (typeof a === "bigint") return scale(a, b);
  return a.map((child) => foliate(child, b));
}

/** The untwisted load product: XOR convolution of two load lists of one width. */
export function xorProduct(
  x: readonly bigint[],
  y: readonly bigint[],
): bigint[] {
  const out = Array<bigint>(x.length).fill(0n);
  x.forEach((p, i) => y.forEach((q, j) => (out[i ^ j] += p * q)));
  return out;
}

/** Whether two load lists are equal, entry by entry. */
export function sameLoads(
  x: readonly bigint[],
  y: readonly bigint[],
): boolean {
  return x.length === y.length && x.every((value, i) => value === y[i]);
}

/** A seeded generator of floats in [0, 1), so every run sees the same trees. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A random list of depth at most `depth`, with lists of 1 to `longest`
 * elements and leaf weights from 0 to 4.
 */
export function randomList(
  random: () => number,
  depth: number,
  longest: number,
): Tree[] {
  const length = 1 + Math.floor(random() * longest);
  return Array.from({ length }, () => randomTree(random, depth - 1, longest));
}

function randomTree(
  random: () => number,
  depth: number,
  longest: number,
): Tree {
  if (depth <= 0 || random() < 0.4) return BigInt(Math.floor(random() * 5));
  return randomList(random, depth, longest);
}

/** Whether every element of a list is a leaf. */
export function isFlat(tree: readonly Tree[]): boolean {
  return tree.every((child) => typeof child === "bigint");
}
