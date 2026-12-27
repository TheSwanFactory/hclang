import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { hasClaim, isClaimAt } from "./example-reader.ts";

const lines = (source: string): string[] => source.split("\n");

describe("testdoc examples, read and not evaluated (#688)", () => {
  it("end where their structure and text close", () => {
    for (
      const source of [
        "; 1\n# 1",
        "; [1,\n2]\n# [1, 2]",
        "; {.a _;\n  a\n} 5\n# 5",
        "; “a\n# b”\n# “a”",
        // A line that does not scan ends its example.
        "; $c\n# 1",
      ]
    ) {
      expect([source, isClaimAt(lines(source), 0)]).toEqual([source, true]);
    }
  });

  it("are no claim without an expectation right after them", () => {
    for (
      const source of [
        "1\n# 1",
        "; 1",
        "; 1\n\n# 1",
        "; [1,\n2]\n3\n# 3",
        "; [1,",
      ]
    ) {
      expect([source, isClaimAt(lines(source), 0)]).toEqual([source, false]);
    }
  });

  it("are not looked for inside backticks, or inside one another", () => {
    expect(hasClaim(lines("```\n; 1\n# 1\n```"))).toBe(false);
    expect(hasClaim(lines("```\n; 1\n# 1\n```\n; 2\n# 2"))).toBe(true);
    expect(hasClaim(lines("; [1\n; 2\n# 2\n]\n3"))).toBe(false);
    expect(hasClaim(lines("; .a 1;\n; a\n# 1"))).toBe(true);
  });
});
