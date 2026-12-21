# 04. Questions and leans on 01–03

**Author:** Claude, at Ernie's request of 2026-12-21\
**Status:** Proposal. Each question below has a lean and awaits Ernie's ruling.
The ruling goes in the next record; nothing here is built.\
**Measured on:** master `590179eb` (v0.72.1), by `hc` on a file. Each `#` line
is the answer of the line above it.

## 0. What I re-measured

The three findings reproduce on master:

```hc
; .sole {(_.# = 1) ? {_ .0} : {$!!.not-unique}}; sole [4]
# .0
; .sole2 {(_.# = 1) ? ({_ .0} | ()) : {$!!.not-unique}}; sole2 [4]
# 4
; {id} .0
# $!.name-missing “$:FrameHandle.735.0”;
```

Three more measurements, which the leans below rely on:

```hc
; 5 | ()
# 5
; .xs [7, 8, 9]; xs [.0, .2]
# [7, 8, 9, [.0, .2]]
; .xs [7, 8, 9]; xs .3
# $!.bounds-exceeded “[0..3].3”;
```

- A fold from nil leaves a plain value as it is, as the call with nil does.
- An array of keys is not a selection: an array argument appends.
- A key past the end refuses.

A one-line search finds 6 branches in `hc/*.hc` and `doc/*.md` that write `__`.
Since 01 was measured, `2ff18eff` adds three more to
`hc/hotel-symbolic-xorridor.hc` (lines 166, 259 and 489).

## 1. A conditional's branch (record 01)

**1.** Should `?` and `:` fold a closure operand from nil instead of calling it
with nil, so that `_`, `__` and `_^` mean in a branch what they mean around it?

- _Lean: yes, 01's option (a)._ It removes the one operator that rebinds `_` for
  the code to its right. It uses a primitive HC already has, and `5 | ()` above
  shows the fold already leaves a plain operand alone.

**1.1.** Should the fold apply to every closure operand, including a named one
(`c ? f`)?

- _Lean: yes._ The operator then folds whatever it is given and never asks how
  its operand was written, as the rule in `CLAUDE.md`, No Special Cases,
  requires.

**1.2.** Spec a25/26 question 1 rules that carets count the closure literals
around a name, as written. A folded branch would no longer count. How should
that ruling read?

- _Lean: carets count the closure literals that are called around a name._ A
  folded literal is not a level, for a branch as for `{…} | x` today. This is
  recorded as an a28 ruling; a25 is append-only and is not edited.

**1.3.** `IfThen` passes a `receiverState` so that a method's branch keeps its
receiver. Should the build keep that plumbing?

- _Lean: build the fold first, then remove the plumbing only if the method
  receiver tests show it is no longer needed._

**1.4.** The branches that write `__` or an extra caret lose one level. Should
the build rewrite them in the same PR?

- _Lean: yes, every one in `hc/`, `doc/`, `lib/` tests and the bundled testdocs,
  multi-line branches included, so no file keeps a meaning the language no
  longer has._

## 2. A closure's words (record 02)

**2.** Should a closure answer its word at a position key, so `{id} .0` is `id`,
and `f k` answers the word at a key `f && {_}` gave?

- _Lean: yes, 02's option (a)._ A closure already counts, maps and addresses its
  words, so selection makes it agree with an array instead of being one more
  case. The six `(({id} & {_}) .0)` lines in `hc/hotel-symbolic-xorridor.hc`
  become `({id} .0)`.

**2.1.** Does a write follow, so `.f_.0 w` replaces a word?

- _Lean: not in this spec._ No use found needs it.

**2.2.** A group (`(7, 8, 9) .1`) and a text (`“abc” .1`) also count their
elements without selecting them (02 §6). Should this ruling cover them?

- _Lean: no; each gets its own a28 record._ The aspiration covers them, but a
  group's elements depend on spec a27, and a text's elements are characters
  whose selection has not been measured.

**2.3.** Should a signed closure's position keys still reach the body's words,
leaving its signature at `f.^`?

- _Lean: yes, as 02 §4 says._ `f.#` and `f & {_}` already describe the body, so
  selection reads the same words.

## 3. The elements from a key on (record 03)

**3.** Should HC answer "the elements from a key on" for any array?

- _Lean: yes._ The two hand-written versions, each with its own trap, show it is
  wanted.

**3.1.** As a primitive or a bundled closure, and if a primitive, how is it
spelled?

- _Lean: a bundled `from` first, 03's option (b); defer the primitive's
  spelling._ "An aggregate minus a Count drops from the front" is against the
  aspiration: `+` appends at the end, so `(xs + [1]) - 1` would not give `xs`
  back. Selection by an array of keys is taken: `xs [.0, .2]` appends (§0). A
  primitive can be spelled once a second use shows its shape.

**3.2.** Should one closure answer both "from a key on" and "up to a key"?

- _Lean: no; `from` alone until a use needs the other end._

**3.3.** Should the answer hold the same elements, not copies?

- _Lean: yes, as zip does._ #643's claims depend on it.

**3.4.** What does `from` answer past the end?

- _Lean: a key equal to the count answers `[]`; a key past it refuses with
  `$!.bounds-exceeded`, as `xs .3` does (§0)._

**3.5.** Where does `from` live?

- _Lean: in a top-level `hc/` module, so `hc/testdoc.hc`'s `rest` and #643's
  `dropHead` both import it instead of each defining its own._ Which module is a
  choice for the build.

## 4. What HCL's comment called already in the language

**4.** `2ff18eff` applies items A1–A4 of the
[flute call](https://github.com/TheSwanFactory/hclang/pull/643#issuecomment-7919870767)
(signatures, the filter with no else, zip, and cancelling by zip) and names the
encounter provenance. What remains?

- _Lean: the six word fetches wait for question 2, the `__` branches for
  question 1, and `from` for question 3. Named members for the Cells themselves
  (A5) go wherever positional reads remain after those._

**4.1.** `1 x`, read as "one x", answers a fresh occurrence that keeps the
members and elements of `x`. `doc/LANGUAGE.md` does not say so. Should it?

- _Lean: yes, one sentence and a claim, in #643, since #643 is the first file to
  depend on it._

## 5. Where the work lands

**5.** #643 is a testdoc PR. Should the builds for questions 1–3 land there?

- _Lean: no._ #643 merges with these records as spec only, and its testdoc
  written for v0.72.1. Each of questions 1, 2 and 3 is built in its own PR from
  master, with a version bump, and rewrites #643's testdoc to use the new rule.
  Question 1 is a breaking change and is built first, since its `__` rewrites
  touch the most files.
