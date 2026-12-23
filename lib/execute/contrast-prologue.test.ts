import { expect } from "@std/expect";
import { HC_SOURCES } from "../bundle/hc-sources.ts";
import { answerOfLast } from "../test-helpers.test.ts";

/**
 * The comparator when the bundle lacks `hc/contrast.hc`. The file loads once
 * per process, on first use, and keeps its failure, so this file removes the
 * bundle's copy first. Each test file runs in its own isolate.
 */
(HC_SOURCES as Map<string, string>).delete("hc/contrast.hc");

Deno.test("without its file, ?: answers the load's failure", () => {
  const missing = "$!.contrast-prologue-missing hc/contrast.hc";
  expect(answerOfLast("?:").toString()).toBe(missing);
  expect(answerOfLast("0 ? {1} : {2}").toString()).not.toBe(missing);
});
