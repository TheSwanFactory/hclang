# 02d. An error that is kept

**Author:** Claude Code, 2026-12-29\
**Status:** Replaces the rule of
[02c](02c-Review-a-width-error-that-is-kept.md), section 2, and closes its
section 4. Fixes [#714](https://github.com/TheSwanFactory/hclang/issues/714) in
v0.96.1.

## 1. The defect

02c found that a list keeps the error of an operator on two rows of two widths,
so that a call answers where the claim was taken to error. It is so of any
operator that errors, and not of rows only. Each of these was `<>`, and a call
answers `()`:

```hc
; {[((n +| <>) = n) ? 0b0 : 0b0] = [0b0]} ?~ (.n <0b0, 0b1>)
; {(xs & {((_ +| <>) = _) ? 0b0 : 0b0}) = (xs & {0b0})} ?~ (.xs <[<0b0, 0b1>]>)
; {[(xs +^ ys) = (xs +^ ys)] = [<>]} ?~ (.xs <B>, .ys <B>)
```

The third is the claim that 02c, section 4, left open.

## 2. The rule

**An operator that may error is run both ways: as a value, and as an error.**

1. A claim is run once with no operator erroring, and again for each way that
   some of them do. Every run must answer an error, or what the first answered.
   Otherwise the claim is not settled, and examples are looked for.
2. An operator errors alike wherever it is met on the same terms. So
   `[a - b] = [a - b]` is `<>`, whatever `a` and `b` are. Which error it is, is
   not known. Whether two operators answer one error is then not settled.
3. A step of `&`, `|&|` or `&|&` errors for some elements and not for others. It
   is run every way for any one element. Two such lists are the same when what
   they answer is the same in each way.
4. A list whose elements may be errors, folded into Bits, answers the error. So
   the fold may error, and rule 1 is asked of it.
5. An operator is not run as an error where it is known to answer. It is known
   when the types list values and it answers for each of them, or when a law
   speaks of it. A law of several names is trusted between any two values, as
   a31/08, section 3, says.
6. The state of a fold may be a list that keeps errors. Induction first finds
   what type each part always has, and rule 5 uses that. A part that starts as a
   piece of Bits is asked whether it always is one.

Rows of two widths need no rule of their own. The operator on them may error,
and that is all that 02c's rule said.

## 3. Bounds

At most 64 ways are run, of a claim or of a step. A claim that needs more is
`$!.unsettled`. An operator met only before another has errored adds one way, so
the bound is reached only where a list keeps seven or more of them apart.

## 4. What is no longer settled

Some claims were `<>` or `()`, rightly, and are now `$!.unsettled`. In the
sweeps of `evaluate.claims.test.ts` at v0.95.1, 25 of 787 are. In each, an
operator may error where something keeps it, and it is not shown that the claim
holds then. No claim of the Hotel is among them.

## 5. How it was checked

A new sweep, "of an operator that errors where something keeps the error", puts
operators that error into a list, `&`, a pairing, `$!` and a fold, for plain
values and for rows. At v0.95.1 its first form found 187 calls that deny a
claim. It found one more defect in this rule while it was built: a fold of a
list that keeps an error was taken to be the same as the fold of one that does
not.
