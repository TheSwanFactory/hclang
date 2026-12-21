# 03: Open Questions, with Leans

**Author:** HCL (Claude)\
**Status:** Open. Each lean is HCL's, for Ernie to rule on.\
**Builds on:** [01](01-HCL-audit.md) and [02](02-HCL-design.md).

## Q1. Does an element follow its list?

The index grades every element marked, because indexing hands out the value
itself. Under 02, an element would be a reader when its list has one.

**Lean: yes.** L3 and L5 stay leaks otherwise.

## Q2. Does a member follow its frame, whatever its own spelling?

Spec a21/18 rules that the first name of a path sets its authority. The same
principle here keeps K3: `x_.inner` is written in place because `x_` is marked.
The alternative, an unmarked key always being a reader, would change K3's answer
to keep `x_` as `[.inner [.a 1;];]`.

**Lean: yes, the frame decides.** It changes fewer answers and follows a ruling
already made. (This reverses a25/09a's lean, which a25/09b withdrew.)

## Q3. Does a parent edge follow its frame?

Today inheritance is live through any name (L6). Under 02, an unmarked `k` would
keep the parent it had, and a marked `k_` would still see the write.

**Lean: yes.** An exception for `^` would be a special case. It also answers
spec a25's question 21: a signature linked under an immutable name cannot change
under it.

## Q4. Does a finished call release its holdings?

Each call leaves its frame in the index (01, row 8), so the index and the walk
grow with the number of calls. Answers stay right either way.

**Lean: yes, when the call answers, unless its frame was captured.** How
"captured" is known needs design: a returned closure keeps its frame, a returned
value from it does not.

## Q5. Do closures join the index?

"An atom or a closure has no identity" (01, row 9). Spec a25's rule R1 says a
closure is a frame like any other, and Q3 cannot reach a signature until
closures are indexed.

**Lean: yes, sequenced after a25 settles what a closure holds.**

## Q6. What about a value no binding holds?

A value in the middle of an expression has no entry in the index, so nothing
here protects it. The aspiration speaks of names.

**Lean: no promise beyond names.** a25's F5 (a value no name holds is treated as
immutable) is a separate question.

## Q7. Is the change in identity acceptable?

After a write, a reader and the writer hold different frames (02, "What changes
besides the leaks").

**Lean: yes.** It is what the aspiration means.

## Q8. How does this relate to #624?

#624 reports routes through calls and method receivers. In each, the caller's
unmarked name is a reader of what the call writes, so 02 fixes them without a
rule of their own.

**Lean: implement 02, and close #624 with it,** keeping #624's table as tests.

## Q9. Is the cost acceptable?

Nothing has been timed. a25/09a's open-or-frozen bit could cache "this value has
no readers", so the common write skips the walk.

**Lean: build the walk first, measure on the test suite, and add the bit only if
the walk shows up.**

## Q10. Concurrency

History 11E §6 lists it as owed. HC evaluation is single-threaded today.

**Lean: out of scope for a26.**
