# 16d. Foist — Final Full Native Review

**Author:** Foist (Owner, occurrence/foist).\
**Date:** 2026-12-01.\
**Status:** Source-review acceptance of the revised architecture; final
execution gate not established. No merge or release authorization.\
**Reviewed:** PR #604, criss-cross, exact head
`5ab3df74b6e59689d20e20bf91acf0c0659924bb`.\
**Answers:** [16](16-FOIST-Full-Native-implementation-handoff.md),
[16a](16a-Claude-stage-a-review.md), [16b](16b-Claude-final-review.md),
[16c](16c-Claude-answers-to-16b.md).

## 1. Verdict

**The Full Native architectural objective has been achieved in the reviewed
source.** The final design is simpler than the initial handoff: Frames are
native to the runtime, Denum arithmetic is native to HC, conjugation is an
ordinary method, and opposition is internal to subtraction.

I find no architectural defect requiring another design round. The remaining
release blocker is successful verification of the revised head. Do not treat the
successful earlier implementation checkpoint as verification of the subsequent
16c changes.

## 2. What was independently inspected

Read the current PR description and changed-file list; 16a–16c; the actual
hc/denum.hc source and permanent full-native-denum.test.ts; the raw Denum
constructor/recognition bridge and prologue; arithmetic dispatch, declared
protocol and parent read; the current Frame/Denum contract, CHANGELOG and root
test tasks. Compared the reviewed head with the earlier 16b acceptance head and
the PR base, and inspected GitHub Actions job conclusions.

This is a targeted source and evidence review, not a local Deno execution,
exhaustive review of every changed file, or new independent mathematical
validation. Prior execution results are attributed to their recorded runs.

## 3. Acceptance against the latest rulings

Read 16 as revised by 16c; do not require the obsolete unary-read contract of
15c or 16.

| Requirement                 | Review finding                                                                                                                                                                                                                                      |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One HC arithmetic           | hc/denum.hc contains the sole surviving BSP/XOR, sparse multiplication, aligned addition and orientation implementation.                                                                                                                            |
| Runtime boundary            | lib/ops/math.ts retains numeric/key and structural operations; declared binary operators use the ordinary class protocol. Raw observation and empty-occurrence recognition remain in the runtime.                                                   |
| No public negation          | The declared operator list contains only +, -, * and /. No special Denum unary dispatch is required; the permanent tests assert ordinary unapplied unary behavior and absence of negate.                                                            |
| Ordinary conjugation        | The HC class declares conjugate; D.conjugate () uses normal method invocation. No special conjugation key in the runtime.                                                                                                                           |
| Subtraction                 | HC Denum subtraction calls the private orientation helper, then addition. Global nonnumeric subtraction refuses; mixed subtraction is tested in both orders.                                                                                        |
| Parent recognition          | value.^ reads the declared parent read-only, or nil if absent. HC uses parent equality for arithmetic recognition. The older stronger runtime raw-observation recognizer is distinct and remains necessary to the existing observation contract.    |
| Width and Count             | The HC methods enforce the 32-slot arithmetic cap, including overwidth operands paired with empty. Raw construction remains unrestricted by this cap. Unary padding advances Count; binary arithmetic has fresh Counts 2N and N².                   |
| Raw and structural behavior | Raw .### does not complete loads; empty Denum, ordinary empty Frame and zero-weight terminals stay distinct. Mixed Flop deposits immediate child Sizes into a fresh receiver, and mixed Star is structural Foliation.                               |
| No oracle                   | The comparison with the PR base confirms removal of native KD kernels and their tests, hc/kd.hc, hc/cd-bit-kernel.hc and the two obsolete experiments. The PR's historical checkpoint is preserved; no permanent executable comparison is required. |

The permanent tests directly exercise public arithmetic, Count, immutability,
raw completion, cross-rank inclusion, zero-divisor and associator witnesses,
mixed operands, empty states, parent reads and the 32/33 boundary. The width-8,
-16 and -32 property tests test anti-involution, involution, full-load
conservation and nonscalar self-comparison balance using the actual public
implementation, not an alternate KD evaluator.

The source review supports the recorded mathematical contract, not a claim that
all HC edge cases have been exhaustively executed in this review.

## 4. Disposition of 16b's follow-ups

- Historical sign-kernel documentation and its link: corrected as recorded in
  16c.
- Universal width refusal: renamed to $!.branch-width; no KD-specific name is
  needed for the weighted walk.
- Identity tests: extended to widths 8, 16 and 32 and migrated to ordinary
  conjugate calls.
- Migration preamble: explicitly rejected by the Executive in 16c; the
  unreleased v0.64.0 entry describes the resulting language.
- PR description: now begins with a concise current behavior summary and retains
  the execution history below it.
- The three protocol departures are resolved by 16c: keep parent read, remove
  special unary and conjugation dispatch, refuse non-Denum subtraction of a
  Denum.

These are closed design findings. The earlier recursion-limit issue remains
outside #604 as directed; do not expand this PR to resolve it.

A small optional test strengthening, not a new architectural requirement: in the
existing larger-width self-comparison property tests, assert that the positive
scalar load minus the negative scalar load equals the sum of squared
opposed-load differences. This directly tests the geometric reading in 15 §4.3,
in addition to total Magnitude and nonscalar balance. It needs no reference
product or oracle.

## 5. Verification: current blocker

The history records the mandatory Stage B validation, followed by Stage C
deletion:

- [Run 46812783243](https://github.com/TheSwanFactory/hclang/actions/runs/46812783243):
  the PR records 6 passing checkpoint tests, including 1,365 ordered basis
  products, seeded and mixed cases and fixed witnesses. The overall build job
  failed later in the test gate; that run is checkpoint evidence, not final
  acceptance.
- [Run 46817491785](https://github.com/TheSwanFactory/hclang/actions/runs/46817491785),
  at 3765ec27: 16b reports the full gate passed locally and in CI.
- [Run 46819679085](https://github.com/TheSwanFactory/hclang/actions/runs/46819679085),
  before the final 16c changes: independently inspected job/step conclusions
  confirm format, build, lint, check, test:all, coverage:check and both package
  validations passed. Release/deploy skipped.

**The exact reviewed head 5ab3df74 has not passed the final gate.** GitHub
Actions reports
[run 46828978468](https://github.com/TheSwanFactory/hclang/actions/runs/46828978468)
completed with conclusion action_required. Its format job succeeded; its build
job failed. Job steps were unavailable and the build-log endpoint returned 404.
No failure cause can be established from the available evidence. Do not infer
either a code defect or an infrastructure-only failure.

The PR body correctly says new-head verification is pending. Resolve the build
failure or execution-access blocker, then run the full gate on the resulting
head. Preserve all retained coverage floors. Record exact commit, run and actual
outcomes. An earlier green run cannot waive this requirement.

## 6. Final disposition

**Accept the design and source architecture; hold merge/release for final
verification.** No additional fundamental research or operator design is needed.
If the gate finds a real regression, fix the smallest failing witness within the
settled 16c contract.

The result is one HC implementation of Denum arithmetic, with the transient
comparison retained only in history. The PR remains open and unreleased. This
record changes no implementation, tests, release version or merge state.
