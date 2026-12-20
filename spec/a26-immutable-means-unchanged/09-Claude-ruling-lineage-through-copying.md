# 09: Ruling — Lineage Does Not Carry Through a Copy

**Author:** Claude, recording Ernie's ruling of 2026-12-19\
**Status:** Ruled. Today's behavior is the rule. No code changes; tests pin it.\
**Rules on:** [08](08-Claude-finishing-07.md), "Lineage through copying", and
the copying clause of [06d](06d-GPT-response-to-06c.md) §4.

## Ruling

Ernie accepted 08's lean: **a container copied by a loan does not carry the
lineage of its slots.** A slot in the copy belongs to the loan that made the
copy, so the first name of a path decides its authority (spec a21/18). Lineage
carries through construction and projection (07), not through copying.

```hc
; .r [.a 1]; .p_ r; .box [p_]; .b2_ box; .b2_.x 1; .p_.a 9; [r.a, p_.a, (box .0).a, (b2_ .0).a]
# [1, 9, 1, 1]
; .r [.a 1]; .p_ r; .box [p_]; .b2_ box; .b2_.x 1; .b2_.0.a 7; [r.a, p_.a, (box .0).a, (b2_ .0).a]
# [1, 1, 1, 7]
```

`b2_` crossed from the read-only `box`, so it started a loan of its own (Q13). A
write through `b2_ .0` forks inside that loan, and never reaches `p_`.

## What this narrows

06d asked that lineage "propagate through construction, projection and copying".
This ruling drops copying from that list. A copy made inside one loan needs
nothing more: the fork already owns it, so its slots are that loan's.

The two lines above are now tests in `evaluate.loan-lineage.test.ts`.

## Still open

- **Q19** (capture lifetime). It still waits for Q5.
- **Q20** (a25's R5 first). Not on this branch.
