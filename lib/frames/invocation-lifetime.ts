import type { Frame } from "./frame.ts";
import type { EvaluationScope } from "./evaluation-scope.ts";
import { Loan } from "./loan.ts";
import {
  activeLookupProbe,
  hasOutgoingHoldings,
  releaseHoldings,
} from "./reference-tracking.ts";

/** A real invocation owns its private lexical frame, never a writable argument. */
type Invocation = { active: boolean; pinned: boolean };
const invocations = new WeakMap<Frame, Invocation>();

export function beginInvocation(scope: EvaluationScope): void {
  const local = scope.invocationLocal;
  if (local) invocations.set(local, { active: true, pinned: false });
}

/** Explicit host pins and conservatively retained language captures. */
export function pinInvocationFrame(frame: Frame): void {
  const invocation = invocations.get(frame);
  if (invocation) invocation.pinned = true;
}

/** A bound closure or suspended walk can observe any captured lookup layer. */
export function pinCapturedScope(scope: EvaluationScope): void {
  if (activeLookupProbe()) return;
  const seen = new Set<EvaluationScope>();
  let current: EvaluationScope | undefined = scope;
  while (current && !seen.has(current)) {
    seen.add(current);
    if (current.invocationLocal) pinInvocationFrame(current.invocationLocal);
    for (const frame of current.lookupFrames()) pinInvocationFrame(frame);
    current = current.enclosing;
  }
}

/**
 * Returned values may expose a local explicitly (for example a declaration
 * echo records its owner). A plain returned referent does not by itself pin
 * every invocation that held it. Persistent callable captures pin at creation.
 */
export function pinReturnedValue(scope: EvaluationScope, value: Frame): void {
  const local = scope.invocationLocal;
  if (!local) return;
  const invocation = invocations.get(local);
  if (!invocation || invocation.pinned || !hasOutgoingHoldings(local)) return;
  const seen = new Set<Frame>();
  const todo = [value];
  while (todo.length) {
    const frame = todo.pop()!;
    if (seen.has(frame)) continue;
    seen.add(frame);
    const binding =
      (frame as unknown as { binding?: { target: Frame } }).binding;
    if (frame === local || frame.up === local || binding?.target === local) {
      invocation.pinned = true;
      return;
    }
    for (const [, member] of frame.meta_pairs()) todo.push(member);
    for (const term of frame.asArray()) {
      if (term !== frame) todo.push(term);
    }
    const referent = frame.referent();
    if (referent !== frame) todo.push(referent);
  }
}

/**
 * No active execution and no known surviving capture or explicit host pin:
 * release the local's outgoing registrations. Do not edit the actual slots.
 */
export function finishInvocation(scope: EvaluationScope): void {
  const local = scope.invocationLocal;
  if (!local) return;
  const invocation = invocations.get(local);
  if (!invocation || !invocation.active) return;
  invocation.active = false;
  if (invocation.pinned) return;
  for (const key of local.meta_keys()) Loan.clear(local, key);
  releaseHoldings(local);
}
