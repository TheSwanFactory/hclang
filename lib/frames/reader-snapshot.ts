import type { Frame } from "./frame.ts";
import type { FrameArray } from "./frame-array.ts";
import type { FrameHandle } from "./frame-handle.ts";
import { Loan } from "./loan.ts";
import {
  guardAccess,
  holdersOf,
  type Holding,
  nameRootRole,
  noteRead,
  refuseCommitUnderProbe,
  releaseHoldings,
} from "./reference-tracking.ts";

type Edge = { child: Frame; holding: Holding; stored: Frame };

function storedAt(owner: Frame, holding: Holding): Frame | undefined {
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

function install(owner: Frame, edge: Edge, copy: Frame): void {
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

/**
 * Snapshot the structural paths to this validated symbolic write. All shells
 * are allocated before rewiring, and each original has at most one shell.
 * The declared-parent and element planes retain their exact slot addresses.
 */
export function splitReaders(target: Frame): void {
  if (!target.ownsIdentity()) return;
  const edges = new Map<Frame, Edge[]>();
  const roots: Edge[] = [];
  const pending = new Map<Loan, Frame>();
  const seen = new Set<Frame>();
  const todo = [target];
  while (todo.length) {
    const child = todo.pop()!;
    if (seen.has(child)) continue;
    seen.add(child);
    for (const holding of holdersOf(child)) {
      const owner = holding.holder;
      const stored = storedAt(owner, holding);
      if (!stored || stored.referent() !== child) continue;
      const edge = { child, holding, stored };
      const role = holding.kind === "member"
        ? nameRootRole(owner, holding.key)
        : undefined;
      const loan = role === true
        ? Loan.at(owner, holding.key, stored)
        : undefined;
      if (
        role === false || loan?.pending() || Loan.borrowedEdge(owner, child)
      ) {
        roots.push(edge);
        if (loan?.pending()) pending.set(loan, child);
      }
      if (!owner.ownsIdentity()) continue;
      let children = edges.get(owner);
      if (!children) edges.set(owner, children = []);
      children.push(edge);
      todo.push(owner);
    }
  }
  if (roots.length === 0) return;

  // Only nodes on a discovered path from a protected root to the target
  // need copying. All paths share the same memo, including back-edges.
  const copies = new Map<Frame, Frame>();
  const needed = roots.map((root) => root.child);
  try {
    while (needed.length) {
      const original = needed.pop()!;
      if (copies.has(original)) continue;
      guardAccess(original, "read");
      noteRead(original);
      const copy = original.instanceCopy();
      if (copy === original) {
        throw new Error("snapshot requires an instance copy");
      }
      copies.set(original, copy);
      for (const edge of edges.get(original) ?? []) needed.push(edge.child);
    }
    for (const [original, copy] of copies) {
      for (const edge of edges.get(original) ?? []) {
        const redirect = copies.get(edge.child);
        if (redirect) install(copy, edge, redirect);
      }
    }
    // Certify every existing owner and validate every exact slot before
    // publishing any redirect. No user effect is delivered by these edits.
    for (const edge of roots) {
      const owner = edge.holding.holder;
      refuseCommitUnderProbe(owner);
      guardAccess(owner, "write");
      if (storedAt(owner, edge.holding) !== edge.stored) {
        throw new Error("stale reader slot");
      }
    }
  } catch (error) {
    for (const copy of copies.values()) releaseHoldings(copy);
    throw error;
  }
  for (const edge of roots) {
    install(edge.holding.holder, edge, copies.get(edge.child)!);
  }
  for (const [loan, before] of pending) {
    loan.followSnapshot(before, copies.get(before)!);
  }
}
