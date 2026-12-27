import { expect } from "@std/expect";
import { countClaims } from "./testdoc-markers.ts";

Deno.test("countClaims counts each source line directly followed by an expectation", () => {
  expect(countClaims("; 1\n# 1\n; 2\n# 2\n")).toEqual(2);
  expect(countClaims("; 1\r\n# 1\r\n")).toEqual(1);
  // A source with no expectation, an expectation alone and a statement's
  // trailing comment are not claims.
  expect(countClaims("; 1\n\n# 1\n# 2\n")).toEqual(0);
  expect(countClaims("; 1\n")).toEqual(0);
});

Deno.test("countClaims skips claims inside a backtick run", () => {
  expect(countClaims("```\n; 1\n# 1\n```\n; 2\n# 2\n")).toEqual(1);
  // A shorter run inside is content; only an equal run closes.
  expect(countClaims("`````\n```hc\n; 1\n# 1\n```\n`````\n; 2\n# 2\n"))
    .toEqual(1);
  // An even run is an empty value and opens nothing.
  expect(countClaims("``\n; 1\n# 1\n")).toEqual(1);
  // A claim whose expectation would start inside a run is not a claim.
  expect(countClaims("; 1 ```\n# 1\n```\n")).toEqual(0);
});

Deno.test("countClaims follows a source over the lines that start open", () => {
  const text = "; [1,\n# note\n2]\n# [1, 2]\n; 3\n# 3\n; [4,\n5]\n; 6\n";
  const open = [false, true, true, false, false, false, false, true, false];
  expect(countClaims(text, open)).toEqual(2);
  // A source line that itself starts open is one line, as without `open`.
  expect(countClaims(".x [\n; 1\n# 1\n]", [false, true, true, true]))
    .toEqual(1);
});
