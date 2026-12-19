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

export type ReaderSplit = {
  validate: () => void;
  publish: () => void;
  discard: () => void;
};

/** Discover the exact same protected roots for planning and certification. */
function readerGraph(
  targets: readonly Frame[],
  isWriterSlot: (edge: Edge) => boolean,
): {
  roots: Edge[];
  pending: Map<Loan, Set<Frame>>;
  edges: Map<Frame, Edge[]>;
} {
  const roots: Edge[] = [];
  const pending = new Map<Loan, Set<Frame>>();
  const { edges } = incomingGraph(
    targets.filter((target) => target.ownsIdentity()),
    (edge) => {
      if (isWriterSlot(edge)) return;
      const { child, holding, stored } = edge;
      const owner = holding.holder;
      const role = holding.kind === "member"
        ? nameRootRole(owner, holding.key)
        : undefined;
      // A lexical name root or a structural slot can belong to a loan (Q21).
      const loan = role === true || holding.kind !== "parent"
        ? Loan.atSlot(owner, holding.kind, holding.key, stored)
        : undefined;
      if (
        role === false || loan?.pending(child) ||
        Loan.borrowedEdge(owner, child)
      ) {
        roots.push(edge);
        if (loan?.pending(child)) {
          let values = pending.get(loan);
          if (!values) pending.set(loan, values = new Set());
          values.add(child);
        }
      }
    },
  );
  return { roots, pending, edges };
}

/** Existing identities the reader split will read or redirect. No allocation
 * of snapshot frames, slot changes, or effects occurs during certification.
 */
export function readerSplitAccess(target: Frame): {
  reads: Set<Frame>;
  writes: Set<Frame>;
} {
  const { roots, edges } = readerGraph([target], () => false);
  const reads = new Set<Frame>();
  const writes = new Set(roots.map((root) => root.holding.holder));
  const todo = roots.map((root) => root.child);
  while (todo.length) {
    const original = todo.pop()!;
    if (reads.has(original)) continue;
    reads.add(original);
    for (const edge of edges.get(original) ?? []) todo.push(edge.child);
  }
  return { reads, writes };
}

/**
 * Prepare the reader snapshots of all live frames a commit will change.
 * This does not publish, so a loan can include its existing slot owners in
 * the same preflight and discard everything when its candidate write fails.
 * Slots already scheduled to become writer-domain edges are not readers.
 */
export function prepareReaderSplit(
  targets: readonly Frame[],
  isWriterSlot: (edge: Edge) => boolean = () => false,
): ReaderSplit {
  const { roots, pending, edges } = readerGraph(targets, isWriterSlot);
  if (roots.length === 0) {
    return { validate: () => {}, publish: () => {}, discard: () => {} };
  }

  // Only nodes on a discovered path from a protected root to the target
  // need copying. All paths share the same memo, including back-edges.
  const copies = new Map<Frame, Frame>();
  const needed = roots.map((root) => root.child);
  const discard = () => {
    for (const copy of copies.values()) releaseHoldings(copy);
  };
  const validate = () => {
    for (const edge of roots) {
      if (storedAt(edge.holding.holder, edge.holding) !== edge.stored) {
        throw new Error("stale reader slot");
      }
    }
  };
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
    }
    validate();
  } catch (error) {
    discard();
    throw error;
  }
  return {
    validate,
    discard,
    publish: () => {
      validate();
      for (const edge of roots) {
        install(edge.holding.holder, edge, copies.get(edge.child)!);
      }
      for (const [loan, originals] of pending) {
        for (const before of originals) {
          loan.followSnapshot(before, copies.get(before)!);
        }
      }
    },
  };
}

/** Publish the reader snapshots immediately before an ordinary validated write. */
export function splitReaders(target: Frame): void {
  const plan = prepareReaderSplit([target]);
  try {
    plan.publish();
  } catch (error) {
    plan.discard();
    throw error;
  }
}
