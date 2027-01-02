import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import {
  branchTotals,
  failures,
  lineTotals,
  measure,
  nothingToReport,
  type Package,
  PACKAGES,
  percent,
  runStep,
  type Step,
  type SuiteItem,
  suitePlan,
  suiteScope,
} from "./coverage-floor.ts";

const row = (name: string, floor: number, branchFloor = 0): Package => ({
  name,
  prefix: `${name}/`,
  steps: [],
  excludes: [],
  floor,
  branchFloor,
});

/** A row's totals; its one branch is taken unless `branches` gives hit and found. */
const totals = (
  name: string,
  hit: number,
  found: number,
  branches: [number, number] = [1, 1],
) => ({ name, hit, found, branchHit: branches[0], branchFound: branches[1] });

describe("lineTotals", () => {
  it("sums the LH and LF records of every file", () => {
    const lcov = [
      "SF:/repo/lib/a.ts",
      "FNF:2",
      "FNH:1",
      "DA:1,1",
      "BRF:4",
      "BRH:3",
      "LH:7",
      "LF:10",
      "end_of_record",
      "SF:/repo/lib/b.ts",
      "LH:3",
      "LF:5",
      "end_of_record",
      "",
    ].join("\n");
    expect(lineTotals(lcov)).toEqual({ hit: 10, found: 15 });
  });

  it("reports nothing for an empty report", () => {
    expect(lineTotals("")).toEqual({ hit: 0, found: 0 });
  });
});

describe("branchTotals", () => {
  it("sums the BRH and BRF records of every file", () => {
    const lcov = [
      "SF:/repo/lib/a.ts",
      "BRDA:3,0,0,1",
      "BRDA:3,0,1,0",
      "BRF:4",
      "BRH:3",
      "LH:7",
      "LF:10",
      "end_of_record",
      "SF:/repo/lib/b.ts",
      "BRF:2",
      "BRH:2",
      "LH:3",
      "LF:5",
      "end_of_record",
      "",
    ].join("\n");
    expect(branchTotals(lcov)).toEqual({ branchHit: 5, branchFound: 6 });
  });

  it("reports nothing for an empty report", () => {
    expect(branchTotals("")).toEqual({ branchHit: 0, branchFound: 0 });
  });
});

describe("percent", () => {
  it("divides lines hit by lines found", () => {
    expect(percent(9869, 10428)).toBeCloseTo(94.64, 2);
    expect(percent(5, 5)).toEqual(100);
  });

  it("is 0 when no line was found", () => {
    expect(percent(0, 0)).toEqual(0);
  });
});

describe("failures", () => {
  const rows = [row("lib", 94), row("cli", 78)];

  it("passes rows at or above their floor", () => {
    const results = [totals("lib", 94, 100), totals("cli", 99, 100)];
    expect(failures(results, rows)).toEqual([]);
  });

  it("fails a row below its floor", () => {
    const results = [totals("lib", 9399, 10000), totals("cli", 78, 100)];
    expect(failures(results, rows)).toEqual([
      "lib: line coverage 93.99% is below its 94% floor",
    ]);
  });

  it("fails a row below its branch floor, whatever its lines", () => {
    const branchRows = [row("lib", 94, 96), row("cli", 78, 97)];
    const results = [
      totals("lib", 100, 100, [959, 1000]),
      totals("cli", 78, 100, [97, 100]),
    ];
    expect(failures(results, branchRows)).toEqual([
      "lib: branch coverage 95.90% is below its 96% floor",
    ]);
  });

  it("names both floors when a row is below each", () => {
    const results = [totals("lib", 93, 100, [1, 2])];
    expect(failures(results, [row("lib", 94, 66)])).toEqual([
      "lib: line coverage 93.00% is below its 94% floor",
      "lib: branch coverage 50.00% is below its 66% floor",
    ]);
  });

  it("fails a row whose report is empty or missing", () => {
    const results = [totals("lib", 0, 0, [0, 0])];
    expect(failures(results, rows)).toEqual([
      "lib: the coverage report is empty",
      "cli: the coverage report is empty",
    ]);
  });

  it("reports a row's error and still checks every other row", () => {
    const results = [
      {
        ...totals("lib", 0, 0, [0, 0]),
        error: "deno coverage failed (exit 1)",
      },
      totals("cli", 77, 100),
    ];
    expect(failures(results, rows)).toEqual([
      "lib: deno coverage failed (exit 1)",
      "cli: line coverage 77.00% is below its 78% floor",
    ]);
  });
});

describe("nothingToReport", () => {
  it("recognizes deno coverage's two empty-report errors", () => {
    expect(nothingToReport("error: No coverage files found\n")).toBe(true);
    expect(
      nothingToReport("error: No covered files included in the report\n"),
    ).toBe(true);
  });
  it("recognizes them in colored output", () => {
    const colored = "\x1b[0m\x1b[1m\x1b[31merror\x1b[0m: " +
      "No covered files included in the report\n";
    expect(nothingToReport(colored)).toBe(true);
  });
  it("does not mistake another error for an empty report", () => {
    const stderr = "error: Failed reading '/tmp/x/bad.json'\n\n" +
      "Caused by:\n    EOF while parsing a value at line 1 column 0\n";
    expect(nothingToReport(stderr)).toBe(false);
  });
});
describe("measure", () => {
  // A tiny package in a temporary root: one module that its step runs.
  const run: Step = { cwd: ".", args: ["run", "--no-lock", "m.ts"] };
  const at = (prefix: string, steps: Step[]): Package => ({
    name: "fixture",
    prefix,
    steps,
    excludes: [],
    floor: 50,
    branchFloor: 50,
  });
  const inFixture = async (
    test: (root: string) => Promise<void>,
  ): Promise<void> => {
    const root = Deno.realPathSync(await Deno.makeTempDir());
    try {
      await Deno.writeTextFile(`${root}/m.ts`, "export const one = 1;\n");
      await test(root);
    } finally {
      await Deno.remove(root, { recursive: true });
    }
  };
  it("totals the lines its steps cover", () =>
    inFixture(async (root) => {
      const result = await measure(root, at("", [run]));
      expect(result.error).toBeUndefined();
      expect(result.found).toBeGreaterThan(0);
      expect(result.hit).toEqual(result.found);
    }));
  it("records failing tests as the row's error instead of throwing", () =>
    inFixture(async (root) => {
      const failing = { cwd: ".", args: ["eval", "Deno.exit(3)"] };
      const result = await measure(root, at("", [failing, run]));
      expect(result).toEqual({
        name: "fixture",
        hit: 0,
        found: 0,
        branchHit: 0,
        branchFound: 0,
        error: "its tests failed (deno eval Deno.exit(3), exit 3)",
      });
    }));
  it("reports an empty report with no error", () =>
    inFixture(async (root) => {
      const result = await measure(root, at("elsewhere/", [run]));
      expect(result).toEqual({
        name: "fixture",
        hit: 0,
        found: 0,
        branchHit: 0,
        branchFound: 0,
      });
    }));
  it("reports a failure of deno coverage as an error", () =>
    inFixture(async (root) => {
      // An empty V8 coverage file makes `deno coverage` fail to read it.
      const corrupt = {
        cwd: ".",
        args: [
          "eval",
          "Deno.writeTextFileSync(" +
          "Deno.env.get('DENO_COVERAGE_DIR') + '/bad.json', '')",
        ],
      };
      const result = await measure(root, at("", [corrupt]));
      // Deno 2.9.5 and 2.9.7 exit 1 on the unreadable file; the exit code is
      // not part of the contract, so only the kind of error is asserted.
      expect(result.error).toMatch(/^deno coverage failed \(exit \d+\)$/);
    }));
});

describe("PACKAGES", () => {
  it("has one row per package, each with its own directory and tests", () => {
    expect(PACKAGES.map((each) => each.name)).toEqual([
      "lib",
      "cli",
      "lib/maml",
      "scripts",
      "web",
    ]);
    for (const each of PACKAGES) {
      expect(each.prefix).toEqual(`${each.name}/`);
      expect(each.steps.length).toBeGreaterThan(0);
      expect(Number.isInteger(each.floor)).toBe(true);
      expect(Number.isInteger(each.branchFloor)).toBe(true);
    }
  });

  it("never collects web through test:consumer", () => {
    const web = PACKAGES.find((each) => each.name === "web");
    const tasks = web?.steps.map((step) => step.args.join(" "));
    expect(tasks).not.toContain("task test:consumer");
  });
});

describe("full coverage suite", () => {
  it("keeps standalone coverage and rejects unknown flags", () => {
    expect(suiteScope([])).toBe("floors");
    expect(suiteScope(["--all"])).toBe("all");
    expect(suiteScope(["--all-but-doc"])).toBe("all-but-doc");
    expect(() => suiteScope(["--al"])).toThrow("Usage:");
    expect(() => suiteScope(["--all", "--all"])).toThrow("Usage:");
    expect(suitePlan("floors")).toEqual(
      PACKAGES.map((row) => ({ kind: "coverage", row })),
    );
  });

  it("runs every covered suite once with unchanged filters and floors", () => {
    const plan = suitePlan("all");
    const rows = plan.flatMap((item) =>
      item.kind === "coverage" ? [item.row] : []
    );
    expect(rows.map((row) => row.name)).toEqual(
      PACKAGES.map((row) => row.name),
    );
    expect(rows).toEqual(PACKAGES);
    const extras = plan.flatMap((item) =>
      item.kind === "test" ? [item.step.args.join(" ")] : []
    );
    expect(extras).toEqual([
      "task test:consumer",
      "task test:doc",
      "task test:npm",
      "task test:compiled",
    ]);
  });

  it("leaves out only the testdocs when another job runs them", () => {
    const doc = (item: SuiteItem) =>
      item.kind === "test" && item.step.args.includes("test:doc");
    expect(suitePlan("all").filter(doc)).toHaveLength(1);
    expect(suitePlan("all-but-doc")).toEqual(
      suitePlan("all").filter((item) => !doc(item)),
    );
  });

  it("builds the web consumer only after the web row's report", () => {
    // The consumer's Vite build invalidates the sources `deno coverage`
    // reads, so run between the web steps it empties the web report.
    const plan = suitePlan("all");
    const web = plan.findIndex((item) =>
      item.kind === "coverage" && item.row.name === "web"
    );
    const consumer = plan.findIndex((item) =>
      item.kind === "test" && item.step.args.includes("test:consumer")
    );
    expect(web).toBeGreaterThanOrEqual(0);
    expect(consumer).toBeGreaterThan(web);
  });

  it("runs each step once and isolates ordinary steps from coverage", async () => {
    const root = Deno.realPathSync(await Deno.makeTempDir());
    try {
      const dir = await Deno.makeTempDir({ dir: root });
      const script = [
        'const dir = Deno.env.get("DENO_COVERAGE_DIR");',
        'Deno.writeTextFileSync("calls", (dir ?? "none") + "\\n", { append: true });',
      ].join("\n");
      const step: Step = { cwd: ".", args: ["eval", script] };
      expect(await runStep(root, step, dir, true)).toEqual(0);
      expect(await runStep(root, step, undefined)).toEqual(0);
      expect(await Deno.readTextFile(`${root}/calls`)).toEqual(
        `${dir}\nnone\n`,
      );
      expect(
        await runStep(
          root,
          { cwd: ".", args: ["eval", "Deno.exit(3)"] },
          undefined,
          true,
        ),
      ).toEqual(3);
    } finally {
      await Deno.remove(root, { recursive: true });
    }
  });
});
