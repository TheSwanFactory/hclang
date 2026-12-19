import type { Frame } from "./frame.ts";
import type { FrameArray } from "./frame-array.ts";
import type { FrameHandle } from "./frame-handle.ts";
import { holdersOf, type Holding } from "./reference-tracking.ts";

export type Edge = { child: Frame; holding: Holding; stored: Frame };

export function storedAt(owner: Frame, holding: Holding): Frame | undefined {
  switch (holding.kind) {
    case "member":
      return owner.meta[holding.key];
    case "element":
      return owner.asArray()[Number(holding.key)];
    case "parent":
      return owner.parent;
  }
}

/** An element can hold a projection rather than the underlying frame. */
function redirected(stored: Frame, copy: Frame): Frame {
  return (stored as FrameHandle).redirectedTo?.(copy) ?? copy;
}

export function install(owner: Frame, edge: Edge, copy: Frame): void {
  const { holding, stored } = edge;
  const value = redirected(stored, copy);
  switch (holding.kind) {
    case "member":
      owner.redirectMemberSlot(holding.key, stored, value);
      break;
    case "element":
      (owner as FrameArray).redirectElementSlot(
        Number(holding.key),
        stored,
        value,
      );
      break;
    case "parent":
      owner.redirectParentSlot(stored, value);
  }
}

/** The inverse-reachable structural graph of a write target. */
export function incomingGraph(
  targets: readonly Frame[],
  visit?: (edge: Edge) => void,
): { edges: Map<Frame, Edge[]>; seen: Set<Frame> } {
  const edges = new Map<Frame, Edge[]>();
  const seen = new Set<Frame>();
  const todo = [...targets];
  while (todo.length) {
    const child = todo.pop()!;
    if (seen.has(child)) continue;
    seen.add(child);
    for (const holding of holdersOf(child)) {
      const owner = holding.holder;
      const stored = storedAt(owner, holding);
      if (!stored || stored.referent() !== child) continue;
      const edge = { child, holding, stored };
      visit?.(edge);
      if (!owner.ownsIdentity()) continue;
      let children = edges.get(owner);
      if (!children) edges.set(owner, children = []);
      children.push(edge);
      todo.push(owner);
    }
  }
  return { edges, seen };
}
