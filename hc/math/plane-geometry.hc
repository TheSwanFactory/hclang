#!/usr/bin/env hc
```
# Plane geometry, turns, and coordinates

Concepts from 017.09 — Recount: The Concept Bar.

A point is recorded by two coordinate loads on a nonnegative grid. When the
construction crosses an axis, the coordinate operations produce signed HC
numbers. Angle Denums count degrees.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
R <- './hc/ratio.hc';
G <- './hc/rotation.hc';
F <- './hc/refinement.hc';
L <- './hc/linear.hc';
V <- './hc/refinable.hc';
.Whole R.Whole;
.Ratio R.Ratio;
.Add R.Add;
.Subtract R.Subtract;
.Multiply R.Multiply;
.Divide R.Divide;
.Equal R.Equal;
.Less R.Less;
.Value R.Value;
.point {Denum [0, _]};
.tally {Denum [0, [_]]};
.xy {_ & {_}};
.signed-tally {Denum [0, [_, 0]]};
.read-signed {.d _; (d .0) - (d .1)};
.vector {.p _; [signed-tally (p .0), signed-tally (p .1)]};
.translate {.pair _; .p (pair .0); .offset (pair .1);
  [(p .0) - (offset .0), (p .1) - (offset .1)]};
.reflect {.v _; [(signed-tally 0) - (v .0), v .1]};
.delta {.ab _; .a (ab .0); .b (ab .1); [(b .0) - (a .0), (b .1) - (a .1)]};
.norm2 {.v _; ((v .0) ** 2) + ((v .1) ** 2)};
.distance2 {.ab _; norm2 (delta ab)};
.dot {.ab _; .a (ab .0); .b (ab .1); Denums.kd_add [Denums.kd_star [a .0, b .0], Denums.kd_star [a .1, b .1]]};

```
## C31, E29 — Orientation and triangle congruence

Use three ordered edge states closing at their starting point.
The SSS criterion compares the multiset of squared side lengths, independent of starting vertex or traversal direction. Refuse open or collinear edge lists. Test invalidity first: HC's fallback
operator must not treat a valid nil (non-congruence) as an invalid triangle.
```
.edge-lengths {_ & {.v _; .n (G.Norm2 v); R.Pack [n,Denum [0,[1,0]]]}};
.triangle-ok {.xs _; (xs.# = 3) ? {
  .sum (Denums.kd_add [Denums.kd_add [xs .0,xs .1],xs .2]);
  ((G.Zero (G.Norm2 sum)) ? {((G.Zero (G.Cross [xs .0,xs .1])) ? {0} : {1}) = 1})
}};
.same-lengths {.a _; .x (a .0); .y (a .1);
  (((x |&| y) &| {.p _; (Equal p) ? {[]} : {[1]}}).#) = 0};
.valid-pair {.a _; (triangle-ok (a .0)) ? {triangle-ok (a .1)}};
.Congruent {.a _; .x (a .0); .y (a .1);
  .invalid (((valid-pair a) ? {1} : {0}) = 0);
  invalid ? {$!!.invalid-triangle} : {
    .l (edge-lengths x); .r (edge-lengths y); .u (r .0); .v (r .1); .w (r .2);
    (([[u,v,w],[u,w,v],[v,u,w],[v,w,u],[w,u,v],[w,v,u]] &| {.p _; (same-lengths [l,p]) ? {[1]} : {[]}}).#) .> 0
  }};

; .t [G.Plane [3,0,0,0], G.Plane [0,4,3,0], G.Plane [0,0,0,4]];
; .r (t & G.QuarterTurn);
; .larger (t & {.v _; G.Compose [v,G.Plane [2,0,0,0]]});
; .other [G.Plane [2,0,0,0],G.Plane [0,4,2,0],G.Plane [0,0,0,4]];
; [triangle-ok other,Congruent [t,other],Congruent [other,other]]
# [<>, (), <>]
; [triangle-ok t,triangle-ok larger,G.Coordinates (Denums.kd_add [Denums.kd_add [larger .0,larger .1],larger .2])]
# [<>, <>, [0, 0]]
; [Congruent [t,r], Congruent [t,larger], (edge-lengths t) & Value, (edge-lengths r) & Value, G.Coordinates (Denums.kd_add [Denums.kd_add [r .0,r .1],r .2])]
# [<>, (), [9, 25, 16], [9, 25, 16], [0, 0]]
; .t [G.Plane [5,0,0,0], G.Plane [0,12,5,0], G.Plane [0,0,0,12]];
; [Congruent [t,t & G.QuarterTurn], (edge-lengths t) & Value]
# [<>, [25, 169, 144]]
; .t [G.Plane [3,0,0,0],G.Plane [0,4,3,0],G.Plane [0,0,0,4]];
; [Congruent [t,[t .1,t .2,t .0]],Congruent [t,[t .2,t .1,t .0]]]
# [<>, <>]
; .open [G.Plane [1,0,0,0],G.Plane [0,1,0,0],G.Plane [1,0,0,0]];
; Congruent [open,open]
# $!!.invalid-triangle
; .t [G.Plane [3,0,0,0],G.Plane [0,4,3,0],G.Plane [0,0,0,4]];
; Congruent [t,open]
# $!!.invalid-triangle
.TriangleKind {.t _; (triangle-ok t) ? {
  .ss (edge-lengths t); .a (ss .0); .b (ss .1); .c (ss .2);
  ((Equal [a,b]) ? {Equal [b,c]}) ? {[“equilateral”]} : {
    (((Equal [a,b]) ? {1} : {(Equal [a,c]) ? {1} : {(Equal [b,c]) ? {1} : {0}}}) = 1) ? {[“isosceles”]} : {[“scalene”]}
  }
} : {$!!.invalid-triangle}};
; .t [G.Plane [1,1,0,0],G.Plane [0,0,2,0],G.Plane [1,0,0,1]];
; [TriangleKind t,TriangleKind (t & G.QuarterTurn)]
# [[“isosceles”], [“isosceles”]]
```
## C32, C41 — Compose and decompose a rectangle

Represent each rectangle by four ordered Ratio-coordinate vertices. Cut
at a native coordinate, and verify that the shared edge is oppositely
traversed, the external endpoints join, and the areas compose.
```
.rect {.a _; .x (a .0); .w (a .1); .h (a .2); .right (Add [x, w]);
  [[x, Whole 0], [right, Whole 0], [right, h], [x, h]]};
.rect-area {.p _; .u (L.ZipSubtract [p .1, p .0]); .v (L.ZipSubtract [p .3, p .0]);
  Multiply [u .0, v .1]};
.same-point {.a _; ((Equal [(a .0) .0, (a .1) .0]) ? {Equal [(a .0) .1, (a .1) .1]})};
.CutRectangle {.a _; .w (Whole (a .0)); .h (Whole (a .1)); .cut (Whole (a .2));
  ((Less [Whole 0, cut]) ? {(Less [cut, w]) ? {Less [Whole 0, h]}}) ? {
    .p (rect [Whole 0, w, h]); .l (rect [Whole 0, cut, h]);
    .r (rect [cut, Subtract [w, cut], h]);
    [p, l, r, Equal [rect-area p, Add [rect-area l, rect-area r]],
      same-point [l .1, r .0], same-point [l .2, r .3],
      same-point [p .1, r .1], same-point [p .3, l .3]]
  } : {$!!.invalid-cut}};
; .a (CutRectangle [6,4,2]); .b (CutRectangle [7,3,5]);
; [(a .1) & L.Read, (a .2) & L.Read, Value (rect-area (a .0)), a .3, a .4, a .5, a .6, a .7, Value (rect-area (b .1)), Value (rect-area (b .2)), b .3]
# [[[0, 0], [2, 0], [2, 4], [0, 4]], [[2, 0], [6, 0], [6, 4], [2, 4]], 24, <>, <>, <>, <>, <>, 15, 6, <>]
; CutRectangle [6,4,6]
# $!!.invalid-cut
.TriangleArea {.a _; .u (a .0); .v (a .1); .d (G.Cross [u,v]); .x (R.Pack [d,Denum [0,[1,0]]]);
  Divide [(Less [x,Whole 0]) ? {R.Negate x} : {x},Whole 2]};
.SplitParallelogram {.a _; .u (a .0); .v (a .1); .w (Denums.kd_add [u,v]);
  .p (TriangleArea [u,w]); .q (TriangleArea [w,v]);
  [p,q,Add [p,q],Equal [p,q]]};
; .a (SplitParallelogram [G.Plane [4,0,0,0],G.Plane [1,3,0,0]]);
; [Value (a .0),Value (a .1),Value (a .2),a .3]
# [6, 6, 12, <>]
```
## C57 — Turns

Accumulate quarter turns in degrees. Subtract clockwise and anticlockwise
directions, and reduce a full turn modulo 360.
```
; .quarter (tally 90);
; .half (quarter 90);
; .whole (half 180);
; .back (half - quarter);
; [quarter.##, half.##, whole.##, (whole.##) %% 360, (back .0) - (back .1)]
# [90, 180, 360, 0, 90]

```
## C35 — Parallel and perpendicular directions

Use a zero determinant for parallel vectors and a zero dot product for
perpendicular vectors.
```
; .a (vector [2, 0]);
; .b (vector [7, 0]);
; .c (vector [0, 3]);
; .det ((Denums.kd_star [a .0,b .1]) - (Denums.kd_star [a .1,b .0]));
; .inner (Denums.kd_add [Denums.kd_star [a .0,c .0],Denums.kd_star [a .1,c .1]]);
; [(read-signed det) = 0, (read-signed inner) = 0]
# [<>, <>]

```
## C36, C40 — Regular polygon and Euclidean perimeter

Construct a square by KD quarter turns. The Euclidean squared length is
the signed norm, not the total raw loads. Integral lengths are recovered
by native square comparison; other lengths use certified enclosures.
PerimeterTo requires at least three nonzero edges and exact closure.
The caller supplies a simple polygon; closure alone does not certify
simplicity or exclude self-intersections.
```
.metric-target {.v _; .d (G.Norm2 v); R.Ratio [d .0, d .1, 1, 0]};
.root-from {.a _; .n (a .0); .i (a .1); .q (Whole i); .s (Multiply [q,q]);
  (Equal [s,n]) ? {F.Interval [q,q]} : {
    (Less [n,s]) ? {(F.Refine [F.Interval [Whole 0,q], Ratio [1,0,16,0], 12, F.SqrtStep,n]) .1} : {
      root-from [n,i + 1]
    }
  }};
.SquarePerimeter {.v _; .n (metric-target v);
  ((Less [Whole 0,n]) ? {Less [n,Whole 257]}) ? {
    .b (G.QuarterTurn v); .c (G.QuarterTurn b); .d (G.QuarterTurn c);
    .loop (Denums.kd_add [Denums.kd_add [Denums.kd_add [v,b],c],d]); .i (root-from [n,1]);
    [ [v,b,c,d], loop, F.Interval [Multiply [Whole 4,i .0], Multiply [Whole 4,i .1]], G.IsRight [v,b] ]
  } : {$!!.square-domain}};
; .a (SquarePerimeter (G.Plane [5,0,0,0])); .b (SquarePerimeter (G.Plane [3,4,0,0]));
; [(a .0) & G.Coordinates, G.Coordinates (a .1), F.Bounds (a .2), (b .0) & G.Coordinates, G.Coordinates (b .1), F.Bounds (b .2), b .3]
# [[[5, 0], [0, 5], [-5, 0], [0, -5]], [0, 0], [20, 20], [[3, 4], [-4, 3], [-3, -4], [4, -3]], [0, 0], [20, 20], <>]
; .a (SquarePerimeter (G.Plane [0,6,0,0])); .b (SquarePerimeter (G.Plane [1,1,0,0]));
; [F.Bounds (a .2), Less [Whole 5,(b .2) .0], Less [(b .2) .1,Whole 6], b .3]
# [[24, 24], <>, <>, <>]
; SquarePerimeter (G.Plane [0,0,0,0])
# $!!.square-domain
.perimeter-sum {.a _; .xs (a .0); .i (a .1); .v (a .2);
  (i = xs.#) ? {v} : {perimeter-sum [xs,i + 1,Denums.kd_add [v,xs (.0 + i)]]}};
.failed {.v _; ((v $!{“$failed”}) = “$failed”)};
.PerimeterTo {.a _; .edges (a .0); .tol (a .1); .n (edges.#);
  (n .>= 3) ? {
    (G.Zero (G.Norm2 (perimeter-sum [edges,0,G.Plane [0,0,0,0]]))) ? {
      (((edges &| {.v _; (G.Zero (G.Norm2 v)) ? {[1]} : {[]}}).#) = 0) ? {
        (Less [Whole 0,tol]) ? {perimeter-from [edges,0,Divide [tol,Whole n],F.Interval [Whole 0,Whole 0]]} : {$!!.invalid-tolerance}
      } : {$!!.zero-edge}
    } : {$!!.open-polygon}
  } : {$!!.polygon-bound}};
.perimeter-from {.a _; .xs (a .0); .i (a .1); .tol (a .2); .acc (a .3);
  (i = xs.#) ? {acc} : {
    .n ((G.Signed (G.Norm2 (xs (.0 + i)))).##);
    .r (V.ReadTo [V.Root n,tol]);
    (failed r) ? {r} : {perimeter-from [xs,i + 1,tol,V.IntervalAdd [acc,r .1]]}
  }};
; .edges [G.Plane [3,0,0,0],G.Plane [0,2,0,0],G.Plane [0,0,3,0],G.Plane [0,0,0,2]];
; .r (PerimeterTo [edges,Ratio [1,0,4,0]]);
; [F.Nested [r,F.Interval [Whole 10,Whole 10]],F.Within [r,Ratio [1,0,4,0]]]
# [<>, <>]
; PerimeterTo [[G.Plane [1,0,0,0],G.Plane [0,1,0,0],G.Plane [1,0,0,0]],Whole 1]
# $!!.open-polygon
; PerimeterTo [[G.Plane [1,0,0,0]],Whole 1]
# $!!.polygon-bound
; PerimeterTo [[G.Plane [1,0,0,0],G.Plane [0,0,1,0],G.Plane [0,0,0,0]],Whole 1]
# $!!.zero-edge
; .e [G.Plane [1,0,0,0],G.Plane [0,1,0,0],G.Plane [0,0,1,1]]; .r (PerimeterTo [e,Ratio [1,0,4,0]]);
; [F.Within [r,Ratio [1,0,4,0]],Less [Whole 3,r .0],Less [r .1,Whole 4]]
# [<>, <>, <>]
```
## C37, C38, C39 — Coordinates, translation, and reflection

Translate across both axes by subtracting a displacement. Reflect the original
and translated points in the vertical axis to reach the other two quadrants. The
midpoints of the two reflected pairs lie on the axis of symmetry.
```
; .p (vector [2, 3]);
; .shifted (translate [p, vector [5, 7]]);
; .mirrored (reflect p);
; .other (reflect shifted);
; .sum1 (Denums.kd_add [p .0,mirrored .0]);
; .sum2 (Denums.kd_add [shifted .0,other .0]);
; [[p, mirrored, shifted, other] & {_ & read-signed}, read-signed sum1, read-signed sum2]
# [[[2, 3], [-2, 3], [-3, -4], [3, -4]], 0, 0]

.in-shape {.a _; .p (a .0); .xs (a .1);
  ((xs &| {.q _; (same-point [p,q]) ? {[1]} : {[]}}).#) .> 0};
.SymmetricVertical {.xs _; .miss (xs &| {.p _; .q [R.Negate (p .0),p .1]; (in-shape [q,xs]) ? {[]} : {[1]}});
  (miss.# = 0)};
; .a [[R.Negate (Whole 2),Whole 0],[Whole 2,Whole 0],[Whole 0,Whole 3]];
; [SymmetricVertical a,SymmetricVertical [a .0,a .2]]
# [<>, ()]
```
## E30, E32, E39 — Similarity, Pythagoras, and vector scaling

Construct a right triangle and an enlarged copy using a supplied
positive rational scale. Recover the scale by a ratio of corresponding
edges and check squared lengths and orthogonality.
```
.SimilarRight {.a _; .x (a .0); .y (a .1); .k (a .2);
  .u (L.Vector [x,0]); .v (L.Vector [0,y]); .hyp (L.ZipAdd [u,v]);
  .scaled (L.Scale [k,hyp]); .n (L.Norm2 hyp);
  [hyp, scaled, n, L.Norm2 scaled, Divide [scaled .0,hyp .0],
    Equal [L.Dot [u,v],Whole 0], Equal [n,Add [L.Norm2 u,L.Norm2 v]] ]};
; .a (SimilarRight [3,4,Whole 2]); .b (SimilarRight [5,12,Ratio [3,0,2,0]]);
; [L.Read (a .0), L.Read (a .1), Value (a .2), Value (a .3), Value (a .4), a .5, a .6, Value (b .2), Value (b .3), Value (b .4), b .5, b .6, F.Bounds (root-from [a .2, 1]), F.Bounds (root-from [b .2, 1])]
# [[3, 4], [6, 8], 25, 100, 2, <>, <>, 169, 1521/4, 3/2, <>, <>, [5, 5], [13, 13]]
.SimilarTriangles {.a _; .x (a .0); .y (a .1);
  ((((valid-pair a) ? {1} : {0}) = 0)) ? {$!!.invalid-triangle} : {
    .l (edge-lengths x); .r (edge-lengths y); .u (r .0); .v (r .1); .w (r .2);
    (([[u,v,w],[u,w,v],[v,u,w],[v,w,u],[w,u,v],[w,v,u]] &| {.p _;
      .k (Divide [p .0,l .0]); .scaled (l & {.s _; Multiply [k,s]});
      (same-lengths [scaled,p]) ? {[1]} : {[]}}).#) .> 0
  }};
; .t [G.Plane [3,0,0,0],G.Plane [0,4,3,0],G.Plane [0,0,0,4]];
; .larger (t & {.v _; G.Compose [v,G.Plane [2,0,0,0]]});
; .other [G.Plane [2,0,0,0],G.Plane [0,4,2,0],G.Plane [0,0,0,4]];
; [SimilarTriangles [t,[larger .2,larger .0,larger .1]],SimilarTriangles [t,other]]
# [<>, ()]
; .u (G.Plane [3,4,0,0]); .v (G.QuarterTurn u); .w (Denums.kd_add [u,v]);
; [G.IsRight [u,v],G.Signed (G.Norm2 w),Equal [metric-target w,Add [metric-target u,metric-target v]]]
# [<>, 50, <>]
; .v (G.Plane [1,1,0,0]); .r (V.ReadTo [V.Root ((G.Signed (G.Norm2 v)).##),Ratio [1,0,8,0]]);
; .a (G.OrientedAngleTo [G.Plane [1,0,0,0],v,Whole 1]);
; [F.SqrtEncloses [Whole 2,r .1],F.Bounds (a .1)]
# [<>, [45, 45]]
```
## E38 — Combined rotations and invariance

Compose two native quarter turns and compare with the half-turn
applied directly. The signed norm is preserved.
```
; .v (G.Plane [3,4,0,0]); .w (G.QuarterTurn (G.QuarterTurn v)); .h (G.Compose [v,G.Plane [0,0,1,0]]);
; [G.Coordinates w,G.Coordinates h,G.Signed (G.Norm2 v),G.Signed (G.Norm2 w)]
# [[-3, -4], [-3, -4], 25, 25]
; .v (G.Plane [0,1,2,0]); .w (G.QuarterTurn (G.QuarterTurn v));
; [G.Coordinates w,G.Signed (G.Norm2 w)]
# [[2, -1], 5]

; .c (G.Plane [2,1,0,0]); .p (G.Plane [7,1,0,0]); .u (G.ScaledRotation [G.Plane [3,4,0,0],5]); .out (G.RotateScaled [p - c,u]);
; .d (out .0); .k (Whole (out .1));
; [Value (Add [Whole 2,Divide [R.Pack [G.X d,Denum [0,[1,0]]],k]]),Value (Add [Whole 1,Divide [R.Pack [G.Y d,Denum [0,[1,0]]],k]])]
# [5, 5]

```
## C36 — Construct an equilateral triangle with an irrational coordinate

Retain three vertices and derive all three edge metrics from coordinate
differences. The exact coordinates use a restricted root basis:
[a,b] denotes a+b√3. Its addition and multiplication are closed,
using the defining identity (√3)²=3. This supplies an exact metric
certificate without deciding arbitrary real equality. Convert the
actual coordinates and their differences to refinable expressions
for independent requested-width observations.
```
.basis {.a _; [Whole (a .0),Whole (a .1)]};
.basis-sub {.a _; .p (a .0); .q (a .1); [Subtract [p .0,q .0],Subtract [p .1,q .1]]};
.basis-mul {.a _; .p (a .0); .q (a .1);
  [Add [Multiply [p .0,q .0],Multiply [Whole 3,Multiply [p .1,q .1]]],Add [Multiply [p .0,q .1],Multiply [p .1,q .0]]]};
.basis-add {.a _; .p (a .0); .q (a .1); [Add [p .0,q .0],Add [p .1,q .1]]};
.basis-expr {.p _; (Equal [p .1,Whole 0]) ? {V.Exact (p .0)} : {
  (Equal [p .0,Whole 0]) ? {
    (Equal [p .1,Whole 1]) ? {V.Root 3} : {V.Multiply [V.Exact (p .1),V.Root 3]}
  } : {V.Add [V.Exact (p .0),V.Multiply [V.Exact (p .1),V.Root 3]]}
}};
.edge-basis {.a _; .p (a .0); .q (a .1);
  [basis-sub [q .0,p .0],basis-sub [q .1,p .1]]};
.metric-basis {.e _; .x (e .0); .y (e .1); basis-add [basis-mul [x,x],basis-mul [y,y]]};
.metric-expr {.e _; .x (basis-expr (e .0)); .y (basis-expr (e .1));
  V.Add [V.Multiply [x,x],V.Multiply [y,y]]};
.Equilateral {.z (basis [0,0]); .one (basis [1,0]); .two (basis [2,0]); .h (basis [0,1]);
  [[z,z],[two,z],[one,h]]};
.shape-edges {.p _; [edge-basis [p .0,p .1],edge-basis [p .1,p .2],edge-basis [p .2,p .0]]};
.metric-reads {.a _; .xs (a .0); .tol (a .1); .i (a .2); .acc (a .3);
  (i = xs.#) ? {acc} : {
    .r (V.ReadTo [metric-expr (xs (.0 + i)),tol]);
    (failed r) ? {r} : {metric-reads [xs,tol,i + 1,acc + [r .1]]}
  }};
.EquilateralTo {.a _; .p (a .0); .tol (a .1); .edges (shape-edges p);
  .reads (metric-reads [edges,tol,0,[]]);
  (failed reads) ? {reads} : {[p,edges,edges & metric-basis,reads]}};
; .p (Equilateral ()); .a (EquilateralTo [p,Whole 1]); .b (EquilateralTo [p,Ratio [1,0,2,0]]);
; [(a .2) & {_ & Value},(b .3) & {.i _; F.Nested [i,F.Interval [Whole 4,Whole 4]]},(b .3) & {.i _; F.Within [i,Ratio [1,0,2,0]]}]
# [[[4, 0], [4, 0], [4, 0]], [<>, <>, <>], [<>, <>, <>]]
; .p (Equilateral ()); .h (V.ReadTo [basis-expr ((p .2) .1),Ratio [1,0,4,0]]);
; F.SqrtEncloses [Whole 3,h .1]
# <>
