#!/usr/bin/env hc
```
# Complex numbers and linear geometry

Concepts from 017.09 — Recount: The Concept Bar.

For the four-slot signed Denum product, place real and imaginary parts in slots
zero and one. Slots two and three hold their opposed orientations. Other
examples use Denum loads as coordinates or coefficients.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
G <- './hc/rotation.hc';
L <- './hc/linear.hc';
R <- './hc/ratio.hc';
F <- './hc/refinement.hc';
V <- './hc/refinable.hc';
.Whole R.Whole;
.Ratio R.Ratio;
.Value R.Value;
.Equal R.Equal;
.Less R.Less;
.Multiply R.Multiply;
.Negate R.Negate;
.loads {Denum [0, _]};
.argand {.z _; [(z .0) - (z .2), (z .1) - (z .3)]};
.norm2 {.v _; ((v .0) ** 2) + ((v .1) ** 2)};
.dot {.ab _; .a (ab .0); .b (ab .1); Denums.kd_add [Denums.kd_add [Denums.kd_star [a .0, b .0], Denums.kd_star [a .1, b .1]], Denums.kd_star [a .2, b .2]]};

```
## M5 — Complex number, conjugate, modulus and argument

Use native signed coordinate projections, conjugation and KD product.
Angle is a certified counterclockwise degree enclosure from the real axis.
The zero vector has no argument.
```
.failed {.v _; ((v $!{“$failed”}) = “$failed”)};
.observed-from {.a _; .xs (a .0); .i (a .1); .acc (a .2);
  (i = xs.#) ? {acc} : {
    .obs (xs (.0 + i));
    (failed obs) ? {obs} : {
      ((obs .0) = “converged”) ? {observed-from [xs,i + 1,acc + [obs .1]]} : {$!!.observation-not-converged}
    }
  }};
.Observations {.xs _; observed-from [xs,0,[]]};
.ComplexObserveTo {.a _; .z (a .0); .d (G.Norm2 z); .n ((G.Signed d).#);
  (n = 0) ? {$!!.zero-argument} : {
    .theta (G.OrientedAngleTo [G.Plane [1,0,0,0],z,a .2]);
    (failed theta) ? {theta} : {
      .i (V.ReadTo [V.Root n,a .1]);
      (failed i) ? {i} : {[z,G.Conjugate z,G.Compose [z,G.Conjugate z],i .1,theta .1]}
    }
  }};
.ComplexObserve {.z _; ComplexObserveTo [z,Ratio [1,0,8,0],Ratio [45,0,64,0]]};
; .a (ComplexObserve (G.Plane [3,4,0,0])); .b (ComplexObserve (G.Plane [0,4,3,0]));
; [G.Coordinates (a .0),G.Coordinates (a .1),G.Coordinates (a .2),F.SqrtEncloses [Whole 25,a .3],G.Coordinates (b .0),G.Coordinates (b .1),G.Coordinates (b .2),F.SqrtEncloses [Whole 25,b .3],F.Bounds (a .4),F.Bounds (b .4)]
# [[3, 4], [3, -4], [25, 0], <>, [-3, 4], [-3, -4], [25, 0], <>, [3375/64, 855/16], [2025/16, 8145/64]]
; ComplexObserve (G.Plane [0,0,0,0])
# $!!.zero-argument
; .z (G.Plane [1,1,0,0]); .a (ComplexObserveTo [z,Ratio [1,0,4,0],Whole 1]); .b (ComplexObserveTo [z,Ratio [1,0,16,0],Ratio [1,0,4,0]]);
; [F.SqrtEncloses [Whole 2,b .3],F.Nested [a .3,b .3],F.Within [b .3,Ratio [1,0,16,0]],F.Bounds (b .4)]
# [<>, <>, <>, [45, 45]]
; ComplexObserveTo [G.Plane [1,1,0,0],Whole 0,Whole 1]
# $!!.invalid-tolerance
; ComplexObserveTo [G.Plane [1,1,0,0],Whole 1,Whole 0]
# $!!.invalid-tolerance
; ComplexObserveTo [G.Plane [1,1,0,0],Whole 1,Ratio [1,0,1000,0]]
# $!!.angle-resource-bound
```
## M6 — Euler form, de Moivre, and roots of unity

Use i = exp(iπ/2). Repeated native Denum multiplication gives the four powers
predicted by exp(ikπ/2).
```
; .i (loads [0, 1, 0, 0]);
; .i2 (Denums.kd_star [i, i]);
; .i3 (Denums.kd_star [i2, i]);
; .i4 (Denums.kd_star [i3, i]);
; [argand i, argand i2, argand i3, argand i4]
# [[0, 1], [-1, 0], [0, -1], [1, 0]]

```
## M7 — Matrix, determinant, inverse and transformation
```
; .m (L.Matrix [[2,1],[1,3]]); .v (L.Vector [4,3]); .inv (L.Inverse m);
; [Value (L.Determinant m),L.Read (L.Apply [m,v]),L.ReadMatrix inv,L.Read (L.Apply [inv,L.Apply [m,v]])]
# [5, [11, 13], [[3/5, -1/5], [-1/5, 2/5]], [4, 3]]
; .m (L.Matrix [[1,2,0],[0,1,1],[2,0,1]]); .v (L.Vector [2,1,3]); .inv (L.Inverse m);
; [Value (L.Determinant m),L.Read (L.Apply [m,v]),L.Read (L.Apply [inv,L.Apply [m,v]]),L.ReadMatrix (L.Compose [m,inv])]
# [5, [4, 4, 7], [2, 1, 3], [[1, 0, 0], [0, 1, 0], [0, 0, 1]]]
; L.Inverse (L.Matrix [[1,2],[2,4]])
# $!!.singular-matrix
; .m [[Whole 2,Negate (Whole 1)],[Whole 1,Whole 2]]; .v [Negate (Whole 1),Whole 3]; .inv (L.Inverse m);
; [Value (L.Determinant m),L.Read (L.Apply [m,v]),L.Read (L.Apply [inv,L.Apply [m,v]])]
# [5, [-5, 5], [-1, 3]]
```
## M12 — Dot and cross products, line and plane
```
; .x (L.Vector [2,1,0]); .y (L.Vector [1,0,1]); .n (L.Cross [x,y]);
; [L.Read n,Value (L.Dot [x,n]),Value (L.Dot [y,n]),L.Read (L.LinePoint [x,y,Whole 2])]
# [[1, -2, -1], 0, 0, [4, 1, 2]]
; .o (L.Vector [1,2,3]); .u (L.Vector [1,0,0]); .v (L.Vector [0,1,0]); .p (L.PlanePoint [o,u,v,Whole 4,Negate (Whole 2)]);
; [L.Read p,L.PlaneContains [o,u,v,p],L.PlaneContains [o,u,v,L.Vector [5,0,4]],L.Read (L.LinePoint [o,u,Whole 2])]
# [[5, 0, 3], <>, (), [3, 2, 3]]
.PlaneIntersection {.a _; .o (a .0); .d (a .1); .p (a .2); .n (a .3);
  .den (L.Dot [n,d]);
  (Equal [den,Whole 0]) ? {$!!.parallel-line-plane} : {
    .t (R.Divide [L.Dot [n,L.ZipSubtract [p,o]],den]);
    [t,L.LinePoint [o,d,t]]
  }};
; .a (PlaneIntersection [L.Vector [0,0,0],L.Vector [1,2,3],L.Vector [0,0,6],L.Vector [0,0,1]]);
; [Value (a .0),L.Read (a .1)]
# [2, [2, 4, 6]]
```
## M13 — Polar coordinates

Return a certified radius and oriented angle. For integer radius
unit directions, construct exact rational cosine and sine and
reconstruct both signed coordinates from the scaled direction.
PolarTo normalizes a lattice ray with a refinable radius. Its last
pair checks radius times the normalized ray, not inverse polar
transformation from an angle. General angle-to-trig remains open.
PolarDirectionTo shares the same observation path but omits the two
costly reconstruction reads when only the angle and direction are
being tested. The full reconstruction is exercised separately.
```
.Polar {.a _; .z (a .0); .radius (a .1); .r (Whole radius);
  .d (G.Norm2 z); .target (R.Pack [d,Denum [0,[1,0]]]);
  ((Less [Whole 0,r]) ? {Equal [target,Multiply [r,r]]}) ? {
    .x (R.Pack [G.X z,Denum [0,[radius,0]]]); .y (R.Pack [G.Y z,Denum [0,[radius,0]]]);
    [r,G.OrientedAngle [G.Plane [1,0,0,0],z,7],[x,y],[Multiply [r,x],Multiply [r,y]]]
  } : {$!!.invalid-polar-radius}};
; .a (Polar [G.Plane [3,4,0,0],5]); .b (Polar [G.Plane [0,0,3,4],5]);
; [Value (a .0),F.Bounds (a .1),(a .2) & Value,(a .3) & Value,F.Bounds (b .1),(b .3) & Value]
# [5, [3375/64, 855/16], [3/5, 4/5], [3, 4], [14895/64, 3735/16], [-3, -4]]
; Polar [G.Plane [3,4,0,0],4]
# $!!.invalid-polar-radius

.polar-expressions {.z _; .n ((G.Signed (G.Norm2 z)).#);
  .radius (V.Root n); .x (V.Exact (R.Pack [G.X z,Denum [0,[1,0]]])); .y (V.Exact (R.Pack [G.Y z,Denum [0,[1,0]]]));
  [radius,V.Divide [x,radius],V.Divide [y,radius]]};
.polar-direction {.a _; .z (a .0); .tol (a .1); .n ((G.Signed (G.Norm2 z)).#);
  (n = 0) ? {$!!.zero-argument} : {
    .angle (G.OrientedAngleTo [G.Plane [1,0,0,0],z,a .2]);
    (failed angle) ? {angle} : {
      .expr (polar-expressions z);
      .reads (Observations [V.ReadTo [expr .0,tol],V.ReadTo [expr .1,tol],V.ReadTo [expr .2,tol]]);
      (failed reads) ? {reads} : {[reads .0,angle .1,[reads .1,reads .2],expr]}
    }
  }};
.PolarDirectionTo {.a _; .r (polar-direction a);
  (failed r) ? {r} : {[r .0,r .1,r .2]}};
.PolarTo {.a _; .r (polar-direction a);
  (failed r) ? {r} : {
    .expr (r .3); .radius (expr .0); .tol (a .1);
    .reads (Observations [V.ReadTo [V.Multiply [radius,expr .1],tol],V.ReadTo [V.Multiply [radius,expr .2],tol]]);
    (failed reads) ? {reads} : {[r .0,r .1,r .2,reads]}
  }};
; .z (G.Plane [1,1,0,0]); .tol (Ratio [1,0,2,0]); .p (PolarTo [z,tol,Whole 1]); .point (F.Interval [Whole 1,Whole 1]);
; [F.SqrtEncloses [Whole 2,p .0],F.Bounds (p .1),F.Within [(p .2) .0,tol],F.Nested [(p .3) .0,point],F.Nested [(p .3) .1,point]]
# [<>, [45, 45], <>, <>, <>]
; PolarTo [G.Plane [0,0,0,0],Whole 1,Whole 1]
# $!!.zero-argument
; .z (G.Plane [0,1,2,0]); .p (PolarDirectionTo [z,Whole 1,Whole 2]); .a (p .1);
; [Less [Whole 150,a .0],Less [a .1,Whole 180],Less [((p .2) .0) .1,Whole 0],Less [Whole 0,((p .2) .1) .0]]
# [<>, <>, <>, <>]
; .z (G.Plane [0,0,2,1]); .p (PolarDirectionTo [z,Whole 1,Whole 2]); .a (p .1);
; [Less [Whole 180,a .0],Less [a .1,Whole 225],Less [((p .2) .0) .1,Whole 0],Less [((p .2) .1) .1,Whole 0]]
# [<>, <>, <>, <>]
; PolarTo [G.Plane [1,1,0,0],Whole 0,Whole 1]
# $!!.invalid-tolerance
; PolarTo [G.Plane [1,1,0,0],Whole 1,Whole 0]
# $!!.invalid-tolerance
; PolarTo [G.Plane [1,1,0,0],Whole 1,Ratio [1,0,1000,0]]
# $!!.angle-resource-bound
```
## M16 — Ellipse and hyperbola

Generate ordered rational points and verify the defining equations.
The hyperbola pole is refused. For parameter t approaching one from
below, observe the exact separation from the positive asymptote y=b*x/a.
```
; .a (Whole 5); .b (Whole 3); .t (Ratio [1,0,2,0]); .p (L.ConicPoint [a,b,t,0]);
; [L.Read p,Value (L.ConicValue [a,b,p,0])]
# [[3, 12/5], 1]
; .a (Whole 3); .b (Whole 4); .p (L.ConicPoint [a,b,Ratio [1,0,2,0],1]);
; [L.Read p,Value (L.ConicValue [a,b,p,1])]
# [[5, 16/3], 1]
; L.ConicPoint [Whole 3,Whole 4,Whole 1,1]
# $!!.conic-pole

```
## M16 — Ordered conic traces and hyperbola asymptote

Construct several points on each curve. For the positive hyperbola
branch, test the distance in the y direction from its asymptote
at t=1/2 and t=3/4, with the axes fixed.
```
.AsymptoteGap {.a _; .u (a .0); .v (a .1); .t (a .2);
  .p (L.ConicPoint [u,v,t,1]); R.Subtract [Multiply [R.Divide [v,u],p .0],p .1]};
; .a (Whole 3); .b (Whole 4);
; [Value (AsymptoteGap [a,b,Ratio [1,0,2,0]]),Value (AsymptoteGap [a,b,Ratio [3,0,4,0]])]
# [4/3, 4/7]
; .a (Whole 5); .b (Whole 3);
; [Ratio [0,1,2,0],Whole 0,Ratio [1,0,2,0]] & {.t _; L.Read (L.ConicPoint [a,b,t,0])}
# [[3, -12/5], [5, 0], [3, 12/5]]
