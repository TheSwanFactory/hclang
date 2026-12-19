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

/** A slot a loan's aliases occupy: a lexical name, or a structural member or
 * element of an aggregate (Q21). An element key is its physical slot. */
type SlotKind = "member" | "element";
type Alias = {
  owner: Frame;
  kind: SlotKind;
  key: string;
  value: Frame;
  loan: Loan;
};
type Edit = {
  owner: Frame;
  kind: HoldingKind;
  key: string;
  current: () => Frame | undefined;
  install: () => void;
  expected: Frame;
};
const bindings = new WeakMap<Frame, Map<string, Alias>>();
const slotId = (kind: SlotKind, key: string): string => `${kind}:${key}`;

/** What an alias slot holds now, through any projection stored there. */
function heldAt(alias: Alias): Frame | undefined {
  const stored = storedAt(alias.owner, {
    holder: alias.owner,
    kind: alias.kind,
    key: alias.key,
    mutable: true,
  });
  return stored?.referent();
}

/** Whether `alias` is still the live occupant of its exact slot. */
function live(alias: Alias): boolean {
  return bindings.get(alias.owner)?.get(slotId(alias.kind, alias.key)) ===
      alias && heldAt(alias) === alias.value;
}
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
      if (alias.value === previous && heldAt(alias) === snapshot) {
        alias.value = snapshot;
      }
    }
  }

  public static clear(
    owner: Frame,
    key: string,
    kind: SlotKind = "member",
  ): void {
    const slots = bindings.get(owner);
    const id = slotId(kind, key);
    const alias = slots?.get(id);
    if (!alias) return;
    slots!.delete(id);
    alias.loan.#aliases.delete(alias);
  }

  public bind(
    owner: Frame,
    key: string,
    value: Frame,
    kind: SlotKind = "member",
  ): void {
    Loan.clear(owner, key, kind);
    let slots = bindings.get(owner);
    if (!slots) bindings.set(owner, slots = new Map());
    const alias = { owner, kind, key, value, loan: this };
    slots.set(slotId(kind, key), alias);
    this.#aliases.add(alias);
  }

  /** The loan of the member or lexical slot `key`, if it holds `value`. */
  public static at(owner: Frame, key: string, value: Frame): Loan | undefined {
    return Loan.atSlot(owner, "member", key, value);
  }

  /** The loan of an exact member or physical element slot holding `value`. */
  public static atSlot(
    owner: Frame,
    kind: SlotKind | "parent",
    key: string,
    value: Frame,
  ): Loan | undefined {
    if (kind === "parent") return undefined;
    const alias = bindings.get(owner)?.get(slotId(kind, key));
    return alias && alias.value === value.referent() && live(alias)
      ? alias.loan
      : undefined;
  }

  /**
   * The lineage a stored value carries into the slot that receives it (Q13,
   * Q21): a marked projection continues its loan, if it has one; a read-only
   * projection of an identity starts a new loan. Anything else carries none.
   */
  public static lineage(source: Frame | undefined): Loan | undefined {
    if (!source || !source.referent().ownsIdentity()) return undefined;
    const handle = source as Frame & {
      loan?: Loan;
      isMutable?: () => boolean;
    };
    if (typeof handle.isMutable !== "function") return undefined;
    return handle.isMutable() ? handle.loan : new Loan();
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
      if (!live(alias)) {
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
        const holding = {
          holder: alias.owner,
          kind: alias.kind,
          key: alias.key,
          mutable: true,
        };
        const stored = storedAt(alias.owner, holding)!;
        edits.push({
          owner: alias.owner,
          kind: alias.kind,
          key: alias.key,
          current: () => storedAt(alias.owner, holding),
          expected: stored,
          install: () => {
            install(alias.owner, { child: alias.value, holding, stored }, copy);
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
