/**
 * Asking a claim without calling it on a value (spec a31/08).
 *
 * While a claim is asked, a name that has a type and no value stands for
 * anything of its type. This module holds the one inquiry that may be under
 * way, so the evaluator's modules can ask it without importing it, as they ask
 * the write guard. `claim.ts` conducts it.
 *
 * Evaluation is synchronous, so an inquiry covers exactly the work it runs.
 *
 * @module
 */
import type { Frame } from "./frame.ts";
import type { MetaFrame } from "./meta-frame.ts";
import type { ReceiverState } from "./bound-method.ts";
import { RefusedWrite, withWriteGuard, WriteGuard } from "./write-guard.ts";

/** What the evaluator asks of a claim under way. */
export interface Inquiry {
  /** What stands for the name `owner` declares with `schema` and no value. */
  standsFor(owner: MetaFrame, name: string, schema: Frame): Frame;
  /**
   * What the operator `key` answers when either side holds something that
   * stands for a value, or undefined when neither does.
   */
  operate(
    key: string,
    left: Frame,
    right: Frame,
    receiverState?: ReceiverState,
  ): Frame | undefined;
  /**
   * Whether `type` admits `value`, or undefined when `value` holds nothing
   * that stands for another.
   */
  admits(type: Frame, value: Frame): boolean | undefined;
  /** Whether `value` holds something that stands for a value. */
  isOpen(value: Frame): boolean;
  /** Whether `value` itself stands for a value, which may be nil. */
  standsIn(value: Frame): boolean;
}

/**
 * A step the inquiry has no rule for, so the claim is not settled. It is
 * thrown rather than answered as an HC error, because HC code may catch an
 * error and go on, and the claim would then be answered by a guess.
 */
export class Unsettled extends Error {
  constructor(step: string) {
    super(`unsettled: ${step}`);
    this.name = "Unsettled";
  }
}

let current: Inquiry | undefined;

/** The inquiry under way, if there is one. */
export function inquiry(): Inquiry | undefined {
  return current;
}

/** Runs `work` as part of `asked`, or outside any inquiry. */
export function withInquiry<T>(asked: Inquiry | undefined, work: () => T): T {
  const outer = current;
  current = asked;
  try {
    return work();
  } finally {
    current = outer;
  }
}

/**
 * Runs `step`, which may write what it makes and nothing else. A claim runs
 * once what a call may not run, or may run for each element, so a write to what
 * is there without it would land as no call lands it.
 */
export function onlyWritingWhatItMakes<T>(step: () => T): T {
  const guard = new WriteGuard();
  try {
    return withWriteGuard(guard, step);
  } catch (error) {
    if (!(error instanceof RefusedWrite) || error.guard !== guard) throw error;
    throw new Unsettled("a step that writes something else");
  }
}
