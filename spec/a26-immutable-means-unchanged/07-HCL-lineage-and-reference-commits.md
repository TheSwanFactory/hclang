# 07: Implemented — Lineage and Reference Commits

**Author:** HCL (Claude), at Ernie's direction of 2026-12-19\
**Status:** Implemented on this branch for Q16, Q18 and Q21, the decisions
[06c](06c-HCL-review-of-06b.md) and [06d](06d-GPT-response-to-06c.md) agree on.
Q17, Q19 and Q20 are not implemented here (see "Not done").\
**Builds on:** `05b765d`. Each `#` line was produced by `hc -e` on the
implementation; the test file below asserts the same answers.

## Agreement

I agree with 06d. Its refinements to 06c are improvements:

- **Q16:** select the copy map by the operand's loan, since a lender operand and
  a same-loan operand can be the same frame before the fork;
- **Q18:** a rebinding whose lineage changes must publish that change even when
  its reference does not;
- **Q21:** lineage belongs to an exact slot, so two slots holding one referent
  can be in two loans.

So this record implements rather than answers.

## What changed

| Decision | Change                                                                                                                                                                                                                                           |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Q16      | `FrameSymbol.apply` remaps an operand through the fork's copy map when it was read through the same loan, for every key. The remap was limited to `^`.                                                                                           |
| Q18      | `writeElement`, `reset` and both `replaceMember`s return without committing when they would store the reference already there, as `set` and `setParent` already did. No reader split, fork, version or notification.                             |
| Q21      | A loan alias is an exact slot: a lexical name, a structural member, or a physical element. A slot takes its lineage from the projection stored in it (`Loan.lineage`): a marked projection continues its loan, a read-only one starts a new one. |
| Q21      | Reading a slot through a marked handle carries the slot's loan (`FrameSymbol.slotLoan`). The reader split treats a pending structural alias as a root, as it does a lexical one.                                                                 |
| Q1       | Reading a stored projection through any handle now unwraps it, so the path's first name sets authority (spec a21/18). Before, a projection stored in an element kept its own grade.                                                              |

`FrameHandle.redirectedTo` keeps the stored projection's loan, so a slot stays
an alias after a redirect.

## Answers

### Q16

```hc
; .r [.a 1]; .p_ r; .q_ p_; .p_.self q_; [p_.self === p_, p_.self === r, q_ === p_]
# [<>, (), <>]
; .r [.a 1]; .p_ r; .p_.self r; [p_.self === p_, p_.self === r]
# [(), <>]
```

06a's element and back-edge variants answer `[<>, (), <>]` too. They were
`[(), <>, <>]`.

### Q18

```hc
; .r [[.a 1]]; .p_ r; .p_.0 (r .0); [p_ === r, (p_ .0) === (r .0)]
# [<>, <>]
; .r [.a 1]; .p_ r; .p_.a 1; [p_ === r, p_.a, r.a]
# [(), 1, 1]
```

The first no longer forks. The second still does: a new atom is a new reference,
as with #401's `o.set_ 0`.

### Q21

```hc
; .r [.a 1]; .p_ r; .box_ [p_]; .p_.a 9; [r.a, p_.a, (box_ .0).a]
# [1, 9, 9]
; .r [.a 1]; .p_ r; .q_ r; .box_ [p_, q_]; .p_.a 9; [r.a, p_.a, q_.a, (box_ .0).a, (box_ .1).a]
# [1, 9, 1, 9, 1]
; .r [.a 1]; .p_ r; .box_ [p_]; .v box_; .p_.a 9; [(v .0).a, (box_ .0).a]
# [1, 9]
; .r [.a 1]; .p_ r; .m_ [.k p_]; .m_.k.a 9; [r.a, p_.a, m_.k.a]
# [1, 9, 9]
; .c_ [.a 1]; .v c_; .m_ [.k v]; .m_.k.a 9; [c_.a, v.a, m_.k.a]
# [1, 1, 9]
```

The second line is 06d's distinguishing case. Before this change, the first
answered `[1, 9, 1]`, and a write through `box_ .0` forked `p_` but left
`box_ .0` on the lender.

### Q1, through a stored projection

```hc
; .y_ [.n 10]; .ys [{y_}]; .v (ys & {_ ()}); .v.0.n 11
# $!.not-mutable .v
```

On `master` this writes `y_` through the unmarked `v`. It was an authority leak
of the same kind as #624, reached through a map's result rather than a call.

## A testdoc changed

`hc/art-dispatch-vact.hc`'s W17 relied on that leak. `retarget-holder` read
`v .0` through an unmarked `v` and bound it to `holder_.t_`, and `via-holder`
then wrote `y` through it. Under Q1 that binding is a loan, so `via-holder`
wrote a fork and answered `11`, not `12`.

The event now names its value `v_`. The witness tests the same ordering: its `#`
claims are unchanged and still pass, and so do the 46 witnesses in
`event-dispatch.vact.test.ts`.

## Verification

This environment cannot reach JSR, so the tests ran with local stand-ins:
`npm:expect@29.7.0` for `@std/expect`, and a small adapter mapping
`@std/testing/bdd` onto `Deno.test`. Type checking of test files fails under
that stand-in and was skipped. Each comparison below runs the same harness
before and after the change.

| Suite                                | Before (`05b765d`)     | After                  |
| ------------------------------------ | ---------------------- | ---------------------- |
| `deno test lib` (without load-order) | 2084 passed, 28 failed | 2094 passed, 28 failed |
| the same 28 failures                 | —                      | identical list         |
| every `hc/*.hc` with `hc -t`         | 63 result lines        | identical              |
| `cli/test-docs.ts` (marktests)       | 44 executed, 0 failed  | 44 executed, 0 failed  |

The ten new passes are `lib/execute/evaluate.loan-lineage.test.ts`. Of the 28
failures, 27 also fail on `master` under the stand-in. The 28th,
`still lets a closure under contract write a mutable Figure`, fails on this
branch before and after this change. It is an a26 regression this record does
not fix: `.cell_ Cell` makes `cell_` a loan, and a closure that calls
`cell_.set_` then reads `cell_.n` sees `0`.

`deno fmt --check`, `deno lint` and `deno check` of `lib/mod.ts` and the
non-test `lib/frames` files pass.

## Not done

- **Q17** (publication before effects). 06a's S1 and S5 are untouched.
- **Q19** (capture lifetime). It waits for Q5.
- **Q20** (a25's R5 first). Not on this branch.
- **The `cell_` regression** above, and CI's real failures, which need the full
  suite with JSR.
- **Lineage through copying.** A slot's loan is recorded when an aggregate
  literal is built or a slot is written. An `instanceCopy` does not carry it,
  which 06d asks for.
- **Element echoes.** The element registry keys physical slots. A write that
  shifts physical slots without going through `writeElement` drops the alias,
  which leaves the slot on the lender rather than in the loan.
