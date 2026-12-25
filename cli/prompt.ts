import { VERSION } from "../lib/version.ts";
import { HCEval } from "../lib/execute/hc-eval.ts";
import chalk from "@nothing628/chalk";

export class Prompt {
  /** Whether a line was refused as unreadable; the session still ends in failure. */
  public refused = false;

  constructor(private hc_eval: HCEval) {}

  /**
   * Generates a prompt string for the given level.
   *
   * @param {number} level - The level of indentation.
   * @returns {string} The generated prompt string.
   */
  public static make_prompt(level: number): string {
    const indent = 2 * (level - 1);
    const middle = " ".repeat(indent);
    return HCEval.EXPECT + middle + HCEval.EXPECT;
  }

  /**
   * Runs a Read-Eval-Print Loop (REPL) to continuously read input, evaluate it, and print the result.
   *
   * @returns {Promise<boolean>} A promise that resolves to `true` if the REPL was successful, `false` otherwise.
   */
  public async repl(): Promise<boolean> {
    console.log(chalk.green(".hc " + VERSION + ";"));
    let status = true;
    for await (const input of this.getInputStream()) {
      if (!input) {
        status = false;
        break;
      }
      this.evaluate(input);
    }
    return status;
  }

  /**
   * Evaluates the whole lines of one read, reporting a line that cannot be read.
   *
   * A lexical error ends its source unit: the evaluator ignores every later
   * line until it is finished. A session outlives its mistakes, so the reason
   * is reported at once and the next line starts a clean unit over the same
   * names.
   *
   * @param {string} input - One or more whole lines.
   */
  private evaluate(input: string): void {
    for (const line of input.split("\n")) {
      this.hc_eval.call(line + "\n", false);
      const reason = this.hc_eval.error();
      if (reason === null) continue;
      console.error(`HCEval.finish.failed: ${reason}`);
      this.hc_eval.finish();
      this.refused = true;
    }
  }

  protected async *getInputStream(): AsyncGenerator<string, void, unknown> {
    const decoder = new TextDecoderStream();
    const stdinStream = Deno.stdin.readable.pipeThrough(decoder);
    const reader = stdinStream.getReader();

    // A read ends wherever the host's buffer does, which for piped input is
    // rarely a line end, so the unfinished last line waits for the next read.
    let partial = "";
    while (true) {
      let prefix = HCEval.SOURCE;
      if (this.hc_eval.level() > 0) {
        prefix = Prompt.make_prompt(this.hc_eval.level());
      }

      await Deno.stdout.write(new TextEncoder().encode(chalk.grey(prefix)));

      let lines: string | undefined;
      while (lines === undefined) {
        const { value, done } = await reader.read();
        if (done) {
          // Input that ends without a newline still ends its last line.
          if (partial.trim()) yield partial.trim();
          return;
        }
        partial += value;
        const end = partial.lastIndexOf("\n");
        if (end >= 0) {
          lines = partial.slice(0, end + 1);
          partial = partial.slice(end + 1);
        }
      }
      yield lines.trim();
    }
  }
}
