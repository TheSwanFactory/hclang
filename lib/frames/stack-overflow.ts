/**
 * Host stack overflows raised while HC is running.
 *
 * The depth of a call, a nested value, or a comparison is the host stack, not
 * a number the language defines. V8 and JavaScriptCore throw a `RangeError`
 * about the call stack, and SpiderMonkey an `InternalError` of "too much
 * recursion". V8 compiles a regular expression when it is first used, and
 * with too little stack left for that it throws a `SyntaxError` that ends in
 * "Stack overflow".
 */

let met = 0;

/**
 * How many overflows have been met. Work that is asked about what it ran, and
 * not about how deep it was asked, compares this before and after.
 */
export const overflowsMet = (): number => met;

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
  const overflowed =
    (error instanceof RangeError && message.includes("call stack")) ||
    (error instanceof SyntaxError && message.endsWith(": Stack overflow")) ||
    (error.name === "InternalError" && message.includes("recursion"));
  if (overflowed) met++;
  return overflowed;
}
