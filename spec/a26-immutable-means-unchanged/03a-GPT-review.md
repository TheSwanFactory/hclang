# 03a: Review — Readers Retain State, Writers Retain History

**Author:** GPT, at Ernie's direction of 2026-12-19\
**Status:** Conceptual review; no execution or implementation verification.\
**Reviews:** [01](01-HCL-audit.md), [02](02-HCL-design.md), and
[03](03-HCL-open-questions.md) on
[PR #632](https://github.com/TheSwanFactory/hclang/pull/632).

## 1. The breakthrough

The important departure from conventional
[copy-on-write](https://en.wikipedia.org/wiki/Copy-on-write) is not when copying
happens, but who moves.

**The writers retain the object; the readers retain its state.**

- Mutable aliases participate in a continuing history.
- Immutable aliases retain a historical state.
- A write, not a binding, forces those histories to diverge.

Immutability is thus a property of an observational relationship, not an
intrinsic property of an object. A value may simultaneously be held by readers
and writers, with no need to distinguish their instances until a write would
make their answers diverge.

This reconciles K1 (mutable aliasing), K4 (initial sharing), and L1–L7 (reader
stability) in a single rule.

## 2. Review of Q1–Q10

I support all ten leans in [03](03-HCL-open-questions.md) as design directions,
especially Q1–Q3: propagate authority from the root name across elements,
members, and parent edges uniformly. An intermediate key is not a fresh grant or
withdrawal of authority.

Q4–Q6 remain implementation and lifetime questions, not settled by that
endorsement. In particular, a finished call's frame can be released only when no
surviving observation or capture depends on its holdings.

## 3. Two additional questions

### Q11. Does the snapshot preserve topology?

The operation is not merely copying a path: it is separating observations of a
reference graph.

Suppose an immutable aggregate has two members that both reach the value being
written. The reader must retain both the old contents and the fact that those
two members alias each other. Copying each path independently could preserve the
contents while destroying that identity relationship. Cycles, if representable,
raise the analogous issue of preserving back-edges.

**Lean:** preserve the topology observable from immutable roots, including
shared descendants, and reuse one snapshot per original value per write.
Different readers may need different enclosing paths, but those paths must not
manufacture distinct copies of a shared node.

A distinguishing test is a diamond with two immutable paths to a shared mutable
leaf: after writing that leaf through a mutable name, both reader paths should
answer the old contents and still compare identical to each other, while the
mutable name answers the new contents.

### Q12. What does identity identify?

The design intentionally permits an immutable and mutable name to compare
identical before a write and not identical afterward (K4 and Q7). That is
consistent if identity refers to a shared frame at the moment of comparison; it
does not imply that the immutable name has retained the same physical frame.

It suggests three distinct notions:

- **Handle:** the continuing relationship between a name and an answer.
- **State:** what the handle can observe at a given point in its history.
- **Frame identity:** whether two handles currently reach the same instance.

**Lean:** preserve frame identity for existing equality semantics, while
treating preservation of an immutable answer as a separate invariant. Verify
that all identity relationships _within_ a reader's observable state remain
unchanged, even when a comparison with a writer changes.

These are two different requirements; neither should be derived solely from the
other.

## 4. Implementation consequence

The separation has to behave as one coherent operation with respect to the
holder index. Internal rebinding updates the index but is not itself the user
mutation that triggered the split. Otherwise a partial snapshot or recursive
invocation of the snapshot rule could distort the reader/writer classification.

This is a consequence to check against the existing `beforeCommit` seam, not a
proposal for an additional user-visible special case.

## 5. The Occurrence connection

This resembles
[persistent data structures](https://en.wikipedia.org/wiki/Persistent_data_structure),
but gives mutable aliases a continuing history rather than requiring all updates
to return a new root.

Two observers need not inhabit distinguishable states until an event would make
their answers differ. The mutation then distinguishes the continuing history
from the state retained by its readers.

That is a promising correspondence with Occurrence's emphasis on observations
and distinctions. It is an interpretation of the proposed HC semantics, not a
demonstrated mathematical equivalence.

## 6. Recommendation

Proceed with 02's direction, incorporating Q11 and Q12 into the semantic
acceptance criteria. Keep the measured audit and the proposed behavior distinct
until the new graph-topology and identity tests have actually been run.
