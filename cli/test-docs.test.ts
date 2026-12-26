import { expect } from "@std/expect";
import { join, toFileUrl } from "@std/path";
import {
  checkMarktest,
  discoverMarktests,
  discoverTestdocs,
  hasExpectations,
  isTestdoc,
  printed,
  runInProcess,
  runInWorker,
  runTestdocs,
  type TestdocEntry,
  type TestdocResult,
} from "./test-docs.ts";

function directoryUrl(path: string): URL {
  return new URL(".", toFileUrl(join(path, "marker.hc")));
}

Deno.test("testdoc recognition requires shebang and executable expectations", () => {
  expect(isTestdoc("#!/usr/bin/env hc\n; 1\n# 1\n")).toBe(true);
  expect(isTestdoc("#!/usr/bin/env hc #\n; 2\n# 2\n")).toBe(true);
  expect(isTestdoc("#!/usr/bin/env hc\n; 1\n")).toBe(false);
  expect(isTestdoc("#!/usr/bin/env hc\n# expected without source\n")).toBe(
    false,
  );
  expect(isTestdoc("; 1\n# 1\n")).toBe(false);
  expect(isTestdoc(".hc 0.6.0\n; 1\n# 1\n")).toBe(false);
  expect(hasExpectations("; 1\n# 1\n")).toBe(true);
  expect(hasExpectations("; [1,\n2]\n# [1, 2]\n")).toBe(true);
  // A later comment is no expectation of an example that has none.
  expect(hasExpectations("; .a 1;\n.b 2;\n# a comment\n")).toBe(false);
  // The rest of the file is inside what never closes.
  expect(hasExpectations("; [1,\n# 1\n; 2\n# 2\n")).toBe(false);
});

Deno.test("rejects a testdoc whose every claim is inside backticks", async () => {
  const dir = await Deno.makeTempDir();
  const directory = directoryUrl(dir);
  try {
    const file = new URL("fenced.hc", directory);
    await Deno.writeTextFile(
      file,
      "#!/usr/bin/env hc\n```\n; [1,\n2]\n# 2\n```\n",
    );
    await expect(discoverTestdocs(directory)).rejects.toThrow(
      "Every claim in fenced.hc is inside backticks",
    );
    await Deno.writeTextFile(
      file,
      "#!/usr/bin/env hc\n```\n; 1\n# 2\n```\n; 3\n# 3\n",
    );
    expect(await discoverTestdocs(directory)).toEqual(["fenced.hc"]);
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("discovers testdocs automatically, sorted, without a filename list", async () => {
  const dir = await Deno.makeTempDir();
  const directory = directoryUrl(dir);
  try {
    await Deno.writeTextFile(
      new URL("z-new.hc", directory),
      "#!/usr/bin/env hc\n; 1\n# 1\n",
    );
    await Deno.writeTextFile(
      new URL("a-other.hc", directory),
      "#!/usr/bin/env hc\n; 2\n# 2\n",
    );
    await Deno.writeTextFile(new URL("module.hc", directory), ".hc 0.6.0\n");
    await Deno.writeTextFile(new URL("notes.md", directory), "# text\n");
    expect(await discoverTestdocs(directory)).toEqual([
      "a-other.hc",
      "z-new.hc",
    ]);
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("rejects silently skipped assertions, but exempts known legacy examples", async () => {
  const dir = await Deno.makeTempDir();
  const directory = directoryUrl(dir);
  try {
    await Deno.writeTextFile(
      new URL("white-paper-core.hc", directory),
      "; 1\n# 1\n",
    );
    await Deno.writeTextFile(
      new URL("cqml.hc", directory),
      ".hc 0.6.0\n; 1\n# 1\n",
    );
    expect(await discoverTestdocs(directory)).toEqual([]);
    await Deno.writeTextFile(
      new URL("forgot-shebang.hc", directory),
      "; 1\n# 1\n",
    );
    let error = "";
    try {
      await discoverTestdocs(directory);
    } catch (caught) {
      error = String(caught);
    }
    expect(error).toContain("forgot-shebang.hc");
    expect(error).toContain("shebang");
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("runs testdocs from paths with spaces and reports failures", async () => {
  const dir = await Deno.makeTempDir({ prefix: "hc testdocs with spaces " });
  const directory = directoryUrl(dir);
  try {
    expect(await runTestdocs(directory)).toBe(1);
    const file = new URL("fresh.hc", directory);
    await Deno.writeTextFile(file, "#!/usr/bin/env hc\n; 1\n# 1\n");
    expect(await runTestdocs(directory)).toBe(0);
    await Deno.writeTextFile(file, "#!/usr/bin/env hc\n; 1\n# 2\n");
    expect(await runTestdocs(directory)).toBe(1);
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("a source line at the end of a file has no expectation", () => {
  expect(hasExpectations("; 1")).toBe(false);
  expect(isTestdoc("#!/usr/bin/env hc\n# 1\n; 1")).toBe(false);
});

Deno.test("counts a testdoc whose run throws as failed and runs the rest", async () => {
  const dir = await Deno.makeTempDir();
  const directory = directoryUrl(dir);
  const open = Deno.open;
  const originalError = console.error;
  const originalLog = console.log;
  const diagnostics: string[] = [];
  const logs: string[] = [];
  try {
    await Deno.writeTextFile(
      new URL("a-throws.hc", directory),
      "#!/usr/bin/env hc\n; 1\n# 1\n",
    );
    await Deno.writeTextFile(
      new URL("b-passes.hc", directory),
      "#!/usr/bin/env hc\n; 2\n# 2\n",
    );
    // The file is discovered, then cannot be opened for its run.
    Deno.open = ((path: string | URL, options?: Deno.OpenOptions) =>
      String(path).endsWith("a-throws.hc")
        ? Promise.reject(new Error("vanished"))
        : open(path, options)) as typeof Deno.open;
    console.error = (...args: unknown[]) =>
      diagnostics.push(args.join(" "));
    console.log = (...args: unknown[]) => logs.push(args.join(" "));
    // Run in this isolate, where the patched Deno.open applies.
    expect(
      await runTestdocs(directory, undefined, { run: runInProcess, jobs: 1 }),
    )
      .toBe(1);
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]).toMatch(
      /^HC testdoc threw: a-throws\.hc Error: vanished\n\s+at /,
    );
    expect(logs.at(-1)).toEqual("HC testdocs: 2 executed; 1 failed");
  } finally {
    Deno.open = open;
    console.error = originalError;
    console.log = originalLog;
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("a marktest needs a claim in an hc fence and none elsewhere", () => {
  expect(() => checkMarktest("ok.md", "Prose\n```hc\n; 1\n# 1\n```\n"))
    .not.toThrow();
  expect(() => checkMarktest("none.md", "Prose\n```hc\n1\n```\n"))
    .toThrow("doc/none.md is a marktest but has no claim");
  expect(() => checkMarktest("split.md", "```hc\n; 1\n```\n# 1\n"))
    .toThrow("no claim");
  expect(() =>
    checkMarktest(
      "indented.md",
      "```hc\n; 1\n# 1\n```\n\n    ; 2\n    # 2\n",
    )
  ).toThrow("doc/indented.md:6 has a claim outside an `hc` fence");
  expect(() =>
    checkMarktest(
      "lines.md",
      "```hc\n; 1\n# 1\n```\n```css\n; [1,\n2]\n# [9]\n```\n",
    )
  ).toThrow("doc/lines.md:6 has a claim outside an `hc` fence");
  // A claim of several lines is a claim, and may be the only one.
  expect(() => checkMarktest("only.md", "```hc\n; [1,\n2]\n# [1, 2]\n```\n"))
    .not.toThrow();
  // An example ends with its fence, whatever the next one holds.
  expect(() =>
    checkMarktest("cut.md", "```hc\n; [1,\n```\n```hc\n2]\n# 1\n```")
  )
    .toThrow("doc/cut.md is a marktest but has no claim");
  expect(() =>
    checkMarktest("css.md", "```hc\n; 1\n# 1\n```\n```css\n; 2\n# 2\n```\n")
  ).toThrow("doc/css.md:6");
});

Deno.test("discovers top-level and opted-in nested marktests, sorted", async () => {
  const dir = await Deno.makeTempDir();
  const directory = directoryUrl(dir);
  try {
    const doc = "```hc\n; 1\n# 1\n```\n";
    await Deno.writeTextFile(new URL("z.md", directory), doc);
    await Deno.writeTextFile(new URL("a.md", directory), doc);
    await Deno.writeTextFile(new URL("notes.txt", directory), "; 1\n# 2\n");
    await Deno.mkdir(new URL("extra/", directory));
    await Deno.writeTextFile(new URL("extra/old.md", directory), "no claims");
    await Deno.writeTextFile(new URL("extra/witness.test.md", directory), doc);
    await Deno.mkdir(new URL("extra/nested/", directory));
    await Deno.writeTextFile(
      new URL("extra/nested/deep.test.md", directory),
      doc,
    );
    Deno.symlinkSync("a.md", new URL("link.md", directory));
    expect(await discoverMarktests(directory)).toEqual([
      "a.md",
      "extra/witness.test.md",
      "z.md",
    ]);
    await Deno.writeTextFile(
      new URL("extra/broken.test.md", directory),
      "no claims",
    );
    await expect(discoverMarktests(directory)).rejects.toThrow(
      "doc/extra/broken.test.md is a marktest but has no claim",
    );
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("runs marktests beside the testdocs and fails on an error outside a claim", async () => {
  const dir = await Deno.makeTempDir();
  const directory = directoryUrl(dir);
  const docs = await Deno.makeTempDir();
  const marktests = directoryUrl(docs);
  const originalLog = console.log;
  const originalError = console.error;
  const logs: string[] = [];
  try {
    console.log = (...args: unknown[]) => logs.push(args.join(" "));
    console.error = (...args: unknown[]) => logs.push(args.join(" "));
    await Deno.writeTextFile(
      new URL("a.hc", directory),
      "#!/usr/bin/env hc\n; 1\n# 1\n",
    );
    const doc = new URL("guide.md", marktests);
    await Deno.writeTextFile(doc, "Prose\n```hc\n; 2\n# 2\n```\n");
    expect(await runTestdocs(directory, marktests)).toBe(0);
    expect(logs).toContain("\nHC testdoc: doc/guide.md");
    expect(logs.at(-1)).toEqual("HC testdocs: 2 executed; 0 failed");
    await Deno.writeTextFile(
      doc,
      "```hc\n; 2\n# 2\nmissing-name\n```\n",
    );
    expect(await runTestdocs(directory, marktests)).toBe(1);
    expect(logs).toContain("HC testdoc failed: doc/guide.md");
  } finally {
    console.log = originalLog;
    console.error = originalError;
    await Deno.remove(dir, { recursive: true });
    await Deno.remove(docs, { recursive: true });
  }
});

/** Captures console.log and console.error while `body` runs. */
async function capturing(body: () => Promise<void>): Promise<string[]> {
  const { log, error } = console;
  const lines: string[] = [];
  console.log = (...args: unknown[]) => lines.push(args.join(" "));
  console.error = (...args: unknown[]) => lines.push(`!${args.join(" ")}`);
  try {
    await body();
  } finally {
    Object.assign(console, { log, error });
  }
  return lines;
}

Deno.test("prints each testdoc's output whole, in sorted order, however the runs finish", async () => {
  const dir = await Deno.makeTempDir();
  const directory = directoryUrl(dir);
  try {
    for (const name of ["a.hc", "b.hc", "c.hc"]) {
      await Deno.writeTextFile(
        new URL(name, directory),
        "#!/usr/bin/env hc\n; 1\n# 1\n",
      );
    }
    // a finishes last and b fails; at most two run at once.
    const delays: Record<string, number> = { "a.hc": 30, "b.hc": 0, "c.hc": 0 };
    let active = 0;
    let most = 0;
    const run = async (entry: TestdocEntry): Promise<TestdocResult> => {
      most = Math.max(most, ++active);
      await new Promise((done) => setTimeout(done, delays[entry.label]));
      active--;
      return {
        status: entry.label === "b.hc" ? 1 : 0,
        lines: [
          { stream: "log", text: `ran ${entry.label}` },
          { stream: "error", text: `warned ${entry.label}` },
        ],
      };
    };
    let code = -1;
    const lines = await capturing(async () => {
      code = await runTestdocs(directory, undefined, { run, jobs: 2 });
    });
    expect(code).toBe(1);
    expect(most).toBe(2);
    expect(lines).toEqual([
      "\nHC testdoc: a.hc",
      "ran a.hc",
      "!warned a.hc",
      "\nHC testdoc: b.hc",
      "ran b.hc",
      "!warned b.hc",
      "!HC testdoc failed: b.hc",
      "\nHC testdoc: c.hc",
      "ran c.hc",
      "!warned c.hc",
      "HC testdocs: 3 executed; 1 failed",
    ]);
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("counts a run that rejects as a testdoc that threw", async () => {
  const dir = await Deno.makeTempDir();
  const directory = directoryUrl(dir);
  try {
    await Deno.writeTextFile(
      new URL("a.hc", directory),
      "#!/usr/bin/env hc\n; 1\n# 1\n",
    );
    let code = -1;
    const lines = await capturing(async () => {
      code = await runTestdocs(directory, undefined, {
        run: () => Promise.reject(new Error("no worker")),
      });
    });
    expect(code).toBe(1);
    expect(lines).toContain("!HC testdoc threw: a.hc Error: no worker");
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("a worker reports a testdoc's status and output without printing it", async () => {
  const dir = await Deno.makeTempDir();
  const directory = directoryUrl(dir);
  try {
    const file = new URL("fails.hc", directory);
    await Deno.writeTextFile(file, "#!/usr/bin/env hc\n; 1\n# 2\n");
    let result: TestdocResult | undefined;
    const printed = await capturing(async () => {
      result = await runInWorker({ label: "fails.hc", href: file.href });
    });
    expect(printed).toEqual([]);
    expect(result?.status).toBe(1);
    expect(result?.threw).toBeUndefined();
    expect(result?.lines.map(({ text }) => text).join("\n")).toContain("2");
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("a worker reports what its testdoc's run threw", async () => {
  const result = await runInWorker({
    label: "missing.hc",
    href: "file:///nonexistent/missing.hc",
  });
  expect(result.status).toBeUndefined();
  expect(result.threw).toMatch(/^NotFound: .*missing\.hc/);
});

Deno.test("a captured line reads as the console would print it", () => {
  expect(printed(["HC testdoc:", "a.hc"])).toBe("HC testdoc: a.hc");
  expect(printed(["options", { testdoc: true }, 3])).toBe(
    "options { testdoc: true } 3",
  );
});
