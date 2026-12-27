import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import {
  allTextOnly,
  isTextOnly,
  parsePushedRefs,
  skipReason,
} from "./text-only.ts";

const ZERO = "0".repeat(40);
const DELETION = `(delete) ${ZERO} refs/heads/gone ${"3".repeat(40)}`;
const COMMIT = `refs/heads/a ${"1".repeat(40)} refs/heads/a ${"2".repeat(40)}`;

describe("text-only changes", () => {
  it("counts spec records, AGENTS.md files and the CHANGELOG as text", () => {
    expect(isTextOnly("spec/a27-group-of-one/05a-Claude-review-of-05.md"))
      .toBe(true);
    expect(isTextOnly("AGENTS.md")).toBe(true);
    expect(isTextOnly("lib/frames/AGENTS.md")).toBe(true);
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
    const stdin = [
      COMMIT,
      DELETION,
      `refs/heads/c ${"4".repeat(40)} refs/heads/c ${ZERO}`,
      "",
    ].join("\n");
    expect(parsePushedRefs(stdin)).toEqual([
      { localSha: "1".repeat(40), remoteSha: "2".repeat(40) },
      { localSha: "4".repeat(40), remoteSha: ZERO },
    ]);
  });

  it("tells a push that only deletes from one it cannot read", () => {
    expect(parsePushedRefs(DELETION)).toEqual([]);
    expect(parsePushedRefs("")).toBeUndefined();
    expect(parsePushedRefs("\n")).toBeUndefined();
    expect(parsePushedRefs(`${DELETION}\nnot a ref`)).toBeUndefined();
  });

  it("skips the suite for a push that only deletes", () => {
    const unasked = () => {
      throw new Error("a deletion has no files to ask for");
    };
    expect(skipReason(DELETION, unasked)).toContain("deletes");
    expect(skipReason(`${DELETION}\n${DELETION}\n`, unasked))
      .toContain("deletes");
  });

  it("judges a deletion pushed with a commit by the commit", () => {
    const both = `${DELETION}\n${COMMIT}\n`;
    expect(skipReason(both, () => ["AGENTS.md"])).toContain("AGENTS.md");
    expect(skipReason(both, () => ["AGENTS.md", "lib/mod.ts"]))
      .toBeUndefined();
  });

  it("runs the suite on any doubt", () => {
    const text = () => ["AGENTS.md"];
    expect(skipReason("", text)).toBeUndefined();
    expect(skipReason(`${COMMIT}\nnot a ref`, text)).toBeUndefined();
    expect(skipReason(COMMIT, () => undefined)).toBeUndefined();
    expect(skipReason(COMMIT, () => [])).toBeUndefined();
  });
});
