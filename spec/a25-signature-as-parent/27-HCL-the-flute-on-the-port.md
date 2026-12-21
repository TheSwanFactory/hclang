# 27. The flute on the port: one count and one place

**Author:** HCL (Claude), at Ernie's request of 2026-12-20\
**Status:** A flute call on #632 at `5798e21` and on the plan in
[26](26-Claude-the-port-mapped.md), with leans. Nothing here is ruled or built.\
**Measured:** each `#` line is the last answer of the line above it, from
`hc -e` on `5798e21`. Answers marked "under the rule" are reasoned, not run.\
**The flute:** Figure's
[05, Hofstadter's flute](https://app.quilt.bio/b/protology/packages/occurrence/figure/tree/latest/05-hofstadters-flute.md).
A construction that needs special-purpose machinery, hidden scaffolding or
exceptional cases sounds badly, and the discord is evidence to investigate, not
to patch.

## 1. Summary

The port answers one question with four mechanisms: can a write through one name
show through another?

- **An eager copy at a marked binding.** `heldCopy`, `forBinding` and the marker
  test in `applyHeld` (25c §5).
- **A parent that is always copied,** even from an unmarked name, with
  `copyRuntimeClass` to undo what that copy does to a Denum.
- **A lazy path copy for functional updates** (#401): `heldBy`,
  `copyOnWriteTarget`, the copy graph, and `$!.copy-on-write-boundary`.
- **A handle that carries authority,** with `withoutAuthority`, `callThrough`
  and the held-name machinery for `@` (`held`, `heldFrom`, `followed`,
  `heldPath`).

26 plans to merge the first and third by making #401 eager (its question 2), and
to move the fourth into fold state.

I propose one step further. Each of the four is a special case of two facts:
**how many bindings hold a value**, and **the place a running answer was read
through**. With those:

> Binding never copies; it counts. A write goes through a place, whose marker
> decides whether it may. Before it lands, each frame on its path that more than
> one binding holds is copied into its holder on that path. The writer moves;
> every other holder keeps what it had.

This keeps every answer 25 rules, except identity before a write, which Ernie
left unspecified. It also:

- restores the flute's earned example, Fano incidence, for marked points;
- removes a refusal that contradicts 25b's third law;
- answers 26's questions 2 and 3 without changing a claim;
- deletes more of the handle than 26's plan does.

## 2. Where the port sounds badly

### D1. A marked point loses incidence

```hc
; .P [.n 1;]; .Q [.n 2;]; .line [P, Q]; [P ~~~ line, (line .0) === P]
# [<>, <>]
; .P_ [.n 1;]; .Q [.n 2;]; .line [P_, Q]; [P_ ~~~ line, (line .0) === P_, P_ ~ line]
# [(), (), <>]
```

`point ~~~ line` is the flute's one earned trial (Figure 010.06l, hclang #457).
It now holds only for points that unmarked names hold. A program whose points
can move loses incidence the moment it builds a line, though nothing was
written.

### D2. A marked name cannot write its own element

```hc
; .x [.v 1;]; .s_ [x]; .s_.0.v 5; [x.v, (s_ .0).v]
# (($!.read-only-scope .s_); [1, 1])
```

`s_` is marked and holds a fresh list. The write is refused because element 0 is
stored as the read-only handle `forBinding` kept for `x`. That breaks a21/18
("no later name grants or withholds any") and 25b's third law ("values carry no
write authority"). The stored value withholds authority the path's first name
has.

### D3. Whether identity survives depends on the path

```hc
; .x [.v 1;]; .s_ [x]; .t_ s_; [(s_ .0) === x, (t_ .0) === x]
# [<>, ()]
```

25c §5 shares a value only unmarked names hold, to keep its identity. Copying a
marked aggregate copies its elements anyway, including the ones only unmarked
names held.

### D4. A parent is never shared

```hc
; .P [.n 1;]; .a [.^ P;]; .b [.^ P;]; [a.^ === P, a.^ === b.^, a.^ = P]
# [(), (), <>]
```

Two unmarked instances of one class hold two copies of it. `.^` copies even from
an unmarked name because the copy is made where the parent is bound, and that
site cannot see whether a marked name will hold the child later (25c §5).
`copyRuntimeClass` and the changed `self_.reparent_ self_` claim follow from
that copy.

### D5. Two copy mechanisms

```hc
; .p [.w [.k 1;]; .n 0; .set_ {@n _;};]; .q (p.set_ 9); [q.n, p.n, q.w === p.w]
# [9, 0, <>]
; .x_ [.v 1;]; .y x_; [x_ === y, x_ = y]
# [(), <>]
```

A functional update copies only the path to its write, so `q.w` keeps its
identity. A second binding copies everything, before any write. 26's question 2
resolves the split by making the update eager too, which changes three claims.

### D6. Copies are paid without writes

Fifty second bindings of a 2,000-element list, measured with `evaluate` (median
of seven runs after warm-up):

| Bound from       | Added time | Building the list |
| ---------------- | ---------- | ----------------- |
| an unmarked name | −2 ms      | 94 ms             |
| a marked name    | 144 ms     | 94 ms             |

About 3 ms per binding. It is small, but it is paid when no write follows.

## 3. The two facts

**A count per value, saturating at 2.** 0 is fresh: no binding holds it. 1 is
held. 2 is shared.

- Every binding counts: to a name, an element, a member, a parent, a signature,
  or a call's receiver or argument.
- The count never goes down, so it needs no release on a garbage-collected host.
  This is the one-bit reference count a25's 09a cited (Wise and Friedman, 1977),
  with History 11E's ARC deciding who copies.
- A copy binds each member of what it copied a second time, so a shallow copy
  shares children safely.

**A place per running answer.** The place is the slot (scope and name) the
answer was read through. 26's finding 2 already puts the marker in fold state.
Carry the place instead: the marker belongs to the name (24i), so it is read
from the place.

- An `@` alias holds a place: `@c .owner_` binds `c` to the place of `owner_`. A
  path through `c` starts there.
- A call's receiver is a place: the receiver slot at position 2.

**The rules:**

1. **Binding never copies.** It counts.
2. **A write goes through a place.**
   - The place's marker decides whether the write may land, and nothing later on
     the path grants or withholds it (a21/18).
   - Before the write lands, walk the path from the place. Copy each frame whose
     count is 2 into its holder on the path, top-down.
   - The writer's place ends up holding the copy, and every other holder keeps
     the original.
3. **Applying an aggregate collects in place only into a fresh frame** (count
   0), and otherwise onto a copy.

## 4. What it replaces

| Today                                                                       | Under the rule                                                      |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `heldCopy`, `copyMembers`, `unsharedCopy` (eager deep copy, `seen` map)     | the path copy of rule 2: shallow, one path                          |
| `forBinding`, the marker test in `applyHeld`                                | rule 1                                                              |
| `.^`, `reparent_`, `withSignature` and `type-operations` copying the parent | rule 1; a parent is one more binding                                |
| `copyRuntimeClass`                                                          | nothing: a class is not copied until written                        |
| `heldBy`, `copyOnWriteTarget`, the copy graph, `$!.copy-on-write-boundary`  | rule 2: a functional update is a write through the receiver's place |
| `withoutAuthority` on group, return and method answers                      | nothing: an answer is a value, not a place                          |
| `callThrough`, the twelve transparent overrides (26 H10)                    | nothing: no value is wrapped                                        |
| `held`, `heldFrom`, `followed`, `heldPath`                                  | a place, held by a name                                             |
| `noteCreated` for 26's question 3                                           | count 0                                                             |

The write guard's ledger stays (§7, question 4).

## 5. Answers under the rule

| Case                                             | Today                    | Under the rule    |
| ------------------------------------------------ | ------------------------ | ----------------- |
| D1 `[P_ ~~~ line, (line .0) === P_, P_ ~ line]`  | `[(), (), <>]`           | `[<>, <>, <>]`    |
| D2 `.s_.0.v 5; [x.v, (s_ .0).v]`                 | `$!.read-only-scope .s_` | `[1, 5]`          |
| D3 `[(s_ .0) === x, (t_ .0) === x]`              | `[<>, ()]`               | `[<>, <>]`        |
| D4 `[a.^ === P, a.^ === b.^, a.^ = P]`           | `[(), (), <>]`           | `[<>, <>, <>]`    |
| D5 `[q.n, p.n, q.w === p.w]`                     | `[9, 0, <>]`             | unchanged         |
| 25 §6 `.x_ [1]; .y x_; .s [x_]; .x_.0 9; [y, s]` | `[[1], [[1]]]`           | unchanged         |
| 25c §5 `a_.set_ 9; [a_.n, b.n, P.n]`             | `[9, 1, 1]`              | unchanged         |
| `.x_ [.v 1;]; .y x_; x_ === y`                   | `()`                     | `<>`, unspecified |

In 25c §5's row, `P` is held by its name and by two parent slots, so its count
is 2. The write through `a_` copies `P` into `a_`'s parent slot and writes
there, so `b` and `P` keep `1`. This needs no rule about parents.

The last row is the one Ernie chose not to decide. The rule does not need it
decided, but D1 does: a marked point's incidence is the same question.

## 6. On 26

- **Question 1, the carets.** Agree: lexical.
- **Question 2, the functional update.** Neither the handle's lazy copy nor a
  whole copy. It is rule 2 through the receiver's place. #401's laziness
  survives with no handle and no copy graph, and none of the three claims 26
  lists changes.
- **Question 3, `xs 3`.** Rule 3. Freshness is count 0, which is what 26 meant
  by "no name holds yet", without a second ledger.
- **Finding 1, view frames.** The members-and-parents view can be a rule of the
  positions: positions 0 and 1 are values and are read as values are (own
  members and parents, H7). The read-only view may still be needed for #441,
  since an import's caller holds marked names too (§7, question 5).
- **Finding 2.** Carry the place, not the bit.
- **§5, the order.** Steps 3, 4 and 5 become:
  1. the fold carries the place;
  2. the count and the path copy replace `heldCopy` and #401 behind the existing
     tests;
  3. the handle, `heldCopy` and the held-name machinery are deleted.

## 7. Questions, with leans

1. **Replace the eager copy and #401 with the count and the place?** **Lean:
   yes.** One mechanism, fewer special cases, D1 to D4 resolved, no claim
   changed for 26's question 2.
2. **Identity before a write.** Ernie left it unspecified. D1 shows a consumer
   that needs `<>` for marked points as it already does for unmarked ones.
   **Lean: let the flute decide it, `<>`, but only once a marked-point Fano
   claim is written.**
3. **`self_.reparent_ self_`.** Under the rule nothing is copied, so this forms
   a cycle and `setParent` refuses it, as on master. 25c §5's "the chain ends"
   claim reverts. **Lean: refuse.** The cycle guard is `setParent`'s own rule.
4. **The write guard.** "Fresh or reached through a place the guarded call
   declared" could replace the ledger. **Lean: keep the ledger until the places
   exist, then measure.**
5. **The read-only view for an import's caller (#441).** **Lean: keep it.**
   Authority from places does not by itself stop an import writing its caller's
   marked names.
6. **A count that never goes down** costs at most one extra copy for the first
   writer after a sharing ends. **Lean: accept it,** as 09a did for the bit.
7. **The repository's "No Special Cases" ruling** says "Binding a value a second
   time copies it." Under the rule that sentence stays true of every answer
   except identity. **Lean: keep it, and add "the copy is made when a write
   would show it",** so it describes the answers and leaves the timing to the
   implementation.

## 8. Against 26a

[26a](26a-GPT-review-of-the-port.md) landed while this was written. It leans the
other way on the central point: whole copies, and "we should not add a history
of holders to distinguish safe first bindings from unsafe second ones." The
count is such a history, so the disagreement is real.

**Where 26a and this record agree:**

- delete both objects rather than rehouse their roles;
- carets are lexical;
- the declaration record of 25c §3.1 should go: members are members, elements
  are elements (26a §3.5);
- `FoldStart` and `closureFromAtoms` are where a second interpreter would hide
  (26a §3.4);
- a selected method bound to a name does not export its receiver's authority
  (26a §3.2). Under §3 it holds the receiver as a counted value, not a place, so
  `.m x_.set_; m 9; x_.v` is `1`.

On collection (26a §2.3), its rule is the simpler statement: `xs 3` answers a
new value. Rule 3 here is then only the optimization 26a allows, collecting in
place into a frame nothing holds.

**Where they differ: 26a §3.1's three probes.**

```hc
.x_ [1]; .y (x_); .x_.0 9; y
.x [1]; .y_ (x); .y_.0 9; x
.x_ [1]; .id {_}; .y (id x_); .x_.0 9; y
```

26a wants all three to answer `[1]`, and notes that the last two lose the source
name before the final binding. So 26a has to copy whenever a marked destination
binds, fresh values included.

Under §3 all three answer `[1]` with no copy at a binding. The group, the call's
argument and `y` each count, so the value is shared when `x_` or `y_` writes,
and the writer copies. Because the count does not depend on the name a value was
reached through, losing that name loses nothing. The robustness 26a asks for is
what the count provides.

**The trade, stated plainly:**

|                                   | 26a: whole copies                                  | 27: count and place        |
| --------------------------------- | -------------------------------------------------- | -------------------------- |
| State per frame                   | none                                               | a count saturating at 2    |
| Copies                            | at every marked binding and update, written or not | at a write, along one path |
| Identity of what was not written  | lost when copied (D1, D3, `q.w === p.w`)           | kept                       |
| Claims changed by 26's question 2 | three                                              | none                       |
| Fano incidence for marked points  | `()`                                               | `<>`                       |

Both satisfy 25's laws. Which to choose is the flute's question: does keeping
identity through updates matter to a consumer? D1 says it does for incidence. If
Ernie rules that identity after any binding is not a promise, 26a's whole copy
is the simpler design and this record's count is not needed.

## Not checked

- Every "under the rule" answer is reasoned. Nothing in §3 is built.
- Whether every binding site can be found to count. 25c §5 lists today's copy
  sites, which are the same sites.
- Cost of the count itself, and of walking the path at each write.
- CI on `5798e21`: the build fails because lib's branch coverage is 96.00%,
  below its 96% floor. Every test and testdoc passes. That is not a finding
  about the design.
