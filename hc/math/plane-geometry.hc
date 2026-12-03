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
## C32, C41 — Decompose and find area

Cut the width of six into two equal loads. The two strips, each of height four,
recover the whole rectangle’s area.
```
; .width (tally 6);
; .height (tally 4);
; .strips ((width / 2) & {.n _; ((tally n) * height).##});
; [strips, strips.##, (width * height).##]
# [[12, 12], 24, 24]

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
## C36, C40 — Regular polygon and perimeter

A square has four equal sides and right angles. The Denum loads total its
perimeter and the directions verify a corner.
```
; .edge (Denum [0, [5, 0, 0, 0]]);
; .quarter (Denum [0, [0, 1, 0, 0]]);
; .b (edge * quarter);
; .c (b * quarter);
; .d (c * quarter);
; .loop (((edge + b) + c) + d);
; .sides (Denum [4, [edge, b, c, d] & {_.##}]);
; .xy4 {.v _; [(v .0) - (v .2), (v .1) - (v .3)]};
; [[edge, b, c, d] & xy4, xy4 loop, xy4 (d * quarter), sides.##]
# [[[5, 0], [0, 5], [-5, 0], [0, -5]], [0, 0], [5, 0], 20]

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

Double both coordinate loads by Denum addition. Compare magnitudes using
Pythagoras and compare directions using the same rise over run.
```
; .v (point [3, 4]);
; .w (v + v);
; [(norm2 v) ** (1 / 2), (norm2 w) ** (1 / 2), ((v .1) / (v .0)) = ((w .1) / (w .0))]
# [5, 10, <>]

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
