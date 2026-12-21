import type { Frame } from "./frame.ts";

/**
 * The classes the runtime attaches as a value's declared parent, such as the
 * Denum class every Denum names (spec a21/21). No program can name one, so a
 * frame does not print a parent that is one: printing it could never read
 * back as anything a program wrote (spec a25/13, R1-5a).
 */
const runtimeClasses = new WeakSet<Frame>();

/** Record that the runtime attaches `frame` as a class. */
export function markRuntimeClass(frame: Frame): void {
  runtimeClasses.add(frame.referent());
}

/** Whether `frame` is a class the runtime attaches. */
export function isRuntimeClass(frame: Frame): boolean {
  return runtimeClasses.has(frame.referent());
}

/**
 * Record that `copy` is a class the runtime attaches when `source` is one: a
 * write to an inherited slot copies a shared class into the writer's parent
 * link (spec a25/27a §1), and that copy is the same class to the printer.
 */
export function copyRuntimeClass(source: Frame, copy: Frame): void {
  if (isRuntimeClass(source)) runtimeClasses.add(copy.referent());
}
