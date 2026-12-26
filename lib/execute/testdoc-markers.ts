/**
 * The line prefixes of an HC testdoc example.
 *
 * A testdoc pairs a source, whose first line begins with `SOURCE_PREFIX`, with
 * the expectation line after it, which begins with `EXPECT_PREFIX`. A source
 * goes on for as many lines as its structure or text stays open. The evaluator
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
 * Whether each line of HC source starts outside a backtick run.
 *
 * A backtick run is prose or foreign content, which never runs. Runs follow the
 * lexer's rule: outside a run, an odd run of N backticks opens one, and only a
 * run of exactly N closes it. Backticks inside strings and comments are not told
 * apart, so this reads a file the way its literate layout is written.
 *
 * @param lines The lines of the source.
 * @returns One answer for each line.
 */
export function codeLines(lines: readonly string[]): boolean[] {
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
  return code;
}

/**
 * Counts the claims in HC source: each source directly followed by an
 * expectation line, outside any backtick run.
 *
 * Which lines go on with a source is the lexer's to say, so the caller passes
 * it. Without it every source is one line.
 *
 * A claim inside a backtick run is not counted ({@linkcode codeLines}).
 *
 * @param text The HC source, as the evaluator receives it.
 * @param open Whether each line starts inside a structure or text that an
 *   earlier line opened.
 * @returns The number of claims a testdoc run of `text` should execute.
 */
export function countClaims(
  text: string,
  open: readonly boolean[] = [],
): number {
  const lines = text.split("\n").map((line) =>
    line.endsWith("\r") ? line.slice(0, -1) : line
  );
  const code = codeLines(lines);
  let claims = 0;
  for (let i = 0; i < lines.length; i++) {
    if (!code[i] || !lines[i].startsWith(SOURCE_PREFIX)) continue;
    let end = i + 1;
    if (!open[i]) { while (open[end]) end++; }
    if (code[end] && lines[end].startsWith(EXPECT_PREFIX)) claims++;
    i = end - 1;
  }
  return claims;
}
