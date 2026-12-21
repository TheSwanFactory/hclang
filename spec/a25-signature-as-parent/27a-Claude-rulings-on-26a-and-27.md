# 27a. Rulings on 26a and 27

**Author:** Claude, at Ernie's request of 2026-12-20\
**Status:** Ruling. Ernie, 2026-12-20: "I agree with HCL: copy on bind is
unnatural for humans, even if efficient for machines", and of the leans below,
"Accept the leans as my ruling."

## 1. Binding counts; the writer copies

[27](27-HCL-the-flute-on-the-port.md) §3 is the design, and
[26a](26a-GPT-review-of-the-port.md) §2.2's whole copies are not.

- **A count per value, saturating at 2.** 0 is fresh, 1 is held, 2 is shared.
  Every binding counts: a name, an element, a member, a parent, a signature, a
  call's receiver or argument. The count never goes down.
- **A place per running answer:** the slot, a scope and a name, the answer was
  read through. The marker belongs to the name (24i), so it is read from the
  place. An `@` alias holds a place, and a call's receiver is one.
- **Binding never copies.**
- **A write goes through a place.** The place's marker decides whether it may
  land, and nothing later on the path grants or withholds it (a21/18). Before it
  lands, each frame on the path from the place that more than one binding holds
  is copied into its holder on that path, top-down. The writer's place ends up
  holding the copy, and every other holder keeps what it had.

A functional update is a write through the receiver's place, so #401 stays lazy
and needs no handle and no copy graph. A parent is one more binding, so a class
is shared until a write would show through it. 26's question 2 is answered by
this, and none of the claims it listed changes.

## 2. The remaining questions

1. **Identity before a write is kept.** `.x_ [.v 1;]; .y x_; x_ === y` and
   `(x_) === x_` are `<>`, and a marked point keeps its incidence: a claim with
   a marked-point Fano line states it.
2. **`self_.reparent_ self_` is refused.** Nothing is copied, so it would form a
   cycle, and `setParent` refuses it as on master. `hc/class-support.hc`'s
   claims revert.
3. **A method bound to a name carries no write authority.** It holds its
   receiver as a counted value, not as a place, so this answers `1`. The same
   holds for `_` and a returned argument.

   ```hc
   .x_ [.v 1; .set_ {@v _;};]; .m x_.set_; m 9; x_.v
   ```
4. **Applying an aggregate answers a new value.** `xs 3` never changes `xs`,
   marked or not. Collecting in place into a frame nothing holds (count 0) is an
   optimization, not a rule.
5. **No members view.** A call's argument and parameter are values, read as
   values are read: own members and declared parents (26 H7). A read-only view
   remains only for an import's caller (#441), which answers through its own
   lookup and refuses writes through its own behavior.
6. **The write guard keeps its ledger** until places exist; then it is measured
   against "fresh, or reached through a place the guarded call declared".
7. **One evaluator.** The ordinary fold accepts its first answer, so `FoldStart`
   and the closure rebuilt from collected terms (`closureFromAtoms`) go. A bound
   method folds its body as any closure does, with no writable receiver and no
   mutating-method return.
8. **No declaration record.** A member is a member and an element is an element:
   named binding reads members, and positional binding reads elements. A name
   the argument supplies as a member wins, and the elements fill the names left
   over, in order, so `f (.b 2, .a 1)` binds `a` 1 and `b` 2.
9. **The No Special Cases wording** becomes: "Binding shares a value; a write
   never shows through another binding, because the writer gets the copy."
