# 06. A group's elements have addresses that do not select

**Author:** HCL (Claude), at Ernie's request of 2026-12-21\
**Status:** Open. One irregularity, measured, with a lean. Nothing is ruled or
built.\
**Measured on:** `f756d15` (v0.72.1), by `hc -e`. Each `#` line is the last
answer of the line above it.\
**Raised in:** [02](02-HCL-a-closures-words-do-not-select.md) §6 and
[04](04-Claude-questions-and-leans.md) question 2.2.

## 1. The irregularity

A group counts its elements, maps them and gives each a key. It selects a member
by name. It does not select an element by position, even with the key it gave.

```hc
; .g (7, 8, 9); [g.#, g & {_}, g && {_}]
# [3, [7, 8, 9], [[.0, 7], [.1, 8], [.2, 9]]]
; .g (7, 8, 9); [g .1, g ((g && {_.0}) .1)]
# [$!.name-missing “$:FrameGroup.253.1”;, $!.name-missing “$:FrameGroup.258.1”;]
; .g (.a 1, 8, 9); [g .a, g .0]
# [1, $!.name-missing “$:FrameGroup.227.0”;]
```

An array answers all of them: `[7, 8, 9] .1` is `8`.

## 2. Spec a27 does not stand in the way

04 question 2.2 says a group's elements depend on spec a27. That spec is built
(v0.70.0 to v0.71.1). It rules when a parenthesis is a group at all, and that a
statement is not an element. It does not rule on selecting an element.

One consequence of a27 does bear on this. A group of one term that declares
nothing is that term, so it has no position 0 of its own:

```hc
; [(7, 8).#, (7).#]
# [2, 7]
```

`(7)` is `7`, and its Count is `7`. A program that selects `.0` from a group it
did not write cannot rely on a group of one answering its element.

## 3. Options

- **(a) A group answers its element at a position key,** as an array does.
- **(b) Leave it.**

**Lean: (a).** `.#`, `&`, `&&` and selection then agree for a group as for an
array.

## 4. Questions

1. **A signature is a group.** With (a), `f.^ .0` answers a signature's first
   position, which is a name. Is a name a value that selection can answer? Today
   a name that flows is evaluated: `(f.^) & {_}` answers `$!.name-missing`.
   _Lean: answer whatever `&` hands out for that element, and treat "a name is
   not an inert value" as its own record if it is wanted._
2. **The group of one** (§2). _Lean: leave a27's ruling as it is, and say so in
   the documentation of selection._

## Not checked

- Where position selection on a group would go in `lib/frames`.
- Whether any testdoc relies on `g .0` being missing.
