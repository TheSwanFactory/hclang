/**
 * Check each package's line and branch coverage against its floors.
 *
 * For every row of {@link PACKAGES}, run the package's own tests with
 * `DENO_COVERAGE_DIR` set to a fresh directory, report that directory with
 * `deno coverage --lcov` filtered to the package, and compare the lines hit
 * with the row's line floor and the branches taken with its branch floor. A
 * row fails when its tests fail, when `deno coverage` fails, when its report is
 * empty, or when it is below either floor. Every row is
 * measured and printed before the check exits, so one failing row does not
 * hide the others. `deno task coverage:check` runs only these rows.
 * `deno task test:all:coverage` passes `--all`, which runs the same rows and the
 * remaining tests once, rather than repeating the ordinary suite. CI's build job
 * passes `--all-but-doc`, since its testdocs job runs `test:doc` beside it.
 * Local `deno task test` remains uninstrumented.
 *
 * The filters follow the audit's coverage findings (spec/a19-code-quality,
 * 1.1 and 1.2): an `--include` per package, an exclude of `\.test\.` with the
 * dot (so `lib/execute/hc-test.ts` counts), the generated bundle left out,
 * and web's coverage collected without `test:consumer`, whose vite build
 * hides web's sources from the report.
 *
 * @module
 */
import { fromFileUrl, toFileUrl } from "@std/path";

/** One command a row runs, from a directory relative to the repository root. */
export interface Step {
  readonly cwd: string;
  readonly args: readonly string[];
}

/** A package, the tests that cover it, and the floors its coverage must reach. */
export interface Package {
  readonly name: string;
  /** Directory under the repository root, with a trailing slash. */
  readonly prefix: string;
  readonly steps: readonly Step[];
  /** Extra `--exclude` patterns, matched against file URLs. */
  readonly excludes: readonly string[];
  /** Whole-percent minimum for line coverage. */
  readonly floor: number;
  /** Whole-percent minimum for branch coverage. */
  readonly branchFloor: number;
}

/** The lines and branches of one package's report, or why it has none. */
export interface Result {
  readonly name: string;
  readonly hit: number;
  readonly found: number;
  readonly branchHit: number;
  readonly branchFound: number;
  /** Set when the row's tests or `deno coverage` failed. */
  readonly error?: string;
}

const task = (name: string, cwd = "."): Step => ({
  cwd,
  args: ["task", name],
});

/**
 * The packages of the audit's coverage table, each with its own tests. Each
 * floor is the coverage measured when the floor was set, rounded down to a
 * whole percent. A row measured at 99% or more instead gets the coverage it
 * would have with one more uncovered line or branch, `hit / (found + 1)`,
 * rounded down, so that one new uncovered line or branch in a small, almost
 * fully covered package does not fail CI while two do: lib/maml's 57/58 lines
 * give 98, web's 113/115 lines give 98, and lib/maml's 2/2 branches give 66.
 * The branch floors were set after #524, from the branches measured then.
 */
export const PACKAGES: readonly Package[] = [
  {
    name: "lib",
    prefix: "lib/",
    steps: [task("test:lib")],
    excludes: ["/lib/bundle/hc-sources\\.ts$", "/lib/maml/"],
    floor: 94,
    branchFloor: 96,
  },
  {
    name: "cli",
    prefix: "cli/",
    steps: [task("test:cli"), task("test:rest-loopback")],
    excludes: [],
    floor: 78,
    branchFloor: 97,
  },
  {
    name: "lib/maml",
    prefix: "lib/maml/",
    steps: [task("test:maml")],
    excludes: [],
    floor: 98,
    branchFloor: 66,
  },
  {
    name: "scripts",
    prefix: "scripts/",
    steps: [task("test:scripts")],
    excludes: [],
    floor: 42,
    branchFloor: 87,
  },
  {
    name: "web",
    prefix: "web/",
    steps: [
      task("build:web"),
      task("test:components", "web"),
      task("test:artifact", "web"),
    ],
    excludes: ["/web/(tests|dist)/"],
    floor: 98,
    branchFloor: 94,
  },
];

/** Which tests to run: the coverage rows alone, or with the other suites. */
export type Scope = "floors" | "all" | "all-but-doc";

/** A full-suite item is either a coverage row or an ordinary test task. */
export type SuiteItem =
  | { readonly kind: "coverage"; readonly row: Package }
  | { readonly kind: "test"; readonly step: Step };

/**
 * The rows of PACKAGES, unchanged, and for "all" the rest of `test:all` around
 * them, which "all-but-doc" runs without the testdocs. MAML's isolated
 * measurement intentionally overlaps test:lib; changing the library or MAML
 * coverage corpus would change the established baseline. The web consumer build
 * runs after the web row's report: its Vite build invalidates the emitted
 * sources `deno coverage` reads, so run any earlier, it empties the report.
 */
export const suitePlan = (scope: Scope): SuiteItem[] =>
  PACKAGES.flatMap((row): SuiteItem[] => {
    if (scope !== "floors" && row.name === "web") {
      return [
        { kind: "coverage", row },
        { kind: "test", step: task("test:consumer", "web") },
        ...(scope === "all"
          ? [{ kind: "test", step: task("test:doc") } as const]
          : []),
        { kind: "test", step: task("test:npm") },
        { kind: "test", step: task("test:compiled") },
      ];
    }
    return [{ kind: "coverage", row }];
  });

/** Accept only one of the known flags; a typo must not omit tests. */
export const suiteScope = (args: readonly string[]): Scope => {
  if (args.length === 0) return "floors";
  if (args.length === 1 && args[0] === "--all") return "all";
  if (args.length === 1 && args[0] === "--all-but-doc") return "all-but-doc";
  throw new Error("Usage: coverage-floor.ts [--all | --all-but-doc]");
};

/** Test files, with the dot, so a module named `hc-test.ts` still counts. */
const TEST_FILES = "\\.test\\.(js|mjs|ts|jsx|tsx)$";

/** Sums the `LH:` and `LF:` records of an lcov report. */
export const lineTotals = (lcov: string): { hit: number; found: number } => {
  let hit = 0;
  let found = 0;
  for (const line of lcov.split("\n")) {
    if (line.startsWith("LH:")) hit += Number(line.slice(3));
    if (line.startsWith("LF:")) found += Number(line.slice(3));
  }
  return { hit, found };
};

/** Sums the `BRH:` and `BRF:` records of an lcov report. */
export const branchTotals = (
  lcov: string,
): { branchHit: number; branchFound: number } => {
  let branchHit = 0;
  let branchFound = 0;
  for (const line of lcov.split("\n")) {
    if (line.startsWith("BRH:")) branchHit += Number(line.slice(4));
    if (line.startsWith("BRF:")) branchFound += Number(line.slice(4));
  }
  return { branchHit, branchFound };
};

/** Hits as a percentage of the total found; 0 for an empty report. */
export const percent = (hit: number, found: number): number =>
  found === 0 ? 0 : (hit / found) * 100;

/**
 * One message per row whose tests or coverage failed or that reported no
 * lines, and one per floor a row is below.
 */
export const failures = (
  results: readonly Result[],
  rows: readonly Package[],
): string[] =>
  rows.flatMap((row) => {
    const result = results.find((each) => each.name === row.name);
    if (result?.error !== undefined) return [`${row.name}: ${result.error}`];
    if (result === undefined || result.found === 0) {
      return [`${row.name}: the coverage report is empty`];
    }
    const below = (kind: string, measured: number, floor: number) =>
      measured < floor
        ? [
          `${row.name}: ${kind} coverage ${measured.toFixed(2)}% ` +
          `is below its ${floor}% floor`,
        ]
        : [];
    return [
      ...below("line", percent(result.hit, result.found), row.floor),
      ...below(
        "branch",
        percent(result.branchHit, result.branchFound),
        row.branchFloor,
      ),
    ];
  });

/** Escapes a path for use as a literal inside a regular expression. */
const literal = (text: string): string =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The errors `deno coverage` exits 1 with when it has nothing to report: no
 * coverage files in the directory, or none of them under the row's filters.
 */
const NOTHING_TO_REPORT =
  /^error: (No coverage files found|No covered files included in the report)/m;

/**
 * ANSI color codes. `measure` runs `deno coverage` with `NO_COLOR`, so its
 * stderr is plain text; stripping them is a fallback for a forced-color run.
 */
// deno-lint-ignore no-control-regex -- the escape byte is what it matches.
const ANSI = /\x1b\[[0-9;]*m/g;

/** Whether `deno coverage`'s stderr says it had nothing to report. */
export const nothingToReport = (stderr: string): boolean =>
  NOTHING_TO_REPORT.test(stderr.replace(ANSI, ""));

/**
 * Runs deno quietly. On failure it prints deno's output, unless `benign`
 * accepts the failure's stderr, as for a report with nothing to show.
 */
const deno = async (
  args: readonly string[],
  cwd: string,
  env: Record<string, string>,
  benign: (stderr: string) => boolean = () => false,
): Promise<{ code: number; stderr: string }> => {
  const { code, stdout, stderr } = await new Deno.Command(Deno.execPath(), {
    args: [...args],
    cwd,
    env,
    stdout: "piped",
    stderr: "piped",
  }).output();
  const text = new TextDecoder().decode(stderr);
  if (code !== 0 && !benign(text)) {
    await Deno.stdout.write(stdout);
    await Deno.stderr.write(stderr);
    console.error(`deno ${args.join(" ")} exited with ${code} in ${cwd}`);
  }
  return { code, stderr: text };
};

/**
 * Execute one test task, optionally streaming its output, collecting coverage
 * into `dir` when one is given. Without one, the step drops any inherited
 * instrumentation, including when this runner is itself run under coverage
 * by its unit tests.
 */
export const runStep = async (
  root: string,
  step: Step,
  dir: string | undefined,
  verbose = false,
): Promise<number> => {
  const env = Deno.env.toObject();
  delete env.DENO_COVERAGE_DIR;
  if (dir !== undefined) env.DENO_COVERAGE_DIR = dir;
  env.NO_COLOR = "1";
  const cmd = new Deno.Command(Deno.execPath(), {
    args: [...step.args],
    cwd: `${root}/${step.cwd}`,
    env,
    clearEnv: true,
    stdout: verbose ? "inherit" : "piped",
    stderr: verbose ? "inherit" : "piped",
  });
  if (verbose) {
    console.log(`Running deno ${step.args.join(" ")} in ${step.cwd}`);
    return (await cmd.spawn().status).code;
  }
  const { code, stdout, stderr } = await cmd.output();
  if (code !== 0) {
    await Deno.stdout.write(stdout);
    await Deno.stderr.write(stderr);
  }
  return code;
};

/**
 * Runs a row's tests under coverage and totals the lines and branches of its
 * report. A
 * failure of the tests or of `deno coverage` becomes the result's `error`.
 *
 * @param root The repository root, resolved, without a trailing slash.
 * @param row The package to measure.
 */
export const measure = async (
  root: string,
  row: Package,
  verbose = false,
): Promise<Result> => {
  const dir = await Deno.makeTempDir({ prefix: "hc-coverage-" });
  try {
    for (const step of row.steps) {
      const code = await runStep(root, step, dir, verbose);
      if (code !== 0) {
        return {
          name: row.name,
          hit: 0,
          found: 0,
          branchHit: 0,
          branchFound: 0,
          error: `its tests failed (deno ${step.args.join(" ")}, exit ${code})`,
        };
      }
    }
    const lcov = `${dir}/report.lcov`;
    const rootUrl = toFileUrl(root).href;
    const { code, stderr } = await deno(
      [
        "coverage",
        dir,
        `--include=^${literal(`${rootUrl}/${row.prefix}`)}`,
        `--exclude=${TEST_FILES}`,
        ...row.excludes.map((pattern) => `--exclude=${pattern}`),
        "--lcov",
        `--output=${lcov}`,
      ],
      root,
      { NO_COLOR: "1" },
      nothingToReport,
    );
    if (code !== 0 && !nothingToReport(stderr)) {
      return {
        name: row.name,
        hit: 0,
        found: 0,
        branchHit: 0,
        branchFound: 0,
        error: `deno coverage failed (exit ${code})`,
      };
    }
    const report = code === 0 ? await Deno.readTextFile(lcov) : "";
    return {
      name: row.name,
      ...lineTotals(report),
      ...branchTotals(report),
    };
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
};

const main = async (): Promise<void> => {
  // Reports name resolved paths (on macOS, /tmp is /private/tmp), so an
  // unresolved root would match no file.
  const root = Deno.realPathSync(fromFileUrl(new URL("..", import.meta.url)))
    .replace(/\/$/, "");
  const scope = suiteScope(Deno.args);
  const results: Result[] = [];
  const extraFailures: string[] = [];
  for (const item of suitePlan(scope)) {
    if (item.kind === "test") {
      const code = await runStep(root, item.step, undefined, true);
      if (code !== 0) {
        extraFailures.push(
          `deno ${item.step.args.join(" ")} failed (exit ${code})`,
        );
      }
      continue;
    }
    const row = item.row;
    const started = performance.now();
    const result = await measure(root, row, scope !== "floors");
    results.push(result);
    const seconds = ((performance.now() - started) / 1000).toFixed(1);
    console.log(
      result.error === undefined
        ? `${row.name}: ${result.hit}/${result.found} lines, ` +
          `${percent(result.hit, result.found).toFixed(2)}%, ` +
          `floor ${row.floor}%; ` +
          `${result.branchHit}/${result.branchFound} branches, ` +
          `${percent(result.branchHit, result.branchFound).toFixed(2)}%, ` +
          `floor ${row.branchFloor}% (${seconds} s)`
        : `${row.name}: ${result.error}, floors ${row.floor}% lines, ` +
          `${row.branchFloor}% branches (${seconds} s)`,
    );
  }
  const failed = [...failures(results, PACKAGES), ...extraFailures];
  for (const message of failed) console.error(message);
  if (failed.length > 0) Deno.exit(1);
};

if (import.meta.main) {
  await main();
}
