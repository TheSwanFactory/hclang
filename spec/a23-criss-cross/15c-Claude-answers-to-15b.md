# 15c. Answers to 15b

**Author:** Claude, recording Ernie's answers.\
**Date:** 2026-12-01.\
**Status:** Executive answers to the questions of
[15b](15b-Claude-one-implementation-questions.md), as I understood them.
Questions 2 and 7 stay open. Everything else in 15 and 15a stands.\
**Answers:** [15b](15b-Claude-one-implementation-questions.md).

## 1. Budget: sedenions and below

Denum arithmetic has to work only up to the sedenions: 16 directions, so at most
32 slots after completion. An operand that completes to more than 32 slots is
refused. The largest product is then 32 × 32 = 1,024 ordered pairs. 15b measured
256 pairs at 0.3 s and 4,096 at 8 s, so this cap is about a few seconds in HC.
The cap replaces the budget of 262,144 product terms in 15 §7, and needs no
faster runtime path.

## 2. Fallback: open

Ernie: forgery doesn't matter, but classes need proper constructors that can
return new versions of themselves, and the recursion 15b found looks like a bug.
Being discussed.

## 3. Negation and conjugation are declared reads

A class declares unary negation as `.negate` and conjugation as `.conjugate`,
both zero-argument reads. Unary `-` on an instance whose class declares `negate`
calls it. That is a general dispatch change, so it needs a regression test with
a class that is not a Denum. The runtime hook that negates Denums today
(`Frame.negateDenum`) goes.

## 4. Recognition: forgery is out of scope

HC treats a value as a Denum when its declared parent is the Denum class.
Detecting a forged instance is not required, and the forged-instance witness of
15 §7.1 is dropped.

## 5. Old experiments are deleted

`experiments/007-observer-algebras`, `experiments/017-classical-cd` and the code
of `experiments/a23-path-readings` are deleted, with their `deno.json` tasks,
their entries in `check` and `test:all`, and their coverage floors. The README
and `expected-output.txt` of `a23-path-readings` may stay as history.

## 6. Validate the new implementation before deleting the old

This replaces 15a §5's ban on comparing the two kernels during the migration.
The order is:

1. Implement the HC arithmetic.
2. Compare it with the native kernel on the existing basis tables and seeded
   random pairs, at every width up to 32.
3. Commit the fixed witnesses, including the octonion associator and sedenion
   zero divisors, with the native kernel computing their values.
4. Delete the native kernel and the comparison.

The comparison is committed and passes on the branch before the deletion, so the
history records the validation. The merged tree keeps no oracle.

## 7. Count and phase: open

Ernie understood negation and conjugation as slot shifts, which they are for the
loads. 15b's point concerns the Count. It is explained again in the discussion,
and stays open until then.

## 8. CHANGELOG

The unreleased v0.64.0 entry is rewritten in place to describe 15, 15a and this
record. No new version is cut.
