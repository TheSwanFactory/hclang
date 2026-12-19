import type { Frame } from "./frame.ts";
import { touchesIdentity } from "./effect-marker.ts";

/**
 * Automated Reference Tracking (ART): the runtime's record of which handles
 * refer to an identity, which version of its state is current, and what an
 * active event has actually read and written (occurrence/figure 015.23a,
 * 015.24c §2).
 *
 * ARC-style reference counting answers *how many* references retain a value.
 * This module answers three different questions, and keeps them apart:
 *
 * - **Possession with permission.** `holdersOf(x)` lists every binding that
 *   currently holds the aggregate `x`: the holder frame, the key, and whether
 *   that key's spelling claims mutation authority. A holding is one of three
 *   kinds, after the three planes a frame holds a value in: a **member**
 *   under a name (`.inner_ x`), graded by `touchesIdentity` of the name; an
 *   **element** under an index (`[x]`, `xs.0`), which hands out the identity
 *   itself and so is always mutable; and the **parent** edge (`.^ x`), keyed
 *   `^`, which conveys lookup and no authority of its own, so it is never
 *   mutable. The index is the inverse of the binding relation, maintained at
 *   every place a binding is committed: `MetaFrame.set`, `replaceMember`,
 *   `setParent`, the element-plane commits of `FrameArray`, and the copy
 *   paths that duplicate bindings without going through them. A holding is a
 *   fact about a name, not about an active computation: a frame can hold `x`
 *   mutably and never touch it.
 * - **State version.** `versionOf(x)` is the number of mutations committed on
 *   `x`, so that a read can be dated against the versions xᵢ an identity has
 *   passed through. It is bumped at the commit points and nowhere else.
 * - **Actual access.** An `AccessRecord` made active with `withAccessRecord`
 *   receives every committed write and every keyed or indexed lookup that
 *   happens while it is active, each dated by version. This is the footprint
 *   an event *actually* had, as distinct from the footprint its code *could*
 *   have (`access-footprint.ts`), and from any consistency contract. The
 *   footprint walk reads a bare name with `withLookupProbe`, which records
 *   the frames that one lookup consults while no event record is charged.
 *
 * ## What is and is not observed
 *
 * Writes are observed at every commit point the runtime routes a mutation
 * through: `MetaFrame.set`, `MetaFrame.replaceMember`, `Frame.setParent`,
 * `FrameArray.collect`, `FrameArray.reset`, an arrow registration
 * (`registerEffect`, which changes what a later write of the value invokes)
 * and a pattern match that rewrites the matched value's source
 * (`MetaFrame.match_here`). Reads are observed at keyed lookup
 * (`MetaFrame.get_here`), a miss included, since a miss is the frame's answer
 * that the key is absent, and at element access (`FrameArray.elements`). A
 * native that reaches into `meta` or `data` directly is not seen. A missing
 * read therefore means an under-report, never a false report.
 *
 * ## Cost
 *
 * Outside an active record, a read costs one array-length check and a write
 * costs one `WeakMap` update for the version. A binding of an aggregate adds
 * one record to that aggregate's holder set. Holders are held strongly: a
 * `WeakRef` would be kept alive for the whole job (#426), while a strong edge
 * from a value to its holder only closes a cycle the collector already frees
 * once neither side is reachable, the index being keyed weakly by the value.
 * Nothing here allocates per read.
 *
 * @module
 */

/** The plane a holding lives in: a named member, an indexed element, or the parent edge. */
export type HoldingKind = "member" | "element" | "parent";

/** The key a declared parent is held under. */
export const PARENT_KEY = "^";

/** One place an identity is held: a holder frame's key, graded by its marker. */
export interface Holding {
  /** The frame whose binding holds the identity. */
  readonly holder: Frame;
  /** The key the identity is bound under: a name, an index, or `^`. */
  readonly key: string;
  /** Which plane of the holder the key addresses. */
  readonly kind: HoldingKind;
  /**
   * Whether the key claims mutation authority over the identity: a marked
   * name or an index does; an unmarked name and the parent edge do not. This
   * grades the key alone. What a path may write is set by its first name
   * (spec a21/18), so a member under an unmarked key is still written
   * through a marked holder.
   */
  readonly mutable: boolean;
}

/** A holding as stored. */
interface HoldingRecord {
  readonly holder: Frame;
  readonly key: string;
}

const isIndexKey = (key: string): boolean => /^\d+$/.test(key);

const kindOf = (key: string): HoldingKind =>
  key === PARENT_KEY ? "parent" : isIndexKey(key) ? "element" : "member";

/** Whether a key, by its spelling alone, hands out mutation authority. */
const keyGrantsMutation = (key: string): boolean =>
  key !== PARENT_KEY && (isIndexKey(key) || touchesIdentity(key));

/** Identity → the bindings that hold it. Keyed weakly by the identity. */
const holdings = new WeakMap<Frame, Set<HoldingRecord>>();
/** Outgoing slots allow a detached or retired owner to release its registrations. */
const outgoing = new WeakMap<Frame, Map<string, Frame>>();

/** Roles belong to lexical declaration slots, not to a frame's class. */
const nameRoots = new WeakMap<Frame, Map<string, boolean>>();

/** Record the role when a declaration establishes a lexical name. */
export function noteNameRoot(
  owner: Frame,
  key: string,
  mutable: boolean,
): void {
  let roots = nameRoots.get(owner);
  if (!roots) nameRoots.set(owner, roots = new Map());
  roots.set(key, mutable);
}

/** Undefined means this slot has no established lexical-name role. */
export function nameRootRole(owner: Frame, key: string): boolean | undefined {
  return nameRoots.get(owner)?.get(key);
}

/** Identity → the number of mutations committed on it. */
const versions = new WeakMap<Frame, number>();

/**
 * What one event actually touched while its record was active.
 *
 * `reads` maps each frame read to the version it was first observed at;
 * `writes` maps each frame written to the version its last commit produced.
 * `created` holds the frames constructed while the record was active, so a
 * consumer can tell an event's own fresh state (a functional-update copy, a
 * call frame) from shared state it reached.
 */
export class AccessRecord {
  public readonly reads = new Map<Frame, number>();
  public readonly writes = new Map<Frame, number>();
  public readonly created = new WeakSet<Frame>();
  /**
   * The certificate this record's accesses are confined to, if any. While a
   * guard is installed, an access to a shared frame the guard does not allow
   * is refused before it happens (`guardAccess`), so the record can never
   * show an access outside what its guard admits.
   */
  public guard?: AccessGuard;

  /** The frames this record saw written that it did not itself create. */
  public sharedWrites(): Frame[] {
    return [...this.writes.keys()].filter((frame) => !this.created.has(frame));
  }

  /** The frames this record saw read that it did not itself create. */
  public sharedReads(): Frame[] {
    return [...this.reads.keys()].filter((frame) => !this.created.has(frame));
  }
}

/** The records currently receiving access notes, innermost last. */
const active: AccessRecord[] = [];

/** One of the two things an event can do to a frame's state. */
export type AccessKind = "read" | "write";

/**
 * Whether an active record may perform `access` on `frame`. Installed on an
 * `AccessRecord` by whoever admitted the event it belongs to; the frames the
 * record itself created are never asked about.
 */
export type AccessGuard = (frame: Frame, access: AccessKind) => boolean;

/**
 * An access a guard refused. It is thrown from the commit or read point
 * *before* the access happens, so the state is as it was. It carries the
 * record whose guard refused, so that only the dispatcher that installed that
 * guard handles it: when dispatches nest, an inner dispatcher rethrows a
 * refusal that belongs to an outer event, and the outer event ends there.
 */
export class UncertifiedAccess extends Error {
  constructor(
    public readonly frame: Frame,
    public readonly access: AccessKind,
    public readonly record: AccessRecord,
  ) {
    super(`$!.uncertified-${access} ${frame.className()}`);
    this.name = "UncertifiedAccess";
  }
}

/**
 * Refuses `access` to `frame` if any active record's guard does not allow
 * it, naming the outermost such record. Called at every commit point before
 * the mutation lands and at every keyed or indexed lookup (hit or miss)
 * before the value is handed out, so a refusal leaves the state untouched and
 * the value unseen. Costs one length check when no record is active and one
 * `WeakSet` lookup per guarded record otherwise.
 */
export function guardAccess(frame: Frame, access: AccessKind): void {
  if (active.length === 0) return;
  for (const record of active) {
    if (!record.guard || record.created.has(frame)) continue;
    if (!record.guard(frame, access)) {
      throw new UncertifiedAccess(frame, access, record);
    }
  }
}

/** Runs `work` with `record` receiving every access note it causes. */
export function withAccessRecord<T>(record: AccessRecord, work: () => T): T {
  active.push(record);
  try {
    return work();
  } finally {
    active.pop();
  }
}

/**
 * A record of one bare-name lookup run for the footprint walk
 * (`access-footprint.ts`), not for an event. Its `reads` are every frame the
 * lookup consulted, hit or miss, through the same `get_here` the event guard
 * checks. `owner` and `answer` are the first frame whose own local lookup
 * answered (`noteAnswer`) and the raw value it answered, before any
 * `lookup_result` wrapping. `FrameSymbol.lookupIn` clears them at the start
 * of each lookup layer (`startLayer`), so they come from the layer that
 * answered. `pattern` says a pattern binding answered, which the walk refuses
 * to guess about.
 */
export class LookupProbe extends AccessRecord {
  public owner?: Frame;
  public answer?: Frame;
  public pattern = false;

  /** Forgets the answer noted so far, as a new lookup layer is asked. */
  public startLayer(): void {
    this.owner = undefined;
    this.answer = undefined;
  }
}

/** The probe a lookup is running under, if any. */
let probing: LookupProbe | undefined;

/**
 * The lookup probe currently active, if any. A commit point that a lookup can
 * reach (`MetaFrame.match_here`, `FrameHandle.lookup_result`) checks it and
 * skips its commit, so that a probe performs no write. Any other commit under
 * a probe throws (`refuseCommitUnderProbe`).
 */
export function activeLookupProbe(): LookupProbe | undefined {
  return probing;
}

/**
 * Throws if a lookup probe is active. Every commit point calls it through
 * `beforeCommit` and `afterCommit`, or `afterRegister` for a registration
 * (effect-registry.ts), so a write a lookup
 * reaches without checking `activeLookupProbe` fails loudly instead of
 * changing state while the walk infers a certificate.
 */
export function refuseCommitUnderProbe(frame: Frame): void {
  if (probing !== undefined) {
    throw new Error(
      `internal: a commit to ${frame.className()} under a lookup probe`,
    );
  }
}

/**
 * Runs `work`, a lookup, with `probe` as the only active record. No outer
 * record receives its notes and no outer guard is asked, since the lookup is
 * the walk inferring a certificate, not the event acting. Nested probes and a
 * throw restore the outer records and probe.
 *
 * `work` must be synchronous: the records are swapped for the duration of the
 * call, so a returned promise would run its continuation with the outer
 * records restored. A thenable result throws.
 */
export function withLookupProbe<T>(probe: LookupProbe, work: () => T): T {
  const outer = active.splice(0, active.length, probe);
  const previous = probing;
  probing = probe;
  try {
    const result = work();
    if (isThenable(result)) {
      throw new Error("internal: a lookup probe ran asynchronous work");
    }
    return result;
  } finally {
    active.splice(0, active.length, ...outer);
    probing = previous;
  }
}

const isThenable = (value: unknown): boolean =>
  typeof (value as { then?: unknown } | null | undefined)?.then === "function";

/**
 * Notes that `frame`'s own local lookup answered `value`. Under a lookup
 * probe, the first answer is kept as the probe's `owner` and `answer`; with no
 * probe this does nothing.
 */
export function noteAnswer(frame: Frame, value: Frame): void {
  if (probing !== undefined && probing.owner === undefined) {
    probing.owner = frame;
    probing.answer = value;
  }
}

/** The number of mutations committed on `frame`; 0 for a never-written one. */
export function versionOf(frame: Frame): number {
  return versions.get(frame) ?? 0;
}

/**
 * Notes a committed mutation of `frame`: its version advances, and every
 * active record learns the version this write produced.
 */
export function noteWrite(frame: Frame): void {
  const next = versionOf(frame) + 1;
  versions.set(frame, next);
  for (const record of active) record.writes.set(frame, next);
}

/** Notes a read of `frame`, dated by the version current at the first read. */
export function noteRead(frame: Frame): void {
  if (active.length === 0) return;
  for (const record of active) {
    if (!record.reads.has(frame)) record.reads.set(frame, versionOf(frame));
  }
}

/** Notes that `frame` was constructed, for every active record. */
export function noteCreated(frame: Frame): void {
  if (active.length === 0) return;
  for (const record of active) record.created.add(frame);
}

/**
 * Notes that `holder` bound `value` under `key`, replacing `previous`. The
 * key is a member name, an element index, or `PARENT_KEY`.
 *
 * Only an identity-owning value is indexed: an atom or a closure has no
 * identity a handle could claim authority over. Rebinding a key releases the
 * previous identity's holding first, so the index reflects the live bindings.
 */
export function noteHolding(
  holder: Frame,
  key: string,
  value: Frame,
  previous?: Frame,
): void {
  const identity = identityOf(value);
  const released = previous === undefined ? undefined : identityOf(previous);
  if (released && released !== identity) dropHolding(released, holder, key);
  if (identity) addHolding(identity, holder, key);
}

/**
 * The identity a stored value holds, if it holds one: the value itself when
 * it owns identity, or the identity behind a handle, which is how an element
 * plane stores a name's value (`[x_]` holds a handle on `x_`).
 */
function identityOf(value: Frame): Frame | undefined {
  const target = value.referent();
  return target.ownsIdentity() ? target : undefined;
}

/**
 * Notes that `holder` now holds `elements` in its element plane, element i
 * under the index key `i`, releasing whatever it held under those indexes
 * before. This is the commit point for every assignment of an aggregate's
 * element plane as a whole; an append goes through `noteHolding` with its
 * index.
 */
export function noteElements(
  holder: Frame,
  elements: readonly Frame[],
  previous: readonly Frame[] = [],
): void {
  for (let index = 0; index < previous.length; index++) {
    const released = identityOf(previous[index]);
    if (released) dropHolding(released, holder, String(index));
  }
  for (let index = 0; index < elements.length; index++) {
    const identity = identityOf(elements[index]);
    if (identity) addHolding(identity, holder, String(index));
  }
}

/**
 * Indexes the identity-owning bindings `clone` holds: its members, its
 * declared parent, and, when given, its elements. A copy duplicates its
 * source's bindings without committing them through `set`, so the index would
 * otherwise miss every holder that is a copy, functional-update copies
 * included.
 */
export function noteCopiedHoldings(
  clone: Frame,
  elements: readonly Frame[] = [],
): void {
  for (const [key, value] of clone.meta_pairs()) {
    const identity = identityOf(value);
    if (identity) addHolding(identity, clone, key);
  }
  if (clone.hasDeclaredParent()) {
    const parent = identityOf(clone.parent);
    if (parent) addHolding(parent, clone, PARENT_KEY);
  }
  noteElements(clone, elements);
}

/**
 * The live bindings that hold `identity`, each graded by its key's marker.
 *
 * The answer is the ART inverse index: where the reference relation goes from
 * holder to value, this goes from value to holders. It reports possession,
 * which is distinct from active use: an event holding `x` mutably is not
 * thereby writing it (see `AccessRecord`).
 */
export function holdersOf(identity: Frame): Holding[] {
  const records = holdings.get(identity);
  if (!records) return [];
  const result: Holding[] = [];
  for (const record of records) {
    result.push({
      holder: record.holder,
      key: record.key,
      kind: kindOf(record.key),
      mutable: keyGrantsMutation(record.key),
    });
  }
  return result;
}

/** The holdings of `identity` whose key claims mutation authority. */
export function mutableHoldersOf(identity: Frame): Holding[] {
  return holdersOf(identity).filter((holding) => holding.mutable);
}

function addHolding(identity: Frame, holder: Frame, key: string): void {
  let records = holdings.get(identity);
  if (!records) {
    records = new Set();
    holdings.set(identity, records);
  }
  for (const record of records) {
    if (record.key === key && record.holder === holder) return;
  }
  records.add({ holder, key });
  let slots = outgoing.get(holder);
  if (!slots) outgoing.set(holder, slots = new Map());
  slots.set(key, identity);
}

function dropHolding(identity: Frame, holder: Frame, key: string): void {
  const records = holdings.get(identity);
  if (!records) return;
  for (const record of records) {
    if (record.holder === holder && record.key === key) {
      records.delete(record);
    }
  }
  const slots = outgoing.get(holder);
  if (slots?.get(key) === identity) slots.delete(key);
}

/** Whether an owner has any indexed outgoing aggregate references. */
export function hasOutgoingHoldings(owner: Frame): boolean {
  return (outgoing.get(owner)?.size ?? 0) > 0;
}

/** Release all registrations of an owner known not to be observable. */
export function releaseHoldings(owner: Frame): void {
  const slots = outgoing.get(owner);
  if (!slots) return;
  for (const [key, identity] of slots) dropHolding(identity, owner, key);
  outgoing.delete(owner);
}
