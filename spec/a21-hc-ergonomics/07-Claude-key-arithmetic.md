# Ruling on Question 4: A Key Has a Position

**Author:** Claude, recording Ernie's ruling of 2026-11-29\
**Status:** Ruled and implemented in v0.62.8.\
**Answers:** [01](01-Claude-design-questions.md), question 4.

## The gap was narrower than 01 said

01 asked for a way to update an element by position. Everything for that was
already there except one step: a number could not become a key.

```hc
; .k .1; [10, 20, 30] k
# 20
; [10, 20, 30] && {((_ .0) = .1) ? {(__ .1) + 5} : {__ .1}}
# [10, 25, 30]
; .n 1; [10, 20, 30] n
# [10, 20, 30, 1]
; .k .1; k + 1
# $!.numeric-key .1
```

A stored key read its element, and a tuple map already changed one element given
a literal key. But a number applied to an array pushes, and a key could not be
computed with. So a computed position could not even be read, which is a larger
gap than the update, and `hc/denum.hc` and `hc/rotor-router.hc` each walked the
list with a cursor to get around it.

## Ruling

An element key stays an address, and gains arithmetic and ordering.

Ernie, asked whether keys were kept away from numbers for a reason:

> There wasn't a reason. The alternative is a way to promote a number to a key,
> but I can't think of good syntax for that.

`.0 + n` is that promotion, and it needs no new syntax. On ordering: "I wonder
if we should also do `<` `>` `=` while we are here."

## The rule

| Expression    | Answer                                           |
| ------------- | ------------------------------------------------ |
| key `+` Count | the key that many places on: `.0 + 2` is `.2`    |
| key `-` key   | their distance as a number: `.2 - .0` is `2`     |
| key `-` Count | the key that many places back: `.3 - 1` is `.2`  |
| key `.<` key  | ordering by position, with `.<=`, `.>` and `.>=` |
| key `=` key   | as before: the same position                     |

```hc
; .n 2; [10, 20, 30] (.0 + n)
# 30
; [10, 20, 30] && {(_ .0) - .0}
# [0, 1, 2]
; .at (.0 + 1);
; [10, 20, 30] && {.key (_ .0); .v (_ .1); (key = at) ? {v + 5} : {v}}
# [10, 25, 30]
; [.1 .< .2, .2 .< .1]
# [<>, ()]
```

The second example means the numeric positions of any aggregate come for free,
so no separate range or position stream is needed.

Decisions inside the rule:

- **The key is the left operand.** `.0 + n` is key arithmetic; `n + .0` is not.
  An address plus an offset is an address, and the address comes first.
- **A key never equals its number.** `.1 = 1` is nil, and a key against a number
  does not order: `.1 .< 2` is `$!.numeric-domain`. The tutorial's line stands,
  that a key is the symbol that addresses a member and not a spelling of it. To
  compare with a number, subtract `.0` first.
- **Distance may be negative.** `.0 - .2` is `-2`.
- **A key cannot move below the first.** `.1 - 3` is
  `$!.bounds-exceeded .1 - 3`. A key past the end is not refused when made; it
  gives the usual bounds error when read.

## How it is built

`FrameSymbol.elementPosition` is the one place that says whether a symbol is an
element key, and `FrameSymbol.elementKey` makes one. `Add`, `Subtract` and the
ordering operators in `lib/ops/math.ts` ask it before their numeric rule. Each
of these expressions was an error before, so nothing that ran changes: `+` still
adds numbers and appends frames.

One rule moved. A pending declaration stores the address that follows it, an
operator's included (#566), so `.1 .< .2` once handed `.<` to `.1` as a value
and failed with `$!.numeric-key .1`. An element key can never be declared, so it
no longer takes an address, and the comparison reaches it.

Tried first as an uncommitted experiment: the lib, CLI, testdoc and
observer-algebra suites all passed unchanged.

## In the bundled files

`add-at` in `hc/denum.hc` and the channel append in `hc/rotor-router.hc` drop
their cursors for a tuple map:

```hc
.add-at {.e (_ .0); .at (.0 + (_ .1)); .k (_ .2);
  e && {.key (_ .0); .v (_ .1); (key = at) ? {v + k} : {v}}};
```

Both files pass their testdocs, and the Denum still matches the old class on
every probe.
