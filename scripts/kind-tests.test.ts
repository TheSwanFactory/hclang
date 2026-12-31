import { expect } from "@std/expect";

/**
 * The operators may decide by what kind of frame a value is only on purpose
 * (spec a28/10 §5, AGENTS.md "No Special Cases"). Each such test in `lib/ops`
 * carries a `// kind test:` comment that says why, and this test holds the
 * count per file: adding a kind test, or removing one, changes the count here
 * in the same change.
 *
 * A kind test is spelled `instanceof` a frame class, `.isClosure()`, the guard
 * `isFrameMatcher(`, or a comparison of `.valueType()` (spec a28/10c §3). A
 * new spelling joins the pattern when it is found. `instanceof Frame` alone is
 * not counted: it tells a result from a plain TypeScript array, not one kind
 * of frame from another.
 */
const EXPECTED: Record<string, number> = {
  "bits.ts": 2, // both operands are bits
  "contrast.ts": 3, // both operands are bits, or texts of one type
  "frame-curry.ts": 1,
  "iterators.ts": 9,
  "math.ts": 9,
  "membership.ts": 1,
  "type-operations.ts": 4,
};

const KIND_TEST =
  /instanceof (?:Frame[A-Za-z]+|BoundMethod)\b|\.isClosure\(\)|\bisFrameMatcher\(|\.valueType\(\) ===/g;
const REASON = "// kind test:";

/** Every non-test module of `lib/ops`, by file name. */
const opsSources = async (): Promise<Map<string, string>> => {
  const directory = new URL("../lib/ops/", import.meta.url);
  const sources = new Map<string, string>();
  for await (const entry of Deno.readDir(directory)) {
    if (!entry.isFile || !entry.name.endsWith(".ts")) continue;
    if (entry.name.endsWith(".test.ts")) continue;
    sources.set(
      entry.name,
      await Deno.readTextFile(new URL(entry.name, directory)),
    );
  }
  return sources;
};

Deno.test("lib/ops holds exactly the kind tests it declares", async () => {
  const counts: Record<string, number> = {};
  for (const [name, source] of await opsSources()) {
    const found = source.match(KIND_TEST)?.length ?? 0;
    if (found > 0) counts[name] = found;
  }
  expect(counts).toEqual(EXPECTED);
});

Deno.test("each kind test in lib/ops says why", async () => {
  const unexplained: string[] = [];
  for (const [name, source] of await opsSources()) {
    const lines = source.split("\n");
    lines.forEach((line, index) => {
      if (!new RegExp(KIND_TEST.source).test(line)) return;
      const above = lines.slice(Math.max(0, index - 3), index + 1);
      if (!above.some((nearby) => nearby.includes(REASON))) {
        unexplained.push(`${name}:${index + 1}`);
      }
    });
  }
  expect(unexplained).toEqual([]);
});
