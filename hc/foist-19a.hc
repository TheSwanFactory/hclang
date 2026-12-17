#!/usr/bin/env hc
```
FOIST 19a — executable operator/observer witnesses

The raw Denum observer returns Count and ordered load magnitudes;
signed arithmetic completes orientation halves only when needed. Cart preserves ordered pairing;
Star constructs joint encounters.
```

```
Third hash: raw Denum, including the canonical zero-arity state.
```
; “” [3, 1].###
# “Denum(2,[3, 1])”
; “” [3, 1, 5].###
# “Denum(3,[3, 1, 5])”
; “” [].###
# “Denum(0,[])”

```
Raw Magnitude: nonnegative load lists without completion.
```
; ([3, 1].###) & {_}
# [3, 1]
; ([3, 1, 5].###) & {_}
# [3, 1, 5]
; ([].###) & {_}
# []
; (([].###).###) & {_}
# []

```
Scalar Denumeration reads Size, not signed numerical value.
```
; “” (0 - 2).###
# “Denum(1,[2])”
; ((0 - 2).###) & {_}
# [2]
; ((7 / 2).###) & {_}
# [3]
; “” (1 / 2).###
# “Denum(0,[])”

```
Flop and structural Cartesian product are distinct.
```
; [1, 2] + [3, 4]
# [1, 2, 3, 4]
; [1, 2] &|& [3, 4]
# [[1, 3], [1, 4], [2, 3], [2, 4]]
; (([1, 2] * [3, 4]).###) & {_}
# [3, 4, 6, 8]

```
Natural Denum addition concatenates loads. A rank-zero Apply first appends one
load, the Size of what it is handed: zero has Size one.
```
; ([3, 1].### + [1, 2].###) & {_}
# [3, 1, 1, 2]
; “” ((([3, 1].###) 0) + [1, 2].###)
# “Denum(5,[3, 1, 1, 1, 2])”

```
Mixed scalar Flop follows numeric Apply; subtraction outside numeric or Denum pairs refuses.
```
; [3 + [2, 5], 1 + [2]]
# [30, 2]
; 5 - ([3, 1].###)
# $!.flop-domain -
; 0 - ([3, 1].###)
# $!.flop-domain -
; ([3, 1].###) - [1, 2]
# $!.flop-domain -

```
Two raw-shadow Denums multiply by the ordered numerical tensor.
The Count is the number of emitted loads.
```
; “” (([0, 1].###) * ([0, 1].###))
# “Denum(4,[1, 1, 1, 1])”
; (([0, 1].###) * ([0, 1].###)) & {_}
# [1, 1, 1, 1]

```
Standalone modulo remains.
```
; 5 %% 2
# 1
