#!/usr/bin/env hc
```
# Finite planar rotation over Denums (Figure 017.13)

A plane state is a four-load D2 KD Denum [x+,y+,x−,y−]. Its signed
coordinates are read only at the boundary. Composition is KD product.
The Euclidean dot product and squared norm are explicit observers of
the two D1 coordinates. This admits the planar metric, not a physical
continuum or an arbitrary-angle degree observer.

A scaled rotation [u,s] represents u/s with s a positive Count and
norm2(u)=s². Apply it to a plane state v by constructing [v*u,s].
No normalization by floating point, sine or cosine occurs.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
.is-count {_ ~ (0.<>)};
.is-array {_ ~ ([].<>)};
.Plane {.a _; (is-array a) ? {
  (a.# = 4) ? {Denum [0, a]} : {$!!.invalid-plane}
} : {$!!.invalid-plane}};
.X {.v _; Denum [0, [v .0, v .2]]};
.Y {.v _; Denum [0, [v .1, v .3]]};
.Signed {.d _; (d .0) - (d .1)};
.Coordinates {.v _; [Signed (X v), Signed (Y v)]};
.Compose {.a _; (a .0) * (a .1)};
.Quarter (Plane [0, 1, 0, 0]);
.QuarterTurn {.v _; Compose [v, Quarter]};
.Conjugate {.v _; v.conjugate ()};
.Dot {.a _; .u (a .0); .v (a .1);
  ((X u) * (X v)) + ((Y u) * (Y v))};
.Cross {.a _; .u (a .0); .v (a .1);
  ((X u) * (Y v)) - ((Y u) * (X v))};
.Norm2 {.v _; Dot [v, v]};
.Zero {.d _; (d .0) = (d .1)};
.IsRight {.a _; (Zero (Norm2 (a .0))) ? {()} : {
  (Zero (Norm2 (a .1))) ? {()} : {Zero (Dot a)}}};
.ScaledRotation {.a _; .u (a .0); .s (a .1);
  (is-count s) ? {
    (s .> 0) ? {
      .t (Denum [0, [s, 0]]);
      (Zero ((Norm2 u) - (t * t))) ? {[u, s]} : {$!!.not-unit-rotation}
    } : {$!!.not-unit-rotation}
  } : {$!!.not-unit-rotation}};
.RotateScaled {.a _; .v (a .0); .rot (a .1);
  [Compose [v, rot .0], rot .1]};

```
## Quarter turns, closure, and right angles

An oblique vector and its three successive quarter turns close a square.
The dot products vanish, squared lengths agree and the fourth turn
returns the original signed coordinates.
```
; .a (Plane [3, 4, 0, 0]);
; .b (QuarterTurn a);
; .c (QuarterTurn b);
; .d (QuarterTurn c);
; .closed (((a + b) + c) + d);
; [[a, b, c, d] & Coordinates, Coordinates (QuarterTurn d), Coordinates closed, [a, b, c, d] & {.v _; Signed (Norm2 v)}, [IsRight [a, b], IsRight [b, c], IsRight [c, d], IsRight [d, a]]]
# [[[3, 4], [-4, 3], [-3, -4], [4, -3]], [3, 4], [0, 0], [25, 25, 25, 25], [<>, <>, <>, <>]]
; .a (Plane [0, 7, 2, 0]);
; .b (QuarterTurn a);
; [Coordinates b, Coordinates (Conjugate a), Signed (Cross [a, b]), IsRight [a, b], IsRight [a, a], IsRight [a, Plane [0, 0, 0, 0]]]
# [[-7, -2], [-2, -7], 53, <>, (), ()]

```
## Non-quarter rotation with exact scale certificate

The integer ray (3,4) has length five, so (3+4i)/5 is a unit rotation.
Multiplication acts on an oblique vector (2,1), producing numerator
(2,11) with denominator five. Check squared length using native D1
multiplication, not a host quotient.
```
; .u (Plane [3, 4, 0, 0]);
; .v (Plane [2, 1, 0, 0]);
; .r (ScaledRotation [u, 5]);
; .out (RotateScaled [v, r]);
; .s (Denum [0, [out .1, 0]]);
; [Coordinates (out .0), out .1, Zero ((Norm2 (out .0)) - ((Norm2 v) * (s * s)))]
# [[2, 11], 5, <>]
; ScaledRotation [Plane [1, 1, 0, 0], 2]
# $!!.not-unit-rotation
; ScaledRotation [Plane [0, 0, 0, 0], 0]
# $!!.not-unit-rotation
