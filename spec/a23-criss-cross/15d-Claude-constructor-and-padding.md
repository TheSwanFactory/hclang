# 15d. Constructor and Padding

**Author:** Claude, recording Ernie's answers.\
**Date:** 2026-12-01.\
**Status:** Executive answers closing questions 2 and 7 of
[15c](15c-Claude-answers-to-15b.md). Everything else in 15, 15a and 15c stands.\
**Answers:** [15c](15c-Claude-answers-to-15b.md).

## 1. A Denum builds its answers with its own constructor

The Denum class answers mixed operands itself, through the existing `Denum`
constructor, with no change to operator dispatch. A declared operator needs no
way back to the global one:

- **`D + x`** with `x` not a Denum is Flop: apply `x` to a fresh
  `Denum [C, loads]`, which deposits it as Apply does.
- **`D * x`** with `x` not a Denum is Foliation of the plain list of loads,
  `(D & {_}) * x`. An empty Denum answers zero occurrences there, as it does
  today, because a plain `[]` would be a unit leaf.
- **`D - x`** with `x` not a Denum passes through the runtime's own refusal by
  computing the global operation on the plain list of loads, as `/` already
  passes through `[] / ways`.

Two problems that 15b found go to a separate pull request, not this one:

- A recursion that never ends, such as `.f {f _}; f 1`, crashes the host with
  "Maximum call stack size exceeded" instead of answering an HC error. A
  declared operator that calls itself is one such recursion. It should answer an
  interpreter error, as `$!.effect-delivery-limit` already does for runaway
  effect delivery.
- HC code can raise only `$!!` user errors, by design (a13): `$!` means the
  interpreter made the error, so a handler can trust what it matches. A bundled
  class passes a runtime refusal through by causing it, and raises its own
  refusals as `$!!`. The width cap of 15c §1 is `$!!.denum-width`.

## 2. Padding advances the Count

Completing a Denum to a power of two deposits a zero load in each new slot, and
each deposit advances the Count by one. Unary negation and conjugation therefore
add the number of slots that completion adds:

    -D(9,[3,1,5])          = D(10,[5,0,3,1])
    D(9,[3,1,5]).conjugate = D(10,[3,0,5,1])
    -D(9,[3])              = D(10,[0,3])
    -D(9,[3,1])            = D(9,[1,3])

This revises 15 §5, which kept the Count, and the two §7.1 witnesses above.
Conjugating twice adds the padding once, since the second conjugation completes
nothing: `D(9,[3,1,5]).conjugate.conjugate = D(10,[3,1,5,0])`.

Binary arithmetic is unchanged. Its fresh Count of 2N or N² already counts every
padded slot, and alignment never writes its operands.
