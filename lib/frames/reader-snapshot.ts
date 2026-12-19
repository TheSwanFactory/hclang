import type { Frame } from "./frame.ts";
import { Loan } from "./loan.ts";
import {
  type Edge,
  incomingGraph,
  install,
  storedAt,
} from "./snapshot-graph.ts";
import {
  guardAccess,
  nameRootRole,
  noteRead,
  refuseCommitUnderProbe,
  releaseHoldings,
} from "./reference-tracking.ts";

/**
 * Snapshot the structural paths to this validated symbolic write. All shells
 * are allocated before rewiring, and each original has at most one shell.
 * The declared-parent and element planes retain their exact slot addresses.
 */
export function splitReaders(target: Frame): void {
  if (!target.ownsIdentity()) return;
  const roots: Edge[] = [];
  const pending = new Map<Loan, Set<Frame>>();
  const { edges } = incomingGraph(target, (edge) => {
    const { child, holding, stored } = edge;
    const owner = holding.holder;
    const role = holding.kind === "member"
      ? nameRootRole(owner, holding.key)
      : undefined;
    const loan = role === true
      ? Loan.at(owner, holding.key, stored)
      : undefined;
    if (
      role === false || loan?.pending(child) || Loan.borrowedEdge(owner, child)
    ) {
      roots.push(edge);
      if (loan?.pending(child)) {
        let values = pending.get(loan);
        if (!values) pending.set(loan, values = new Set());
        values.add(child);
      }
    }
  });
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
  for (const [loan, originals] of pending) {
    for (const before of originals) {
      loan.followSnapshot(before, copies.get(before)!);
    }
  }
}
