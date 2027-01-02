/**
 * Asking a claim without calling it on a value (spec a31/08).
 *
 * While a claim is asked, each name in its `?~` list stands for anything of its
 * type. This module holds the one inquiry that may be under
 * way, so the evaluator's modules can ask it without importing it, as they ask
 * the write guard. `claim.ts` conducts it.
 *
 * Evaluation is synchronous, so an inquiry covers exactly the work it runs.
 *
 * @module
 */
import type { Frame } from "./frame.ts";
import type { ReceiverState } from "./bound-method.ts";
import { RefusedWrite, withWriteGuard, WriteGuard } from "./write-guard.ts";

/** What the evaluator asks of a claim under way. */
export interface Inquiry {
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
   * Whether `type` admits `value`, or undefined when that is asked as it is of
   * any value: `value` holds nothing that stands for another, or `type` asks
   * only of its parent or its elements.
   */
  admits(type: Frame, value: Frame): boolean | undefined;
  /** Whether `value` holds something that stands for a value. */
  isOpen(value: Frame): boolean;
  /** Whether `value` itself stands for a value, which may be nil. */
  standsIn(value: Frame): boolean;
  /** What `?` answers for a branch that answered `ran`: `[]` where it is nil. */
  caught(ran: Frame): Frame;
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

/**
 * What is done to each element of a list errors. A call answers a list with
 * that error in it, and `[]` for no elements, so the error is no answer to the
 * claim. It says which mistake to name if no example of the claim answers.
 */
export class ElementFailed extends Unsettled {
  constructor() {
    super("an element that errors");
  }
}

let current: Inquiry | undefined;
/** Whether a claim is being called on examples of it (spec a31/19). */
let example = false;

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

/** Whether a claim may be asked here: not inside another one. */
export function mayAsk(): boolean {
  return current === undefined && !example;
}

/**
 * Runs `work`, which calls a claim on values. It is no part of an inquiry, and
 * it may run the claim many times, so it reaches nothing outside the program.
 */
export function asExample<T>(work: () => T): T {
  const outer = example;
  example = true;
  try {
    return withInquiry(undefined, work);
  } finally {
    example = outer;
  }
}

/** Whether a prover written in HC is asking a claim (spec a36/10). */
let stepping = false;

/**
 * Runs `work`, in which HC code asks a claim. It calls the claim as an example
 * is called, and it may also walk the claim's closures and run their pieces.
 */
export function asStepped<T>(work: () => T): T {
  const outer = stepping;
  stepping = true;
  try {
    return asExample(work);
  } finally {
    stepping = outer;
  }
}

/**
 * Leaves a claim unsettled where HC code that asks it walks a closure with a
 * return contract. A walk hands out the body and not the contract, so its
 * pieces may answer what a call refuses.
 */
export function guardContract(): void {
  if (stepping) throw new Unsettled("a return contract");
}

/** Leaves a claim unsettled where an example of it would use a resource. */
export function guardResource(): void {
  if (example) throw new Unsettled("a resource");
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
