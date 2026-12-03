import { expect } from "@std/expect";
import { runTestdocs } from "./test-docs.ts";

Deno.test("Recount submission and candidate constructions execute", async () => {
  expect(await runTestdocs(new URL("../hc/math/", import.meta.url))).toBe(0);
  expect(await runTestdocs(new URL("../hc/math-review/", import.meta.url)))
    .toBe(0);
});
