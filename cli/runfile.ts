const SHEBANG = "#!/usr/bin/env hc ";
const RUNDOC = SHEBANG + "\n```\n";
const ENDDOC = "```\n";

/**
 * Extensions wrapped in a synthetic document fence.
 *
 * Prose inside an HC document is GFM. `adoc` is kept on purpose for
 * third-party AsciiDoc files: the wrapper only fences the file and never
 * parses its prose, so any dialect whose examples sit between triple
 * backticks runs the same way. Markdown is read by `markdownSource` instead,
 * so only its `hc` fences run.
 */
const DOC_EXTENSIONS = ["md", "adoc"];

function extension(file: string): string {
  return file.split(".").pop() ?? "";
}

function is_doc(file: string): boolean {
  return DOC_EXTENSIONS.includes(extension(file));
}

/** Whether a file is Markdown, whose `hc` fences are its only code. */
export function isMarkdown(file: string): boolean {
  return extension(file) === "md";
}

/** What one Markdown line is to the harness. */
export type MarkdownLine = "prose" | "open" | "code" | "close";

// CommonMark: at most three spaces of indent, then three or more backticks.
// An opening fence's info string cannot hold a backtick; a closing fence holds
// nothing but its backticks.
const FENCE_OPEN = /^ {0,3}(`{3,})([^`]*)$/;
const FENCE_CLOSE = /^ {0,3}(`{3,})[ \t]*$/;

/**
 * Classifies each line of a Markdown file. A backtick fence whose language
 * (the first word of its info string) is `hc` opens with an `open` line,
 * holds `code` lines and ends with a `close` line, or at the end of the file.
 * Every other line is `prose`, including the lines of other fences, tilde
 * fences and indented blocks.
 */
export function classifyMarkdown(lines: readonly string[]): MarkdownLine[] {
  const kinds: MarkdownLine[] = [];
  let fence = 0;
  let hc = false;
  for (const line of lines) {
    if (fence === 0) {
      const open = FENCE_OPEN.exec(line);
      if (open) {
        fence = open[1].length;
        hc = open[2].trim().split(/\s+/)[0] === "hc";
      }
      kinds.push(open && hc ? "open" : "prose");
      continue;
    }
    const close = FENCE_CLOSE.exec(line);
    if (close && close[1].length >= fence) {
      kinds.push(hc ? "close" : "prose");
      fence = 0;
      hc = false;
    } else {
      kinds.push(hc ? "code" : "prose");
    }
  }
  return kinds;
}

/** Splits text into lines, each without its carriage return. */
export function markdownLines(text: string): string[] {
  const lines = text.split("\n").map((line) =>
    line.endsWith("\r") ? line.slice(0, -1) : line
  );
  if (lines.at(-1) === "") lines.pop();
  return lines;
}

/** The longest run of backticks in a line. */
function longestRun(line: string): number {
  return Math.max(0, ...(line.match(/`+/g) ?? []).map((run) => run.length));
}

/**
 * Translates Markdown into HC source, one line for each line of the file.
 *
 * Prose goes inside HC documents, and only the code of `hc` fences is left
 * outside them. The document fence is the shortest odd run of backticks, at
 * least three, longer than any run in the prose, so no backticks in the prose
 * can end a document early. An `hc` fence's opening line becomes the end of a
 * document, its language dropped, and its closing line starts the next one.
 *
 * @param text The Markdown file's characters.
 * @returns The shebang and the first document fence, then one line per line
 *   of the file, then the fence that ends the last document when one is open.
 */
export function markdownSource(text: string): string[] {
  const lines = markdownLines(text);
  const kinds = classifyMarkdown(lines);
  const longest = Math.max(
    0,
    ...lines.filter((_, i) => kinds[i] === "prose").map(longestRun),
  );
  const fence = "`".repeat(Math.max(3, longest + 1 + (longest % 2)));
  const source = [SHEBANG, fence];
  let inDocument = true;
  lines.forEach((line, i) => {
    const kind = kinds[i];
    if (kind === "open" || kind === "close") {
      source.push(fence);
      inDocument = kind === "close";
    } else {
      source.push(line);
    }
  });
  if (inDocument) source.push(fence);
  return source;
}

/**
 * Asynchronously reads and processes a file line by line, passing each line to the provided `hc_eval` object's `call` method.
 * If the file is a documentation file, it will also call `RUNDOC` at the beginning and `ENDDOC` at the end.
 *
 * @param hc_eval - An object with a `call` method that processes each line of the file.
 * @param file - The path to the file to be read and processed.
 * @returns A promise that resolves to `true` when the file has been successfully processed.
 */
async function runfile(
  hc_eval: { call: (line: string, endOfLine?: boolean) => void },
  file: string,
): Promise<boolean> {
  if (isMarkdown(file)) {
    for (const line of markdownSource(await Deno.readTextFile(file))) {
      hc_eval.call(line, true);
    }
    return true;
  }
  const is_doc_file = is_doc(file);

  if (is_doc_file) {
    hc_eval.call(RUNDOC, false);
  }

  const decoder = new TextDecoder();
  const fileReader = await Deno.open(file, { read: true });
  const buffer = new Uint8Array(1024);
  let partialLine = "";

  const processChunk = (chunk: string): void => {
    const lines = (partialLine + chunk).split("\n");
    partialLine = lines.pop() ?? "";

    for (const rawLine of lines) {
      const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
      hc_eval.call(line, true);
    }
  };

  try {
    while (true) {
      const nread = await fileReader.read(buffer);
      if (nread === null || nread === 0) break;

      const chunk = decoder.decode(buffer.subarray(0, nread), { stream: true });
      processChunk(chunk);
    }

    processChunk(decoder.decode());

    // Process any remaining partial line
    if (partialLine) {
      hc_eval.call(partialLine, is_doc_file);
    }

    if (is_doc_file) {
      hc_eval.call(ENDDOC, false);
    }
  } finally {
    fileReader.close();
  }

  return true;
}

export { runfile };
