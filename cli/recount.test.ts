import { expect } from "@std/expect";
import { runTestdocs } from "./test-docs.ts";

Deno.test("Recount curriculum constructions execute", async () => {
  expect(await runTestdocs(new URL("../hc/math/", import.meta.url))).toBe(0);
});
