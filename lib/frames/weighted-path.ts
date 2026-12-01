/** Native weighted occurrence paths, spec a23/12a and 13a. */
import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameCount } from "./frame-count.ts";
import { kdCdSign } from "./kd-signed-xor.ts";

/** An occurrence tree projected to counting-number terminal weights. */
export type WeightedTree = bigint | readonly WeightedTree[];

const MAX_NODES = 262144;
const MAX_DEPTH = 128;
const MAX_WIDTH = 65536;

/** Walk the Size plane, retaining branch arities and every occurrence. */
export function collectWeightedTree(
  source: Frame,
  isEmptyDenum: (source: Frame) => boolean,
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
    if (isEmptyDenum(node)) return Frame.error("$!.empty-denum-path");
    const shape = node.nativeSizeShape();
    if (shape instanceof Frame) return shape;
    if (typeof shape === "bigint") {
      return shape >= 0n ? shape : Frame.error("$!.denum-observations");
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
  return { count, loads };
}

/** Materialize weighted substitution, preserving both recursive hierarchies. */
export function foliateWeighted(a: WeightedTree, b: WeightedTree): Frame {
  let nodes = 0;
  const budget = Frame.error("$!.foliation-product-budget");
  function scale(factor: bigint, node: WeightedTree, depth: number): Frame {
    if (++nodes > MAX_NODES || depth > MAX_DEPTH) return budget;
    if (typeof node === "bigint") return new FrameCount(factor * node);
    const children: Frame[] = [];
    for (const child of node) {
      const result = scale(factor, child, depth + 1);
      if (result.observationError()) return result;
      children.push(result);
    }
    return new FrameArray(children);
  }
  function graft(node: WeightedTree, depth: number): Frame {
    if (typeof node === "bigint") return scale(node, b, depth);
    if (++nodes > MAX_NODES || depth > MAX_DEPTH) return budget;
    const children: Frame[] = [];
    for (const child of node) {
      const result = graft(child, depth + 1);
      if (result.observationError()) return result;
      children.push(result);
    }
    return new FrameArray(children);
  }
  return graft(a, 0);
}
