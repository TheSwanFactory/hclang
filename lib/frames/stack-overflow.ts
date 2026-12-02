/**
 * Host stack overflows raised while HC is running.
 *
 * The depth of a call, a nested value, or a comparison is the host stack, not
 * a number the language defines. V8 and JavaScriptCore throw a `RangeError`
 * about the call stack, and SpiderMonkey an `InternalError` of "too much
 * recursion". The effect registry's own `RangeError` (`$!.effect-delivery-limit`)
 * is a counted bound, not a stack overflow, and must not match here.
 */

/**
 * Whether `error` is the host running out of stack.
 *
 * @param error What a recursive host call threw.
 * @returns True only for a host stack overflow.
 */
export function isStackOverflow(error: unknown): boolean {
  // No regular expression here: this runs with almost no stack left, and a
  // regular expression compiled there overflows too.
  if (!(error instanceof Error)) return false;
  const message = error.message;
  return (error instanceof RangeError && message.includes("call stack")) ||
    (error.name === "InternalError" && message.includes("recursion"));
}
