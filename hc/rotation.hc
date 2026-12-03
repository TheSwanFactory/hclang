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
.IsRight {.a _; .nu (Norm2 (a .0)); .nv (Norm2 (a .1));
  (((nu .0) .> (nu .1)) ? {((nv .0) .> (nv .1))}) ? {Zero (Dot a)}};
.ScaledRotation {.a _; .u (a .0); .s (a .1);
  (is-count s) ? {
    (s .> 0) ? {
      .t (Denum [0, [s, 0]]);
      (Zero ((Norm2 u) - (t * t))) ? {[u, s]} : {$!!.not-unit-rotation}
    } : {$!!.not-unit-rotation}
  } : {$!!.not-unit-rotation}};
.RotateScaled {.a _; .v (a .0); .rot (a .1);
  [Compose [v, rot .0], rot .1]};
