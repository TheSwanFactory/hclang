/**
 * Decide whether a change needs the full suite.
 *
 * A change is text-only when every file it touches is one nothing builds,
 * runs or type-checks: a `spec/` record, an `AGENTS.md`, or the top-level
 * `CHANGELOG.md`. Formatting still applies to them, and the pre-commit hook and
 * the CI format job check it. Much other Markdown here is executed (the `doc/`
 * marktests, and the READMEs that `deno task check` type-checks), so it is not
 * text-only.
 *
 * Any doubt answers "run it": no commits to compare, a commit this clone does
 * not have, or a git failure. A push that only deletes refs leaves no doubt: it
 * pushes no commit, so there is nothing to test.
 *
 * Usage:
 *
 * - `text-only.ts --pre-push` reads the refs git hands a pre-push hook on
 *   stdin, and runs `deno task test:all` unless what they push is text-only
 *   or they only delete refs.
 * - `text-only.ts <base> <head>` exits 0 when `base...head` is text-only and
 *   1 otherwise, for CI.
 *
 * @module
 */

/** The object name git uses for a ref that does not exist. */
const ZERO_SHA = /^0+$/;

/** The branch a new branch's changes are measured from. */
const DEFAULT_BASE = "origin/master";

/** Whether nothing builds, runs or type-checks the file at `path`. */
export function isTextOnly(path: string): boolean {
  return path.startsWith("spec/") || path === "AGENTS.md" ||
    path.endsWith("/AGENTS.md") || path === "CHANGELOG.md";
}

/** Whether every one of `paths` is text-only. An empty change is not. */
export function allTextOnly(paths: readonly string[]): boolean {
  return paths.length > 0 && paths.every(isTextOnly);
}

/** One line of a pre-push hook's stdin. */
export interface PushedRef {
  localSha: string;
  remoteSha: string;
}

/**
 * The refs a pre-push hook was handed, one per line:
 * `<local ref> <local sha> <remote ref> <remote sha>`. A deleted ref, whose
 * local sha is all zeros, pushes nothing and is left out, so an empty answer
 * means the push only deletes. Answers undefined when no line was handed over,
 * or when one is not in that form.
 */
export function parsePushedRefs(stdin: string): PushedRef[] | undefined {
  const lines = stdin.split("\n").map((line) => line.trim()).filter(Boolean)
    .map((line) => line.split(/\s+/));
  if (lines.length === 0) return undefined;
  if (lines.some((fields) => fields.length !== 4)) return undefined;
  return lines.filter((fields) => !ZERO_SHA.test(fields[1]))
    .map((fields) => ({ localSha: fields[1], remoteSha: fields[3] }));
}

/** Runs git, answering its trimmed stdout, or undefined when it fails. */
function git(...args: string[]): string | undefined {
  const result = new Deno.Command("git", { args, stderr: "null" }).outputSync();
  return result.success
    ? new TextDecoder().decode(result.stdout).trim()
    : undefined;
}

/** The files `base...head` changes, or undefined when git cannot say. */
function changedFiles(base: string, head: string): string[] | undefined {
  const names = git("diff", "--name-only", `${base}...${head}`);
  return names === undefined ? undefined : names.split("\n").filter(Boolean);
}

/**
 * The files one ref's push changes, or undefined when git cannot say. A new
 * branch is measured from where it left the default branch.
 */
function pushedFiles({ localSha, remoteSha }: PushedRef): string[] | undefined {
  const base = ZERO_SHA.test(remoteSha)
    ? git("merge-base", DEFAULT_BASE, localSha)
    : remoteSha;
  return base === undefined ? undefined : changedFiles(base, localSha);
}

/**
 * Why the push described by a pre-push hook's `stdin` needs no suite, or
 * undefined when it needs one. `filesOf` answers the files a ref's push changes.
 */
export function skipReason(
  stdin: string,
  filesOf: (ref: PushedRef) => string[] | undefined = pushedFiles,
): string | undefined {
  const refs = parsePushedRefs(stdin);
  if (refs === undefined) return undefined;
  if (refs.length === 0) return "this push only deletes refs";
  const textOnly = refs.every((ref) => allTextOnly(filesOf(ref) ?? []));
  return textOnly
    ? "only spec/, AGENTS.md and CHANGELOG.md changed"
    : undefined;
}

/** The pre-push hook: skip the suite when nothing needs it, else run it. */
async function prePush(): Promise<number> {
  const stdin = Deno.stdin.isTerminal()
    ? ""
    : await new Response(Deno.stdin.readable).text();
  const reason = skipReason(stdin);
  if (reason !== undefined) {
    console.log(`pre-push: ${reason}; skipping test:all`);
    return 0;
  }
  const suite = new Deno.Command("deno", {
    args: ["task", "test:all"],
    stdin: "null",
    stdout: "inherit",
    stderr: "inherit",
  });
  return (await suite.spawn().status).code;
}

if (import.meta.main) {
  const args = Deno.args;
  if (args.length === 1 && args[0] === "--pre-push") {
    Deno.exit(await prePush());
  }
  if (args.length === 2) {
    const files = changedFiles(args[0], args[1]);
    Deno.exit(files !== undefined && allTextOnly(files) ? 0 : 1);
  }
  console.error("Usage: text-only.ts --pre-push | text-only.ts <base> <head>");
  Deno.exit(2);
}
