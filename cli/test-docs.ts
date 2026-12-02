/**
 * Discovers HC testdocs by executable source/expectation pairs and executes
 * each in an independent evaluator. No maintained testdoc filename list.
 *
 * A testdoc needs the HC shebang and an adjacent `; source` / `# expected`
 * pair. A new document with executable expectations but without the shebang
 * fails discovery rather than being silently omitted.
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
import {
  EXPECT_PREFIX,
  SOURCE_PREFIX,
} from "../lib/execute/testdoc-markers.ts";
import { getEval, getOptions, main } from "./hc.ts";
import { classifyMarkdown, markdownLines } from "./runfile.ts";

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
/** Whether this source contains an adjacent HC source/expected pair. */
export function hasExpectations(source: string): boolean {
  const lines = source.split(/\r?\n/);
  return lines.some((line, i) =>
    line.startsWith(SOURCE_PREFIX) &&
    (lines[i + 1] ?? "").startsWith(EXPECT_PREFIX)
  );
}

/** Whether an HC source opts into the executable testdoc convention. */
export function isTestdoc(source: string): boolean {
  const firstLine = source.split(/\r?\n/, 1)[0] ?? "";
  return /^#!\/usr\/bin\/env hc(?:\s|$)/.test(firstLine) &&
    hasExpectations(source);
}

/** Whether line `i` starts a claim: a source line, then an expectation. */
function isClaim(lines: readonly string[], i: number): boolean {
  return lines[i].startsWith(SOURCE_PREFIX) &&
    (lines[i + 1] ?? "").startsWith(EXPECT_PREFIX);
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
    if (kinds[i] === "code" && kinds[i + 1] === "code" && isClaim(lines, i)) {
      claims++;
    } else if (kinds[i] === "prose" && isClaim(trimmed, i)) {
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
    } else if (hasExpectations(source) && !LEGACY_EXAMPLES.has(entry.name)) {
      throw new Error(
        `HC assertions in ${entry.name} are not registered: add the ` +
          "`#!/usr/bin/env hc` shebang to enable the testdoc.",
      );
    }
  }
  return files.sort();
}

/**
 * Execute every discovered testdoc independently; any failure fails the suite.
 *
 * @param directory Where the `.hc` testdocs are.
 * @param marktests Where the marktests are, or undefined to run none.
 * @returns 0 when every testdoc passes, 1 otherwise.
 */
export async function runTestdocs(
  directory: URL = HC_DOC_DIR,
  marktests?: URL,
): Promise<number> {
  const files = [
    ...(await discoverTestdocs(directory)).map((name) => ({
      label: name,
      url: new URL(name, directory),
      rest: testdocRest(name),
    })),
    ...(marktests ? await discoverMarktests(marktests) : []).map((name) => ({
      label: `doc/${name}`,
      url: new URL(name, marktests),
      rest: undefined,
    })),
  ];
  if (files.length === 0) {
    console.error("No executable HC testdocs found");
    return 1;
  }

  let failed = 0;
  for (const { label: file, url, rest } of files) {
    console.log(`\nHC testdoc: ${file}`);
    try {
      const environment = visibleEnvironment((name) => Deno.env.get(name));
      const status = await main(
        getEval(environment, undefined, rest),
        getOptions(["--testdoc", fromFileUrl(url)]),
      );
      if (status !== 0) {
        failed++;
        console.error(`HC testdoc failed: ${file}`);
      }
    } catch (error) {
      failed++;
      console.error(`HC testdoc threw: ${file}`, error);
    }
  }

  console.log(`HC testdocs: ${files.length} executed; ${failed} failed`);
  return failed === 0 ? 0 : 1;
}

if (import.meta.main) {
  Deno.exit(await runTestdocs(HC_DOC_DIR, MARKTEST_DIR));
}
