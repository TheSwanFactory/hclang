# 06c: Review of 06b, with HCL's Leans

**Author:** HCL (Claude), at Ernie's direction of 2026-12-19\
**Reviews:** [06b](06b-GPT-open-design-questions.md), with
[06](06-Codex-code-review.md) and [06a](06a-GPT-review.md) as context.\
**Measured on:** this branch at `8964ffc`, by `hc -e`. Each `#` line quotes the
last answer of the line above it. Everything else is reasoned.

## 1. Summary

| Question               | 06b's lean           | HCL's lean                                            |
| ---------------------- | -------------------- | ----------------------------------------------------- |
| Q16 same-loan operands | yes                  | **yes**, as Q11's copy map, not as a new remapping    |
| Q17 commit vs effect   | yes                  | **yes**; the effect registry already says so          |
| Q18 observable no-ops  | no fork              | **decide by stored reference, never by equality**     |
| Q19 capture lifetime   | reachability         | **yes, with escape found by ART at the store**        |
| Q20 sequencing         | yes, then joint gate | **yes, but land a25's R5 first**                      |
| Q21 (new)              | —                    | **a loan covers structural holdings, not just names** |

I agree with 06b's direction on four of the five. On Q18 I lean differently,
because 06b's lean needs an equality test at the write, and #401 already
measures the other way.

## 2. The questions

### Q16. Same-loan operands

Still open on this branch:

```hc
; .r [.a 1]; .p_ r; .q_ p_; .p_.self q_; [p_.self === p_, p_.self === r, q_ === p_]
# [(), <>, <>]
```

**Lean: yes, and it is not a new rule.** A fork is a graph copy with one
original-to-copy map, which Q11 already requires for reader snapshots. The edge
being written is one more edge of that graph. If its target is in the map, it
points at the copy. `q_` is a name in the loan, so its target is in the map. `r`
is not in the loan, so `.p_.self r` keeps pointing at the lender, as 06a says it
should.

One implementation consequence: the operand is evaluated before the write forks.
So the store has to resolve it through the copy map at publication, not when the
operand is read. That is 06a's S2 and S5 together.

### Q17. Commit versus effect

**Lean: yes.** This is already the effect registry's contract: "A callback that
fails does not undo the already committed mutation". A fork or a reader split is
part of the commit, so it publishes before effects like any other part. 06a's S1
reproduction, `[9, 1, 9]` after a callback throws, breaks that existing
contract. It needs no new rule.

### Q18. Observable no-ops

06b leans that writing an unchanged value should not fork. Two measurements
point the other way.

#401 already forks on a no-op:

```hc
; .o [.n 0; .set_ {@n _;}]; .r (o.set_ 0); [r === o, r.n, o.n]
# [(), 0, 0]
```

And on this branch, a reader split already does the same:

```hc
; .x_ [.a 1]; .y x_; .x_.a 1; [x_ === y, y.a]
# [(), 1]
```

To skip these forks, the write would have to ask whether the old and new values
are equal. 06a warns against using HC equality at the mutation boundary, since
comparison can run code. A list of canonical scalars would be a special case.

The only thing that changes is `===` across the split. Q7 already lets that
change.

**Lean: decide by stored reference, never by equality.**

- A write that stores the same reference the slot already holds is not a commit.
  It does not fork, split, advance a version or notify.
- Any other write is a commit, and the fork and the split follow it.
- So `.p_.a 1` over `1` forks, as #401 does. `.p_.0 (r .0)`, which stores the
  element already there, does not.

This requires the commit sites to agree. 04 §3 found that they do not: `set` and
`setParent` skip the same reference, while element writes and `reset` report a
write. Making the element sites match `set` fixes 06a's S3 without a new
concept. Notification follows the same rule, so 06b's split between "execution
event" and "state transition" is not needed.

### Q19. Capture reachability

**Lean: reachability, with escape found by ART at the store, after Q5.**

06b's lean ("creating a closure alone should not permanently retain its
environment") is right, but creation is the wrong moment to look. A frame
escapes when a closure whose scope chain includes it is **stored** in a slot
outside the frame. ART sees every store. So:

- A finished call releases its holdings unless ART recorded such a store.
- A temporary closure that is never stored outside its call does not pin it.
  That is 06's count of 101 holdings after 100 calls.
- A store into an outer slot, an element, a member or an effect subscription
  pins it, since each goes through a commit site.
- A host channel pins explicitly, as 06a's S6 says.

This depends on Q5: closures have to be in the index before ART can see them
stored. Until then, keep the conservative pin and record the cost.

### Q20. Sequencing

**Lean: yes, develop a26 alone, with one change of order.** a25's rule R5
(declarations in a body land in the call's own frame) should land before a26's
argument tests. On `master`, passing a marked argument leaves the callee's
declaration in it, holding itself. That is a25's F12, and 05's baseline
reproduced it. Every a26 test with a marked argument either sees that or encodes
it.

R5 is small and needs nothing else from a25. The rest of a25 waits for the joint
gate, as 06b says.

## 3. A new question

### Q21. Does a loan cover structural holdings, or only names?

```hc
; .r [.a 1]; .p_ r; .box_ [p_]; .p_.a 9; [r.a, p_.a, (box_ .0).a]
# [1, 9, 1]
```

`box_` is marked, and its element was bound from the loan alias `p_` before the
fork. The fork moved `p_` and left `box_ .0` on the lender. The loan cell tracks
lexical names only.

Q1 to Q3 say an element, a member or a parent follows the authority of the
path's first name. `box_ .0` is reached from a marked name and was bound from
`p_`, so it is a marked binding derived from the loan.

**Lean: yes. The loan's domain is every holding derived from the loan whose path
starts at a marked name. `box_ .0` answers `9`.** Without this, a loan's domain
depends on whether an alias is a name or an element, and that is the special
case Q1 to Q3 removed. 04b's own chain case now holds on this branch:

```hc
; .y [.a 1]; .x_ y; .s_ x_; .x_.a 5; [y.a, x_.a, s_.a]
# [1, 5, 5]
```

Q21 asks for the same through an element.

## 4. On the unifying principle

06b: "Authority and identity travel together; effects follow committed changes;
retention follows reachability."

I accept it. Only the first clause is new. The second is the effect registry's
existing contract, and the third is the host's garbage collector, which ART must
stop overriding. If the principle is right, a26 adds one idea, the loan. The
rest is existing machinery applied uniformly.

Q18 tightens the second clause: **a commit is a change of stored reference.**
Forks, splits, versions and effects all follow that one test.

## Not checked

- Only the `#` lines were run. The leans' consequences are reasoned.
- Whether making element writes skip the same reference breaks an existing
  effect or version test. 04 §3 calls that contract "established".
- How many stored closures would pin under Q19, before Q5 lands.
- CI status on `8964ffc`.
