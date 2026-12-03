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
.dot {.ab _; .a (ab .0); .b (ab .1); ((a .0) * (b .0)) + ((a .1) * (b .1))};

```
## C31, E29 — Orientation and congruence

Exchange a rectangle’s axes. The horizontal and vertical edges exchange lengths,
while its diagonal stays the same.
```
; .origin (point [0, 0]);
; .a (point [4, 3]);
; .b (point [3, 4]);
; [distance2 [origin, a], distance2 [origin, b], (a .0) = (b .1), (a .1) = (b .0)]
# [25, 25, <>, <>]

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
# [[[0,0],[2,0],[2,4],[0,4]], [[2,0],[6,0],[6,4],[2,4]], 24, <>, <>, <>, <>, <>, 15, 6, <>]
; CutRectangle [6,4,6]
# $!!.invalid-cut
```
## C33, C34, C57 — Right angles and turns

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
; .det (((a .0) * (b .1)) - ((a .1) * (b .0)));
; .inner (((a .0) * (c .0)) + ((a .1) * (c .1)));
; [(read-signed det) = 0, (read-signed inner) = 0]
# [<>, <>]

```
## C36, C40 — Regular polygon and Euclidean perimeter

Construct a square by KD quarter turns. The Euclidean squared length is
the signed norm, not the total raw loads. Integral lengths are recovered
by native square comparison; other lengths use certified enclosures.
```
.metric-target {.v _; .d (G.Norm2 v); R.Ratio [d .0, d .1, 1, 0]};
.root-from {.a _; .n (a .0); .i (a .1); .q (Whole i); .s (Multiply [q,q]);
  (Equal [s,n]) ? {F.Interval [q,q]} : {
    (Less [n,s]) ? {(F.Refine [F.Interval [Whole 0,q], Ratio [1,0,16,0], 12, F.SqrtStep,n]) .1} : {
      root-from [n,i+1]
    }
  }};
.SquarePerimeter {.v _; .n (metric-target v);
  ((Less [Whole 0,n]) ? {Less [n,Whole 257]}) ? {
    .b (G.QuarterTurn v); .c (G.QuarterTurn b); .d (G.QuarterTurn c);
    .loop (((v + b) + c) + d); .i (root-from [n,1]);
    [ [v,b,c,d], loop, F.Interval [Multiply [Whole 4,i .0], Multiply [Whole 4,i .1]], G.IsRight [v,b] ]
  } : {$!!.square-domain}};
; .a (SquarePerimeter (G.Plane [5,0,0,0])); .b (SquarePerimeter (G.Plane [3,4,0,0]));
; [(a .0) & G.Coordinates, G.Coordinates (a .1), F.Bounds (a .2), (b .0) & G.Coordinates, G.Coordinates (b .1), F.Bounds (b .2), b .3]
# [[[5,0],[0,5],[-5,0],[0,-5]], [0,0], [20,20], [[3,4],[-4,3],[-3,-4],[4,-3]], [0,0], [20,20], <>]
; .a (SquarePerimeter (G.Plane [0,6,0,0])); .b (SquarePerimeter (G.Plane [1,1,0,0]));
; [F.Bounds (a .2), Less [Whole 5,(b .2) .0], Less [(b .2) .1,Whole 6], b .3]
# [[24,24], <>, <>, <>]
; SquarePerimeter (G.Plane [0,0,0,0])
# $!!.square-domain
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
; .sum1 ((p .0) + (mirrored .0));
; .sum2 ((shifted .0) + (other .0));
; [[p, mirrored, shifted, other] & {_ & read-signed}, read-signed sum1, read-signed sum2]
# [[[2, 3], [-2, 3], [-3, -4], [3, -4]], 0, 0]

```
## C55, E10, E34 — Circle, π, radian, arc and sector

Use 22/7 as a rational approximation to π. A half-turn spans π radians, half the
circumference and half the disk. Radius seven keeps the computed lengths and
area simple.
```
; .radius (tally 7);
; .diameter (radius + radius);
; .pi-approx (point [22, 7]);
; .numerator (tally (pi-approx .0));
; .circumference (diameter * numerator);
; .arc (radius * numerator);
; .radius-square (radius * radius);
; .sector (radius-square * numerator);
; .base (pi-approx .1);
; [radius.##, diameter.##, (circumference.##) / base, (numerator.##) / base, (arc.##) / base, ((sector.##) / base) / 2]
# [7, 14, 44, 22/7, 22, 77]

```
## C56 — Angle sums

Divide one full turn and one straight angle into equal parts. Use the turn
angles of a pentagon to obtain its interior angle sum, and pair equal opposite
angles at an intersection.
```
; .line (tally 180);
; .full (line 180);
; .pentagon (tally ((5 - 2).##));
; .cross (Denum [0, [70, 110, 70, 110]]);
; [(full / 4) & {_}, (line / 2) & {_}, (line * pentagon).##, (cross .0) = (cross .2), (cross .1) = (cross .3)]
# [[90, 90, 90, 90], [90, 90], 540, <>, <>]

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
; [L.Read (a .0), L.Read (a .1), Value (a .2), Value (a .3), Value (a .4), a .5, a .6, Value (b .2), Value (b .3), Value (b .4), b .5, b .6]
# [[3,4],[6,8],25,100,2,<>,<>,169,1521/4,3/2,<>,<>]
```
## E31 — Ruler-and-compass construction

Two radius-five circles centered at the endpoints of a six-unit segment meet at
height four above and below its midpoint. The two intersections specify the
perpendicular bisector.
```
; .a (point [0, 0]);
; .b (point [6, 0]);
; .mid ((b .0) / 2);
; .h ((25 - (mid ** 2)) ** (1 / 2));
; .top (point [mid.##, h.##]);
; [xy top, [mid, 0 - h], distance2 [a, top], distance2 [b, top]]
# [[3, 4], [3, -4], 25, 25]

```
## E33, E35 — Trigonometric ratios and identities

For a 3–4–5 triangle, compute sine, cosine and tangent. Use the double-angle
product and check the Pythagorean identity.
```
; .v (point [3, 4]);
; .sin ((v .1) / 5);
; .cos ((v .0) / 5);
; [sin, cos, sin / cos, (2 * sin) * cos, ((sin ** 2) + (cos ** 2)) = 1]
# [4/5, 3/5, 4/3, 24/25, <>]

```
## E36 — Sine and cosine rules

A 3–4–5 triangle with a right included angle gives a cosine of zero. The sine
rule gives twice the common circumradius from each side.
```
; .sides (Denum [0, [3, 4, 5]]);
; .a (sides .0);
; .b (sides .1);
; .c (sides .2);
; [a / (a / c), b / (b / c), c / 1, (((a ** 2) + (b ** 2)) - (c ** 2)) / ((2 * a) * b)]
# [5, 5, 5, 0]

```
## E37 — Circle equation and tangent

The radius to (3,4) on the circle of radius five is perpendicular to its tangent
direction (−4,3).
```
; .r (point [3, 4]);
; [(norm2 r) = 25, (dot [r, [0 - (r .1), r .0]]) = 0]
# [<>, <>]

```
## E38 — Rotation

A counterclockwise quarter-turn sends (x,y) to (−y,x). Verify squared distance
is preserved.
```
; .p (point [3, 4]);
; .q [0 - (p .1), p .0];
; [q, (norm2 p) = (norm2 q)]
# [[-4, 3], <>]

```
## E41, E42 — Straight lines, bearings, and projections

Read east, north and height loads. The plan projects onto east and north, the
elevation onto east and height. The plan is northeast. Its line through the
origin has equation y=x. The line y=x+2 has the same gradient, and the
perpendicular through (4,4) has reciprocal negative gradient and intercept
eight.
```
; .end (Denum [0, [4, 4, 3]]);
; .plan [end .0, end .1];
; .elevation [end .0, end .2];
; .m ((plan .1) / (plan .0));
; .perp ((0 - 1) / m);
; .intercept ((plan .1) - (perp * (plan .0)));
; .parallel-gradient ((((m * (plan .0)) + 2) - 2) / (plan .0));
; .crossing ((perp * (plan .0)) + intercept);
; [plan, elevation, (m = 1) ? {45} : {()}, parallel-gradient, perp, intercept, crossing]
# [[4, 4], [4, 3], 45, 1, -1, 8, 4]
