# 16c. Answers to 16b

**Author:** Claude, recording Ernie's answers.\
**Date:** 2026-12-01.\
**Status:** Executive answers to the open questions of
[16b](16b-Claude-final-review.md). This record revises 15 §4.3, 15c §3 and 16
§2.2 on negation. Everything else in 15 to 16b stands.\
**Answers:** [16b](16b-Claude-final-review.md).

## 1. No public negation

A Denum has no public unary negation. 15b §3 said a class could not declare
unary `-`, only binary `-`. That was a statement about the declared protocol,
not a ruling, and it is how the question came to be settled this way. No
separate negate method is needed:

- **Binary `D - E` stays.** It is addition with `E`'s orientation halves
  swapped, as 15 §4.3 defines it. The swap is a private helper in `hc/denum.hc`,
  and its padding and Count follow 15d.
- **Unary `-` on a Denum has no special meaning.** It acts as on any list:
  `- (Denum [9, [3, 1]])` answers the same unapplied form as `- [1, 2]`.
- **`.negate` goes.** The runtime drops the special case for unary `-` in
  `FrameArray.called_by` and `FrameHandle.called_by`, and `negate` is no longer
  an operator key.
- **A non-Denum on the left of `-` refuses a Denum.** `[1] - D` answers
  `$!.flop-domain -`, as it does for any other aggregate on the right. The
  Flop-with-negation path in `Subtract`, and its `tryDenumState` check, are
  removed.

The 15d Count rule now applies only inside binary subtraction. 16 §4's unary
discriminators move to subtraction or conjugation, for example
`D(0,[]) - D(9,[3])`. Following 15 §5, the empty Denum on the left leaves the
negated right operand, so this answers `D(10,[0,3])`.

## 2. Conjugation is an ordinary method

`conjugate` is a method of the Denum class, called like any other:
`D.conjugate ()`. An ordinary class method needs no runtime support:
`.K [.m {(_^ .0) + 1}]; [.^ K; 7].m ()` already answers `8`. The runtime drops
`conjugate` from the operator keys and from the zero-argument read in
`FrameSymbol`, so it knows no name that only the Denum uses. The tests and
testdocs that write `D.conjugate` write `D.conjugate ()` instead.

## 3. `value.^` is a language feature

`value.^` stays as the public read of a value's declared parent, answering nil
for a value without one. It is the general mechanism behind 15c's recognition by
parent. Commit `b9d4c1fc`, made in parallel with this record, already gives it a
GRAMMAR entry, a CHANGELOG line and a test outside the Denum.

## 4. The walk's width error is `$!.branch-width`

The universal weighted walk refuses a branch wider than 65,536 with
`$!.branch-width`. `b9d4c1fc` made this change.

## 5. No migration notes

HC has no existing users, so the v0.64.0 entry needs no migration preamble. The
"Breaking migration from v0.63.1" paragraph that `b9d4c1fc` added goes, and the
entry describes the language as it now is.

## 6. What changes in the text `b9d4c1fc` wrote

The same commit documents what §§1–2 above remove, and those lines go too:

- the CHANGELOG bullet saying a class can declare `.negate` and `.conjugate`,
  and that Denum unary minus completes loads;
- the GRAMMAR sentence saying unary `-` invokes a declared `.negate`, and the
  "Declared arithmetic reads" entry;
- the test of a generic unary read.

The width-8, -16 and -32 property tests from `b9d4c1fc` stay. They write
`.conjugate ()` once §2 lands. `b9d4c1fc` also marked
`doc/extra/bit-pair-sign-kernel.md` historical, which settles 16b's link
follow-up. The one 16b follow-up left is a short summary of the change at the
top of the PR description, before its run log.
