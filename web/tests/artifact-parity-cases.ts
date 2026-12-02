import { dirname, fromFileUrl } from "@std/path";

const rootDir = dirname(dirname(dirname(fromFileUrl(import.meta.url))));

/** HC whose answer depends on recognizing a class, with what it exercises. */
export const CASES: readonly (readonly [string, string])[] = [
  ["a $! handler runs", "$!!.zero $! 7"],
  ["a handler reads its observation", "$!!.zero $! {_ .#}"],
  ["nothing counts", "<>.#"],
  ["nothing counts leaves", "<>.##"],
  ["() negates", "().!"],
  ["<> negates", "<>.!"],
  [
    "a class declares an operator",
    ".Vec [.n 3; .+ {.a (_^ .n); .b (_ .n); [.n (a + b)]}]; (Vec + [.n 4]).n",
  ],
  ["a grouped schema declares a schema", ".v (<.x>); v [.x 1]"],
  [
    "a dispatch reads each event's footprint",
    ".x_ [.n 5; .set_ {@n _;}]; .y_ [.n 10; .set_ {@n _;}]; " +
    ".incr-x {.a x_.n; x_.set_ (a + 1); x_.n}; " +
    ".incr-y {.a y_.n; y_.set_ (a + 1); y_.n}; " +
    "$$.dispatch.footprint [incr-x, incr-y]",
  ],
  // A non-BMP character is two UTF-16 units and one code point. Minification
  // must not turn that character symbol back into a name or a surrogate pair.
  ["a string iterates Unicode characters", "“é😀” & {_}"],
  // The import's value and the rendered element are one submission, so a
  // renamed native boundary or a broken escape shows up against the CLI.
  [
    "MAML renders escaped text",
    "MAML <- './hc/maml.hc'; MAML.render [.tag “p”; “Hi <b”]",
  ],
];
/** What `hc -e` prints for `source`, without its final newline. */
export async function cliAnswer(source: string): Promise<string> {
  const output = await new Deno.Command(Deno.execPath(), {
    args: [
      "run",
      "--allow-read",
      "--allow-write",
      "--allow-env",
      "--deny-run",
      "--deny-ffi",
      "cli/hc.ts",
      "-e",
      source,
    ],
    cwd: rootDir,
    stdout: "piped",
    stderr: "piped",
  }).output();
  const stderr = new TextDecoder().decode(output.stderr).trim();
  if (output.code !== 0 || stderr) {
    throw new Error(`hc -e ${source} exited ${output.code}: ${stderr}`);
  }
  return new TextDecoder().decode(output.stdout).replace(/\n$/, "");
}
