/** Native weighted occurrence paths, spec a23/12a and 13a. */
import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameCount } from "./frame-count.ts";
import { kdCdSign } from "./kd-signed-xor.ts";

/** An occurrence tree projected to counting-number terminal weights. */
export type WeightedTree = bigint | readonly WeightedTree[];

// A materialized product must fit the same limits as an observed operand.
const MAX_NODES = 262144;
const MAX_DEPTH = 128; // Root depth is zero; depth counts edges.
const MAX_WIDTH = 65536;

/** Walk the Size plane, retaining branch arities and every occurrence. */
export function collectWeightedTree(
  source: Frame,
  onLeaf?: (value: Frame) => void,
): WeightedTree | Frame {
  const active = new Set<Frame>();
  let nodes = 0;
  function walk(value: Frame, depth: number): WeightedTree | Frame {
    const node = value.referent();
    const failure = node.observationError();
    if (failure) return failure;
    if (active.has(node)) return Frame.error("$!.cyclic-aggregate .##");
    if (++nodes > MAX_NODES || depth > MAX_DEPTH) {
      return Frame.error("$!.weighted-path-budget");
    }
    const shape = node.nativeSizeShape();
    if (shape instanceof Frame) return shape;
    if (typeof shape === "bigint") {
      if (shape < 0n) return Frame.error("$!.denum-observations");
      onLeaf?.(value);
      return shape;
    }
    if (shape.length > MAX_WIDTH) return Frame.error("$!.denum-kd-capacity");
    active.add(node);
    try {
      const children: WeightedTree[] = [];
      for (const child of shape) {
        const tree = walk(child, depth + 1);
        if (tree instanceof Frame) return tree;
        children.push(tree);
      }
      return children;
    } finally {
      active.delete(node);
    }
  }
  return walk(source, 0);
}

function completedWidth(length: number): number {
  let width = 1;
  while (width < length) width *= 2;
  return width;
}

function treeWidth(tree: WeightedTree): number {
  if (typeof tree === "bigint") return 1;
  let width = completedWidth(tree.length);
  for (const child of tree) width = Math.max(width, treeWidth(child));
  return width;
}

/** Include the locally completed address without moving its orientation. */
function embedIndex(index: number, length: number, width: number): number {
  const own = completedWidth(length);
  if (own === 1 || index < own / 2) return index;
  return index - own / 2 + width / 2;
}

function route(
  i: number,
  j: number,
  width: number,
  twisted: boolean,
): number {
  if (!twisted || width === 1) return i ^ j;
  const d = width / 2;
  const u = i % d;
  const v = j % d;
  const twist = kdCdSign(BigInt(u), BigInt(v));
  return (i ^ j) ^ (twist * d);
}

/** Read bare-tree paths by left fold, not by inferred construction history. */
export function readWeightedPaths(
  tree: WeightedTree,
  twisted: boolean,
): { count: bigint; loads: bigint[] } | Frame {
  const width = treeWidth(tree);
  if (width > MAX_WIDTH) return Frame.error("$!.denum-kd-capacity");
  const loads = Array<bigint>(width).fill(0n);
  let count = 0n;
  function walk(node: WeightedTree, slot: number): void {
    if (typeof node === "bigint") {
      loads[slot] += node;
      count++;
      return;
    }
    node.forEach((child, i) => {
      walk(
        child,
        route(slot, embedIndex(i, node.length, width), width, twisted),
      );
    });
  }
  walk(tree, 0);
  return { count, loads: count === 0n ? [] : loads };
}

/** Count the nodes, terminals and maximum path length of a collected tree. */
function treeExtent(
  tree: WeightedTree,
): { nodes: number; leaves: number; depth: number; leafDepth: number } {
  if (typeof tree === "bigint") {
    return { nodes: 1, leaves: 1, depth: 0, leafDepth: 0 };
  }
  let nodes = 1;
  let leaves = 0;
  let depth = 0;
  let leafDepth = -1;
  for (const child of tree) {
    const extent = treeExtent(child);
    nodes += extent.nodes;
    leaves += extent.leaves;
    depth = Math.max(depth, 1 + extent.depth);
    if (extent.leaves > 0) {
      leafDepth = Math.max(leafDepth, 1 + extent.leafDepth);
    }
  }
  return { nodes, leaves, depth, leafDepth };
}

/**
 * Materialize weighted substitution, preserving both recursive hierarchies.
 * Inputs have passed the collection limits. Reject a product that would
 * exceed those same limits before allocating any of its grafts.
 */
export function foliateWeighted(
  a: WeightedTree,
  b: WeightedTree,
  emptyDenum: () => Frame,
): Frame {
  const x = treeExtent(a);
  const y = treeExtent(b);
  // Every A terminal is replaced by all of B. Branch arities do not grow.
  const nodes = x.nodes - x.leaves + x.leaves * y.nodes;
  const depth = x.leaves === 0
    ? x.depth
    : Math.max(x.depth, x.leafDepth + y.depth);
  if (nodes > MAX_NODES || depth > MAX_DEPTH) {
    return Frame.error("$!.foliation-product-budget");
  }

  // Empty branches are actual zero-arity Denums, never ordinary [] leaves.
  function branch(
    children: readonly WeightedTree[],
    transform: (child: WeightedTree) => Frame,
  ): Frame {
    if (children.length === 0) return emptyDenum();
    const values: Frame[] = [];
    for (const child of children) {
      const value = transform(child);
      const failure = value.observationError();
      if (failure) return failure;
      values.push(value);
    }
    return new FrameArray(values);
  }
  function scale(factor: bigint, node: WeightedTree): Frame {
    if (typeof node === "bigint") return new FrameCount(factor * node);
    return branch(node, (child) => scale(factor, child));
  }
  function graft(node: WeightedTree): Frame {
    if (typeof node === "bigint") return scale(node, b);
    return branch(node, graft);
  }
  return graft(a);
}

/** Enumerate actual terminal occurrences in Size order, not their weights. */
export function weightedLeaves(source: Frame): Frame[] | Frame {
  const leaves: Frame[] = [];
  const tree = collectWeightedTree(source, (leaf) => leaves.push(leaf));
  return tree instanceof Frame ? tree : leaves;
}
