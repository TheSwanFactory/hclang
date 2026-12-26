import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { allTextOnly, isTextOnly, parsePushedRefs } from "./text-only.ts";

describe("text-only changes", () => {
  it("counts spec records, AGENTS.md, CLAUDE.md files and the CHANGELOG as text", () => {
    expect(isTextOnly("spec/a27-group-of-one/05a-Claude-review-of-05.md"))
      .toBe(true);
    expect(isTextOnly("AGENTS.md")).toBe(true);
    expect(isTextOnly("CLAUDE.md")).toBe(true);
    expect(isTextOnly("lib/frames/CLAUDE.md")).toBe(true);
    expect(isTextOnly("CHANGELOG.md")).toBe(true);
  });

  it("counts executed Markdown and every other file as code", () => {
    // Marktests, and READMEs that `deno task check` type-checks.
    expect(isTextOnly("doc/GRAMMAR.md")).toBe(false);
    expect(isTextOnly("README.md")).toBe(false);
    expect(isTextOnly("hc/white-paper.hc")).toBe(false);
    expect(isTextOnly("lib/frames/frame-expr.ts")).toBe(false);
    expect(isTextOnly("deno-hooks.yml")).toBe(false);
    expect(isTextOnly("specification.md")).toBe(false);
    expect(isTextOnly("web/CHANGELOG.md")).toBe(false);
  });

  it("needs every file to be text, and at least one file", () => {
    expect(allTextOnly(["spec/a/01.md", "AGENTS.md"])).toBe(true);
    expect(allTextOnly(["spec/a/01.md", "lib/mod.ts"])).toBe(false);
    expect(allTextOnly([])).toBe(false);
  });

  it("reads the refs a pre-push hook is handed, leaving out deletions", () => {
    const zero = "0".repeat(40);
    const stdin = [
      `refs/heads/a ${"1".repeat(40)} refs/heads/a ${"2".repeat(40)}`,
      `(delete) ${zero} refs/heads/b ${"3".repeat(40)}`,
      `refs/heads/c ${"4".repeat(40)} refs/heads/c ${zero}`,
      "",
    ].join("\n");
    expect(parsePushedRefs(stdin)).toEqual([
      { localSha: "1".repeat(40), remoteSha: "2".repeat(40) },
      { localSha: "4".repeat(40), remoteSha: zero },
    ]);
    expect(parsePushedRefs("")).toEqual([]);
  });
});
