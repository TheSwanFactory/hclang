#!/usr/bin/env hc
```
Units of measure (#362)

These examples are the executable acceptance corpus for the units MVP. An
alphabetic property on an exact decimal builds an inert typed number: it renders
as written, compares structurally, and refuses every arithmetic operation.

Syntax
```
; 9.8.m
# 9.8.m
; 0.10.USD
# 0.10.USD
; 9.8.metres
# 9.8.metres
; 9.8.M
# 9.8.M
```
A unit segment may carry an integer exponent, and further segments compose
```
; 9.8.m2
# 9.8.m2
; 9.8.m.s-1
# 9.8.m.s-1
; 9.8.kg.m.s-2
# 9.8.kg.m.s-2
; 9.8.m.s
# 9.8.m.s
```
The equality ladder: a unit is part of the value, and `==` also compares the
magnitude's rung
```
; 9.8.m = 9.8.m
# <>
; 9.80.m = 9.8.m
# <>
; 9.8.m == 9.8.m
# <>
; 9.80.m == 9.8.m
# <>
; 9.8.m = 9.8.kg
# ()
; 9.8.m = 9.8
# ()
```
A Count literal has no unit suffix: `3.m` reads a missing property, so comparing
it propagates that failure rather than answering nil. Use `3.0.m` for a typed
number.
```
; 3.m == 3.0.m
# $!.name-missing “...
```
`===` asks for the same frame, and an atom owns no identity, so it is `==`:
different units are never the same (#358)
```
; 9.8.m === 9.8.kg
# ()
```
Equality is spelling, not dimension: no segment is reordered, no exponent folded
```
; 9.8.m.s-1 = 9.8.m.s-1
# <>
; 9.8.m.s-1 = 9.8.s-1.m
# ()
; 9.8.m2 = 9.8.m.m
# ()
```
Composition refuses, including same-unit
```
; 9.8.m + 1.2.m
# $!.numeric-domain + FrameTypedNumber FrameTypedNumber
; 9.8.m - 1.2.m
# $!.numeric-domain - FrameTypedNumber FrameTypedNumber
; 9.8.m.s-1 + 1.0.m.s-1
# $!.numeric-domain + FrameTypedNumber FrameTypedNumber
; 9.8.m + 1
# $!.numeric-domain + FrameTypedNumber FrameCount
; 1 + 9.8.m
# $!.numeric-domain + FrameCount FrameTypedNumber
; 9.8.m 2
# $!.numeric-domain * FrameTypedNumber FrameCount
; 9.8.m / 2
# $!.numeric-domain / FrameTypedNumber FrameCount
; 9.8.m %% 2
# $!.numeric-domain %% FrameTypedNumber FrameCount
; 9.8.m ** 2
# $!.numeric-domain ** FrameTypedNumber FrameCount
; 9.8.m.< 10.2.m
# $!.numeric-domain < FrameTypedNumber FrameTypedNumber
; 9.8.m“Hi”
# $!.repetition-domain FrameTypedNumber
; -(9.8.m)
# $!.numeric-domain unary- FrameTypedNumber
```
Unary `+` changes nothing, so it does not refuse
```
; + 3.5.m
# 3.5.m
```
Boundaries that do not move
```
; 9.8.5
# 9.8.5
; 100.kg
# $!.name-missing “$:FrameCount...
; (1 / 3).m
# $!.name-missing “$:FrameRational...
; (1 / 2.0).m
# $!.name-missing “$:FrameNumber...
; 1.408.055.m
# $!.name-missing “$:FrameSequence...
; 9.8.m.5
# $!.name-missing “$:FrameTypedNumber...
; 9.8.m.2s
# $!.name-missing “$:FrameTypedNumber...
; 9.8.m.s_1
# $!.name-missing “$:FrameTypedNumber...
; -9.8.m
# $!.numeric-domain unary- FrameTypedNumber
