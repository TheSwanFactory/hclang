import { expect } from "@std/expect";
import { generateHcsv, generateSvg } from "../doc/cnout/export.ts";

Deno.test("Cnout HCSV agrees byte for byte with the independent reference", async () => {
  const expected = await Deno.readTextFile(
    new URL("../doc/cnout/reference.hcsv", import.meta.url),
  );
  expect(await generateHcsv()).toEqual(expected);
});

/** Independent projection oracle: reference fixture, not an SVG producer. */
function expectedPoints(
  rows: number[][],
  column: number,
  top: number,
  unit: number,
): string {
  return rows.map((row, i) =>
    `${70 + 65 * i},${40 + Math.floor((top - row[column]) / unit)} `
  ).join("");
}

Deno.test("HC MAML SVG plots both observations from the exact reference rows", async () => {
  const reference = await Deno.readTextFile(
    new URL("../doc/cnout/reference.hcsv", import.meta.url),
  );
  const rows = reference.trim().split("\n").slice(1).map((line) =>
    line.split(",").map((value, column) =>
      column < 2 ? Number(value) : Math.round(Number(value) * 100000000)
    )
  );
  for (const kind of ["pi", "natural"] as const) {
    const svg = await generateSvg(kind);
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(
      true,
    );
    expect(svg.endsWith("</svg>")).toBe(true);
    expect(svg).toContain('viewBox="0 0 660 390"');
    expect(svg).toContain('role="img"');
    const actual = [...svg.matchAll(/<polyline points="([^"]+)"/g)].map((
      match,
    ) => match[1]);
    const expected = kind === "pi"
      ? [expectedPoints(rows, 2, 400000000, 400000)]
      : [
        expectedPoints(rows, 3, 2500000000, 10000000),
        expectedPoints(rows, 4, 2500000000, 10000000),
      ];
    expect(actual).toEqual(expected);
    for (const row of rows) expect(svg).toContain(`>${row[0]}</text>`);
    expect(svg).toContain(
      kind === "pi" ? "pi = 3.14159265" : "exp(pi)+1 = 24.14069263",
    );
    expect(svg).not.toContain("<script");
  }
});
