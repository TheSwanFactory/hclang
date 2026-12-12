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
.Compose {.a _; Denums.kd_star [a .0, a .1]};
.Quarter (Plane [0, 1, 0, 0]);
.QuarterTurn {.v _; Compose [v, Quarter]};
.Conjugate {.v _; v.conjugate ()};
.Dot {.a _; .u (a .0); .v (a .1);
  Denums.kd_add [Denums.kd_star [X u, X v], Denums.kd_star [Y u, Y v]]};
.Cross {.a _; .u (a .0); .v (a .1);
  (Denums.kd_star [X u, Y v]) - (Denums.kd_star [Y u, X v])};
.Norm2 {.v _; Dot [v, v]};
.Zero {.d _; (d .0) = (d .1)};
.IsRight {.a _; .nu (Norm2 (a .0)); .nv (Norm2 (a .1));
  (((nu .0) .> (nu .1)) ? {((nv .0) .> (nv .1))}) ? {Zero (Dot a)}};
.ScaledRotation {.a _; .u (a .0); .s (a .1);
  (is-count s) ? {
    (s .> 0) ? {
      .t (Denum [0, [s, 0]]);
      (Zero ((Norm2 u) - (Denums.kd_star [t, t]))) ? {[u, s]} : {$!!.not-unit-rotation}
    } : {$!!.not-unit-rotation}
  } : {$!!.not-unit-rotation}};
.RotateScaled {.a _; .v (a .0); .rot (a .1);
  [Compose [v, rot .0], rot .1]};

```
## Quarter turns, metric witnesses and scaled rotations
```
; .a (Plane [3, 4, 0, 0]);
; .b (QuarterTurn a);
; .c (QuarterTurn b);
; .d (QuarterTurn c);
; .closed (Denums.kd_add [Denums.kd_add [Denums.kd_add [a, b], c], d]);
; [[a, b, c, d] & Coordinates, Coordinates (QuarterTurn d), Coordinates closed, [a, b, c, d] & {.v _; Signed (Norm2 v)}, [IsRight [a, b], IsRight [b, c], IsRight [c, d], IsRight [d, a]]]
# [[[3, 4], [-4, 3], [-3, -4], [4, -3]], [3, 4], [0, 0], [25, 25, 25, 25], [<>, <>, <>, <>]]
; .a (Plane [0, 7, 2, 0]);
; .b (QuarterTurn a);
; [Coordinates b, Coordinates (Conjugate a), Signed (Cross [a, b]), IsRight [a, b], IsRight [a, a], IsRight [a, Plane [0, 0, 0, 0]]]
# [[-7, -2], [-2, -7], 53, <>, (), ()]

; .u (Plane [3, 4, 0, 0]);
; .v (Plane [2, 1, 0, 0]);
; .r (ScaledRotation [u, 5]);
; .out (RotateScaled [v, r]);
; .s (Denum [0, [out .1, 0]]);
; [Coordinates (out .0), out .1, Zero ((Norm2 (out .0)) - (Denums.kd_star [Norm2 v, Denums.kd_star [s, s]]))]
# [[2, 11], 5, <>]
; ScaledRotation [Plane [1, 1, 0, 0], 2]
# $!!.not-unit-rotation
; ScaledRotation [Plane [0, 0, 0, 0], 0]
# $!!.not-unit-rotation

```
## Certified unsigned and oriented degree observation

The KD doubling algorithm constructs an angle interval without a
trigonometric oracle. A finite budget of 0..7 gives width at most
90/2^n degrees. The oriented observation uses the sign of the
relative imaginary channel, returning counterclockwise angles in
[0,360). A zero ray is refused.
```
R <- './hc/ratio.hc';
F <- './hc/refinement.hc';
.Whole R.Whole;
.Add R.Add;
.Multiply R.Multiply;
.Subtract R.Subtract;
.half (R.Ratio [1, 0, 2, 0]);
.cw (Plane [0, 0, 0, 1]);
.nonzero {.v _; .n (Norm2 v); (n .0) .> (n .1)};
.negative {.d _; (d .0) .< (d .1)};
.positive {.d _; (d .0) .> (d .1)};
.angle-point {.x _; F.Interval [x,x]};
.quarter-angle {.a _; .v (a .0); .lo (a .1); .w (a .2); .n (a .3);
  (Zero (Y v)) ? {angle-point lo} : {
    (n = 0) ? {F.Interval [lo, Add [lo, w]]} : {
      .sq (Compose [v, v]); .next-w (Multiply [w, half]); .next-n ((n - 1).#);
      (positive (X sq)) ? {
        quarter-angle [sq, lo, next-w, next-n]
      } : {quarter-angle [Compose [sq, cw], Add [lo, next-w], next-w, next-n]}
    }
  }};
.relative-angle {.a _; .raw (a .0); .n (a .1);
  .v ((negative (Y raw)) ? {Conjugate raw} : {raw});
  (Zero (Y v)) ? {
    (negative (X v)) ? {angle-point (Whole 180)} : {angle-point (Whole 0)}
  } : {
    (Zero (X v)) ? {angle-point (Whole 90)} : {
      (negative (X v)) ? {
        quarter-angle [Compose [v, cw], Whole 90, Whole 90, n]
      } : {quarter-angle [v, Whole 0, Whole 90, n]}
    }
  }};
.Angle {.a _; .u (a .0); .v (a .1); .n (a .2);
  (is-count n) ? {
    (n .<= 7) ? {
      ((nonzero u) ? {nonzero v}) ? {
        relative-angle [Compose [Conjugate u, v], n]
      } : {$!!.zero-ray}
    } : {$!!.angle-budget}
  } : {$!!.angle-budget}};
.OrientedAngle {.a _; .i (Angle a); .raw (Compose [Conjugate (a .0),a .1]);
  (negative (Y raw)) ? {F.Interval [Subtract [Whole 360,i .1],Subtract [Whole 360,i .0]]} : {i}};
; .axis (Plane [1,0,0,0]);
; [F.Bounds (Angle [axis,Plane [3,4,0,0],7]), F.Bounds (OrientedAngle [axis,Plane [0,0,0,1],7])]
# [[3375/64, 855/16], [270, 270]]
; .axis (Plane [1,0,0,0]);
; [F.Bounds (OrientedAngle [axis,Plane [0,4,3,0],7]),F.Bounds (OrientedAngle [axis,Plane [0,0,1,0],7])]
# [[2025/16, 8145/64], [180, 180]]

```
## Requested-precision degree observation

The same doubling construction has width at most 90/2^k degrees
after k steps. Compute k from a positive requested tolerance instead
of asking the caller to guess a budget. The explicit ten-step
execution guard protects resources because raw KD loads grow rapidly;
a request outside that envelope is refused, not returned as a
converged observation. The mathematical rate is independent of the guard.
```
.AngleTo {.a _; .u (a .0); .v (a .1); .tol (a .2);
  ((nonzero u) ? {nonzero v}) ? {
    (R.Less [Whole 0,tol]) ? {
      .n (F.RateSteps [Whole 90,tol]);
      (n .<= 10) ? {
        .i (relative-angle [Compose [Conjugate u,v],n]);
        (F.Within [i,tol]) ? {[“converged”,i,n]} : {$!!.angle-rate}
      } : {$!!.angle-resource-bound}
    } : {$!!.invalid-tolerance}
  } : {$!!.zero-ray}};
.OrientedAngleTo {.a _; .r (AngleTo a); .i (r .1);
  .raw (Compose [Conjugate (a .0),a .1]);
  (negative (Y raw)) ? {
    [r .0,F.Interval [Subtract [Whole 360,i .1],Subtract [Whole 360,i .0]],r .2]
  } : {r}};
; .axis (Plane [1,0,0,0]); .v (Plane [3,4,0,0]);
; .r (AngleTo [axis,v,Whole 2]); .s (AngleTo [axis,v,R.Ratio [1,0,4,0]]);
; [r .0,s .0,F.Nested [r .1,s .1],F.Within [s .1,R.Ratio [1,0,4,0]],r .2,s .2]
# [“converged”, “converged”, <>, <>, 6, 9]
; .axis (Plane [1,0,0,0]); .r (OrientedAngleTo [axis,Plane [0,0,0,1],Whole 1]);
; F.Bounds (r .1)
# [270, 270]
; AngleTo [Plane [1,0,0,0],Plane [1,1,0,0],R.Ratio [1,0,1000,0]]
# $!!.angle-resource-bound
