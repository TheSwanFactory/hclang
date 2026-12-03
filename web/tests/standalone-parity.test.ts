import { afterAll, beforeAll, describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { dirname, fromFileUrl, join, toFileUrl } from "@std/path";
import { chromium } from "playwright";
import type { Browser, Page } from "playwright";
import { CASES, cliAnswer } from "./artifact-parity-cases.ts";
// The playground ships a minified bundle, which renames classes. A check that
// recognizes a class by its name then never matches there, so the playground
// answers differently from the CLI (#513). Each case runs through the built
// artifact in a browser and through the CLI, and the answers must agree.
const webDir = dirname(dirname(fromFileUrl(import.meta.url)));
const artifactUrl = toFileUrl(join(webDir, "dist/hcweb.html")).href;
let browser: Browser;
let page: Page;
beforeAll(async () => {
  browser = await chromium.launch();
  const context = await browser.newContext({ offline: true });
  page = await context.newPage();
  await page.goto(artifactUrl);
  await page.getByRole("heading", { name: "HC Playground" }).waitFor();
});
afterAll(async () => {
  await browser?.close();
});
/** What the playground answers for `source` in a fresh interpreter. */
async function playgroundAnswer(source: string): Promise<string> {
  await page.getByRole("button", { name: "Reset interpreter" }).click();
  await page.getByText("No evaluations yet.").waitFor();
  await page.getByLabel("HC source").fill(source);
  await page.getByRole("button", { name: "Submit" }).click();
  const row = page.locator(".history tbody tr").first();
  await page.waitForFunction(
    (input) =>
      document.querySelector(".history tbody tr td")?.textContent === input,
    source,
  );
  return await row.locator("td").nth(1).textContent() ?? "";
}
describe("standalone artifact answers as the CLI does", () => {
  for (const [name, source] of CASES) {
    it(`${name}: ${source}`, async () => {
      expect(await playgroundAnswer(source)).toBe(await cliAnswer(source));
    });
  }
});
