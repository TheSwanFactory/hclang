/** Shtuka 002.11: joint occurrences on finite passive arrays and Count tallies.
 *
 * The positional tree preserves the branching of both operands. A terminal
 * is one relation record, not two positional children. For a Count terminal
 * the ordinal domain is 0..max(1,n)-1, represented compactly as a range;
 * the ordered Cartesian relation is retained without expanding that range.
 * The Size declaration caches the cardinality of the retained relation.
 * Other weighted kinds still need intrinsic domains.
 */
import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameCount } from "./frame-count.ts";

const MAX_NODES = 262144;
const MAX_DEPTH = 128;

interface Tree {
  readonly value: Frame;
  readonly children: readonly Tree[];
  readonly tally: bigint;
}

/** A compact finite ordered relation. The domain factors are explicit, not
 * inferred from an arbitrary declared Size. */
function jointTally(value: FrameArray): bigint | undefined {
  const left = value.get_here("leftTally").referent();
  const right = value.get_here("rightTally").referent();
  const size = value.get_here("##").referent();
  if (
    !(left instanceof FrameCount) || !(right instanceof FrameCount) ||
    !(size instanceof FrameCount) || left.data === 0n || right.data === 0n ||
    value.get_here("left").is.missing || value.get_here("right").is.missing ||
    value.elements().length !== 0 || size.data !== left.data * right.data
  ) {
    return undefined;
  }
  return left.data * right.data;
}

export function jointProduct(left: FrameArray, right: FrameArray): Frame {
  let nodes = 0;
  const active = new Set<Frame>();
  const budget = () => Frame.error("$!.joint-product-budget");
  const domain = () => Frame.error("$!.joint-product-domain");
  function plan(value: Frame, depth: number): Tree | Frame {
    const node = value.referent();
    const failure = node.observationError();
    if (failure) return failure;
    if (active.has(node)) return Frame.error("$!.cyclic-aggregate .##");
    if (++nodes > MAX_NODES || depth > MAX_DEPTH) return budget();
    if (node instanceof FrameCount) {
      return {
        value: node,
        children: [],
        tally: node.data === 0n ? 1n : node.data,
      };
    }
    if (
      !(node instanceof FrameArray) || node.hasDeclaredParent() ||
      node.is.source === true || !node.get_here("#").is.missing
    ) return domain();
    if (!node.get_here("##").is.missing) {
      const tally = jointTally(node);
      return tally === undefined
        ? domain()
        : { value: node, children: [], tally };
    }
    active.add(node);
    try {
      const children: Tree[] = [];
      for (const item of node.elements()) {
        const child = plan(item, depth + 1);
        if (child instanceof Frame) return child;
        children.push(child);
      }
      return { value: node, children, tally: 1n };
    } finally {
      active.delete(node);
    }
  }
  // A zero immediate encounter domain absorbs without walking children.
  if (left.elements().length === 0 || right.elements().length === 0) {
    return new FrameArray([]);
  }
  const a = plan(left, 0);
  if (a instanceof Frame) return a;
  const b = plan(right, 0);
  if (b instanceof Frame) return b;
  if (a.children.length * b.children.length > MAX_NODES) return budget();
  const path = (indices: readonly number[]) =>
    new FrameArray(indices.map((i) => new FrameCount(BigInt(i))));
  function join(
    x: Tree,
    y: Tree,
    p: number[],
    q: number[],
    depth: number,
  ): Frame {
    if (++nodes > MAX_NODES || depth > MAX_DEPTH) return budget();
    if (x.children.length || y.children.length) {
      const useLeft = x.children.length !== 0;
      const row = useLeft ? x.children : y.children;
      const children: Frame[] = [];
      for (let i = 0; i < row.length; i++) {
        const child = useLeft
          ? join(row[i], y, [...p, i], q, depth + 1)
          : join(x, row[i], p, [...q, i], depth + 1);
        if (child.isError()) return child;
        children.push(child);
      }
      const result = new FrameArray(children);
      result.set("left", x.value);
      result.set("right", y.value);
      return result;
    }
    const result = new FrameArray([]);
    result.set("left", x.value);
    result.set("right", y.value);
    result.set("leftPath", path(p));
    result.set("rightPath", path(q));
    // The factors define a replayable ordinal product even for Count zero,
    // whose intrinsic occurrence domain is the singleton unit.
    result.set("leftTally", new FrameCount(x.tally));
    result.set("rightTally", new FrameCount(y.tally));
    if (x.tally * y.tally !== 1n) {
      result.set("##", new FrameCount(x.tally * y.tally));
    }
    return result;
  }
  const out: Frame[] = [];
  for (let i = 0; i < a.children.length; i++) {
    for (let j = 0; j < b.children.length; j++) {
      const child = join(a.children[i], b.children[j], [i], [j], 0);
      if (child.isError()) return child;
      out.push(child);
    }
  }
  return new FrameArray(out);
}
