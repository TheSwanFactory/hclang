import { visibleEnvironment } from "../lib/execute/env-visibility.ts";
import { HCEval, make_context } from "../lib/execute/hc-eval.ts";
import { HCLog } from "./hc-log.ts";
import { HCTest } from "../lib/execute/hc-test.ts";
import { countClaims } from "../lib/execute/testdoc-markers.ts";
import { parseArgs } from "@std/cli/parse-args";
import { isMarkdown, runfile } from "./runfile.ts";
import { Prompt } from "./prompt.ts";
import { DenoFileStore } from "./resource-store.ts";
import {
  describeRestConfig,
  loadRestConfig,
  oauthLogin,
  readRestConfig,
} from "./rest/rest-config.ts";
import { hostHandlers, hostNamespace } from "../lib/execute/host-namespace.ts";
import {
  type Context,
  Frame,
  type ResourceHandlers,
  type StringMap,
} from "../lib/frames.ts";

/**
 * @module hc
 *
 * This is the main entry point for the hc command-line interface (CLI).
 */

/**
 * aliases to short form of command-line interface (CLI) options.
 */

const aliases = {
  e: "evaluate",
  h: "help",
  i: "interactive",
  t: "testdoc",
  v: "verbose",
  V: "version",
};

/**
 * Parses command-line arguments and returns the options.
 *
 * @param args - The array of command-line arguments (only).
 * @returns The parsed options object.
 */
export function getOptions(args: string[]): ReturnType<typeof parseArgs> {
  return parseArgs(args, {
    alias: aliases,
    boolean: ["help", "interactive", "testdoc", "verbose", "version", "grants"],
    string: ["evaluate", "rest", "oauth-login"],
  });
}

/**
 * Creates and returns an instance of `HCEval` initialized with the provided environment variables.
 *
 * The host namespace also carries this harness's root binding, so a resource
 * identifier resolves against a fresh temp directory rather than against the
 * working directory. That is a narrowing: the process still holds whatever the
 * harness granted it, and the root binding is the ceiling the language enforces
 * inside it. The root also overlays the bundled, read-only `hc/` files, so
 * `'./hc/figures.hc'` reads the shipped Figures source and nothing else
 * widens.
 *
 * @param env - An object containing key-value pairs of environment variables.
 * @param out - Optional output sink. Tests inject a capture frame; the CLI uses HCLog.
 * @param rest - Optional `--rest` grants file (`cli/rest/rest-config.ts`).
 * @returns An instance of `HCEval` configured with the provided environment variables.
 */
export function getEval(env: StringMap, out?: Frame, rest?: string): HCEval {
  const context = make_context(env);
  if (context.DEBUG_ENV) console.debug("DEBUG_ENV", context);
  const output = out ?? new HCLog(context);
  return new HCEval(output, new Frame(), getHost(context, rest));
}

/**
 * Builds this harness's host namespace, root binding included
 * (`lib/execute/host-namespace.ts`).
 *
 * The root is a fresh temp directory with the bundled, read-only `hc/` files
 * laid over it, so a program can import them without reaching anything else.
 *
 * Exported so a test can run a source unit under the authority the CLI actually
 * grants, rather than under an empty namespace that would make the resource
 * primitive invisible.
 *
 * With `rest`, the scheme table also holds the REST grants that file names,
 * built once here, before the first line runs. Startup throws, and installs
 * nothing, when the file is refused (`loadRestConfig`).
 *
 * @param context - Host bindings, which are copied rather than adopted, because
 *   the logger holds the same object.
 * @param rest - Optional `--rest` grants file.
 * @returns A frame reachable from HC source through `$$`.
 */
export function getHost(context: Context = {}, rest?: string): Frame {
  const store = new DenoFileStore();
  if (rest === undefined) return hostNamespace(context, store);
  const install = loadRestConfig(rest, store.rootPath());
  return hostNamespace(context, store, hostHandlers(install.handlers));
}

/**
 * This harness's scheme table, the real clock only (`hostHandlers`).
 *
 * Exported so a test can run under the table the CLI actually grants.
 *
 * @returns The scheme handlers reachable from a CLI evaluation.
 */
export function getHandlers(): ResourceHandlers {
  return hostHandlers();
}

/**
 * The main function for the CLI application.
 *
 * @param hc_eval - An instance of HCEval.
 * @param options - The options object returned by the getOptions function.
 *
 * The function performs the following tasks:
 * - Logs the options if the verbose flag is set.
 * - Creates a context and output logger.
 * - Initializes the HCEval instance.
 * - If the testdoc option is set, initializes the HCTest instance and updates the HCEval instance.
 *   The run then fails unless every claim written in its source executed.
 * - If the evaluate option is set, evaluates the provided code.
 * - Iterates over the files provided in the options and runs each file.
 * - If the interactive option is set or no evaluation has been performed, starts the REPL.
 */
export async function main(
  hcEval: HCEval,
  options: ReturnType<typeof getOptions>,
): Promise<number> {
  let evaluated = false;
  let sourceStarted = false;
  let lexicalComplete = true;
  let runtimeFailed = false;
  let test: HCTest | undefined;
  /** The source a testdoc run reads, to count the claims written in it. */
  let written = "";
  let interactive = false;

  if (options.verbose) {
    console.error("options", options);
  }

  if (options.testdoc) {
    test = new HCTest(hcEval.out);
    hcEval = hcEval.withOutput(test);
    evaluated = true;
  }

  const finishSource = (evaluator: HCEval): boolean => {
    const complete = evaluator.finish();
    runtimeFailed ||= evaluator.hasFailures();
    if (!complete) {
      const reason = evaluator.incompleteReason();
      console.error(`HCEval.finish.failed: ${reason}`);
    }
    return complete;
  };

  if (options.evaluate) {
    sourceStarted = true;
    written += options.evaluate.toString() + "\n";
    hcEval.call(options.evaluate.toString());
    evaluated = true;
    lexicalComplete = finishSource(hcEval);
  }

  for (const file of options._) {
    if (!lexicalComplete) break;
    if (typeof file !== "string") {
      console.error("Invalid file argument", file);
      continue;
    }

    if (sourceStarted) hcEval = hcEval.nextSourceUnit();
    sourceStarted = true;
    if (test) test.failOnErrors = isMarkdown(file);
    const reader = hcEval;
    evaluated = await runfile({
      call: (line: string, endOfLine = true): void => {
        written += endOfLine ? line + "\n" : line;
        reader.call(line, endOfLine);
      },
    }, file);
    lexicalComplete = finishSource(hcEval);
  }

  if (lexicalComplete && (options.interactive || !evaluated)) {
    if (sourceStarted) hcEval = hcEval.nextSourceUnit();
    sourceStarted = true;
    interactive = true;
    if (hcEval.out instanceof HCLog) hcEval.out.prompt = true;
    const prompt = new Prompt(hcEval);
    await prompt.repl();
    // A refused line was reported when it was read, and still fails the run.
    lexicalComplete = finishSource(hcEval) && !prompt.refused;
  }

  if (!sourceStarted) {
    lexicalComplete = finishSource(hcEval);
  }

  if (test && lexicalComplete) {
    test.finish();
    const claims = countClaims(written);
    if (!interactive && test.n.total !== claims) {
      console.error(
        `HCTest: ${claims} claim${claims === 1 ? " is" : "s are"} written ` +
          `but ${test.n.total} ran`,
      );
      return 1;
    }
  }

  return lexicalComplete ? test?.exitCode ?? (runtimeFailed ? 1 : 0) : 1;
}

if (import.meta.main) {
  // One name at a time, through the dictionary. A wholesale read would hand the
  // whole process environment to `$$` again, and the flags this harness runs
  // under are a derived artifact rather than the bound.
  const env = visibleEnvironment((name) => Deno.env.get(name));
  const options = getOptions(Deno.args);
  if (options["oauth-login"]) {
    try {
      if (!options.rest) {
        throw new Error("--oauth-login requires --rest <file>");
      }
      console.log(
        await oauthLogin(options.rest, options["oauth-login"], {
          prompt: (message) => console.error(message),
          sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
        }),
      );
      Deno.exit(0);
    } catch (error) {
      console.error((error as Error).message);
      Deno.exit(1);
    }
  }
  if (options.grants) {
    try {
      if (!options.rest) throw new Error("--grants requires --rest <file>");
      console.log(describeRestConfig(readRestConfig(options.rest)));
      Deno.exit(0);
    } catch (error) {
      console.error((error as Error).message);
      Deno.exit(1);
    }
  }
  let hc_eval: HCEval;
  try {
    hc_eval = getEval(env, undefined, options.rest);
  } catch (error) {
    console.error((error as Error).message);
    Deno.exit(1);
  }
  main(hc_eval, options).then((exitCode) => {
    Deno.exit(exitCode);
  }).catch((err) => {
    console.error(err);
    Deno.exit(1);
  });
}
