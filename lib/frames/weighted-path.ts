/** Universal weighted occurrence traversal, spec a23/16. */
import { Frame } from "./frame.ts";
import { exceedsBudget, overBudget } from "./size-budget.ts";

/** An occurrence tree projected to counting-number terminal weights. */
export type WeightedTree = bigint | readonly WeightedTree[];

// Bound recursive Size observation: the one budget on the nodes, and a depth.
const MAX_DEPTH = 128; // Root depth is zero; depth counts edges.
const MAX_WIDTH = 65536;

/**
 * Walk the Size plane, retaining branch arities and every occurrence.
 *
 * @param asked The operator that asked, which a refusal over the budget names.
 */
export function collectWeightedTree(
  source: Frame,
  asked: string,
  onLeaf?: (value: Frame) => void,
): WeightedTree | Frame {
  const active = new Set<Frame>();
  let nodes = 0;
  function walk(value: Frame, depth: number): WeightedTree | Frame {
    const node = value.referent();
    const failure = node.observationError();
    if (failure) return failure;
    if (active.has(node)) return Frame.error("$!.cyclic-aggregate .##");
    // A walk too deep is refused for its depth, as one too wide is for its
    // width: its size may be one element.
    if (depth > MAX_DEPTH) return Frame.error("$!.branch-depth");
    if (exceedsBudget(++nodes)) return overBudget(asked);
    const shape = node.nativeSizeShape();
    if (shape instanceof Frame) return shape;
    if (typeof shape === "bigint") {
      if (shape < 0n) return Frame.error("$!.denum-observations");
      onLeaf?.(value);
      return shape;
    }
    if (shape.length > MAX_WIDTH) return Frame.error("$!.branch-width");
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

/** Enumerate actual terminal occurrences in Size order, not their weights. */
export function weightedLeaves(
  source: Frame,
  asked: string,
): Frame[] | Frame {
  const leaves: Frame[] = [];
  const tree = collectWeightedTree(source, asked, (leaf) => leaves.push(leaf));
  return tree instanceof Frame ? tree : leaves;
}
