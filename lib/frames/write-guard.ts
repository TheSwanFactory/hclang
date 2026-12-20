import type { Frame } from "./frame.ts";

/**
 * The write guard: while a guard is active, a committed write to any frame the
 * guarded work did not itself create is refused before it lands (spec a25/24h
 * §4, 25b §7). Schema predicates run under one, so matching stays read-only:
 * a predicate may write the frames it makes, such as its own call's bindings,
 * and nothing else.
 *
 * Whether a frame was created is a fact about when it was made, never about
 * what kind of frame it is (spec a25/17). Every frame notes its construction
 * (`noteCreated`), and every commit point asks `guardWrite` first.
 *
 * Evaluation is synchronous, so the active guards nest exactly.
 *
 * @module
 */

/** One guarded piece of work: the frames it created, which it may write. */
export class WriteGuard {
  /** The frames constructed while this guard was active. */
  public readonly created = new WeakSet<Frame>();
}

/** The guards now active, innermost last. */
const active: WriteGuard[] = [];

/**
 * A write a guard refused. It is thrown before the write lands, so the state
 * is as it was, and it names the guard that refused, so only the work that
 * installed that guard handles it.
 */
export class RefusedWrite extends Error {
  constructor(
    public readonly frame: Frame,
    public readonly guard: WriteGuard,
  ) {
    super(`$!.refused-write ${frame.className()}`);
    this.name = "RefusedWrite";
  }
}

/** Notes that `frame` was constructed, for every active guard. */
export function noteCreated(frame: Frame): void {
  for (const guard of active) guard.created.add(frame);
}

/**
 * Refuses a write to `frame` unless every active guard's work created it.
 * Called at every commit point before the write lands. Costs one length check
 * when no guard is active.
 */
export function guardWrite(frame: Frame): void {
  for (const guard of active) {
    if (!guard.created.has(frame)) throw new RefusedWrite(frame, guard);
  }
}

/** Runs `work` under `guard`. */
export function withWriteGuard<T>(guard: WriteGuard, work: () => T): T {
  active.push(guard);
  try {
    return work();
  } finally {
    active.pop();
  }
}
