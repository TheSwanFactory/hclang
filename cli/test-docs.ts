/**
 * Discovers HC testdocs by executable source/expectation pairs and executes
 * each in an independent evaluator. No maintained testdoc filename list.
 *
 * A testdoc needs the HC shebang and a `; source`, of one line or more, with a
 * `# expected` after it. A new document with claims but without the shebang, or
 * with every claim inside backticks, fails discovery rather than being silently
 * omitted.
 *
 * A marktest is any Markdown file at the top level of `doc/` (spec a22),
 * or an explicitly opted-in `*.test.md` in an immediate subfolder. Only
 * its `hc` fences run, so it must hold a claim in one, and a claim anywhere
 * else in it fails discovery, since it would never run.
 *
 * @module
 */
import { fromFileUrl } from "@std/path";
import { visibleEnvironment } from "../lib/execute/env-visibility.ts";
import { hasClaim, isClaimAt } from "../lib/execute/example-reader.ts";
import { getEval, getOptions, main } from "./hc.ts";
import {
  classifyMarkdown,
  type MarkdownLine,
  markdownLines,
} from "./runfile.ts";

const HC_DOC_DIR: URL = new URL("../hc/", import.meta.url);
/** Top-level Markdown and explicitly opted-in nested marktests. */
const MARKTEST_DIR: URL = new URL("../doc/", import.meta.url);

// Existing legacy examples without the executable HC testdoc shebang:
// CQML is aspirational; white-paper-core is exercised by cli/hc.test.ts.
const LEGACY_EXAMPLES = new Set(["cqml.hc", "white-paper-core.hc"]);

/**
 * The `--rest` grants file a testdoc runs under, when it needs one.
 *
 * `hc/rest.hc` reads the GitHub REST API, so `test:doc` runs it against the
 * simulated grants. The credentialed corpus rest-auth.hc uses the matching
 * simulated config here and the live config in test:rest-live.
 */
const TESTDOC_REST: Readonly<Record<string, string>> = {
  "rest.hc": "./rest/github-simulated.json",
  "rest-auth.hc": "./rest/github-auth-simulated.json",
};
/** The `--rest` grants file for a testdoc, or undefined when it needs none. */
export function testdocRest(file: string): string | undefined {
  const grants = TESTDOC_REST[file];
  return grants === undefined
    ? undefined
    : fromFileUrl(new URL(grants, import.meta.url));
}
/**
 * Whether this source has a claim that would run: an HC source, of however many
 * lines, with an expectation after it, outside any backticks.
 */
export function hasExpectations(source: string): boolean {
  return hasClaim(source.split(/\r?\n/));
}

/** Whether a source has the HC shebang. */
function hasShebang(source: string): boolean {
  const firstLine = source.split(/\r?\n/, 1)[0] ?? "";
  return /^#!\/usr\/bin\/env hc(?:\s|$)/.test(firstLine);
}

/** Whether an HC source opts into the executable testdoc convention. */
export function isTestdoc(source: string): boolean {
  return hasShebang(source) && hasExpectations(source);
}

/** Whether a source has a claim anywhere, inside backticks included. */
function writesClaim(source: string): boolean {
  const lines = source.split(/\r?\n/);
  return lines.some((_, i) => isClaimAt(lines, i));
}

/**
 * The lines from `start` on that Markdown reads as the same kind. A claim
 * cannot go on past them: another fence is another document.
 */
function sameKind(
  lines: readonly string[],
  kinds: readonly MarkdownLine[],
  start: number,
): readonly string[] {
  const end = kinds.findIndex((kind, i) => i > start && kind !== kinds[start]);
  return lines.slice(start, end < 0 ? undefined : end);
}

/**
 * Checks a marktest's claims, throwing when it has none in an `hc` fence or
 * has one anywhere else, such as an indented block or another fence.
 *
 * @param name The file name, for the error.
 * @param source The Markdown file's characters.
 */
export function checkMarktest(name: string, source: string): void {
  const lines = markdownLines(source);
  const kinds = classifyMarkdown(lines);
  const trimmed = lines.map((line) => line.trimStart());
  let claims = 0;
  lines.forEach((_, i) => {
    if (kinds[i] === "code" && isClaimAt(sameKind(lines, kinds, i), 0)) {
      claims++;
    } else if (
      kinds[i] === "prose" && isClaimAt(sameKind(trimmed, kinds, i), 0)
    ) {
      throw new Error(
        `doc/${name}:${i + 1} has a claim outside an \`hc\` fence, so it ` +
          "would not run: put it in a fence tagged `hc`.",
      );
    }
  });
  if (claims === 0) {
    throw new Error(
      `doc/${name} is a marktest but has no claim in an \`hc\` fence: ` +
        "add one, or stop opting it in (move a top-level file out of " +
        "doc/, or rename a nested file so it does not end in .test.md).",
    );
  }
}

/**
 * Discover top-level Markdown and opted-in `*.test.md` files one directory
 * below it. Ordinary nested research notes and paper drafts remain unchecked.
 */
export async function discoverMarktests(
  directory: URL = MARKTEST_DIR,
): Promise<string[]> {
  const files: string[] = [];
  async function add(name: string): Promise<void> {
    checkMarktest(name, await Deno.readTextFile(new URL(name, directory)));
    files.push(name);
  }
  for await (const entry of Deno.readDir(directory)) {
    if (entry.isFile && entry.name.endsWith(".md")) {
      await add(entry.name);
    } else if (entry.isDirectory) {
      const nested = new URL(`${entry.name}/`, directory);
      for await (const child of Deno.readDir(nested)) {
        if (child.isFile && child.name.endsWith(".test.md")) {
          await add(`${entry.name}/${child.name}`);
        }
      }
    }
  }
  return files.sort();
}

/** Discover assertion-bearing HC documents in stable filename order. */
export async function discoverTestdocs(
  directory: URL = HC_DOC_DIR,
): Promise<string[]> {
  const files: string[] = [];
  for await (const entry of Deno.readDir(directory)) {
    if (!entry.isFile || !entry.name.endsWith(".hc")) continue;
    const source = await Deno.readTextFile(new URL(entry.name, directory));
    if (isTestdoc(source)) {
      files.push(entry.name);
    } else if (writesClaim(source) && !LEGACY_EXAMPLES.has(entry.name)) {
      if (hasShebang(source)) {
        throw new Error(
          `Every claim in ${entry.name} is inside backticks, which hold ` +
            "prose in a .hc file, so none would run: take the backticks away.",
        );
      }
      throw new Error(
        `HC assertions in ${entry.name} are not registered: add the ` +
          "`#!/usr/bin/env hc` shebang to enable the testdoc.",
      );
    }
  }
  return files.sort();
}

/** One testdoc to run: its name in the log, its file, and its `--rest` grants. */
export interface TestdocEntry {
  readonly label: string;
  /** The file's URL, as a string so that it can be posted to a worker. */
  readonly href: string;
  readonly rest?: string;
}

/** A line a testdoc's run printed, and whether it went to stdout or stderr. */
export interface PrintedLine {
  readonly stream: "log" | "error";
  readonly text: string;
}

/**
 * What one testdoc's run produced: its exit status, or the error it threw,
 * and every line it printed, in order.
 */
export interface TestdocResult {
  readonly status?: number;
  readonly threw?: string;
  readonly lines: readonly PrintedLine[];
}

/** Runs one testdoc and reports what it produced. */
export type TestdocRunner = (entry: TestdocEntry) => Promise<TestdocResult>;

/** How {@linkcode runTestdocs} runs each testdoc, and how many at once. */
export interface RunOptions {
  /** Defaults to {@linkcode runInWorker}. */
  readonly run?: TestdocRunner;
  /** Defaults to the number of CPUs. */
  readonly jobs?: number;
}

/** Joins console arguments the way a log line reads. */
export function printed(args: readonly unknown[]): string {
  return args.map((arg) => typeof arg === "string" ? arg : Deno.inspect(arg))
    .join(" ");
}

/**
 * Runs one testdoc in this isolate, capturing what it prints instead of
 * printing it. Two runs in one isolate must not overlap, since each replaces
 * the global console while it runs.
 */
export async function runInProcess(
  entry: TestdocEntry,
): Promise<TestdocResult> {
  const lines: PrintedLine[] = [];
  const { log, info, debug, error, warn } = console;
  const saved = { log, info, debug, error, warn };
  const capture = (stream: PrintedLine["stream"]) => (...args: unknown[]) =>
    lines.push({ stream, text: printed(args) });
  console.log = console.info = console.debug = capture("log");
  console.error = console.warn = capture("error");
  try {
    const environment = visibleEnvironment((name) => Deno.env.get(name));
    const status = await main(
      getEval(environment, undefined, entry.rest),
      getOptions(["--testdoc", fromFileUrl(entry.href)]),
    );
    return { status, lines };
  } catch (error) {
    // An Error inspects as its stack, which a structured clone would drop.
    return { threw: Deno.inspect(error), lines };
  } finally {
    Object.assign(console, saved);
  }
}

/**
 * Runs one testdoc in a fresh worker, so that it shares no module state with
 * any other testdoc and runs on a core of its own.
 */
export function runInWorker(entry: TestdocEntry): Promise<TestdocResult> {
  const worker = new Worker(new URL("./testdoc-worker.ts", import.meta.url), {
    type: "module",
  });
  return new Promise<TestdocResult>((resolve) => {
    worker.onmessage = (event: MessageEvent<TestdocResult>) =>
      resolve(event.data);
    worker.onerror = (event: ErrorEvent) => {
      event.preventDefault();
      resolve({ threw: event.message, lines: [] });
    };
    worker.postMessage(entry);
  }).finally(() => worker.terminate());
}

/** Admits at most `jobs` calls at a time, in the order they arrive. */
function gate(jobs: number): <T>(work: () => Promise<T>) => Promise<T> {
  let active = 0;
  const waiting: (() => void)[] = [];
  return async (work) => {
    if (active >= jobs) await new Promise<void>((go) => waiting.push(go));
    active++;
    try {
      return await work();
    } finally {
      active--;
      waiting.shift()?.();
    }
  };
}

/**
 * Execute every discovered testdoc independently; any failure fails the suite.
 * The testdocs run concurrently, and each one's output is printed whole, in
 * sorted order, so the log reads as it would if they ran one at a time.
 *
 * @param directory Where the `.hc` testdocs are.
 * @param marktests Where the marktests are, or undefined to run none.
 * @param options How to run each testdoc, and how many at once.
 * @returns 0 when every testdoc passes, 1 otherwise.
 */
export async function runTestdocs(
  directory: URL = HC_DOC_DIR,
  marktests?: URL,
  options: RunOptions = {},
): Promise<number> {
  const files: TestdocEntry[] = [
    ...(await discoverTestdocs(directory)).map((name) => ({
      label: name,
      href: new URL(name, directory).href,
      rest: testdocRest(name),
    })),
    ...(marktests ? await discoverMarktests(marktests) : []).map((name) => ({
      label: `doc/${name}`,
      href: new URL(name, marktests).href,
    })),
  ];
  if (files.length === 0) {
    console.error("No executable HC testdocs found");
    return 1;
  }

  const run = options.run ?? runInWorker;
  const admit = gate(
    Math.max(1, options.jobs ?? navigator.hardwareConcurrency),
  );
  const results = files.map((entry) =>
    admit(() =>
      run(entry).catch((error): TestdocResult => ({
        threw: String(error),
        lines: [],
      }))
    )
  );

  let failed = 0;
  for (const [index, { label: file }] of files.entries()) {
    const { status, threw, lines } = await results[index];
    console.log(`\nHC testdoc: ${file}`);
    for (const { stream, text } of lines) console[stream](text);
    if (threw !== undefined) {
      failed++;
      console.error(`HC testdoc threw: ${file}`, threw);
    } else if (status !== 0) {
      failed++;
      console.error(`HC testdoc failed: ${file}`);
    }
  }

  console.log(`HC testdocs: ${files.length} executed; ${failed} failed`);
  return failed === 0 ? 0 : 1;
}

if (import.meta.main) {
  Deno.exit(await runTestdocs(HC_DOC_DIR, MARKTEST_DIR));
}
