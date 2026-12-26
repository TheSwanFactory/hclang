/**
 * Finds where a testdoc example ends without evaluating it.
 *
 * An example goes on for as many lines as its structure or text stays open,
 * and only the lexer can say how long that is. An import drops the lines this
 * finds (`resource-import.ts`), and the testdoc runner discovers and checks
 * files by them (`cli/test-docs.ts`), so neither decides by looking at the
 * next line (#688).
 *
 * @module
 */
import { Frame, FrameGroup, FrameSymbol } from "../frames.ts";
import { sigilizer } from "../sigilizer.ts";
import { LexPipe } from "./lex-pipe.ts";
import { ParsePipe } from "./parse-pipe.ts";
import { codeLines, EXPECT_PREFIX, SOURCE_PREFIX } from "./testdoc-markers.ts";

/**
 * Reads one testdoc example and evaluates nothing, to find the line it ends
 * on: the first that leaves no structure or text open, as when the file runs
 * as a testdoc.
 */
export class ExampleReader {
  private readonly lexer = new LexPipe(
    new ParsePipe(new Frame(), FrameGroup, { strictStructure: true }),
  );
  private receiver: Frame = this.lexer;
  private failed = false;

  /** Scans one character of a line. A line that fails to scan ends there. */
  public scan(character: string): void {
    if (this.failed) return;
    this.settle(sigilizer.scan(this.receiver, FrameSymbol.for(character)));
  }

  /** Ends a line, answering whether the example ends with it. */
  public endLine(): boolean {
    if (this.failed) return true;
    this.settle(this.lexer.endLine(this.receiver));
    if (this.receiver.is.lexical !== true) this.receiver = this.lexer;
    return this.failed ||
      (this.receiver === this.lexer && this.lexer.level === 0);
  }

  private settle(result: Frame): void {
    this.receiver = result;
    this.failed = result.isFailedResult();
  }
}

/**
 * The line after the example that starts on line `start`.
 *
 * @param lines The lines of the source.
 * @param start The line that begins with `SOURCE_PREFIX`.
 * @returns The line after its last, or undefined when it never closes.
 */
function afterExample(
  lines: readonly string[],
  start: number,
): number | undefined {
  const reader = new ExampleReader();
  for (let i = start; i < lines.length; i++) {
    const text = i === start ? lines[i].slice(SOURCE_PREFIX.length) : lines[i];
    for (const character of text) reader.scan(character);
    if (reader.endLine()) return i + 1;
  }
  return undefined;
}

/**
 * Whether a claim starts on line `start`: an example, however many lines it
 * takes, and then its expectation.
 *
 * @param lines The lines of the source.
 * @param start The line to ask about.
 */
export function isClaimAt(lines: readonly string[], start: number): boolean {
  if (!lines[start].startsWith(SOURCE_PREFIX)) return false;
  const after = afterExample(lines, start);
  return after !== undefined &&
    (lines[after] ?? "").startsWith(EXPECT_PREFIX);
}

/**
 * Whether HC source holds a claim that a testdoc run executes. A claim inside
 * backticks is prose, and never runs.
 *
 * @param lines The lines of the source.
 */
export function hasClaim(lines: readonly string[]): boolean {
  const code = codeLines(lines);
  for (let i = 0; i < lines.length; i++) {
    if (!code[i] || !lines[i].startsWith(SOURCE_PREFIX)) continue;
    const after = afterExample(lines, i);
    // What never closes takes in the rest of the file.
    if (after === undefined) return false;
    if (code[after] && lines[after].startsWith(EXPECT_PREFIX)) return true;
    i = after - 1;
  }
  return false;
}
