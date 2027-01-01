#!/usr/bin/env hc
```
An Anum is one magnitude plus a unit direction given by signed fractions.
It is the lossy projection described in spec/a14-zenum/06.

Rank 2 is magnitude + unit complex (two signed fractions).
Rank 3 is magnitude + unit quaternion (four signed fractions).
The principal argument is a derived reading, not the stored form.

This is a minimal sketch: construction from a signed residual pair,
normalisation, argument extraction via a simple atan2 stand-in,
and opposite (negation of every fraction).
Full arithmetic and higher-rank cases are left open.
```

.is-count {_ ~ (0.<>)};
.is-array {_ ~ ([].<>)};

```
A unit direction is an array of signed integers that sum in squares to a
positive Count. The magnitude is kept separate.
```
.norm2 {.w _; .acc [.t 0; .apply_ {@t ((_^ .t) + (_ * _))};]; (w | acc) .t};
.unit-of {.w _;
  .n (norm2 w);
  (n = 0) ? {w} : {w & {(_ * 1000) / n}}};
.negate-dir {.w _; w & {(0 - _)}};

```
Minimal atan2 stand-in for demonstration: returns a Count standing for the
quadrant-aware argument in units of π/4. Not a real floating-point atan2.
```
.arg-of {.a _; .x (a .0); .y (a .1);
  (x = 0) ? {(y .> 0) ? {2} : {(y .< 0) ? {6} : {0}}} : {
    (y = 0) ? {(x .> 0) ? {0} : {4}} : {
      ((x .> 0) ? {1} : {0}) + ((y .> 0) ? {0} : {4})}}};

.anum-class [
    .*% 0;
    .magnitude 1;
    .direction [];
    .## {.d _^; d .magnitude};
    .argument {.d _^; .dir (d .direction);
      (dir.# .< 2) ? {0} : {arg-of [dir .0, dir .1]}};
    .opposite {.d _^;
      .o_ [.magnitude (d .magnitude); .direction (negate-dir (d .direction));];
      .o_.^ anum-class; o_};
    .toText {.d _^;
      “Anum ” [d .magnitude, d .direction]};
  ];

.Anum {.a _;
  (is-array a) ? {
    .mag (a .0);
    .dir (a .1);
    .n (norm2 dir);
    (n = 0) ? {$!!.invalid-anum} : {
      .u (unit-of dir);
      .d_ [.magnitude mag; .direction u;];
      .d_.^ anum-class;
      d_
    }
  } : {$!!.invalid-anum}};

```
Construction and readings.
```
; .a (Anum [5, [3, 4]]);
; [“” a, a.##, a.argument ()]
# [“Anum [5, [600, 800]]”, 5, 1]

; .b (Anum [1, [1, 0]]);
; b.argument ()
# 0

; .c (Anum [1, [0, 1]]);
; c.argument ()
# 2

; .d (Anum [1, [-1, 0]]);
; d.argument ()
# 4

; “” (a.opposite ())
# “Anum [5, [-600, -800]]”

; Anum [1, [0, 0]]
# $!!.invalid-anum
