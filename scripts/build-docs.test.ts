import { expect } from "@std/expect";
import { fromFileUrl, join } from "@std/path";
import {
  buildDocs,
  docTitle,
  htmlPage,
  pageName,
  publishLinks,
  readDocs,
  renderDocs,
} from "./build-docs.ts";

const REPO = "https://github.com/TheSwanFactory/hclang";
const DOC_DIR = fromFileUrl(new URL("../doc/", import.meta.url));

Deno.test("a page is titled by its first level-one heading", () => {
  expect(docTitle({ name: "a.md", markdown: "intro\n# The `HC` guide\n" }))
    .toEqual("The HC guide");
  expect(docTitle({ name: "a.md", markdown: "## only a section\n" }))
    .toEqual("a.md");
  expect(pageName("GRAMMAR.md")).toEqual("GRAMMAR.html");
});

Deno.test("links to marktests stay on the site, others go to GitHub", () => {
  const names = ["GRAMMAR.md", "LANGUAGE.md"];
  const link = (target: string) =>
    publishLinks(`[x](${target})`, names, "abc123");
  expect(link("GRAMMAR.md")).toEqual("[x](GRAMMAR.html)");
  expect(link("GRAMMAR.md#aliases")).toEqual("[x](GRAMMAR.html#aliases)");
  expect(link("extra/FRAME-DENUM.md")).toEqual(
    `[x](${REPO}/blob/abc123/doc/extra/FRAME-DENUM.md)`,
  );
  expect(link("../hc/figures.hc#L1")).toEqual(
    `[x](${REPO}/blob/abc123/hc/figures.hc#L1)`,
  );
  expect(link("../doc/LANGUAGE.md")).toEqual("[x](LANGUAGE.html)");
  expect(link("#all-true")).toEqual("[x](#all-true)");
  expect(link("https://example.com/a.md")).toEqual(
    "[x](https://example.com/a.md)",
  );
  expect(link("mailto:a@b.c")).toEqual("[x](mailto:a@b.c)");
  expect(link("/absolute")).toEqual("[x](/absolute)");
});

Deno.test("a page escapes its title and links its source when it has one", () => {
  const page = htmlPage("a < b & c", "<p>body</p>", `${REPO}/blob/x/doc/a.md`);
  expect(page).toContain("<title>a &lt; b &amp; c · HC</title>");
  expect(page).toContain(`<a href="${REPO}/blob/x/doc/a.md">Source</a>`);
  expect(page).toContain("<p>body</p>");
  expect(htmlPage("t", "")).not.toContain("Source");
});

Deno.test("renders a page per marktest and an index sorted by file name", () => {
  const files = renderDocs([
    { name: "z.md", markdown: "# Zed\n\nSee [a](a.md).\n" },
    { name: "a.md", markdown: "# Ay\n\n```hc\n; 1\n# 1\n```\n" },
  ], "master");
  expect([...files.keys()].sort()).toEqual([
    "a.html",
    "index.html",
    "style.css",
    "z.html",
  ]);
  expect(files.get("z.html")).toContain('href="a.html"');
  expect(files.get("a.html")).toContain("; 1");
  const index = files.get("index.html") ?? "";
  expect(index.indexOf("a.html")).toBeLessThan(index.indexOf("z.html"));
  expect(index).toContain(">Ay</a>");
});

Deno.test("builds into a fresh folder, replacing what was there", async () => {
  const docs = await Deno.makeTempDir();
  const out = join(await Deno.makeTempDir(), "docs");
  try {
    await Deno.writeTextFile(join(docs, "a.md"), "# A\n");
    await Deno.writeTextFile(join(docs, "notes.txt"), "not a doc");
    await Deno.mkdir(join(docs, "extra"));
    await Deno.writeTextFile(join(docs, "extra", "b.md"), "# B\n");
    expect(await buildDocs(docs, out, "master")).toEqual([
      "a.html",
      "index.html",
      "style.css",
    ]);
    await Deno.writeTextFile(join(out, "stale.html"), "old");
    await buildDocs(docs, out, "master");
    await expect(Deno.stat(join(out, "stale.html"))).rejects.toThrow();
  } finally {
    await Deno.remove(docs, { recursive: true });
    await Deno.remove(join(out, ".."), { recursive: true });
  }
});

Deno.test("every link between the published pages lands on a page and heading", async () => {
  const files = renderDocs(await readDocs(DOC_DIR), "master");
  const ids = new Map<string, Set<string>>();
  for (const [name, html] of files) {
    ids.set(
      name,
      new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1])),
    );
  }
  const broken: string[] = [];
  for (const [name, html] of files) {
    for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
      if (/^https?:|^mailto:/.test(href)) continue;
      if (["./", "../", "style.css"].includes(href)) continue;
      const [page, anchor] = href.split("#", 2);
      const target = page === "" ? name : page;
      const headings = ids.get(target);
      if (!headings || (anchor !== undefined && !headings.has(anchor))) {
        broken.push(`${name}: ${href}`);
      }
    }
  }
  expect(broken).toEqual([]);
  expect(files.has("LANGUAGE.html")).toBe(true);
});
