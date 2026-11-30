# Marktests: Markdown Files That Run Their Examples

**Status:** Proposed, 2026-11-29.\
**Issue:** #600 (Refs, not Closes).\
**Builds on:** #174, which made the CLI run a `.md` file as a testdoc.

## The one sentence

Every Markdown file at the top level of `doc/` is a marktest: `test:doc` runs
it, only its `hc`-tagged fences are code, and it must hold at least one claim.

## Measured: what the wrapper does today

Measured on `master` at 13bee858 (v0.62.7), and on PR #599's head 368d051f
(v0.62.8), which rewrites parts of `GRAMMAR.md`, `LANGUAGE.md`,
`ARCHITECTURE.md` and `FRAME-DENUM.md`.

`cli/runfile.ts` handles a `.md` (or `.adoc`) file by sending a shebang and an
opening `` ``` `` before the file and a closing `` ``` `` after it. It does not
read the Markdown. It relies on the HC lexer (`lib/execute/lex-run.ts`) to treat
the file's own fences as the document's end and start: the first `` ``` `` in
the file closes the synthetic document, so whatever follows it is HC code until
the next run of three backticks reopens one. Five behaviors follow from that,
and each was probed with `deno task hc <file> -t`:

- **The fence tag is code.** In `` ```css ``, the backticks close the document
  and `css` is evaluated as a name. It answers
  `$!.name-missing “$:Frame.36.css”`. Testdoc mode does not report errors from
  non-claim lines, so nothing shows.
- **Every fence is code, whatever its language.** A `grammar` fence holding
  `expr := term` and a `ts` fence holding `const x = 1;` both ran as HC, with
  errors hidden in the same way. Claims in `css`, `hc` and untagged fences all
  ran and passed.
- **Backtick runs are found anywhere, not only at the start of a line.** The HC
  lexer counts runs, while Markdown looks for fence lines. A prose line holding
  `four` failed the whole file with
  `HCEval.finish.failed: document fence run exceeds the opening fence`.
  `LANGUAGE.md` line 777 is an indented `` ``` `` inside a four-space example,
  so the lexer ran `; ( 1 > 5 ) ? 100 : 10` as code. On master that fails the
  file with `$!.parse-mismatched-structure FrameSchema FrameGroup`. PR #599
  rewrites that section.
- **State carries across fences.** A binding made in one `hc` fence was visible
  in a claim in a later fence. Tutorials depend on this.
- **A failing claim exits 1**, and so does a parse failure. A file with no
  claims exits 0.

`deno fmt` reformats code inside a `css` fence. In a probe it rewrote
`; [1,2]   &  {_}` as a three-line block and deleted the `;` marker. It left the
same line unchanged in an `hc` fence and in an untagged fence.
`hc/apply-tutorial.md` uses `css` fences for highlighting, so it is listed in
`deno.json`'s `fmt.exclude`.

| File                      | master (v0.62.7)                      | #599 (v0.62.8)     |
| ------------------------- | ------------------------------------- | ------------------ |
| `hc/apply-tutorial.md`    | 50 claims, 50 pass                    | 59 claims, 59 pass |
| `doc/GRAMMAR.md`          | exit 1, `parse-mismatched-structure`  | 0 claims, exit 0   |
| `doc/LANGUAGE.md`         | exit 1, `parse-mismatched-structure`  | 0 claims, exit 0   |
| `doc/native-cart-zip.md`  | 2 claims, 2 pass                      | (unchanged)        |
| `doc/cart-zip-…-tests.md` | 0 claims: its 4 `hc` fences have none | (unchanged)        |
| `doc/rest-resource.md`    | 0 claims: its 3 `hc` fences have none | (unchanged)        |

`cli/test-docs.ts` (`deno task test:doc`) runs none of these. It scans `hc/` for
`*.hc` files that start with `#!/usr/bin/env hc` and hold an adjacent `; source`
/ `# expected` pair, and it throws on a `.hc` file with claims but no shebang.
It keeps no list of files. Each testdoc runs in a fresh evaluator. The
tutorial's claims are kept checked by repeating them in `hc/apply.hc`.

## Proposed

### Location is the opt-in

A marktest is any `*.md` file directly in `doc/`. Subfolders are not scanned.
Markdown cannot carry a shebang, and location needs no marker and no list.
`test:doc` discovers marktests the way it discovers `.hc` testdocs and runs each
one in its own evaluator through the same `main(…, ["--testdoc", file])` call.

A file that does not fit moves out of the top level (see "Moving what doesn't
fit"). Non-Markdown files in `doc/` (`led_blink.v`, the PDF) are not affected.

### Discovery fails loudly

A `.hc` file with claims but no shebang fails discovery rather than being
skipped. Marktests get the same two checks:

1. **A marktest with no claim in an `hc` fence fails:** "`doc/X.md` is a
   marktest but has no claim in an `hc` fence: add one, or move it out of
   `doc/`." This stops `doc/` from collecting unchecked notes again.
2. **A claim outside an `hc` fence fails:** "`doc/X.md:<line>` has a `;` / `#`
   claim outside an `hc` fence, so it would not run." This catches indented
   examples like `LANGUAGE.md`'s (57 `;` lines on master, 62 on #599), and
   claims left in a `css` or untagged fence. A claim is the existing pair: a
   line that starts with `;` followed by a line that starts with `#`.

The harness scans the Markdown itself, so both messages can give a line number.
Claim failures still report only the claim's source and answer, as they do for
`.hc` testdocs.

### Only `hc` fences run

The wrapper reads fence lines the way CommonMark does, instead of leaving
backtick runs to the HC lexer:

- A fence opens on a line with at most three leading spaces and three or more
  backticks. The first word after the backticks is its language.
- It closes on a line with at most three leading spaces, at least as many
  backticks, and nothing else.
- Only a backtick fence whose language is `hc` runs. Untagged fences, other
  languages, tilde fences, four-space indented blocks and prose are all prose to
  the harness.

The wrapper translates the file line by line, so line N of the Markdown is still
line N of what the evaluator sees (after the shebang line, as today):

- Prose and non-`hc` fences go inside HC documents. The document fence is the
  smallest odd number of backticks, at least three, that is longer than any
  backtick run in those lines. The lexer then reads every shorter run as literal
  text, so inline `` ``` ``, four-backtick fences and indented fences can't
  close the document.
- An `hc` fence's opening line becomes the closing document fence, with its
  language dropped, so `hc` is never evaluated as a name. Its closing line
  becomes the next opening document fence. The lines between pass through
  unchanged and run as HC.

This removes the first three measured behaviors and keeps state shared across
fences. It applies to every `.md` file the CLI runs, including
`deno task hc <file>.md -t` outside `doc/`. `.adoc` keeps today's plain wrapper.
No `.adoc` file is tracked, and `cli/runfile.test.ts` covers that path.

The translation is a pure function from file text to lines, which
`cli/runfile.test.ts` can test without running the evaluator. The cli package's
branch-coverage floor (97%) has under a point of margin, so the new branches
each need a test.

### Formatting follows from the tag

`deno fmt` leaves `hc` fences alone, so once the tutorial's fences are retagged
`hc` it no longer needs its `fmt.exclude` entry. `deno fmt` will then rewrap its
prose once.

### Moving what doesn't fit

These are the top-level `doc/*.md` files on master, with each one's fences and a
proposed disposition.

| File                               | Fences                                                  | Proposed                                    |
| ---------------------------------- | ------------------------------------------------------- | ------------------------------------------- |
| `GRAMMAR.md`                       | 8 `hc` (14 on #599), 4 `grammar`                        | Stays; its `hc` fences become claims (Q2)   |
| `LANGUAGE.md`                      | 1 `hc`, 57 indented `;` lines                           | Stays or is replaced (Q3)                   |
| `native-cart-zip.md`               | 1 `hc` with 2 claims                                    | Stays as is                                 |
| `cart-zip-design-pattern-tests.md` | 4 `hc`, no claims                                       | Stays; its examples get answers             |
| `rest-resource.md`                 | 3 `hc` (example.com URLs), 2 `bash`, 1 `json`, 1 `text` | Q4                                          |
| `FRAME-DENUM.md`                   | none                                                    | Q5                                          |
| `ARCHITECTURE.md`                  | 1 `text`                                                | Moves                                       |
| `BitScheme.md`                     | 45 untagged                                             | Moves; `hc/BitScheme.hc` runs in `test:doc` |
| `no_equal.md`                      | 5 `css`, 2 `c`, 1 `lisp`, 1 `yaml`                      | Moves; its `fmt.exclude` entry follows it   |
| `axiomatic.md`                     | none                                                    | Moves                                       |
| `bit-pair-sign-kernel.md`          | 1 `sh`                                                  | Moves                                       |
| `core-frame-operator-status.md`    | none                                                    | Moves                                       |
| `Goldiware.md`                     | none                                                    | Moves                                       |

`hc/apply-tutorial.md` moves into `doc/`, and its `css` fences become `hc`. It's
referenced from `CLAUDE.md`, `deno.json`, `doc/ARCHITECTURE.md`,
`doc/LANGUAGE.md`, `doc/bit-pair-sign-kernel.md`, `hc/apply.hc` and two `spec/`
records. `scripts/embed-hc.test.ts` uses its name only as a fixture.

`ARCHITECTURE.md` is linked from `CLAUDE.md`, `lib/execute/CLAUDE.md` and
`lib/frames/CLAUDE.md`, which tell agents to read it, and from 9 other files.
Every link to a moved file is updated in the same change, `spec/` records
included. Only the paths change; the records' text stays as written.

### Scope and order

The discovery checks fail `test:doc` until every remaining `doc/*.md` has claims
and no stray ones. So the harness, the moves, the tutorial retag and the claim
conversions ship together. `LANGUAGE.md` is the large piece. If it's rewritten
later, it moves out of `doc/` until then rather than being exempted.

`hc <file>.md` changes which fences run, so this is a minor bump.

PR #599 edits four of these files. Whichever lands second rebases onto the
other.

Publishing the marktests as HTML beside the playground (issue #600's item 5) is
separate work. The release job uploads only `web/dist/` to Pages today. A
follow-up issue would decide how to render them.

## Questions

1. **Destination folder.** Where do moved files go: one folder such as
   `doc/notes/`, or the existing subfolders by topic (`doc/spec/`,
   `doc/wisdom/`, …)?
2. **`GRAMMAR.md`'s `hc` fences.** They hold `# comment` lines followed by
   uncommented HC (the fence at line 557 on master has 11 of them). Does every
   one become a `;` / `#` claim, or only those that show an answer?
3. **`LANGUAGE.md`.** Is the 2017 draft rewritten against the current language
   in this change, or moved out and replaced later by a new checked guide?
4. **`rest-resource.md`.** Its examples read and write `api.example.com`. Do
   they become claims run against a simulated grants file, the way
   `test-docs.ts` gives `rest.hc` one, or does the file move?
5. **`FRAME-DENUM.md`.** It has no fences. Does it gain claims, since it
   documents a public contract, or move?
6. **Pinned totals.** `cli/testdoc-summaries.json` pins claim totals for some
   `.hc` testdocs, so deleted claims are noticed. Do marktests get pins too?
7. **`hc/apply.hc`.** Once the tutorial runs in CI, does `apply.hc` still repeat
   its claims? (Issue #600's question 5.)
8. **Errors outside claims.** Testdoc mode hides errors from non-claim lines, in
   `.hc` testdocs as well as Markdown. Should a marktest fail when such a line
   answers an error, or is that a separate issue for both kinds?
