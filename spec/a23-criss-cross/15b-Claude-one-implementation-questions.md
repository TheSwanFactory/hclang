# 15b. Questions Before One Implementation

**Author:** Claude, reviewing records 15 and 15a at Ernie's request.\
**Date:** 2026-12-01.\
**Status:** Review. Confirms 15's witnesses and identities, and raises what 15a
needs settled before implementation: speed, operator fallback, unary negation,
recognition and the scope of deletion. Rules nothing.\
**Answers:** [15](15-FOIST-Denum-native-arithmetic.md) and
[15a](15a-FOIST-Full-Native-one-HC-implementation.md).

## Agreement

Records 15 and 15a separate the two jobs that 14b combined. Frames keep
structure, and only a Denum carries signature arithmetic, so KD meaning is never
inferred from how a Frame nests. Record 13's concern about `*` still applies to
Frames, whose non-numeric leaves lose their payloads under weighted Foliation,
but no longer to Denums. The split also removes the width-16 grouping boundary
of records 13 and 13a. Each binary product groups its operands as they are
written, so no left fold has to stand in for parentheses.

## What was checked

These checks ran against the native kernel in `lib/frames/kd-signed-xor.ts` at
`17084d70`, before 15a deletes it.

- **Witnesses.** The product, negation and completion loads in 15 §7.1 match
  `kdMultiplyLoads`, `kdNegateLoads` and `kdCompleteLoads`: `[12]`, `[5, 7]`,
  `[3, 10, 8, 0]`, `[2, 1, 0, 1]`, `[1, 2, 1, 0]`, `[5, 0, 3, 1]` and
  `[3, 1, 5, 0]`. I checked the addition and conjugation loads, and every Count,
  by hand against 15 §§3–5.
- **Identities on raw loads.** For 300 random pairs at widths 4, 8, 16 and 32,
  conjugation is an anti-involution on full loads,
  `(A * B).conjugate = B.conjugate * A.conjugate`. Every self-comparison
  `A * A.conjugate` puts equal loads on the two orientations of each nonscalar
  direction. No pair failed either check.

Both hold exactly, without cancellation, because loads are coefficients over the
signed basis elements, and each identity holds for every product of two signed
basis elements at every rung. The scalar residual of a self-comparison can fall
on either orientation of the scalar. When a direction carries loads on both its
orientations, their cross terms land on the negative scalar slot. The signed
residual is still the squared norm, as 15 §4.3 says, but the positive scalar
slot alone is not.

## 1. HC is too slow for 15's budget

15 §7 keeps the budget of 262,144 active product terms, and 15a §3 forbids a
KD-specific fast path. The sparse product in `hc/kd.hc` was timed through
`HCLang`, with every load nonzero:

| Width | Ordered pairs | Time  |
| ----- | ------------- | ----- |
| 16    | 256           | 0.3 s |
| 64    | 4,096         | 8 s   |
| 128   | 16,384        | 40 s  |
| 256   | 65,536        | 193 s |

The cost per pair grows with width, from about 1.3 ms to 2.9 ms, because the
sign walk and `xor` recurse once per bit. Extrapolated, a product at the budget
would take over a quarter of an hour. The tests have the same problem: an
identity check over random pairs at width 32, like the one above, would take
minutes in a testdoc.

## 2. A declared operator cannot fall back to the global one

15 keeps mixed pairs structural: `D * [4, 5]` is Foliation and `D + [5]` is
Flop, which applies the Denum. 15a puts Denum `+`, `-` and `*` in HC through the
declared protocol. A declared method receives every right operand, so for a
right operand that is not a Denum it has to reproduce the global answer.

It can't. An operator resolves against its left operand's declared parents
(`FrameSymbol.called_by`), so `_^ + _` inside a declared `+` calls the same
method again. A class whose `+` is `{_^ + _}` ends with "Maximum call stack size
exceeded", a host error, not an HC refusal. Working on a plain copy of the loads
doesn't help either. Flop must deposit through the Denum's Apply. Foliation must
treat an empty Denum as zero occurrences, while a plain `[]` is a unit leaf:
`D(0,[]) * [4, 5]` answers `[.# 0;]` today, and `[] * [4, 5]` answers `[4, 5]`.

15a §2 allows a general extension of dispatch. It needs to be chosen, because it
changes every class that declares an operator.

## 3. Unary negation has no declared key

Unary `-` on a Denum is a runtime hook today. `FrameArray.called_by` and
`FrameHandle.called_by` check for the `-` operator and call `Frame.negateDenum`.
The declared `-` key is binary: its method takes the right operand. Moving
negation into HC, as 15a requires, needs a declared key for a unary operator
that can't be confused with binary `-`. A trailing underscore is not available
for it, because that marks a writing method.

## 4. HC cannot recognize a genuine Denum

15 requires KD arithmetic only when both operands are genuine Denums, recognized
by the shipped-class contract rather than by their shape. The native recognizer,
`recognizeDenum` in `fourth-hash.ts`, rebuilds the candidate and compares it,
parents included, by typed equality. That is how it refuses a forged instance.
HC has no spelling for that test. Comparing a declared parent by hand would
accept an instance edited to carry another member, which 15 §7.1 asks the tests
to refuse.

## 5. The one implementation must live in `hc/denum.hc`

The Denum class is loaded from `hc/denum.hc` by the prologue, in a namespace of
its own, and so it cannot import. The authoritative arithmetic therefore goes
into `denum.hc` itself. `hc/kd.hc` either imports it or is deleted, and
`hc/cd-bit-kernel.hc`, which states its own `cd_sign` in examples, follows. The
prologue runs on the first `.###` of every process, including a bare `evaluate`,
so whatever arithmetic moves into the class is paid for there.

## 6. Deletion reaches merged experiments

`kd-signed-xor.ts` and `cayley-dickson.ts` are imported by
`experiments/007-observer-algebras`, which has its own task in `test:all` and
its own coverage floor. `experiments/017-classical-cd` has its own oracle in
`oracle.ts` and `cd-core.hc`, and runs in `test:all` as `test:classical-cd`.
Both predate a23. 15a §4 forbids executable duplicates under an experiment
label, but it audits only the a23 callers by name.

For `experiments/a23-path-readings`, the README and `expected-output.txt` can
stay as history. The TypeScript and the two `deno.json` tasks go. Record 13's
instruction to run `deno task experiment:path-readings` then refers to a deleted
task, which is acceptable for a historical record.

## 7. Smaller points

- **A garbled spelling.** 15 §4.3 reads "composition A_B and comparison
  A_(B.conjugate)". The underscores appear to be lost `*`s: `A * B` and
  `A * (B.conjugate)`.
- **Count and phase.** Negation and conjugation keep Count while completion can
  change arity. That moves the next deposit: `D(9,[3,1,5])` deposits next at
  slot 9 mod 3 = 0, and its negation `D(9,[5,0,3,1])` at slot 9 mod 4 = 1.
- **Release notes.** v0.64.0 is bumped but unreleased, and its CHANGELOG entry
  announces `.##*`, `.##^` and the 14b allocation. Under 15, a Denum pair also
  changes meaning under `+` and `*`. Today `D(9,[3,1]) + D(7,[1,2])` is
  `Denum(11,[5, 2])` by Flop and `D(9,[3,1]) * D(7,[1,2])` is `[[3, 6], [1, 2]]`
  by Foliation. Under 15 they are `D(4,[4,3])` and `D(4,[5,7])`.

## Questions for Ernie

1. **Budget.** Should the HC product's budget fall to what HC can run? 4,096
   ordered pairs takes about 8 s. Or should the general interpreter be made
   faster first, or is the slowness acceptable?
2. **Fallback.** How does a declared operator hand a pair back to the global
   operation? One way: the method declines, and dispatch runs the global
   operation on the same pair. Another: a spelling that names the global
   operation and bypasses declared dispatch. I recommend declining, because the
   class keeps the decision about its own domain.
3. **Negation.** What is the declared key for unary `-`? One candidate is a
   zero-argument read, `.negate`, which unary `-` dispatches to, alongside
   `.conjugate`.
4. **Recognition.** May the runtime expose its existing Denum recognition to HC
   as a general read, such as whether a value is a genuine instance of the class
   it declares? Or should HC accept a weaker test, and drop the forged instance
   witness?
5. **Scope.** Are experiments 007 and 017 in scope for deletion, or does 15a
   cover only a23's own callers? If they stay, `cayley-dickson.ts` and
   `kdCoordinates` stay for them.
6. **Fixed witnesses.** May the native kernel compute the new octonion
   associator and sedenion zero-divisor witnesses once, before it is deleted,
   with only the values committed? This is not an oracle that survives, and it
   avoids deriving sedenion loads by hand.
7. **Phase.** Is it intended that negation and conjugation keep Count while the
   arity changes, which moves the next Apply's deposit?
8. **Version.** Should the v0.64.0 entry be rewritten in place, since it was
   never released?
