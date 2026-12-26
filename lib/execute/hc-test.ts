import { Frame, FrameNote, FrameString, NilContext } from "../frames.ts";
import { HCEval } from "./hc-eval.ts";
import { countClaims } from "./testdoc-markers.ts";

export type Counts = {
  total: number;
  pass: number;
  fail: number;
  unimplemented: number;
};

type PendingTest = {
  source: string;
  /** Whether the next line can still go on with the source. */
  reading: boolean;
  actual?: string;
  statement: boolean;
};

/** The closing delimiter of each text literal a `#` can sit inside. */
const TEXT_CLOSERS: Readonly<Record<string, string>> = {
  "“": "”",
  '"': '"',
  "'": "'",
  "`": "`",
};

/**
 * Source without its comments. A comment runs from a `#` that follows
 * whitespace, outside a text literal, to the next `#`, or to the end of the
 * line when none closes it.
 *
 * @param source An example, of one line or more.
 * @returns The source with each comment removed.
 */
function withoutComments(source: string): string {
  let kept = "";
  let closer: string | undefined;
  let depth = 0;
  for (let index = 0; index < source.length; index++) {
    const character = source[index];
    if (closer !== undefined) {
      kept += character;
      // Curly quotes nest, so only the matching closer ends the literal.
      if (character === "“" && closer === "”") depth++;
      else if (character === closer && --depth === 0) closer = undefined;
      continue;
    }
    // A `#` that abuts what precedes it is part of an operator, as in `.#`.
    if (character === "#" && (index === 0 || /\s/.test(source[index - 1]))) {
      const newline = source.indexOf("\n", index);
      const lineEnd = newline < 0 ? source.length : newline;
      const end = source.indexOf("#", index + 1);
      index = end >= 0 && end < lineEnd ? end : lineEnd - 1;
      continue;
    }
    if (character in TEXT_CLOSERS) {
      closer = TEXT_CLOSERS[character];
      depth = 1;
    }
    kept += character;
  }
  return kept;
}

/**
 * Strips the curly quotes a recorded string is rendered in.
 *
 * @param text A rendered value, quoted as `“…”` or bare.
 * @returns The text between the quotes, or the text unchanged when unquoted.
 */
function unquote(text: string): string {
  return text.startsWith("“") && text.endsWith("”") ? text.slice(1, -1) : text;
}

export class HCTest extends Frame {
  /** Marks an evaluated example whose correct result is not implemented yet. */
  public static readonly UNIMPLEMENTED = "$!.unimplemented";

  public n: Counts;
  /**
   * Whether an error answered outside a claim fails the run. Markdown
   * testdocs set it, so a stale example that is not a claim cannot hide an
   * error (#600).
   */
  public failOnErrors = false;
  private pending?: PendingTest;
  /** Every line read, and whether each started inside an open structure. */
  private readonly lines: string[] = [];
  private readonly open: boolean[] = [];
  private finalSummary: Frame = Frame.missing;

  constructor(protected out: Frame) {
    super(NilContext);
    this.n = { total: 0, pass: 0, fail: 0, unimplemented: 0 };
  }

  public override set(key: string, value: Frame): this {
    if (key === HCEval.SOURCE && !value.is.missing) {
      this.flushCase();
      if (!this.hasContent(value.toString())) {
        this.emit(this.failure(`${value.toString()} !missing source`));
        super.set(key, Frame.missing);
        return this;
      }
      const source = value.toString();
      super.set(key, value);
      this.pending = {
        source,
        reading: true,
        statement: this.isStatementSource(source),
      };
      return this;
    }

    if (key === HCEval.EXPECT && !value.is.missing) {
      const previous = this.get_here(HCEval.EXPECT);
      if (!previous.is.missing) {
        this.flushCase();
      }
      super.set(key, value);
      return this;
    }
    super.set(key, value);
    return this;
  }

  /**
   * Reads one line before it is evaluated. A line that starts inside the
   * structure or text a claim's source opened is more of that source, whatever
   * it begins with (#688).
   *
   * @param line The line, without its newline.
   * @param open Whether it starts inside a structure or text that is open.
   * @returns Whether the line goes on with a claim's source.
   */
  public readLine(line: string, open: boolean): boolean {
    this.lines.push(line);
    this.open.push(open);
    const { pending } = this;
    if (!pending) return false;
    pending.reading &&= open;
    if (!pending.reading) return false;
    pending.source = `“${unquote(pending.source)}\n${line}”`;
    pending.statement = this.isStatementSource(pending.source);
    return true;
  }

  /**
   * The first line of a claim whose source has not closed, if there is one. A
   * run that ends here read the rest of the file as that source.
   */
  public get unclosed(): string | undefined {
    if (!this.pending?.reading) return undefined;
    return unquote(this.pending.source).split("\n", 1)[0];
  }

  /** How many claims the lines read so far hold, each of which should run. */
  public get written(): number {
    return countClaims(this.lines.join("\n"), this.open);
  }

  /** Consume a whole recorded expectation without passing it to the lexer.
   * An orphan expectation-like line is still an ordinary HC comment.
   */
  public acceptExpectationLine(text: string): boolean {
    if (!this.pending) return false;
    this.complete(new FrameString(text).toString());
    return true;
  }

  public override apply(argument: Frame, _parameter = Frame.nil): Frame {
    const expected = this.get_here(HCEval.EXPECT);
    if (!expected.is.missing) {
      if (this.pending) {
        this.complete(expected.toString());
      } else {
        // Without a pending source, `# ` is an ordinary HC comment.
        super.set(HCEval.EXPECT, Frame.missing);
      }
      return argument;
    }

    if (this.pending && this.pending.actual === undefined) {
      if (this.pending.statement || argument.is.statement) {
        this.pending = undefined;
        this.clearMarkers();
        this.checkUnclaimed(argument);
        return argument;
      }
      this.pending.actual = new FrameString(argument.toString()).toString();
      super.set(HCEval.SOURCE, Frame.missing);
      return argument;
    }
    if (!this.pending) this.checkUnclaimed(argument);
    return argument;
  }
  /** Fails an error answered outside a claim, when `failOnErrors` is set. */
  private checkUnclaimed(argument: Frame): void {
    if (this.failOnErrors && argument.is.error === true) {
      this.emit(this.failure(`${argument.toString()} !error outside a claim`));
    }
  }

  public assertEqual(expected: string, actual: string, source: string): Frame {
    const base = source + " ?" + expected;
    this.n.total += 1;
    if (this.checkEqual(expected, actual)) {
      this.n.pass += 1;
      return FrameNote.pass(base, JSON.stringify(this.n));
    }

    this.n.fail += 1;
    return FrameNote.fail(base + " !" + actual, JSON.stringify(this.n));
  }

  public checkEqual(expected: string, actual: string): boolean {
    if (expected.includes("...")) {
      return actual.startsWith(expected.split("...")[0]);
    }
    return expected === actual;
  }

  /** Flushes incomplete input and emits the authoritative final summary. */
  public finish(): Frame {
    if (this.finalSummary.is.missing) {
      this.flushCase();
      this.finalSummary = FrameNote.summary("HCTest", JSON.stringify(this.n));
      this.emit(this.finalSummary);
    }
    return this.finalSummary;
  }

  public get exitCode(): number {
    return this.n.fail > 0 ? 1 : 0;
  }

  private complete(expected: string): void {
    let result: Frame;
    if (!this.pending) {
      result = this.failure(`<missing source> ?${expected} !missing source`);
    } else {
      const correct = this.unimplementedExpected(expected);
      if (correct === "") {
        result = this.failure(
          `${this.pending.source} ?${expected} !missing correct value`,
        );
      } else if (correct !== null) {
        result = this.pending.actual !== undefined &&
            this.checkEqual(correct, this.pending.actual)
          ? this.failure(
            `${this.pending.source} ?${expected} !unexpectedly implemented; remove marker`,
          )
          : this.unimplemented(
            this.pending.source,
            expected,
            this.pending.actual ?? "<missing>",
          );
      } else if (this.pending.actual === undefined) {
        result = this.failure(
          `${this.pending.source} ?${expected} !missing actual`,
        );
      } else {
        result = this.assertEqual(
          expected,
          this.pending.actual,
          this.pending.source,
        );
      }
    }

    this.pending = undefined;
    this.clearMarkers();
    this.emit(result);
  }

  private flushCase(): void {
    const expected = this.get_here(HCEval.EXPECT);
    if (this.pending && !expected.is.missing) {
      this.complete(expected.toString());
      return;
    }
    this.flushPending();
    this.flushExpectation();
  }

  private flushPending(): void {
    if (!this.pending) return;

    if (this.pending.statement) {
      this.pending = undefined;
      this.clearMarkers();
      return;
    }

    const reason = this.pending.actual === undefined
      ? "missing actual and expectation"
      : "missing expectation";
    this.emit(this.failure(`${this.pending.source} ?<missing> !${reason}`));
    this.pending = undefined;
    this.clearMarkers();
  }

  private flushExpectation(): void {
    // Without a pending source, `# ` is an ordinary HC comment.
    super.set(HCEval.EXPECT, Frame.missing);
  }

  private failure(source: string): Frame {
    this.n.total += 1;
    this.n.fail += 1;
    return FrameNote.fail(source, JSON.stringify(this.n));
  }

  private unimplemented(
    source: string,
    expected: string,
    actual: string,
  ): Frame {
    this.n.total += 1;
    this.n.unimplemented += 1;
    return FrameNote.unimplemented(
      `${source} ?${expected} !${actual}`,
      JSON.stringify(this.n),
    );
  }

  private unimplementedExpected(expected: string): string | null {
    const marker = unquote(expected);
    const quoted = marker !== expected;
    if (marker === HCTest.UNIMPLEMENTED) return "";

    const prefix = `${HCTest.UNIMPLEMENTED} `;
    if (!marker.startsWith(prefix)) return null;

    const correct = marker.slice(prefix.length);
    if (!this.hasContent(correct)) return "";
    return quoted ? `“${correct}”` : correct;
  }

  private hasContent(value: string): boolean {
    return unquote(value).trim().length > 0;
  }

  /**
   * Whether an example's source is a statement, which answers nothing and so
   * takes no expectation. A trailing comment does not hide the terminator:
   * `; x; # note` is a statement as `; x;` is.
   */
  private isStatementSource(source: string): boolean {
    return withoutComments(unquote(source)).trimEnd().endsWith(";");
  }

  private clearMarkers(): void {
    super.set(HCEval.SOURCE, Frame.missing);
    super.set(HCEval.EXPECT, Frame.missing);
  }

  private emit(result: Frame): void {
    this.out.call(result);
  }
}
