/**
 * The line prefixes of an HC testdoc example.
 *
 * A testdoc pairs a source line, which begins with `SOURCE_PREFIX`, with the
 * expectation line after it, which begins with `EXPECT_PREFIX`. The evaluator
 * records both (`HCEval.SOURCE` and `HCEval.EXPECT`), an import drops the
 * example lines (`resource-import.ts`), and the testdoc runner discovers files
 * by them (`cli/test-docs.ts`). This module imports nothing, so any of them can
 * read it.
 *
 * @module
 */

/** The prefix of a testdoc source line, the example to evaluate. */
export const SOURCE_PREFIX = "; ";

/** The prefix of a testdoc expectation line, the result the example answers. */
export const EXPECT_PREFIX = "# ";

/**
 * Counts the claims in HC source: each source line directly followed by an
 * expectation line, outside any backtick run.
 *
 * A backtick run is prose or foreign content, which never runs, so a claim
 * inside one is not counted. Runs follow the lexer's rule: outside a run, an
 * odd run of N backticks opens one, and only a run of exactly N closes it.
 * Backticks inside strings and comments are not told apart, so this reads a
 * file the way its literate layout is written.
 *
 * @param text The HC source, as the evaluator receives it.
 * @returns The number of claims a testdoc run of `text` should execute.
 */
export function countClaims(text: string): number {
  const lines = text.split("\n").map((line) =>
    line.endsWith("\r") ? line.slice(0, -1) : line
  );
  const code: boolean[] = [];
  let fence = 0;
  for (const line of lines) {
    code.push(fence === 0);
    for (const run of line.match(/`+/g) ?? []) {
      if (fence === 0) {
        if (run.length % 2 === 1) fence = run.length;
      } else if (run.length === fence) {
        fence = 0;
      }
    }
  }
  return lines.filter((line, i) =>
    code[i] && code[i + 1] && line.startsWith(SOURCE_PREFIX) &&
    lines[i + 1].startsWith(EXPECT_PREFIX)
  ).length;
}
