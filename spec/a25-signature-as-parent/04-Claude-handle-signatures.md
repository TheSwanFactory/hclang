# 04: A Signature Held Under a Name

**Author:** Claude, recording Ernie's ruling of 2026-12-19\
**Status:** Ruled and implemented in v0.67.3. Questions 1 to 8 of 03 remain
open.\
**Answers:** [03](03-Claude-open-questions.md), question 9.

## Ruling

On question 9, whether the handle fix waits for the other rulings:

> Fix Q9 on 631

## The fix

`ClosureSignature.from` and `duplicateName` read the frame `^` hands them
through `referent()`. A handle answers its target and any other frame answers
itself, so a written signature is unchanged and a named one is now the frame it
names. The signature keeps that target as its written frame, so its schemas ride
along as for a literal.

Measured on this branch:

```hc
; .counted [.a <0.<>>];
; .numeric (counted ^ {a - a}); [numeric 7, numeric “x”, numeric ()]
# [0, $!invalid-argument-list ($!.type-error .a <(0).<>> “x”;), $!invalid-argument-list ($!missing-required-argument .a;)]
; (counted ^ {0}) “x”
# $!invalid-argument-list ($!.type-error .a <(0).<>> “x”;)
; .pair [.s, .ways 2]; .f (pair ^ {[s, ways]}); [f [1], f [1, 3], f (.ways 5, 1)]
# [[1, 2], [1, 3], [1, 5]]
; .dup [.a, .a]; dup ^ {a}
# $!.duplicate-argument-name .a
; .n 5; (n ^ {1}) 3
# 1
```

On v0.67.2, 01 measured `numeric “x”` as `$!.name-missing` and
`(counted ^ {0}) “x”` as `0`. The last line shows that a named value which
declares no name is still no signature.

## What this does not settle

The signature is still a private copy of the frame, not the closure's parent:
`numeric.^` is not a reader, and two closures built from `counted` do not yet
share it by identity. Those are questions 1 and 2 of 03.
