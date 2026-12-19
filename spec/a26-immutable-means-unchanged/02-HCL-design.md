# 02: Design

**Author:** HCL (Claude)\
**Status:** Proposed. Answers marked "under the rule" are reasoned, not run.\
**Builds on:** [01](01-HCL-audit.md). Its open choices are in
[03](03-HCL-open-questions.md).

## The rule

**Before a write lands on a value, every reader of that value is moved to one
snapshot of it. Then the write lands in place.**

A holding is a **reader** when an immutable name reaches the value through it:

- a name in a scope is a reader when it has no marker;
- a member, an element or a parent edge is a reader when the frame holding it
  has a reader, found the same way.

A frame on the way up may have both readers and writers. Its readers get a copy
of the path down to the written value, and every reader of one write shares the
same snapshot.

The writer stays where it is. So marked names keep aliasing each other, a
binding never copies, and a value nobody reads is never copied.

## Where it comes from

History
[10E](https://app.quilt.bio/b/protology/packages/occurrence/history/tree/latest/10E-the-handle-not-the-object.md)
§5 states HC's rule in three parts: immutable handles share one instance,
mutable handles are aliases, and when mutation meets an immutable handle the
value is copied, where Rust would refuse the program. HC built the first two.
This design builds the third, at the moment mutation meets the reader.

History
[11E](https://app.quilt.bio/b/protology/packages/occurrence/history/tree/latest/11E-the-arc-arc.md)
§6 gives the same job to ARC: copy only when the count shows the value is
shared. The holder index is that count with names attached. One difference
matters. Swift copies for the _writer_ unless the value is uniquely referenced,
which would end K1's aliasing. Here the _readers_ move.

## Answers under the rule

| #  | Today                          | Under the rule            |
| -- | ------------------------------ | ------------------------- |
| L1 | `[5, 5]`                       | `[5, 1]`                  |
| L2 | `[5, 5]`                       | `[5, 1]`                  |
| L3 | `[[[.a 5;]], [.a 5;]]`         | `[[[.a 1;]], [.a 5;]]`    |
| L4 | `[.inner [.a 5;];]`            | `[.inner [.a 1;];]`       |
| L5 | `[5, [[.a 5;]]]`               | `[5, [[.a 1;]]]`          |
| L6 | `5`                            | `1`                       |
| L7 | `[<>, 9]`                      | `[(), $!.name-missing …]` |
| K1 | `[5, 5]`                       | unchanged                 |
| K2 | `[0, 9]`                       | unchanged                 |
| K3 | `[[.inner [.a 5;];], [.a 5;]]` | unchanged                 |
| K4 | `[1, 1, <>]`                   | unchanged                 |

L7's new answer is the one #624 asks for. #624's other routes follow the same
way, since in each one an unmarked name of the caller is the reader.

L3, L5 and L6 need the choices 03 calls Q1 and Q3. K3 needs Q2.

## Building it

1. **Find the readers.** At `beforeCommit`, walk the holder index upward from
   the written value to the names that reach it, and grade each by the rule
   above.
2. **Move them.** Make one snapshot (`instanceCopy`), copy the path above it for
   each reader that needs one, and rebind with `replaceMember`, the element
   commits or `setParent`. A rebind is itself a commit, so it updates the index.
3. **Let the write land.** Nothing changes for the writer.
4. **Release a finished call's holdings** (03, Q4). This changes no answer. It
   stops the index and the walk from growing with every call.

`FrameHandle.copyOnWriteTarget` (#401) already copies a path downward for a
mutating method. Step 2 is the same work, reached from the other end.

## What changes besides the leaks

- **Identity after a write.** In L1, `x_ === y` is `<>` before the write and
  `()` after it. That follows from the aspiration under any design.
- **Cost.** Every write consults the index. When the value has only marked
  holders the answer is quick; the walk is paid when readers exist.

## Withdrawn alternatives

- **Copy at the binding** (a25/09a's first proposal): a newcomer of the other
  kind takes a copy when bound. It gives the same answers, but copies in K4
  where nothing is ever written.
- **Weak references from the value to its holders**: they do not clear while an
  evaluation runs ([01](01-HCL-audit.md)), so a release is needed either way,
  and the module already holds holders strongly for that reason.
