/**
 * Renders the marktests, every Markdown file directly in `doc/` (spec a22), to
 * HTML pages for GitHub Pages, beside the playground.
 *
 * Each `doc/<name>.md` becomes `<out>/<name>.html`, and `<out>/index.html`
 * lists them by title, so there is no list of pages to keep. A link to another
 * marktest points at its page. Any other relative link points at the file on
 * GitHub at the commit being published.
 *
 * Usage: `deno task build:docs [outDir]`, `web/dist/docs` by default. The
 * commit is `GITHUB_SHA` when set, and `master` otherwise.
 *
 * @module
 */
import { CSS, render } from "@deno/gfm";
import { fromFileUrl, join } from "@std/path";
import * as posix from "@std/path/posix";

const REPO = "https://github.com/TheSwanFactory/hclang";
const ROOT = fromFileUrl(new URL("..", import.meta.url));

/** A marktest, read from `doc/`. */
export type Doc = { name: string; markdown: string };

/** The text of a document's first level-one heading, or its name. */
export function docTitle(doc: Doc): string {
  const heading = doc.markdown.match(/^# +(.+?)\s*$/m);
  return heading ? heading[1].replaceAll("`", "") : doc.name;
}

/** The page a marktest renders to. */
export function pageName(name: string): string {
  return name.replace(/\.md$/, ".html");
}

/**
 * Rewrites a marktest's relative link targets for its published page.
 *
 * @param markdown The document's Markdown.
 * @param names The file names of every marktest.
 * @param ref The commit or branch that links into the repository name.
 * @returns The Markdown with each relative link pointing where it resolves.
 */
export function publishLinks(
  markdown: string,
  names: readonly string[],
  ref: string,
): string {
  return markdown.replace(
    /\]\(([^)\s]+)\)/g,
    (link: string, target: string) => {
      if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(target)) return link;
      const [path, anchor] = target.split("#", 2);
      const resolved = posix.normalize(posix.join("doc", path));
      const fragment = anchor === undefined ? "" : `#${anchor}`;
      const local = resolved.startsWith("doc/") &&
        names.includes(resolved.slice("doc/".length));
      return local
        ? `](${pageName(resolved.slice("doc/".length))}${fragment})`
        : `](${REPO}/blob/${ref}/${resolved}${fragment})`;
    },
  );
}

/**
 * One HTML page.
 *
 * @param title The page title.
 * @param body Rendered HTML for the page's main content.
 * @param source The page's source on GitHub, if it has one.
 */
export function htmlPage(title: string, body: string, source?: string): string {
  const escaped = title.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
  const sourceLink = source ? ` · <a href="${source}">Source</a>` : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escaped} · HC</title>
<link rel="stylesheet" href="style.css">
</head>
<body>
<nav><a href="./">Docs</a> · <a href="../">Playground</a>${sourceLink}</nav>
<main class="markdown-body" data-color-mode="auto" data-light-theme="light" data-dark-theme="dark">
${body}
</main>
</body>
</html>
`;
}

/** The style every page links: GitHub's Markdown style and a page frame. */
export const STYLE = `${CSS}
body { margin: 0 auto; max-width: 960px; padding: 16px 32px 48px; }
nav { font-family: sans-serif; padding: 8px 0 24px; }
`;

/**
 * Renders every marktest to a page, and an index of them.
 *
 * @param docs The marktests.
 * @param ref The commit or branch that links into the repository name.
 * @returns Each output file's name and contents.
 */
export function renderDocs(
  docs: readonly Doc[],
  ref: string,
): Map<string, string> {
  const names = docs.map((doc) => doc.name);
  const files = new Map<string, string>([["style.css", STYLE]]);
  const sorted = [...docs].sort((a, b) => a.name.localeCompare(b.name));
  for (const doc of sorted) {
    const body = render(publishLinks(doc.markdown, names, ref));
    files.set(
      pageName(doc.name),
      htmlPage(docTitle(doc), body, `${REPO}/blob/${ref}/doc/${doc.name}`),
    );
  }
  const items = sorted.map((doc) =>
    `- [${docTitle(doc)}](${pageName(doc.name)})`
  ).join("\n");
  files.set(
    "index.html",
    htmlPage(
      "HC documentation",
      render(
        `# HC documentation\n\n${items}\n\n` +
          "Every example on these pages is checked by `deno task test:doc`.\n",
      ),
    ),
  );
  return files;
}

/** Reads the marktests: every `*.md` directly in `directory`. */
export async function readDocs(directory: string): Promise<Doc[]> {
  const docs: Doc[] = [];
  for await (const entry of Deno.readDir(directory)) {
    if (!entry.isFile || !entry.name.endsWith(".md")) continue;
    const markdown = await Deno.readTextFile(join(directory, entry.name));
    docs.push({ name: entry.name, markdown });
  }
  return docs;
}

/**
 * Writes the rendered pages, replacing `outDir`.
 *
 * @returns The names of the files written, sorted.
 */
export async function buildDocs(
  docDir: string,
  outDir: string,
  ref: string,
): Promise<string[]> {
  const files = renderDocs(await readDocs(docDir), ref);
  await Deno.remove(outDir, { recursive: true }).catch((error) => {
    if (!(error instanceof Deno.errors.NotFound)) throw error;
  });
  await Deno.mkdir(outDir, { recursive: true });
  for (const [name, contents] of files) {
    await Deno.writeTextFile(join(outDir, name), contents);
  }
  return [...files.keys()].sort();
}

if (import.meta.main) {
  const outDir = Deno.args[0] ?? join(ROOT, "web", "dist", "docs");
  const ref = Deno.env.get("GITHUB_SHA") ?? "master";
  const written = await buildDocs(join(ROOT, "doc"), outDir, ref);
  console.log(`Wrote ${written.length} files to ${outDir}`);
}
