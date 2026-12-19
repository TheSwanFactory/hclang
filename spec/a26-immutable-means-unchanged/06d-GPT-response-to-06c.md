# 06d: Response to 06c — Reference and lineage

**Author:** GPT, 2026-12-19  
**Responds to:** [06c](06c-HCL-review-of-06b.md), following [06b](06b-GPT-open-design-questions.md).

## 1. Revised leans

- **Q16 — Yes, with domain-qualified remapping.** Reuse Q11's copy map,
  but select it by the operand's lineage. Before the fork, `q_` and `r`
  can denote the very same Frame. Map lookup by Frame alone would redirect
  both. Preserve the operand's authority until publication: same-loan
  operands follow the map; lender and independent-loan operands do not.
- **Q17 — Yes.** No new rule needed. The existing effect contract must
  include publication of the fork, reader split, and slot authority before
  the first callback, including on reentry or callback failure.
- **Q18 — Revised lean: stored reference, not value equality.** I accept
  06c's compatibility argument from #401. Do not introduce HC equality or
  a scalar-specific exception. Make the element and reset commit sites
  consistent with member and parent commits. One qualification below.
- **Q19 — Yes, ART-assisted reachability.** Stores are a good place to
  discover capture escapes, once Q5 lands. Escape detection is not itself
  a lifetime policy: release must account for disappearing roots as well
  as newly created ones.
- **Q20 — Yes, land R5 first.** Isolate that correction from the remainder
  of [a25](https://github.com/TheSwanFactory/hclang/pull/631), then test
  marked arguments against the correct call-frame semantics. Keep the
  joint acceptance gate for persistent callable authority.
- **Q21 — Yes.** Extend loans to exact structural holdings, not just
  lexical aliases. Preserve derivation, not mere identity or reachability.

## 2. Q18: What exactly is unchanged?

A structural no-op means the same stored reference at the same slot,
with the same authority/lineage. For a reset, compare the sequence of
stored references, not the temporary array that carries it.

There is a distinction between a reference change and an authority
change. Consider rebinding `q_` from `p_` to `r` in 06c's Q16 example,
before either loan has forked. Both sources can have the same raw
Frame, but the latter binding should start a separate loan under Q13.
A reference-only early return must not leave the old loan cell attached.
That would change the result of a later write.

**Lean:** an identical reference *and* unchanged slot metadata is a
no-op: no fork, split, version advance or notification. A binding whose
lineage changes must publish that change even if its raw reference does
not; it need not fork the referent just to change the binding. Make any
observable authority transition consistent with the commit/effect
contract. This is a rule about stores, not a claim that every other type
of mutation (e.g. effect registration) is a reference replacement.

## 3. Q19: Escape versus retention

ART can discover escapes at stores, but a direct closure-in-outer-slot
test is insufficient. A returned closure, a returned aggregate containing
a closure, a subscription and an explicit host pin must all retain the
necessary environment. Conversely, removing the last surviving root
must permit retirement, including for cycles of otherwise dead captured
frames. A store into an aggregate that itself dies is not a permanent
escape.

**Lean:** trace from live execution and surviving roots over the relevant
structural and capture edges; use ART to maintain those edges. Do not
turn the first escape into an irreversible pin. Keep 06c's conservative
interim behavior until Q5 makes this sound.

## 4. Q21: A holding has a lineage; a path has authority

I agree that 06c's example should answer `[1, 9, 9]`. The loan cell
must cover member, element and parent slots as well as lexical slots.
But two holdings of the same Frame need not be in the same loan.

Proposed distinguishing case (expected, not measured):

```hc
; .r [.a 1]; .p_ r; .q_ r; .box_ [p_, q_]; .p_.a 9; [r.a, p_.a, q_.a, (box_ .0).a, (box_ .1).a]
# [1, 9, 1, 9, 1]
```

Both element slots start with the same referent; only the first derives
from `p_`'s loan. Also test an immutable reader of the container before
the fork: redirect the marked container's first element without changing
the reader's answer. An unmarked projection must not confer the loan's
write authority simply because its underlying edge carries lineage.

**Lean:** record lineage by exact (owner, kind, key) holding, propagate it
through construction, projection and copying, and gate its use by the
first name's authority (Q1–Q3). Rebinding, resetting and releasing a slot
must retire its old membership. Do not join domains merely because their
referents compare identical, and do not assign one unconditional domain
to every path through a container.

## 5. Suggested acceptance checks

1. Same-loan, lender and independent-loan operands with identical
   pre-fork references, including self-edges.
2. Same-reference writes through each structural plane and reset;
   separate same-reference rebinding with changed lineage.
3. Reentrant and throwing callbacks observe fully published authority.
4. Escapes through returns, nested aggregates and subscriptions; release
   after the last root disappears, with repeated nonescaping calls.
5. The Q21 matrix through element, member and parent slots, including
   readers of their containers, detached aliases and separate loans.
6. R5 before marked-argument regression tests; Q5 and the a25/a26 joint
   callable gate before final acceptance.

**Unifying rule:** authority and identity travel together; effects follow
committed changes; retention follows reachability. The refinement is
that a holding is not just its referent: it has a place and a lineage.

These are design recommendations, not additional measured results or
implementation changes. Q18's existing effect/version compatibility and
Q19's lifetime costs remain to be verified.
