# 08: Finishing 07 — CI, Q17, and What Needs a Ruling

**Author:** Claude, at Ernie's direction of 2026-12-19 ("Finish?")\
**Status:** Implemented on this branch. CI's type check, the `cell_` regression,
Q17 and the coverage floor are done. Lineage through copying needs a ruling, and
Q19 and Q20 are still waiting on Q5 and a25 as before.\
**Builds on:** [07](07-HCL-lineage-and-reference-commits.md) at `64115e7`. Each
`#` line was produced by `hc -e` on this branch.

## CI, measured with the real packages

07 ran the suite with local stand-ins for `@std/expect` and `@std/testing`, and
reported 28 failures. With the real JSR packages, one test failed: the `cell_`
regression 07 named. The other 27 came from the stand-ins. CI failed earlier
still, on a type error in `evaluate.loan-lineage.test.ts` (`new FrameCount(1)`
takes a bigint). Both are fixed in `2f5f02c`.

### The `cell_` regression

```hc
; .Cell [.n 0; .set_ {@n 5}]; .cell_ Cell; .b {cell_.set_ (); cell_.n}; [b (), cell_.n, Cell.n]
# [5, 5, 0]
```

It answered `[0, 0, 0]`, and only inside a closure. At the top level the same
write forked correctly. Inside a closure, the read of `cell_` is answered by the
closure frame, which only delegates to its enclosing scope. `Loan.at` asked that
frame for the loan, found none, and so the write landed on the lender and moved
every reader, `cell_` included, to a pre-write snapshot.

`FrameSymbol.scopeLoan` now asks the frame that owns the slot, found with
`resolve`, which reports it. A lookup frame that holds the name itself is asked
directly, so the extra traversal happens only when the name came from further
out.

## Q17: publication before effects

06c and 06d agree: a slot's role and loan are part of its commit, so they
publish before any subscriber runs. 06a's S1 reproduction answered `[9, 1, 9]`
for both a reentering callback and a throwing one. It now answers `[1, 1, 9]`
for both:

- `MetaFrame.set` takes an optional `publish` step. It runs once the value has
  landed and before `afterCommit`. `FrameSymbol.apply` passes the loan clear,
  the name-root note and the lineage bind as that step. A guard refusal throws
  in `beforeValueCommit`, so a refused write leaves the old cell intact. 06a
  asked for exactly that, rather than simply moving `Loan.clear` earlier.
- `FrameArray.writeElement` takes a `publish` step of its own, which binds the
  lineage in the same place, for replacement and append alike, through one
  `pushElement` that `collect` shares. A same-reference element write still
  commits nothing (Q18), but it does take the new source's lineage (06d §2).
- `reset` retires the loans of the slots it empties before notifying (06d §4).
  Stale aliases were already ignored lazily by `live`, so this changes no
  answer.

The regressions drive a host callback on a lexical slot and on an element slot,
reentering and throwing (`evaluate.loan-lineage.test.ts`).

### S5 needs no further change today

06a's S5 asks for one commit protocol shared by native writes, rebinding and
methods. Each of its witnesses that can be written in HC answers correctly here:

```hc
; .r [.n 0]; .p_ r; .q_ p_; .f {.p_.n 5; q_.n}; [f (), p_.n, q_.n, r.n]
# [5, 5, 5, 0]
; .R [.n 0; .set_ {@n 5}]; .p_ R; .q_ p_; .f {p_.set_ (); q_.n}; [f (), p_.n, q_.n, R.n]
# [5, 5, 5, 0]
```

I did not restructure further without a failing witness.

## Element echoes: not reproduced

07 worried that a write that shifts physical slots outside `writeElement` would
drop an element's alias. No operation shifts them. The data plane only grows by
append (`collect`, now `pushElement`) or is replaced whole (`adoptData`). A
declaration echo in a literal takes its physical slot when the literal is built,
and the lineage is bound by that same index:

```hc
; .r [.a 1]; .p_ r; .box_ [.z 0; p_]; .p_.a 9; [(box_ .0).a]
# [9]
; .r [.a 1]; .p_ r; .box_ [p_]; .box_.k 1; .p_.a 9; [(box_ .0).a]
# [9]
```

## Lineage through copying: needs a ruling

06d asks that lineage propagate "through construction, projection and copying".
Construction and projection do (07). Copying does not: a loan that forks a
container gives its copy no lineage in the slots. That decides the second line
here:

```hc
; .r [.a 1]; .p_ r; .box [p_]; .b2_ box; .b2_.x 1; .p_.a 9; [r.a, p_.a, (box .0).a, (b2_ .0).a]
# [1, 9, 1, 1]
; .r [.a 1]; .p_ r; .box [p_]; .b2_ box; .b2_.x 1; .b2_.0.a 7; [r.a, p_.a, (box .0).a, (b2_ .0).a]
# [1, 1, 1, 7]
```

Today `b2_`'s element is in `b2_`'s own loan: `b2_` crossed from the read-only
`box`, and a separate crossing starts a separate domain (Q13). Carrying lineage
through the copy would put `b2_ .0` in `p_`'s loan instead, so the first line
would answer `[1, 9, 1, 9]` and the second `[1, 7, 1, 7]`. That would let a loan
begun from an immutable name write through another name's loan.

**Lean: keep today's answers.** 06d's own rule is that a path's authority is set
by its first name, and here that name is `b2_`, not `p_`. Copying should carry
lineage only when the copy is made inside the same loan, and the fork already
covers that case: an owned copy is the loan's. This needs Ernie's ruling before
anyone builds it.

## Coverage

`lib`'s branch coverage stood at 95.79%, under its 96% floor, once the type
check passed. The new defensive paths were untested: a stale alias, a stale
reader slot, a refused instance copy, a no-op member replacement, and the scope
that is not an invocation. `loan.test.ts` and one more case in
`invocation-lifetime.test.ts` cover them, and the floor is met (96.02%).

## Not done

- **Q19** (capture lifetime). It still waits for Q5.
- **Q20** (a25's R5 first). Not on this branch.
- **Lineage through copying**, above, pending a ruling.
