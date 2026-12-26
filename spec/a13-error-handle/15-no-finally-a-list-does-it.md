# HC needs no "finally": a list does its work

**Status:** Ruled by the Executive, as stated in PR
[#691](https://github.com/TheSwanFactory/hclang/pull/691), merged 2026-12-26. It
replaces the deferral of "finally" in [11](11-recovery-semantics.md) §7 and
[12](12-recovery-review.md) §8, which stay as they were written. The declared
handler that 11 §7 also defers is still deferred.\
**Taught in:** [Catching Errors](../../doc/GRAMMAR.md#catching-errors)

## The ruling

HC does not get a "finally". A list already runs something whether or not an
expression fails, because it keeps a failure as an element and goes on:

```hc
; .tidied_ 0; .job {[1 / 0, @tidied_ (tidied_ + 1)] .0}; [job (), tidied_]
# [$!.division-by-zero /, 1]
```

## When both fail

12 §8 lists three policies for work that fails with A and cleanup that fails
with B: keep A, replace A with B, or keep both. It selects none. With a list,
the program selects one by what it reads:

| Read           | Work fails, cleanup fails | Work gives `3`, cleanup fails |
| -------------- | ------------------------- | ----------------------------- |
| `.0`           | A                         | `3`                           |
| `.1`           | B                         | B                             |
| the whole list | both                      | `3` and B                     |

So `.0` hides a failed cleanup after good work. A program that must know reads
the whole list.

The form this page's guide first showed bound the list to a name, ran the
cleanup as a statement, and read the name back. There a failed cleanup replaced
A, so the guide now shows the list alone. Flute found this in review of #691.
