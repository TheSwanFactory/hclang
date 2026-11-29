# A Signature Does Not Copy Its Argument

**Author:** Claude, recording Ernie's rulings of 2026-11-29\
**Status:** Ruled and implemented in v0.62.8.\
**Answers:** [08](08-Claude-signatures-take-positions.md), which built the
positional rule on a copy of the argument and listed two things as found, not
fixed.

## What 08 got wrong

08 kept the design of #308: the names a signature supplies are set on a copy of
the argument, and the body's `_` is that copy. I reported the visible effect,
`_` printing as `(5, .n 5;)`, as cosmetic. It was not. A write through `_` went
to the copy and was lost without an error:

```hc
; .Y_ [.a 1; .b 2; .n 0; .set_ {@n _;}];
; .plain {_.set_ 9;};
; .signed (.a, .b) ^ {_.set_ 9;};
```

`plain Y_` leaves `Y_.n` at `9`. Under 08, `signed Y_` left it at `0`. A body's
own declarations differed the same way: for a mutable argument they land in the
argument, and under a signature they landed in the copy.

08 also made this reachable. Before it, a signature refused any argument held
under a name, so the copy never met a mutable one.

## Ruling

Asked whether a signature closure should stop copying its argument:

> Yes. Stop copying.

This reverses #308, whose description says "defaults are applied to a copied
argument context".

## The rule

The names a signature supplies are declared in the call's own frame, as if the
body began `.n _;`. The argument is never copied or written.

| With `.show (.a, .b 2) ^ {_}`           | 08                | Now   |
| --------------------------------------- | ----------------- | ----- |
| `show [1]`                              | `[.a 1; .b 2; 1]` | `[1]` |
| a write through `_` to a mutable handle | lost              | lands |
| the caller's value after the call       | untouched         | same  |

A name the argument carries is still read from the argument. Only the names it
did not give, filled by position, by default or by the whole argument, are
declared in the call's frame, which is looked up ahead of the argument.

## How it is built

`ClosureSignature.supply` answers a fresh frame holding those names, or the
refusal. `FrameLazy` hands that frame to `EvaluationScope.call` as the call's
own, where it had made a new one. A call already declared into that frame and
read it ahead of the argument (`doc/GRAMMAR.md`, "Declaration Scope in a Call"),
so the signature now uses the mechanism the body uses.

The lib, CLI and testdoc suites passed unchanged. No test depended on `_`
carrying the names.

## The grammar reference, also closed

08 listed stale iteration examples in `doc/GRAMMAR.md` as found, not fixed. They
are fixed. The entry for the dot parameter went further than a stale example: it
documented `.` as the index, key or accumulator of an iteration, and iteration
stopped supplying it in v0.15.0 (#368). I proposed rewording it. Ernie:

> Why not delete the invalid example?

It is deleted, in all four places. A key arrives as `_ .0` of a `&&` or `||`
tuple, and a reduce's accumulator is its receiver. The interpreter still
resolves `.`, `..` and `...` against a call's parameter slot, which nothing in
the language fills; removing that is a separate decision and is not made here.

## Still open from 08

Argument schemas in a signature, `(.x <i32>)`, are still not checked.
