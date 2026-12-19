import type { Frame } from "./frame.ts";
import type { FrameArray } from "./frame-array.ts";
import {
  guardAccess,
  noteRead,
  refuseCommitUnderProbe,
  releaseHoldings,
} from "./reference-tracking.ts";
import type { FrameHandle } from "./frame-handle.ts";

type Alias = { owner: Frame; key: string; value: Frame };
type Edit = {
  owner: Frame;
  current: () => Frame;
  install: () => void;
  expected: Frame;
};
const bindings = new WeakMap<Frame, Map<string, Loan>>();
const privateOwners = new WeakMap<Frame, Loan>();

function preflight(owner: Frame): void {
  refuseCommitUnderProbe(owner);
  guardAccess(owner, "write");
}

/**
 * A marked lexical binding of a read-only projection starts a loan. Marked
 * aliases derived directly from it share the cell, not every binding that
 * happens to refer to the same frame.
 */
export class Loan {
  readonly #aliases = new Set<Alias>();
  readonly #owned = new WeakSet<Frame>();

  constructor(private target: Frame) {}

  public pending(): boolean {
    return !this.#owned.has(this.target);
  }

  /** A forked aggregate still borrows any descendant it does not own. */
  public static borrowedEdge(owner: Frame, child: Frame): boolean {
    const domain = privateOwners.get(owner);
    return domain !== undefined && !domain.#owned.has(child);
  }

  /** The ordinary writer advanced; a pending loan follows the old state. */
  public followSnapshot(previous: Frame, snapshot: Frame): void {
    if (!this.pending() || this.target !== previous) {
      throw new Error("stale pending loan");
    }
    this.target = snapshot;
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
    const old = names?.get(key);
    if (!old) return;
    names!.delete(key);
    for (const alias of old.#aliases) {
      if (alias.owner === owner && alias.key === key) {
        old.#aliases.delete(alias);
      }
    }
  }

  public bind(owner: Frame, key: string, value: Frame): void {
    Loan.clear(owner, key);
    let names = bindings.get(owner);
    if (!names) bindings.set(owner, names = new Map());
    names.set(key, this);
    this.#aliases.add({ owner, key, value });
  }

  public static at(owner: Frame, key: string, value: Frame): Loan | undefined {
    const loan = bindings.get(owner)?.get(key);
    return loan?.target === value && owner.meta[key] === value
      ? loan
      : undefined;
  }

  /**
   * Prepare the path down from the loan root. Shared descendants stay shared
   * until written. Existing slots are not changed until publication.
   * A path that is not a direct structural route is not writable here yet.
   */
  public prepare(path: readonly string[]): {
    copy: Frame;
    publish: () => void;
    discard: () => void;
  } | undefined {
    const copies = new Map<Frame, Frame>();
    const edits: Edit[] = [];
    const discard = () => {
      for (const copy of copies.values()) releaseHoldings(copy);
    };
    const clone = (frame: Frame): Frame => {
      if (this.#owned.has(frame)) return frame;
      const existing = copies.get(frame);
      if (existing) return existing;
      guardAccess(frame, "read");
      noteRead(frame);
      const copy = frame.instanceCopy();
      if (copy === frame) throw new Error("loan requires an instance copy");
      copies.set(frame, copy);
      return copy;
    };
    try {
      const root = clone(this.target);
      let selected = root;
      let original = this.target;
      for (const key of path) {
        const array = original as FrameArray;
        const index = /^\d+$/.test(key) && array.physicalElementSlot
          ? array.physicalElementSlot(Number(key))
          : -1;
        const raw = index >= 0 ? array.asArray()[index] : original.meta[key];
        if (!raw) {
          discard();
          return undefined;
        }
        const child = raw.referent();
        if (!child.ownsIdentity()) {
          discard();
          return undefined;
        }
        const next = clone(child);
        if (next !== child) {
          const owner = selected;
          const current = () =>
            index >= 0 ? owner.asArray()[index] : owner.meta[key];
          const replacement = (raw as FrameHandle).redirectedTo?.(next) ?? next;
          const install = () =>
            index >= 0
              ? (owner as FrameArray).redirectElementSlot(
                index,
                raw,
                replacement,
              )
              : owner.redirectMemberSlot(key, raw, replacement);
          // Detached shells may be edited now and are never visible until
          // the validated write succeeds. Existing owners are edited later.
          preflight(owner);
          if (owner !== original) install();
          else edits.push({ owner, current, install, expected: raw });
        }
        selected = next;
        original = child;
      }
      if (root !== this.target) {
        for (const alias of this.#aliases) {
          if (
            bindings.get(alias.owner)?.get(alias.key) !== this ||
            alias.owner.meta[alias.key] !== alias.value
          ) {
            this.#aliases.delete(alias);
            continue;
          }
          preflight(alias.owner);
          edits.push({
            owner: alias.owner,
            current: () => alias.owner.meta[alias.key],
            expected: alias.value,
            install: () => {
              alias.owner.redirectMemberSlot(alias.key, alias.value, root);
              alias.value = root;
            },
          });
        }
      }
      // For the existing private target no redirect is necessary.
      preflight(selected);
      return {
        copy: selected,
        discard,
        publish: () => {
          for (const edit of edits) {
            if (edit.current() !== edit.expected) {
              throw new Error("loan binding changed during preparation");
            }
          }
          for (const edit of edits) edit.install();
          for (const copy of copies.values()) {
            this.#owned.add(copy);
            privateOwners.set(copy, this);
          }
          this.target = root;
        },
      };
    } catch (error) {
      discard();
      throw error;
    }
  }
}
