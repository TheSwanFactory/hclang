import { evaluate } from "./evaluate.ts";
import { type Context, type FrameArray, NilContext } from "../frames.ts";
import { isStackOverflow } from "../frames/stack-overflow.ts";

const stripLastCommas = (array: string[]): string[] =>
  array.map((item) => {
    const last = item.length - 1;
    return item[last] === "," ? item.substring(0, last) : item;
  });

/** Renders evaluator output using the public `execute` line convention. */
export const renderResults = (result: FrameArray): string => {
  try {
    return stripLastCommas(result.toStringArray()).join("\n");
  } catch (error) {
    // One collected result nested past the host stack must not discard the
    // rest of the submission. Each result renders on its own, and a value
    // that cannot be printed shows `$!.recursion-limit`.
    if (!isStackOverflow(error)) throw error;
    return stripLastCommas(
      result.asArray().map((item) => item.renderWithinStack()),
    ).join("\n");
  }
};

/**
 * Evaluates HC source and renders each result on its own line.
 *
 * @param input HC source for one file/module scope.
 * @param meta Host-supplied bindings, reachable only through `$$`.
 * @returns Rendered evaluation results separated by newlines.
 *
 * @example
 * ```ts
 * import { execute } from "jsr:@swanfactory/hclang";
 *
 * console.log(execute("1 + 1")); // "2"
 * ```
 */
export function execute(input: string, meta: Context = NilContext): string {
  return renderResults(evaluate(input, meta));
}
