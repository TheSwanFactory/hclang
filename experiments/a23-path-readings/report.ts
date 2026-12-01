/**
 * The grouping table of spec a23 record 13: does the left-fold KD reading of
 * a weighted Foliation equal the binary KD product of its operands' readings?
 *
 * Run with `deno task experiment:path-readings`.
 *
 * @module
 */
import { kdMultiplyLoads } from "../../lib/frames/kd-signed-xor.ts";
import {
  commonWidth,
  foliate,
  isFlat,
  randomList,
  readTree,
  sameLoads,
  seededRandom,
  xorProduct,
} from "./path-readings.ts";

/** One row of the table: random operand pairs whose lists reach `longest`. */
export interface GroupingRow {
  /** The longest list a random operand may hold. */
  longest: number;
  /** The deepest a random operand may nest. */
  depth: number;
  /** The common widths the pairs reached. */
  widths: number[];
  /** Pairs with at least one nested operand, and how many agreed. */
  nested: { agree: number; total: number };
  /** Pairs of flat operands, and how many agreed. */
  flat: { agree: number; total: number };
  /** Pairs whose untwisted reading differed from the XOR product. */
  untwistedFailures: number;
}

/** The seed every run uses, so the table is reproducible. */
export const SEED = 23;

/** The operand pairs drawn for each row. */
export const PAIRS_PER_ROW = 1000;

/** The rows of the table, as `[longest, depth]`. */
export const ROWS: readonly (readonly [number, number])[] = [
  [2, 3],
  [4, 3],
  [8, 3],
  [12, 2],
  [16, 1],
  [32, 1],
];

/** Compute one row of the table. */
export function groupingRow(
  random: () => number,
  longest: number,
  depth: number,
): GroupingRow {
  const widths = new Set<number>();
  const nested = { agree: 0, total: 0 };
  const flat = { agree: 0, total: 0 };
  let untwistedFailures = 0;
  for (let k = 0; k < PAIRS_PER_ROW; k++) {
    const a = randomList(random, depth, longest);
    const b = randomList(random, depth, longest);
    const width = commonWidth(a, b);
    widths.add(width);
    const product = foliate(a, b);
    const twisted = readTree(product, "twisted", width);
    const binary = kdMultiplyLoads(
      readTree(a, "twisted", width),
      readTree(b, "twisted", width),
    );
    const untwisted = xorProduct(
      readTree(a, "untwisted", width),
      readTree(b, "untwisted", width),
    );
    if (!sameLoads(readTree(product, "untwisted", width), untwisted)) {
      untwistedFailures++;
    }
    const tally = isFlat(a) && isFlat(b) ? flat : nested;
    tally.total++;
    if (sameLoads(twisted, binary)) tally.agree++;
  }
  return {
    longest,
    depth,
    widths: [...widths].sort((x, y) => x - y),
    nested,
    flat,
    untwistedFailures,
  };
}

/** Compute every row of the table from the fixed seed. */
export function groupingTable(): GroupingRow[] {
  const random = seededRandom(SEED);
  return ROWS.map(([longest, depth]) => groupingRow(random, longest, depth));
}

/** Render the table as Markdown. */
export function renderTable(rows: readonly GroupingRow[]): string {
  const lines = [
    "| Longest list | Depth | Widths reached | Agree, nested | Agree, flat | Untwisted failures |",
    "| ------------ | ----- | -------------- | ------------- | ----------- | ------------------ |",
    ...rows.map((row) =>
      `| ${row.longest} | ${row.depth} | ${row.widths.join(", ")} | ` +
      `${row.nested.agree} of ${row.nested.total} | ` +
      `${row.flat.agree} of ${row.flat.total} | ${row.untwistedFailures} |`
    ),
  ];
  return lines.join("\n") + "\n";
}

if (import.meta.main) {
  console.log(renderTable(groupingTable()));
}
