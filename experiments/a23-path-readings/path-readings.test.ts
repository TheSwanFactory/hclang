import { expect } from "@std/expect";
import {
  kdEmbedLoads,
  kdMultiplyLoads,
} from "../../lib/frames/kd-signed-xor.ts";
import {
  commonWidth,
  composeLoads,
  foliate,
  magnitude,
  readTree,
  type Routing,
  seededRandom,
  type Tree,
  xorProduct,
} from "./path-readings.ts";
import { groupingTable, renderTable } from "./report.ts";

const ROUTINGS: readonly Routing[] = ["untwisted", "twisted"];

function randomLoads(random: () => number, length: number): bigint[] {
  return Array.from(
    { length },
    () => BigInt(Math.floor(random() * 10)),
  );
}

Deno.test("weighted Foliation keeps both trees (record 12a §2.3, §8)", () => {
  const nestedA = foliate([1n, [2n, 3n]], [4n, 5n]);
  expect(nestedA).toEqual([[4n, 5n], [[8n, 10n], [12n, 15n]]]);
  expect(magnitude(nestedA)).toBe(54n);
  const nestedB = foliate([2n, 3n], [1n, [4n, 5n]]);
  expect(nestedB).toEqual([[2n, [8n, 10n]], [3n, [12n, 15n]]]);
  expect(magnitude(nestedB)).toBe(50n);
  expect(foliate(5n, 6n)).toBe(30n);
});

Deno.test("KD addresses need a grouping at width 16 (record 12a §6.2)", () => {
  const kd = (x: number, y: number) => composeLoads(x, y, 16, "twisted");
  expect(kd(kd(1, 2), 4)).toBe(7);
  expect(kd(1, kd(2, 4))).toBe(15);
});

Deno.test("a flat list reads as its own Denum, embedded halfwise", () => {
  const random = seededRandom(1);
  for (let k = 0; k < 200; k++) {
    const loads = randomLoads(random, 1 + Math.floor(random() * 16));
    for (const width of [16, 32]) {
      const embedded = kdEmbedLoads(loads, width);
      for (const routing of ROUTINGS) {
        expect(readTree(loads, routing, width)).toEqual(embedded);
      }
    }
  }
});

Deno.test("the grid of products reads as the binary products (record 11)", () => {
  const random = seededRandom(2);
  for (let k = 0; k < 500; k++) {
    const a = randomLoads(random, 1 + Math.floor(random() * 8));
    const b = randomLoads(random, 1 + Math.floor(random() * 8));
    const grid: Tree = a.map((x) => b.map((y) => x * y));
    const width = commonWidth(a, b);
    const kd = kdMultiplyLoads(a, b);
    expect(readTree(grid, "twisted", width)).toEqual(
      kd.length === 1 ? kdEmbedLoads(kd, width) : kd,
    );
    expect(readTree(grid, "untwisted", width)).toEqual(
      xorProduct(
        readTree(a, "untwisted", width),
        readTree(b, "untwisted", width),
      ),
    );
  }
});

Deno.test("a nested tree has a path reading (records 11a §3.1, 13)", () => {
  expect(readTree([1n, [2n, 3n]], "twisted")).toEqual([4n, 2n]);
  expect(readTree([1n, [2n, 3n]], "untwisted")).toEqual([4n, 2n]);
});

Deno.test("both readings conserve Magnitude", () => {
  const random = seededRandom(3);
  for (let k = 0; k < 200; k++) {
    const a = randomLoads(random, 1 + Math.floor(random() * 6));
    const tree = foliate(a, [a, [a]]);
    for (const routing of ROUTINGS) {
      const total = readTree(tree, routing).reduce((sum, x) => sum + x, 0n);
      expect(total).toBe(magnitude(tree));
    }
  }
});

Deno.test("left-fold KD agrees with the binary product below width 16", () => {
  const rows = groupingTable();
  for (const row of rows) {
    expect(row.untwistedFailures).toBe(0);
    expect(row.flat.agree).toBe(row.flat.total);
    if (Math.max(...row.widths) < 16) {
      expect(row.nested.agree).toBe(row.nested.total);
    } else if (row.nested.total > 0) {
      expect(row.nested.agree).toBeLessThan(row.nested.total);
    }
  }
});

Deno.test("the printed report equals the committed fixture", async () => {
  const fixture = await Deno.readTextFile(
    new URL("./expected-output.txt", import.meta.url),
  );
  expect(renderTable(groupingTable()) + "\n").toEqual(fixture);
});
