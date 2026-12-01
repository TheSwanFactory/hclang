#!/usr/bin/env hc
```
FOIST 19a — executable operator/observer witnesses

The raw Denum observer returns Count and ordered load magnitudes;
the routed observers accumulate nonnegative weights by path. Appending a
load may change its orientation half. Cart preserves ordered pairing;
weighted Foliation multiplies terminal weights.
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
Routed Magnitude: completed nonnegative load lists.
```
; ([3, 1].##^) & {_}
# [3, 1]
; ([3, 1, 5].##^) & {_}
# [3, 1, 5, 0]
; ([].##^) & {_}
# [1]
; (([].###).##^) & {_}
# []

```
Scalar Denumeration reads Size, not signed numerical value.
```
; “” (0 - 2).###
# “Denum(2,[2])”
; ((0 - 2).##^) & {_}
# [2]
; ((7 / 2).##^) & {_}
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
; [1, 2] * [3, 4]
# [[3, 4], [6, 8]]

```
Flop is constructive: a receiver's Count phase can change the result
without changing the receiver's loads.
```
; ([3, 1].### + [1, 2].###) & {_}
# [4, 3]
; ((([3, 1].###) 0) + [1, 2].###) & {_}
# [5, 2]

```
Mixed scalar Flop follows numeric Apply; subtracting a non-Denum refuses.
```
; [3 + [2, 5], 1 + [2], 5 - ([3, 1].###), 0 - ([3, 1].###)]
# [30, 2, 15, 0]
; ([3, 1].###) - [1, 2]
# $!.flop-domain -

```
KD multiplication is the routed reading of weighted Foliation.
The Count is the number of terminal deposits.
```
; “” (([0, 1] * [0, 1]).##^)
# “Denum(4,[1, 0])”
; (([0, 1] * [0, 1]).##^) & {_}
# [1, 0]

```
Standalone modulo remains.
```
; 5 %% 2
# 1
