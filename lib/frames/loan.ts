import type { Frame } from "./frame.ts";
import {
  guardAccess,
  type HoldingKind,
  noteRead,
  refuseCommitUnderProbe,
  releaseHoldings,
} from "./reference-tracking.ts";
import {
  type Edge,
  incomingGraph,
  install,
  storedAt,
} from "./snapshot-graph.ts";
import { prepareReaderSplit, type ReaderSplit } from "./reader-snapshot.ts";

type Alias = { owner: Frame; key: string; value: Frame; loan: Loan };
type Edit = {
  owner: Frame;
  kind: HoldingKind;
  key: string;
  current: () => Frame | undefined;
  install: () => void;
  expected: Frame;
};
const bindings = new WeakMap<Frame, Map<string, Alias>>();
const privateOwners = new WeakMap<Frame, Loan>();

function preflight(owner: Frame): void {
  refuseCommitUnderProbe(owner);
  guardAccess(owner, "write");
}

/**
 * The write-authority domain of a marked binding from a read-only projection.
 * Every derived marked alias joins the same domain, even if it reaches a
 * descendant. Separate crossings from an immutable projection start separate
 * domains. The aliases anchor a graph, not a single distinguished root path.
 */
export class Loan {
  readonly #aliases = new Set<Alias>();
  readonly #owned = new WeakSet<Frame>();

  public pending(value: Frame): boolean {
    return !this.#owned.has(value);
  }

  /** A forked aggregate still borrows any descendant it does not own. */
  public static borrowedEdge(owner: Frame, child: Frame): boolean {
    const domain = privateOwners.get(owner);
    return domain !== undefined && domain.pending(child);
  }

  /** The ordinary writer advanced; borrowed alias slots follow the old state. */
  public followSnapshot(previous: Frame, snapshot: Frame): void {
    for (const alias of this.#aliases) {
      if (
        alias.value === previous && alias.owner.meta[alias.key] === snapshot
      ) {
        alias.value = snapshot;
      }
    }
  }

  public static clear(owner: Frame, key: string): void {
    const names = bindings.get(owner);
    const alias = names?.get(key);
    if (!alias) return;
    names!.delete(key);
    alias.loan.#aliases.delete(alias);
  }

  public bind(owner: Frame, key: string, value: Frame): void {
    Loan.clear(owner, key);
    let names = bindings.get(owner);
    if (!names) bindings.set(owner, names = new Map());
    const alias = { owner, key, value, loan: this };
    names.set(key, alias);
    this.#aliases.add(alias);
  }

  public static at(owner: Frame, key: string, value: Frame): Loan | undefined {
    const alias = bindings.get(owner)?.get(key);
    return alias?.value === value && owner.meta[key] === value
      ? alias.loan
      : undefined;
  }

  /**
   * Prepare every path between this domain's live aliases and the borrowed
   * write target. Allocate one shell per borrowed node before remapping the
   * graph, preserving diamonds, back-edges, and owned continuing identities.
   * A detached alias still anchors the object it actually holds, not a path
   * that might have been rebound since the alias was made.
   */
  public prepare(target: Frame): {
    copy: Frame;
    remap: (value: Frame) => Frame;
    publish: () => void;
    discard: () => void;
  } | undefined {
    if (this.#owned.has(target)) {
      preflight(target);
      return {
        copy: target,
        remap: (value) => value,
        publish: () => {},
        discard: () => {},
      };
    }
    const aliases: Alias[] = [];
    for (const alias of this.#aliases) {
      if (
        bindings.get(alias.owner)?.get(alias.key) !== alias ||
        alias.owner.meta[alias.key] !== alias.value
      ) {
        this.#aliases.delete(alias);
        continue;
      }
      aliases.push(alias);
    }
    const { edges, seen } = incomingGraph([target]);
    const needed = aliases.filter((alias) => seen.has(alias.value))
      .map((alias) => alias.value);
    if (needed.length === 0) return undefined;

    const copies = new Map<Frame, Frame>();
    const selected = new Set<Frame>();
    const edits: Edit[] = [];
    let readers: ReaderSplit | undefined;
    const discard = () => {
      readers?.discard();
      for (const copy of copies.values()) releaseHoldings(copy);
    };
    try {
      while (needed.length) {
        const original = needed.pop()!;
        if (selected.has(original)) continue;
        selected.add(original);
        if (this.pending(original)) {
          guardAccess(original, "read");
          noteRead(original);
          const copy = original.instanceCopy();
          if (copy === original) {
            throw new Error("loan requires an instance copy");
          }
          copies.set(original, copy);
        }
        for (const edge of edges.get(original) ?? []) needed.push(edge.child);
      }

      const redirect = (owner: Frame, edge: Edge, copy: Frame): void => {
        preflight(owner);
        if (owner !== edge.holding.holder) {
          // Detached shell: no observer can see its intermediate state.
          install(owner, edge, copy);
        } else {
          edits.push({
            owner,
            kind: edge.holding.kind,
            key: edge.holding.key,
            current: () => storedAt(owner, edge.holding),
            install: () => install(owner, edge, copy),
            expected: edge.stored,
          });
        }
      };
      for (const original of selected) {
        for (const edge of edges.get(original) ?? []) {
          const copy = copies.get(edge.child);
          if (copy) redirect(copies.get(original) ?? original, edge, copy);
        }
      }
      for (const alias of aliases) {
        const copy = copies.get(alias.value);
        if (!copy) continue;
        preflight(alias.owner);
        const before = alias.value;
        edits.push({
          owner: alias.owner,
          kind: "member",
          key: alias.key,
          current: () => alias.owner.meta[alias.key],
          expected: before,
          install: () => {
            alias.owner.redirectMemberSlot(alias.key, before, copy);
            alias.value = copy;
          },
        });
      }
      const copy = copies.get(target);
      if (!copy) throw new Error("missing loan target");
      preflight(copy);
      // The fork will redirect live structural slots, including slots in
      // already-owned aggregates. An immutable view of those owners must see
      // the pre-fork graph, not the newly detached descendant.
      readers = prepareReaderSplit(
        [...new Set(edits.map((edit) => edit.owner))],
        ({ holding }) =>
          edits.some((edit) =>
            edit.owner === holding.holder && edit.kind === holding.kind &&
            edit.key === holding.key
          ),
      );
      return {
        copy,
        remap: (value) => copies.get(value) ?? value,
        discard,
        publish: () => {
          for (const edit of edits) {
            if (edit.current() !== edit.expected) {
              throw new Error("loan binding changed during preparation");
            }
          }
          readers!.validate();
          readers!.publish();
          for (const edit of edits) edit.install();
          for (const owned of copies.values()) {
            this.#owned.add(owned);
            privateOwners.set(owned, this);
          }
        },
      };
    } catch (error) {
      discard();
      throw error;
    }
  }
}
