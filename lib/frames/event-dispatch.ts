import { Frame } from "./frame.ts";
import { FrameLazy } from "./frame-lazy.ts";
import { BoundMethod } from "./bound-method.ts";
import {
  type AccessKind,
  AccessRecord,
  LookupProbe,
  UncertifiedAccess,
  versionOf,
  withAccessRecord,
  withLookupProbe,
} from "./reference-tracking.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameHandle } from "./frame-handle.ts";
import { FrameSymbol, type NameScope } from "./frame-symbol.ts";
import type { EvaluationScope } from "./evaluation-scope.ts";
import { methodEffect, touchesIdentity } from "./effect-marker.ts";
import { effectSubscribersOf } from "./effect-registry.ts";
import { readerSplitAccess } from "./reader-snapshot.ts";

/** The identities an event may read or write, or the reason it is unknown. */
export interface PotentialFootprint {
  readonly reads: ReadonlySet<Frame>;
  readonly writes: ReadonlySet<Frame>;
  /** Names and terms the walk could not resolve; non-empty means opaque. */
  readonly unresolved: readonly string[];
}

/** Whether a footprint is unknown, so it must be assumed to touch everything. */
export const isOpaque = (footprint: PotentialFootprint): boolean =>
  footprint.unresolved.length > 0;

/** Whether two footprints could interfere: a write in one meets the other. */
export function footprintsConflict(
  left: PotentialFootprint,
  right: PotentialFootprint,
): boolean {
  if (isOpaque(left) || isOpaque(right)) return true;
  for (const frame of left.writes) {
    if (right.writes.has(frame) || right.reads.has(frame)) return true;
  }
  for (const frame of right.writes) {
    if (left.reads.has(frame)) return true;
  }
  return false;
}

/** Where a name was found: the frame holding the binding, and its value. */
interface Resolution {
  readonly owner: Frame;
  readonly value: Frame;
}

/** The walk's accumulators and the guards that bound it. */
class Footprint {
  public readonly reads = new Set<Frame>();
  public readonly writes = new Set<Frame>();
  public readonly unresolved: string[] = [];
  /** Bodies already walked, by closure and receiver, so recursion ends. */
  private readonly walked = new Set<string>();
  /**
   * Frames the walk itself made to stand for the call (`scopeForCall`): the
   * call frame the event will make afresh when it runs, never shared state.
   */
  private readonly scratch = new AccessRecord();
  private readonly standIns = new Set<Frame>();
  private readonly expandedWrites = new Set<Frame>();
  private readonly structuralWrites = new Set<Frame>();

  /** Whether a frame is state the event could share with another. */
  private shared(target: Frame): boolean {
    return isState(target) && !this.scratch.created.has(target);
  }

  /** Reads the identity and everything reachable from it. */
  public read(frame: Frame): void {
    const target = frame.referent();
    if (!isState(target) || this.reads.has(target)) return;
    if (this.scratch.created.has(target)) {
      // A stand-in (a functional update's receiver copy) is not shared, but
      // the members it shares with its original are.
      if (this.standIns.has(target)) return;
      this.standIns.add(target);
    } else {
      this.reads.add(target);
    }
    for (const member of membersOf(target)) this.read(member);
  }

  /** Reads one binding of a frame: the frame, not what it holds. */
  public readBinding(frame: Frame): void {
    const target = frame.referent();
    if (this.shared(target)) this.reads.add(target);
  }

  /** Certify the live owners of redirects, without treating their bookkeeping
   * as a user write that recursively invokes subscribers or writes members.
   * A later explicit write to such an owner still expands its own effects.
   */
  private snapshotAccess(target: Frame): void {
    if (this.structuralWrites.has(target)) return;
    this.structuralWrites.add(target);
    if (!target.ownsIdentity()) return;
    const access = readerSplitAccess(target);
    for (const original of access.reads) this.readBinding(original);
    for (const owner of access.writes) {
      if (!this.shared(owner)) continue;
      this.reads.add(owner);
      this.writes.add(owner);
    }
  }

  /** Writes one binding of a frame: the frame, not what it holds. */
  public writeBinding(frame: Frame): void {
    const target = frame.referent();
    if (!this.shared(target)) return;
    this.reads.add(target);
    this.writes.add(target);
    this.snapshotAccess(target);
  }

  public write(frame: Frame): void {
    const target = frame.referent();
    if (target instanceof FrameLazy && !isState(target)) {
      this.refuse(target.className());
      return;
    }
    if (!this.shared(target)) return;
    this.read(target);
    if (this.expandedWrites.has(target)) return;
    this.expandedWrites.add(target);
    this.writes.add(target);
    this.snapshotAccess(target);
    // A writable identity hands out a mutable handle on every member and
    // element it holds, whatever the key (spec a21/18), so a write may
    // continue through any of them.
    for (const [, member] of target.meta_pairs()) {
      if (isState(member.referent())) this.write(member);
    }
    for (const element of target.asArray()) {
      if (isState(element.referent())) this.write(element);
    }
    // A committed write to a managed value invokes the callbacks an arrow
    // `target -> callback` registered on it, so their effects are this
    // event's: each is walked where it was written, as a closure argument is.
    for (const callback of effectSubscribersOf(target)) {
      this.include(callback);
    }
  }

  public refuse(what: string): void {
    this.unresolved.push(what);
  }

  public include(target: Frame, argument: Frame = Frame.nil): void {
    this.read(argument);
    if (!(target instanceof FrameLazy || target instanceof BoundMethod)) {
      this.refuse(target.className());
      return;
    }
    const key = target instanceof BoundMethod
      ? [
        target.methodBody().id,
        target.receiverFrame().id,
        target.hasMutableReceiver(),
      ].join(":")
      : target.id + ":" + argument.id;
    if (this.walked.has(key)) return;
    this.walked.add(key);
    const scope = withAccessRecord(
      this.scratch,
      () => target.scopeForCall(argument),
    );
    if (scope instanceof Frame) return;
    if (target instanceof BoundMethod) {
      const receiver = target.receiverFrame();
      if (target.hasMutableReceiver() && target.isMutating()) {
        this.write(receiver);
      } else {
        this.read(receiver);
      }
    }
    new AccessSink(this, scope).collect(target.elements());
  }
}

/** One iteration over the same atoms exposed to HC by &. */
export class AccessSink {
  public current?: Frame;
  public writable = false;
  public binding?: string;
  private failed = false;

  constructor(
    public readonly access: Footprint,
    public readonly scope: EvaluationScope,
    private readonly locals: Map<string, Frame> = new Map(),
  ) {}

  public collect(words: Frame[]): void {
    for (const atom of words) {
      atom.exposeAccess(this);
      if (this.binding && this.current) {
        this.locals.set(this.binding, this.current);
        if (touchesIdentity(this.binding)) this.access.write(this.current);
        this.binding = undefined;
      }
    }
  }

  public group(words: Frame[]): void {
    const child = new AccessSink(this.access, this.scope, this.locals);
    child.collect(words);
    this.current = child.current;
    this.writable = child.writable;
  }

  public clear(): void {
    this.current = undefined;
    this.binding = undefined;
    this.writable = false;
    this.failed = false;
  }

  public resolve(key: string): Resolution | undefined {
    const result = nameLookup(FrameSymbol.for(key), this.scope);
    for (const frame of result.consulted) this.access.readBinding(frame);
    if (result.pattern) this.access.refuse("/pattern/ " + key);
    else if (!result.found) this.access.refuse(key);
    this.failed = !result.found || !!result.value?.is.error;
    return this.failed ? undefined : result.found;
  }

  public name(key: string, local: boolean): void {
    this.writable = touchesIdentity(key);
    this.current = local || this.locals.has(key)
      ? this.locals.get(key)
      : this.resolve(key)?.value.referent();
    if (!this.current) return;
    this.access.read(this.current);
    if (this.current instanceof FrameLazy) this.access.include(this.current);
    if (this.current instanceof BoundMethod) this.access.refuse(key);
  }

  public address(key: string): void {
    if (this.failed) return;
    if (!this.current) {
      if (!touchesIdentity(key)) return;
      this.writable = true;
      this.current = this.resolve(key)?.value.referent();
      if (this.current) this.access.write(this.current);
      return;
    }
    const owner = this.current;
    const probe = new LookupProbe();
    const member = withLookupProbe(probe, () => owner.getOwn(key));
    for (const frame of probe.sharedReads()) this.access.readBinding(frame);
    if (probe.pattern) this.access.refuse("/pattern/ " + key);
    if (this.writable && touchesIdentity(key)) this.access.write(owner);
    if (member instanceof FrameLazy) {
      this.access.include(
        new BoundMethod(
          member,
          owner,
          this.writable,
          methodEffect(key),
          undefined,
          this.scope.writeTarget,
        ),
      );
    }
    this.current = member.is.missing ? undefined : member.referent();
    if (this.current) this.access.read(this.current);
  }

  public argument(): void {
    const argument = this.scope.argument;
    this.current = argument.referent();
    this.writable = argument instanceof FrameHandle && argument.isMutable();
    if (this.current instanceof FrameLazy) this.access.include(this.current);
    if (this.current instanceof BoundMethod) this.access.refuse("_");
  }
}

/** Collect potential accesses without calling the event. */
export function potentialFootprint(
  target: Frame,
  argument: Frame = Frame.nil,
): PotentialFootprint {
  const access = new Footprint();
  access.include(target, argument);
  const { reads, writes, unresolved } = access;
  return { reads, writes, unresolved };
}

/** The scheduler and the runtime guard must agree on shared state. */
export function isState(frame: Frame): boolean {
  if (frame.is.missing || frame.is.void) return false;
  if (frame.ownsIdentity() || frame.isClass("Frame")) return true;
  return frame instanceof FrameLazy &&
    (frame.meta_length() > 0 || frame.hasDeclaredParent());
}

/** The identities a frame holds: its bindings, elements, and declared parent. */
function membersOf(frame: Frame): Frame[] {
  const members: Frame[] = frame.meta_pairs().map(([, value]) => value);
  if (frame instanceof FrameArray) members.push(...frame.asArray());
  if (frame.hasDeclaredParent()) members.push(frame.parent);
  return members;
}

export interface NameLookup {
  readonly consulted: readonly Frame[];
  readonly found?: Resolution;
  readonly value?: Frame;
  readonly pattern: boolean;
}

/** Reads `symbol` in `scope` the way the event will, and reports it. */
export function nameLookup(symbol: FrameSymbol, scope: NameScope): NameLookup {
  const probe = new LookupProbe();
  const read = withLookupProbe(probe, () => symbol.lookupIn(scope));
  const consulted = probe.sharedReads();
  const found = read && probe.owner && probe.answer
    ? { owner: probe.owner.referent(), value: probe.answer }
    : undefined;
  return { consulted, found, value: read?.value, pattern: probe.pattern };
}

/**
 * Effect-aware event dispatch over statement steps (occurrence/figure 015.23,
 * 015.23a §4, 015.24f).
 *
 * An **event** is one call of an HC callable, a `BoundMethod` such as
 * `x_.set_` or a bound closure such as `incr-x`, with an argument. The
 * interpreter is sequential, so two events cannot run at the same instant;
 * what a dispatcher decides is whether their *statements* may interleave. The
 * statement is the finest effect boundary HC defines inside a body
 * (`FrameExpr.stepBody`), so it is the unit of overlap here, and nothing
 * finer is: a statement runs to completion, nested calls included.
 *
 * Four policies make the dispatch question testable:
 *
 * - **sequential**: each event runs to completion in program order, with no
 *   guard. The plain serial run.
 * - **certified-sequential**: each event runs in program order, alone, under
 *   the guard of the certificate inferred when it starts, and so stops at its
 *   first refused access with whatever it committed before that access
 *   (its certified prefix) left in place. This is the serial
 *   **prefix-and-failure** baseline the `footprint` policy is held to: where
 *   no event is refused it is the `sequential` run.
 * - **interleave**: statements of all events alternate round-robin with no
 *   coordination at all. This is the executable counterexample: two
 *   read-then-write events on one `x` lose an update, which shows that
 *   separate statements, and separate calls, are not a transaction.
 * - **footprint**: events start in program order, and an event may start
 *   only when no unfinished earlier event and no running event has a
 *   potential footprint that conflicts with its own (`footprintsConflict`: a
 *   write in one meets a read or write in the other, or either is opaque).
 *   Events that may both run interleave; the rest wait. A later event never
 *   starts ahead of an earlier one that has not started: the earlier event's
 *   footprint is read only when it starts, and may by then name what the
 *   later one already wrote. Conflicting events therefore execute in program
 *   order, one after another. Readers are not given snapshots: a reader of
 *   `x` waits for an earlier writer of `x` and blocks a later one, so every
 *   read sees one committed version xᵢ and never a torn pair of values.
 *
 * ## Admission is decided on the inferred footprint, at start
 *
 * The footprint an admission decision rests on is always the one the walk
 * infers from the event's code (`potentialFootprint`), and it is inferred
 * when the event is about to start, not when the dispatch is assembled: an
 * earlier event may have rebound a name the body uses, and the walk resolves
 * names to what they denote *now*. A caller may **declare** a footprint, but
 * a declaration can only widen the inferred one, never narrow it: a narrower
 * declaration is reported (`undeclared`), not trusted. Scheduling therefore
 * never rests on an unverified claim, and the policy is sound relative to the
 * walk: two events the walk sees to conflict run in program order, whatever
 * anyone declares.
 *
 * ## The certificate is enforced, not merely checked afterwards
 *
 * Each event runs with an `AccessRecord` active, so its actual reads and
 * writes are dated by version. Under `footprint` and `certified-sequential`
 * the record also carries a **guard**: the footprint admission rested on is
 * the event's certificate, and every keyed or indexed lookup and every commit
 * of shared state (an arrow registration included) is checked against it
 * *before* it happens (`guardAccess`). Shared state is
 * what the walk counts as state: an aggregate, or a plain scope frame whose
 * binding a `@name` can rebind; state the event created itself is its own.
 * An access outside the certificate is refused where it would have occurred:
 * the value is not read, the mutation does not land, and the event ends
 * there with the failed result `$!.uncertified-read` or
 * `$!.uncertified-write` (`EventOutcome.refused`). A refusal belongs to the
 * record whose guard refused: a dispatcher handles only its own events'
 * refusals and rethrows any other, so a dispatch nested inside an event
 * cannot absorb a refusal of the outer event. So a walk that
 * under-inferred cannot admit an interference; it can only make an event
 * fail closed, and the statements of every event that completes stayed
 * within a footprint the dispatcher saw not to conflict with any concurrent
 * one. An event the walk cannot read at all is opaque and is serialized
 * against everything, so its guard allows everything.
 *
 * Under `sequential` and `interleave` no guard is installed: the first is
 * the plain serial run, the second the counterexample. For those, every shared state
 * frame written outside the potential footprint is still reported afterwards
 * as an **escape** and every one read outside it as a **read escape**, which
 * is the diagnostic of the walk's reach that the guard turns into a refusal.
 *
 * What this is not: it is not threads, it is not a transaction, and it does
 * not roll anything back. An event that fails stops at its failing statement
 * as a call would, keeping what it committed before; the dispatcher reports
 * the failure and runs the others. It does not decide whether an event stays
 * inside the fragment the guard can see: a native that reads `meta` or
 * `data` without a seam is neither certified nor refused (spec a12
 * §Soundness states the claim conditionally on that).
 *
 * @module
 */

/** One call to dispatch: a callable Frame and its argument. */
export interface DispatchEvent {
  readonly label: string;
  readonly target: Frame;
  readonly argument?: Frame;
  /**
   * A footprint the caller declares for the event. It widens the inferred
   * footprint for scheduling and is checked against the event's actual
   * accesses (`EventOutcome.undeclared`); it never narrows what the walk
   * inferred, so it cannot admit a conflict the walk would have refused.
   */
  readonly declared?: PotentialFootprint;
}

export type DispatchPolicy =
  | "sequential"
  | "certified-sequential"
  | "interleave"
  | "footprint";

/** What one event did under a dispatch. */
export interface EventOutcome {
  readonly label: string;
  readonly result: Frame;
  /** Statements run, each one scheduler turn. */
  readonly steps: number;
  /** The footprint the walk inferred when the event started. */
  readonly inferred: PotentialFootprint;
  /** The footprint admission rested on: `inferred`, widened by `declared`. */
  readonly potential: PotentialFootprint;
  readonly actual: AccessRecord;
  /** Shared state written outside the potential footprint. */
  readonly escapes: readonly Frame[];
  /** Shared state read outside the potential reads. */
  readonly readEscapes: readonly Frame[];
  /** Shared state written outside the caller's declaration, if it made one. */
  readonly undeclared: readonly Frame[];
  /** Labels of the events this one waited for before starting. */
  readonly waitedFor: readonly string[];
  /**
   * The access the guard refused, if the event ended on one: the frame it
   * would have touched and how. Its `result` is then the failed result
   * `$!.uncertified-read` or `$!.uncertified-write`.
   */
  readonly refused?: { readonly frame: Frame; readonly access: AccessKind };
}

export interface DispatchReport {
  readonly policy: DispatchPolicy;
  readonly outcomes: readonly EventOutcome[];
  /** `label:n` for the nth statement of each event, in execution order. */
  readonly trace: readonly string[];
}

interface Running {
  readonly event: DispatchEvent;
  readonly record: AccessRecord;
  readonly waitedFor: Set<string>;
  /** Inferred when the event starts; re-read while it is still waiting. */
  inferred: PotentialFootprint;
  potential: PotentialFootprint;
  generator?: Generator<Frame, Frame>;
  steps: number;
  done: boolean;
  result: Frame;
  refused?: { readonly frame: Frame; readonly access: AccessKind };
}

/**
 * The guard an admitted event runs under: its certificate, the footprint
 * admission rested on. An opaque event was serialized against everything, so
 * nothing it does can interfere and nothing is refused.
 */
function guardFor(
  certificate: PotentialFootprint,
): (frame: Frame, access: AccessKind) => boolean {
  if (isOpaque(certificate)) return () => true;
  return (frame, access) =>
    !isState(frame) ||
    (access === "write" ? certificate.writes : certificate.reads).has(frame);
}

/** The inferred footprint, widened by the caller's declaration if any. */
function widen(
  inferred: PotentialFootprint,
  declared: PotentialFootprint | undefined,
): PotentialFootprint {
  if (!declared) return inferred;
  return {
    reads: new Set([...inferred.reads, ...declared.reads]),
    writes: new Set([...inferred.writes, ...declared.writes]),
    unresolved: [...inferred.unresolved, ...declared.unresolved],
  };
}

/**
 * The shared state frames `record` touched that `footprint` did not allow:
 * writes outside its writes, or reads outside its reads. Shared means not
 * created by the event; state means what the walk would count as state.
 */
export function accessesOutside(
  record: AccessRecord,
  footprint: PotentialFootprint,
  access: "writes" | "reads" = "writes",
): Frame[] {
  const touched = access === "writes"
    ? record.sharedWrites()
    : record.sharedReads();
  const allowed = access === "writes" ? footprint.writes : footprint.reads;
  return touched.filter((frame) => isState(frame) && !allowed.has(frame));
}

/** The footprint inferred from an event's code and argument. */
function inferFootprint(event: DispatchEvent): PotentialFootprint {
  return potentialFootprint(event.target, event.argument ?? Frame.nil);
}

/**
 * Reads a waiting event's footprint again from its code. Its names may have
 * been rebound by an event that finished since, so the footprint is re-read
 * until the event starts, and frozen from then on.
 */
function refreshFootprint(state: Running): void {
  if (state.generator) return;
  state.inferred = inferFootprint(state.event);
  state.potential = widen(state.inferred, state.event.declared);
}

/**
 * Whether the event at `index` may start now under `policy`, recording the
 * peer it waits for when it may not. `serial` holds every event back until
 * each earlier one is done.
 */
function mayStart(
  states: readonly Running[],
  index: number,
  policy: DispatchPolicy,
  serial: boolean,
): boolean {
  if (policy === "interleave") return true;
  const state = states[index];
  refreshFootprint(state);
  for (let other = 0; other < states.length; other++) {
    if (other === index) continue;
    const peer = states[other];
    if (peer.done) continue;
    // A later event matters only once it is running.
    if (other > index && !peer.generator) continue;
    // An earlier event that has not started holds back every later one:
    // its footprint is read when it starts and may name what a later event
    // would already have written.
    const conflicts = serial || !peer.generator ||
      footprintsConflict(state.potential, peer.potential);
    if (conflicts) {
      state.waitedFor.add(peer.event.label);
      return false;
    }
  }
  return true;
}

/** What a finished event did, checked against what it and its caller claimed. */
function outcomeOf(state: Running): EventOutcome {
  // An opaque event claimed nothing, so nothing it did escapes a claim.
  const opaque = isOpaque(state.potential);
  const declared = state.event.declared;
  return {
    label: state.event.label,
    result: state.result,
    steps: state.steps,
    inferred: state.inferred,
    potential: state.potential,
    actual: state.record,
    escapes: opaque ? [] : accessesOutside(state.record, state.potential),
    readEscapes: opaque
      ? []
      : accessesOutside(state.record, state.potential, "reads"),
    undeclared: declared && !isOpaque(declared)
      ? accessesOutside(state.record, declared)
      : [],
    waitedFor: [...state.waitedFor],
    refused: state.refused,
  };
}

/**
 * Runs `events` under `policy` and reports what each did and in what order.
 */
export function dispatch(
  events: readonly DispatchEvent[],
  policy: DispatchPolicy = "footprint",
): DispatchReport {
  const trace: string[] = [];
  const states: Running[] = events.map((event) => {
    const inferred = inferFootprint(event);
    return {
      event,
      record: new AccessRecord(),
      waitedFor: new Set<string>(),
      inferred,
      potential: widen(inferred, event.declared),
      steps: 0,
      done: false,
      result: Frame.nil,
    };
  });

  const serial = policy === "sequential" || policy === "certified-sequential";
  const guarded = policy === "footprint" || policy === "certified-sequential";

  let remaining = states.length;
  while (remaining > 0) {
    let progressed = false;
    for (let index = 0; index < states.length; index++) {
      const state = states[index];
      if (state.done) continue;
      if (!state.generator) {
        if (!mayStart(states, index, policy, serial)) continue;
        state.generator = stepsOf(
          state.event.target,
          state.event.argument ?? Frame.nil,
        );
        // The certificate is frozen with the footprint admission rested on.
        if (guarded) state.record.guard = guardFor(state.potential);
      }
      const generator = state.generator;
      progressed = true;
      let step: IteratorResult<Frame, Frame>;
      try {
        step = withAccessRecord(state.record, () => generator.next());
      } catch (error) {
        // Only this event's own guard ends it; a refusal by an enclosing
        // event's guard belongs to that event's dispatcher.
        if (
          !(error instanceof UncertifiedAccess) || error.record !== state.record
        ) throw error;
        // Refused before the access happened: the event ends here, at the
        // statement it was in, with nothing of that access committed.
        state.refused = { frame: error.frame, access: error.access };
        step = {
          done: true,
          value: Frame.error(`$!.uncertified-${error.access}`),
        };
      }
      if (step.done) {
        state.done = true;
        state.result = step.value;
        remaining--;
      } else {
        state.steps++;
        trace.push(`${state.event.label}:${state.steps}`);
      }
      // A serial policy runs each event to completion before looking further.
      if (serial && !state.done) index--;
    }
    if (!progressed) {
      throw new Error("$!.dispatch-stalled: no event could start");
    }
  }

  return { policy, trace, outcomes: states.map(outcomeOf) };
}

/** The statement steps of calling `target`; a callable without a body is one. */
export function stepsOf(
  target: Frame,
  argument: Frame = Frame.nil,
): Generator<Frame, Frame> {
  if (target instanceof BoundMethod) return target.steps(argument);
  if (target instanceof FrameLazy) return target.steps(argument);
  return (function* (): Generator<Frame, Frame> {
    const result = target.call(argument, Frame.nil);
    yield result;
    return result;
  })();
}

/** The version of `frame` an outcome read, or undefined if it never did. */
export function versionRead(
  outcome: EventOutcome,
  frame: Frame,
): number | undefined {
  return outcome.actual.reads.get(frame);
}

/** The version of `frame` an outcome's last write produced, if it wrote it. */
export function versionWritten(
  outcome: EventOutcome,
  frame: Frame,
): number | undefined {
  return outcome.actual.writes.get(frame);
}

export { versionOf };
