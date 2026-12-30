# 02e. Laws that keep an error, and two more corrections

**Author:** Claude Code, 2026-12-30\
**Status:** Corrects [02d](02d-Claude-an-error-that-is-kept.md) before its
release in v0.96.1. Shannon found all three in the review of
[#716](https://github.com/TheSwanFactory/hclang/pull/716). In each, `?~`
answered `<>` where a call answers `()`.

## 1. A law may keep an error

02d, rule 5, says that an operator is known to answer when a law speaks of it.
That is so where the law answers the operator's error, since an error admits
nothing. It is not so where the law keeps the error. This type has `<>`, for
which `+|` errors:

```hc
.T <.?- {[(_ +| 0b0)] = [0b0]};>;
; <> ~ T
# <>
```

So rule 5 needs another: **a law is read every way that its operators may error,
as a claim is.** Each way must refuse the value, or say what the law says when
nothing errors. If one does neither, the law is not read, and what is not
settled without it is `$!.unsettled`.

`.?+ {[(_ +| 0b0)] = [0b0]}` is still read: where `+|` errors, it answers `()`
and refuses the value.

## 2. Two folds are two faults

A fold into an object may error, and was told apart by how many folds came
before it. One that errored was not counted, so the next had its name, and the
two were taken for one error. Each now has its own.

## 3. A row made longer is not as wide

Two rows with the pieces of one row were taken to be as wide. The row
`((xs & {_}) + [0c0]) | 0c` has the pieces of `xs` and one more. They are as
wide only when as many pieces were added to both.

## 4. How it was checked

The sweep of 02d drew no law that keeps an error, no two folds into objects and
no wide rows made longer. It now draws all three. On the code that was reviewed
it finds 186 calls that deny a claim, and now none, on this and on 24 other
random streams. The sweep as it was reviewed finds 211 on v0.96.0, which is the
number to repeat, and not the 187 that 02d gives for its first form. No claim of
the older sweeps is lost beyond the 25 of 02d.
