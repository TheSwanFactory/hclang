# 05. Final implementation plan

**Author:** Codex, at Ernie's direction

**Status:** Final plan for a26. The decisions below accept the leans in
[03](03-HCL-open-questions.md), [03a](03a-GPT-review.md),
[04a](04a-GPT-review.md), and [04b](04b-HCL-response.md), with the
implementation details in [04](04-Codex-implementation.md) and
[04c](04c-Codex-response.md). The current HC baseline was run. The proposed
behavior is acceptance criteria for the implementation.

## Decisions

| Questions    | Accepted decision                                                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1–Q3        | Elements, members and declared parents follow the authority of the path's first name. Intermediate key spelling neither grants nor withdraws authority.                                                        |
| Q4           | Release a finished invocation's holdings once they are unreachable from active execution, captures, returned values and host pins. Suspended and escaped scopes remain live.                                   |
| Q5           | Bring persistent callable and signature edges into the index after a25 settles their representation. Keep lexical lookup live. Qualify callable coverage while that integration is pending.                    |
| Q6           | Protect named structural observations. The existing #419 argument and receiver contract also applies to unnamed borrowed inputs.                                                                               |
| Q7, Q11, Q12 | Identity comparisons across a split may change. Continuing mutable aliases retain their frame. Protected readers keep their old contents and internal alias topology, including shared descendants and cycles. |
| Q8           | Fix #624 through loans and reader snapshots. Close it after both work and the refreshed issue matrix passes.                                                                                                   |
| Q9–Q10       | Measure the walk and retention before adding a fast path. Keep new concurrency semantics outside a26 and preserve the existing dispatch policies.                                                              |
| Q13          | Adopt loans. A marked binding from a read-only projection starts a loan. Marked aliases derived from that binding share its cell. Each independent crossing starts a separate loan.                            |
| Q14          | A permitted parent write through a loan forks and changes the selected parent, preserving declarations and elements. Existing refusals for unauthorized writes remain.                                         |
| Q15          | Land loans before the general reader walk. Require both at the a26 acceptance gate.                                                                                                                            |

A marked binding can continue the existing identity only when its source carries
that authority. A pending loan observes the source baseline. If an authorized
writer moves ordinary readers to a snapshot first, the pending cell follows the
same snapshot. The loan's first successful write then moves its marked aliases
to its own fork. Immutable views taken before that write keep the old answer.
With a lazy fork, shared descendants remain protected until detached. An
explicitly writable argument stays writable, and a fresh value can keep its
identity when the runtime establishes ownership.

## What ran on the baseline

Ran 39 assertions against the HC evaluator at
[`6cc58d6` (v0.67.2)](https://github.com/TheSwanFactory/hclang/tree/6cc58d6cdd7b66f0cd0679352a17f899a57ab36f).
The harness used the revision's TypeScript through Node 24.22.3 with
`--experimental-transform-types`, called `lib/execute/evaluate.ts` directly, and
supplied the bundled Denum and RotorRouter sources from that revision. Imports
used the runtime's in-memory resource store. This was a focused baseline run.
The Deno CLI and full suite were not run, and a26 is still a specification.

- All seven L rows and all four K rows matched [01](01-HCL-audit.md). An ART
  query after three completed calls still returned `p, p, p, x`.
- The two 04b authority leaks reproduced as `[9, 9]` for the call and
  `[9, 9, 9]` for the direct rebinding. Three aliases in the marked loan chain
  all read `5`. The marked-argument control wrote `9` and also reproduced the
  self-member from a25 F12.
- The reverse-order case returned `[2, 2, 2, 9]` for `[m_.a, r.a, p_.a, p_.b]`.
  Its a26 answer is `[2, 1, 1, 9]`. The borrowed-descendant case returned
  `[2, 2, 2, 7]` for `[leaf_.a, r.child.a, p_.child.a, p_.own]`. Its a26 answer
  is `[2, 1, 1, 7]`. The rejected index write reported `$!.bounds-exceeded` and
  left all alias identities intact.
- The direct refusal, marked-method copy, and fresh literal controls from #624
  held. The unmarked receiver methods using `_^` still leaked member and parent
  writes. The issue's legacy Denum constructor input `[0, 1, [0, 1]]` now
  reports `$!!.invalid-denum`. Using `KD.Denum [3, 1]`, the imported-class write
  again returned `[1, 9, 9]` for the call, class field and inherited instance
  field. The old Denum formatting and antipode symptom did not reproduce with
  this fixture. Use the class and instance field observations to check the leak
  on this revision.

The reverse-order and borrowed-descendant probes can be rerun as HC testdoc
cases. These comments are the **observed baseline**.

```hc
; .m_ [.a 1]; .r m_; .p_ r; .m_.a 2; .p_.b 9; [m_.a, r.a, p_.a, p_.b]
# [2, 2, 2, 9]
; .leaf_ [.a 1]; .r [.child leaf_]; .p_ r; .p_.own 7; .leaf_.a 2; [leaf_.a, r.child.a, p_.child.a, p_.own]
# [2, 2, 2, 7]
```

## Implementation order

1. **Land loans and prepared writes.** Carry authority through lookup, binding,
   arguments, receiver projections and nested paths. Preserve a pending loan's
   cell when a marked alias derives from it, including a nested projection's
   route. Build on #401's copy behavior. Replace immediate installation with a
   prepared write when a loan would fork. Resolve exact slots across metadata,
   elements and declared parents. Validate the operation and guard before any
   cell or slot moves. Include a25 R5 before accepting the source-level
   writable-argument control, or use a frame-level case to test authority while
   R5 is pending.
2. **Land the reverse walk and atomic publication.** Give ART binding roles and
   exact storage slots, and index pending cells and still-borrowed edges.
   Discover protected roots over a stable graph. Reuse one detached shell per
   original and remap all relevant edges, including declaration echoes, shared
   descendants and back-edges. Preflight every affected slot owner with the
   destination, then publish the slot, index, version and data changes before
   delivering the original effect. Guarded dispatch must certify redirects or
   refuse before publication. Keep registrations on continuing identities and
   fix the multi-plane replacement and shared pattern-result paths identified
   in 04.
3. **Retire holdings and integrate callables.** Keep an outgoing index for owner
   retirement. Cover return, refusal, host throw, generator close and suspended
   execution. Keep captures and host-visible state pinned as needed. Review
   steady-state retention before accepting the reader walk for long-running
   evaluations. After a25, cover stored bound receivers and persistent signature
   state, with live lexical lookup still resolving when invoked.

## Acceptance gate

- **Language results.** Run L1–L7 and K1–K4, using 04b's fork rule for L2, L3
  and L7. Exercise both write orders with a continuing writer, two independent
  loans, multiple derived marked aliases, and an unmarked view taken before a
  fork. Verify the reverse-order and borrowed-descendant answers above once the
  implementation lands.
- **Graph and commit behavior.** Test a diamond through distinct holders and a
  declared parent, a member cycle at frame level, two immutable roots sharing a
  snapshot, and identity of untouched siblings. Test exact physical element
  slots around declaration echoes and the namespace that also serves as an
  aggregate. Test rejected schema, bounds, parent and guard writes, plus an
  effect callback that observes both planes and performs a nested write. Check
  ART, identity and versions at refusal and publication.
- **#624.** Run its argument, map, nested-member, element, receiver, parent and
  import cases with their controls. In the revised Denum probe, the borrowed
  mutation may answer from the fork, while both `KD.denum-class.z` and `n.z`
  remain missing. Confirm that a writable argument still shares writes, a fresh
  literal can be written, and direct receiver writes still honor the method
  effect. Require callable and signature tests for the full guarantee once a25
  is integrated.
- **Regression and cost.** Run `deno task test` on the implementation. Compare
  no-reader writes, shared-leaf writes, and long call loops with and without
  escaped captures against the baseline. Record time, scanned edges, copied
  frames and retained invocations. Add a no-reader fast path only if
  measurements justify it and invalidation covers every edge that can change
  reachability.

Artifacts: [PR #632](https://github.com/TheSwanFactory/hclang/pull/632),
[#624](https://github.com/TheSwanFactory/hclang/issues/624),
[#419](https://github.com/TheSwanFactory/hclang/issues/419),
[a25](https://github.com/TheSwanFactory/hclang/pull/631).
