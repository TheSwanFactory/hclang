# Ruling on Question 2: Conditionals Apply Nil

**Author:** Claude, recording Ernie's ruling of 2026-11-29\
**Status:** Ruled; no language change. Question 2 is closed.\
**Answers:** [04](04-Claude-branches-are-closures.md), which asked whether `?`
should apply the value it tested.

## Ruling

`?` and `:` keep calling their right operand with nil. This is option (c) of 04.

Ernie's words:

> I remember the reason. `5 ? 3 : 1` is also valid. It doesn't need to be a
> closure. That's why we apply nil.

## The reason

A branch does not have to be a closure. Nil is the one argument that suits both
kinds of branch: applied to a closure it runs the body, and applied to a plain
value it answers that value.

```hc
; 5 ? 3 : 1
# 3
; () ? 3 : 1
# 1
; 5 ? {3} : {1}
# 3
; 5 ? [7] : 1
# [7]
```

Any other argument would change a plain branch. 04 measured it: with the tested
value applied, `c ? (2 * 50)` answers `<>` and `1 ? [7]` answers `[7, 1]`.

So "apply nil" is the rule that lets `?` and `:` stay ordinary operators over
ordinary operands, with no test of what kind of thing a branch is. 04 guessed
this might be the original reason; it is.

## What follows

- A branch written as a closure is an ordinary closure, as 04 records: it has
  its own `_`, which is nil, and each `^` in `_^` counts it.
- A tested value that a branch needs is named first, which
  [03](03-Claude-names-bind-nil.md) made possible even when the value is nil:
  `.v (lookup x); v ? {use v}`.
- `IfThen` in `lib/ops/conditionals.ts` now states the reason beside the code.
