# 08. Rulings on 04–07, and the build

**Author:** Claude, at Ernie's request of 2026-12-21\
**Status:** Ruled. Ernie approved [04](04-Claude-questions-and-leans.md)'s leans
with [04a](04a-HCL-response-to-04.md)'s nuance and conditions, and the leans of
[05](05-HCL-a-nil-branch-falls-through.md),
[06](06-HCL-a-groups-elements-do-not-select.md) and
[07](07-HCL-a-texts-characters-do-not-select.md). §4 records the calls the build
made under those rulings. Built in #643.

## 1. A conditional's branch

**1. Ruled:** `?` and `:` run their right operand where it stands. A closure
folds its body from nil; any other value answers as nil applied to it does,
which is itself. The operators ask that one question, by dispatch, and nothing
else (04a §2's condition). `operand | ()` is not the rule, since `|` reduces an
aggregate.

**1.1. Ruled:** every closure operand is folded, a named one included. A named
closure folds where it was written, as `f | ()` does; a program that wants the
call writes `c ? {f ()}`.

**1.2. Ruled:** carets count the closure literals that are called around a name.
A folded literal is not a level.

**1.3. Ruled:** the `receiverState` plumbing stays until the method-receiver
tests show it is unused.

**1.4. Ruled:** the build rewrites every branch that wrote `__` or an extra
caret. Because the change is silent, the suite and the testdocs are the check.

## 2. Selection by position

**2, 6, 7. Ruled:** an index key selects what `&` hands out for that position,
from a closure, a group and a text as from an array. The rule is built once, for
every frame (07 question 2).

**2.1. Ruled:** no write through a word.

**2.3. Ruled:** a signed closure's keys reach its body's words; the signature
stays at `f.^`.

**6.1. Ruled:** selection answers whatever `&` hands out for the element.

**6.2. Ruled:** a27's group of one stands: `(7)` is `7`.

**7.1. Ruled:** a character is what `.#` and `&` count.

## 3. The bundled closures

**3, 3.1, 3.2, 3.3, 3.5. Ruled:** a bundled `from [xs, n]`, holding the same
elements, with no "up to" twin and no primitive spelling yet.

**3.4. Ruled, as 04a §5:** `from` is a filter, so a key at or past the end
answers `[]`.

**5. Ruled:** a bundled `either [c, yes, no]` for a two-way choice. `?` and `:`
are documented as "and then" and "or else", with the two-write example as the
warning (05 question 3).

**4.1. Ruled:** `doc/LANGUAGE.md` documents `1 x`.

**Where the work lands.** Ernie ruled that the build lands in #643, not in
separate PRs as 04 question 5 leaned, with the testdocs rewritten once CI
passes.

## 4. Calls the build made

**4.1. `runHere`.** `Frame.runHere` is the dispatch. The base calls the value
with nil, which is what `?` did for every value before. A closure and a bound
method fold from nil. A handle runs its target and answers itself when the
target answered itself, so a named aggregate keeps its name. A scoped term runs
its live term.

**4.2. The fold's caret level (1.2).** v0.72.1 kept 1.2 only for the folded body
itself. A closure called inside a fold counted the fold's fresh frame as a
level, and the next caret then skipped the scope the fold was written in:

```hc
.h {.pad [9]; (1 = 1) ? {[1, 2] &| {.x _; [_^ .pad]}}}; h 0
```

This read the branch's frame, and `_^^ .pad` read past `h`. A fold now keeps the
lexical target of the scope it was written in, so `_^ .pad` reads `h`'s frame.
What a fold declares still lands in its own frame, and a plain name reaches it.
`hc/rotor-router.hc`'s `_^^^^ .pad` became `_^ .pad`: its three enclosing
literals were branches.

**4.3. Selection, built once.** `Frame.lookup_here` reads an index key as the
element there, through `at`, which every frame now shares. Three constraints
shaped it:

- **A binding comes first.** The lexer binds characters, the digits included, so
  a lookup of `1` must find that binding.
- **A key past the elements misses**, as any unbound key does, so a group, a
  closure or a text answers `$!.name-missing` there. A typed number's unit
  lookup relies on an unknown segment missing.
- **An array keeps its contract.** An index reads its element before any
  binding, and past the end it refuses with `$!.bounds-exceeded`.

A number's key composition (`5 .0` is the Real `5.0`) never reaches lookup, so
it is unchanged.

**4.4. The module.** `from` and `either` live in `hc/basics.hc`. `either` runs a
branch with `<> ? branch`, the one spelling of "run where it stands", and boxes
the answer so a nil does not fall through.

**4.5. Version.** The branch fold is a breaking change, so the build bumps the
minor version.
