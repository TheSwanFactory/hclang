import { afterEach, beforeEach, describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { JSDOM, VirtualConsole } from "jsdom";
import { CASES, cliAnswer } from "./artifact-parity-cases.ts";

// Execute the delivered HTML, including its minified inline bundle, rather
// than importing source components. Only the locally built, trusted artifact
// is passed to runScripts. External subresource loading stays disabled.
const artifact = new URL("../dist/hcweb.html", import.meta.url);
const html = await Deno.readTextFile(artifact);
let dom: JSDOM;
let failures: string[];

beforeEach(() => {
  failures = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => failures.push(String(error)));
  virtualConsole.on("error", (...args: unknown[]) => {
    failures.push(args.map(String).join(" "));
  });
  dom = new JSDOM(html, {
    url: artifact.href,
    runScripts: "dangerously",
    pretendToBeVisual: true,
    virtualConsole,
    beforeParse(window) {
      // jsdom is not a real browser/network monitor. Refuse explicit requests
      // at the API seam as well as running the test with Deno's deny-net flag.
      const refuse = (kind: string): never => {
        failures.push(`unexpected network API: ${kind}`);
        throw new Error(`Offline artifact attempted ${kind}`);
      };
      Object.defineProperty(window, "fetch", {
        value: () => refuse("fetch"),
        configurable: true,
      });
      Object.defineProperty(window.XMLHttpRequest.prototype, "open", {
        value: () => refuse("XMLHttpRequest"),
        configurable: true,
      });
      Object.defineProperty(window, "WebSocket", {
        value: function () {
          return refuse("WebSocket");
        },
        configurable: true,
      });
      window.addEventListener("unhandledrejection", (event) => {
        failures.push(String(event.reason));
      });
    },
  });
});

afterEach(() => {
  dom?.window.close();
  expect(failures).toEqual([]);
});

function element<T extends Element>(selector: string): T {
  const found = dom.window.document.querySelector(selector);
  if (!found) throw new Error(`Missing artifact element: ${selector}`);
  return found as T;
}

/** Bounded wait for the bundle's asynchronous rendering, not a fixed sleep. */
async function until(predicate: () => boolean): Promise<void> {
  const deadline = Date.now() + 2000;
  while (!predicate()) {
    if (failures.length) throw new Error(failures.join("\n"));
    if (Date.now() >= deadline) throw new Error("Artifact render timed out");
    await new Promise<void>((resolve) => setTimeout(resolve, 10));
  }
}

function text(selector: string): string | undefined {
  return dom.window.document.querySelector(selector)?.textContent?.trim();
}

async function submit(source: string): Promise<void> {
  const editor = element<HTMLTextAreaElement>("#hc-source");
  editor.value = source;
  editor.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  const button = element<HTMLButtonElement>("button[type=submit]");
  button.click();
  await until(() =>
    text(".history tbody tr td") === source && !button.disabled &&
    editor.value === ""
  );
}

describe("minified standalone artifact in a DOM", () => {
  it("evaluates and exposes the labeled controls and live output", async () => {
    expect(text("#hcweb-root h1")).toBe("HC Playground");
    expect(text('label[for="hc-source"]')).toBe("HC source");
    expect(text("button[type=submit]")).toBe("Submit");
    await submit("2 + 2");
    expect(text("[data-testid=latest-output]")).toBe("4");
    expect(text(".history tbody tr td:nth-child(2)")).toBe("4");
    expect(element("[data-testid=latest-output]").getAttribute("aria-live"))
      .toBe("polite");
  });

  it("shows a diagnostic and recovers", async () => {
    await submit("@");
    expect(text("[role=alert]")).toContain("$!.");
    await submit("3 * 3");
    expect(text("[role=alert]")).toBeUndefined();
    expect(text("[data-testid=latest-output]")).toBe("9");
  });

  it("imports bundled Figures offline and resets the interpreter", async () => {
    await submit("Figures <- './hc/figures.hc'");
    expect(text("[role=alert]")).toBeUndefined();
    await submit("([] &|& []) = []");
    expect(text("[data-testid=latest-output]")).toBe("<>");
    expect(text("button.reset")).toBe("Reset interpreter");
    element<HTMLButtonElement>("button.reset").click();
    await until(() => text(".history tbody tr td") === "No evaluations yet.");
    expect(text("[data-testid=latest-output]")).toBe("Output will appear here");
  });

  for (const [name, source] of CASES) {
    it(`answers as the CLI does: ${name}`, async () => {
      await submit(source);
      // Match the browser parity suite: compare the actual history output,
      // without trimming meaningful whitespace.
      expect(element(".history tbody tr td:nth-child(2)").textContent ?? "")
        .toBe(await cliAnswer(source));
    });
  }
});
