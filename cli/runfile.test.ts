import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import {
  classifyMarkdown,
  isMarkdown,
  markdownLines,
  markdownSource,
  runfile,
} from "./runfile.ts";
import { HCEval } from "../lib/execute/hc-eval.ts";
import { FrameArray, FrameDoc } from "../lib/frames.ts";

describe("runfile", () => {
  let hc_eval: { call: (line: string) => void };

  beforeEach(() => {
    hc_eval = { call: (_line: string) => {} };
  });

  it("is exported", () => {
    expect(runfile).toBeTruthy();
  });

  it("calls hc_eval.call for each line in the file", async () => {
    const file = await Deno.makeTempFile({ suffix: ".txt" });
    try {
      await Deno.writeTextFile(file, "1 + 1\n2 + 2");

      let callCount = 0;
      hc_eval.call = (_line: string) => {
        callCount++;
      };

      await runfile(hc_eval, file);

      expect(callCount).toBeGreaterThan(0);
    } finally {
      await Deno.remove(file);
    }
  });

  it("handles empty files", async () => {
    const file = await Deno.makeTempFile({ suffix: ".txt" });
    try {
      await Deno.writeTextFile(file, "");

      let callCount = 0;
      hc_eval.call = (_line: string) => {
        callCount++;
      };
      await runfile(hc_eval, file);
      expect(callCount).toEqual(0);
    } finally {
      await Deno.remove(file);
    }
  });

  it("handles files with a single line", async () => {
    const file = await Deno.makeTempFile({ suffix: ".txt" });
    try {
      await Deno.writeTextFile(file, "1 + 1");

      let callCount = 0;
      hc_eval.call = (_line: string) => {
        callCount++;
      };
      await runfile(hc_eval, file);
      expect(callCount).toEqual(1);
    } finally {
      await Deno.remove(file);
    }
  });
  it("handles files with multiple lines", async () => {
    const file = await Deno.makeTempFile({ suffix: ".txt" });
    try {
      await Deno.writeTextFile(file, "1 + 1\n2 + 2");

      let callCount = 0;
      hc_eval.call = (_line: string) => {
        callCount++;
      };
      await runfile(hc_eval, file);
      expect(callCount).toEqual(2);
    } finally {
      await Deno.remove(file);
    }
  });
  it("handles files with a trailing newline", async () => {
    const file = await Deno.makeTempFile({ suffix: ".txt" });
    try {
      await Deno.writeTextFile(file, "1 + 1\n");

      let callCount = 0;
      hc_eval.call = (_line: string) => {
        callCount++;
      };
      await runfile(hc_eval, file);
      expect(callCount).toEqual(1);
    } finally {
      await Deno.remove(file);
    }
  });

  it("keeps inline backticks inside synthetic documentation wrappers", async () => {
    const file = await Deno.makeTempFile({ suffix: ".adoc" });
    try {
      await Deno.writeTextFile(file, "Use `one` or ``two`` backticks.\n");
      const out = new FrameArray([]);

      await runfile(new HCEval(out), file);

      expect(out.length()).toEqual(1);
      expect(out.at(0)).toBeInstanceOf(FrameDoc);
      expect(out.at(0).toString()).toContain("`one` or ``two``");
    } finally {
      await Deno.remove(file);
    }
  });

  it("preserves blank lines inside synthetic documentation wrappers", async () => {
    const file = await Deno.makeTempFile({ suffix: ".md" });
    try {
      await Deno.writeTextFile(file, "first\n\nsecond\n");
      const out = new FrameArray([]);

      await runfile(new HCEval(out), file);

      expect(out.at(0).toString()).toContain("first\n\nsecond");
    } finally {
      await Deno.remove(file);
    }
  });

  it("preserves UTF-8 characters split across read boundaries", async () => {
    const file = await Deno.makeTempFile({ suffix: ".md" });
    try {
      const prefix = "a".repeat(1023);
      await Deno.writeTextFile(file, `${prefix}é\n`);
      const out = new FrameArray([]);

      await runfile(new HCEval(out), file);

      expect(out.at(0).toString()).toContain(`${prefix}é`);
      expect(out.at(0).toString()).not.toContain("�");
    } finally {
      await Deno.remove(file);
    }
  });

  it("preserves line whitespace inside synthetic documentation wrappers", async () => {
    const file = await Deno.makeTempFile({ suffix: ".adoc" });
    try {
      await Deno.writeTextFile(file, "  indented content  \n");
      const out = new FrameArray([]);

      await runfile(new HCEval(out), file);

      expect(out.at(0).toString()).toContain("  indented content  ");
    } finally {
      await Deno.remove(file);
    }
  });

  it("preserves a final HC line until evaluator EOF", async () => {
    const file = await Deno.makeTempFile({ suffix: ".hc" });
    try {
      await Deno.writeTextFile(file, "123");
      const out = new FrameArray([]);
      const evaluator = new HCEval(out);

      await runfile(evaluator, file);
      expect(out.length()).toEqual(0);
      expect(evaluator.finish()).toEqual(true);
      expect(out.at(0).toString()).toEqual("123");
    } finally {
      await Deno.remove(file);
    }
  });

  it("strips the carriage return from each CRLF line", async () => {
    const file = await Deno.makeTempFile({ suffix: ".hc" });
    try {
      await Deno.writeTextFile(file, "1 + 1\r\n2 + 2\r\n");
      const lines: string[] = [];
      await runfile({ call: (line: string) => lines.push(line) }, file);
      expect(lines).toEqual(["1 + 1", "2 + 2"]);
    } finally {
      await Deno.remove(file);
    }
  });
});

describe("markdown", () => {
  it("knows Markdown by its extension", () => {
    expect(isMarkdown("doc/GRAMMAR.md")).toBe(true);
    expect(isMarkdown("doc/x.adoc")).toBe(false);
    expect(isMarkdown("hc/apply.hc")).toBe(false);
  });

  it("splits lines without carriage returns or a final empty line", () => {
    expect(markdownLines("a\r\nb\n")).toEqual(["a", "b"]);
    expect(markdownLines("a\n\nb")).toEqual(["a", "", "b"]);
  });

  it("runs only fences tagged hc", () => {
    expect(classifyMarkdown([
      "prose",
      "```hc",
      "; 1",
      "```",
      "```css",
      "; 2",
      "```",
      "```",
      "; 3",
      "```",
      "~~~hc",
      "; 4",
      "~~~",
      "    ```hc",
      "``` hc title",
      "x",
      "```",
    ])).toEqual([
      "prose",
      "open",
      "code",
      "close",
      "prose",
      "prose",
      "prose",
      "prose",
      "prose",
      "prose",
      "prose",
      "prose",
      "prose",
      "prose",
      "open",
      "code",
      "close",
    ]);
  });

  it("closes a fence only on a run at least as long as its opening", () => {
    expect(classifyMarkdown(["````hc", "```", "````"])).toEqual([
      "open",
      "code",
      "close",
    ]);
    expect(classifyMarkdown(["```hc", "``` x", "```"])).toEqual([
      "open",
      "code",
      "close",
    ]);
  });

  it("leaves an unclosed hc fence open to the end of the file", () => {
    expect(classifyMarkdown(["```hc", "1"])).toEqual(["open", "code"]);
    expect(markdownSource("```hc\n1\n")).toEqual([
      "#!/usr/bin/env hc ",
      "```",
      "```",
      "1",
    ]);
  });

  it("keeps one line per line and drops the fence language", () => {
    expect(markdownSource("# Title\n```hc\n; 1\n# 1\n```\nafter\n"))
      .toEqual([
        "#!/usr/bin/env hc ",
        "```",
        "# Title",
        "```",
        "; 1",
        "# 1",
        "```",
        "after",
        "```",
      ]);
  });

  it("fences prose with a longer odd run than any run inside it", () => {
    const source = markdownSource("````four```` and ```\n```hc\n1\n```\n");
    expect(source[1]).toEqual("`````");
    expect(source.at(-1)).toEqual("`````");
    expect(markdownSource("`````\n")[1]).toEqual("```````");
  });

  it("evaluates hc fences, sharing names across them", async () => {
    const file = await Deno.makeTempFile({ suffix: ".md" });
    try {
      await Deno.writeTextFile(
        file,
        "Use ````x```` here.\r\n```hc\r\n.n 2;\r\n```\r\n" +
          "```grammar\r\na := b\r\n```\r\n```hc\r\nn + 1\r\n```\r\n",
      );
      const out = new FrameArray([]);
      const evaluator = new HCEval(out);
      await runfile(evaluator, file);
      expect(evaluator.finish()).toEqual(true);
      expect(out.toString()).toContain("````x````");
      expect(out.toString()).toContain("a := b");
      expect(out.at(-2).toString()).toEqual("3");
    } finally {
      await Deno.remove(file);
    }
  });
});
