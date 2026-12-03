#!/usr/bin/env hc
```
# C34, C55, C56 — finite certified geometry candidates

Transport Figure 12 planar rotation and Figure 13 polygon enclosures
into HC. Admit the ideal Euclidean plane, degree convention of 360 per
full turn, and the usual inscribed-chord / circumscribed-tangent
inequalities for circle arcs. Neither pi nor a trigonometric oracle is
an input. All rational arithmetic is constructed through Ratio.

These are ungraded candidates. Angle measurement accepts nonzero D2
plane states and at most seven angular bisections; the resulting
bracket has width at most 90/128 degrees at budget seven. Drawing is
a bounded search for a rational ray, not an exact arbitrary real ray.
```
D <- './hc/denum.hc';
.Denum D.Denum;
G <- './hc/rotation.hc';
.Plane G.Plane;
.Compose G.Compose;
R <- './hc/ratio.hc';
.Whole R.Whole;
.Ratio R.Ratio;
.Add R.Add;
.Subtract R.Subtract;
.Multiply R.Multiply;
.Divide R.Divide;
.Less R.Less;
.Equal R.Equal;
.Value R.Value;
F <- './hc/refinement.hc';
.Bounds F.Bounds;
.is-count {_ ~ (0.<>)};
.half (Ratio [1, 0, 2, 0]);
.cw (Plane [0, 0, 0, 1]);
.opposite (Plane [0, 0, 1, 0]);
.reverse {.v _; Compose [v, opposite]};
.nonzero {.v _; .n (G.Norm2 v); (n .0) .> (n .1)};
.negative {.d _; (d .0) .< (d .1)};
.positive {.d _; (d .0) .> (d .1)};
.zero G.Zero;
.point {.x _; F.Interval [x, x]};
.sum-interval {.a _; .x (a .0); .y (a .1);
  F.Interval [Add [x .0, y .0], Add [x .1, y .1]]};
.sum-intervals {.a _; .xs (a .0); .i (a .1); .acc (a .2);
  (i = xs.#) ? {acc} : {sum-intervals [xs, i + 1, sum-interval [acc, xs (.0 + i)]]}};

```
## C34 — measuring, comparing and drawing angles

For a relative ray in the first quadrant, square it. A doubled ray with
nonpositive real coordinate lies in the second half of the current
angular interval; rotate it clockwise by a quarter turn and advance
the lower endpoint by half the interval. Otherwise keep the lower
endpoint. An axial residual is an exact endpoint. No measured degree
literal is supplied for an oblique input. Negative imaginary parts
are reflected for the unsigned angle between rays.
```
.quarter-angle {.a _; .v (a .0); .lo (a .1); .w (a .2); .n (a .3);
  (zero (G.Y v)) ? {point lo} : {
    (n = 0) ? {F.Interval [lo, Add [lo, w]]} : {
      .sq (Compose [v, v]); .next-w (Multiply [w, half]); .next-n ((n - 1).##);
      (positive (G.X sq)) ? {
        quarter-angle [sq, lo, next-w, next-n]
      } : {quarter-angle [Compose [sq, cw], Add [lo, next-w], next-w, next-n]}
    }
  }};
.relative-angle {.a _; .raw (a .0); .n (a .1);
  .v ((negative (G.Y raw)) ? {G.Conjugate raw} : {raw});
  (zero (G.Y v)) ? {
    (negative (G.X v)) ? {point (Whole 180)} : {point (Whole 0)}
  } : {
    (zero (G.X v)) ? {point (Whole 90)} : {
      (negative (G.X v)) ? {
        quarter-angle [Compose [v, cw], Whole 90, Whole 90, n]
      } : {quarter-angle [v, Whole 0, Whole 90, n]}
    }
  }};
.Angle {.a _; .u (a .0); .v (a .1); .n (a .2);
  (is-count n) ? {
    (n .<= 7) ? {
      ((nonzero u) ? {nonzero v}) ? {
        relative-angle [Compose [G.Conjugate u, v], n]
      } : {$!!.zero-ray}
    } : {$!!.angle-budget}
  } : {$!!.angle-budget}};
.axis (Plane [1, 0, 0, 0]);
; .a (Angle [axis, Plane [3, 4, 0, 0], 7]);
; .b (Angle [axis, Plane [2, 1, 0, 0], 7]);
; [Bounds a, Bounds b, Less [b .1, a .0], F.Within [a, Whole 1]]
# [[3375/64, 855/16], [1665/64, 855/32], <>, <>]
; .a (Plane [2, 1, 0, 0]); .b (G.QuarterTurn a);
; [Bounds (Angle [a, b, 7]), Bounds (Angle [a, reverse a, 7]), Bounds (Angle [b, a, 7])]
# [[90, 90], [180, 180], [90, 90]]
; Angle [axis, Plane [0, 0, 0, 0], 7]
# $!!.zero-ray
; Angle [axis, axis, 8]
# $!!.angle-budget

```
Draw an acute degree request by searching a finite rational grid.
In the first octant the ray (64,k) increases monotonically with k.
Reflect it across x=y, or rotate by a quarter turn, to cover the
remaining octants of the upper half-plane. Return the two line
segments from the common origin, and certify their measured angle
bracket intersects the requested degree. Refuse a request if the
grid cannot meet it; do not silently round the desired degree.
```
.grid-ray {.a _; .sector (a .0); .k (a .1); .j ((64 - k).##);
  (sector = 0) ? {Plane [64, k, 0, 0]} : {
    (sector = 1) ? {Plane [j, 64, 0, 0]} : {
      (sector = 2) ? {Plane [0, 64, k, 0]} : {Plane [0, j, 64, 0]}
    }
  }};
.draw-search {.a _; .goal (a .0); .sector (a .1); .lo (a .2); .hi (a .3);
  (lo .> hi) ? {$!!.angle-grid-exhausted} : {
    .mid ((Denum [0, [lo, hi]] / 2) .1);
    .ray (grid-ray [sector, mid]); .bounds (Angle [axis, ray, 7]);
    (Less [bounds .1, goal]) ? {
      draw-search [goal, sector, mid + 1, hi]
    } : {
      (Less [goal, bounds .0]) ? {
        (mid = 0) ? {$!!.angle-grid-exhausted} : {draw-search [goal, sector, lo, ((mid - 1).##)]}
      } : {[ray, bounds]}
    }
  }};
.DrawDegree {.n _;
  (is-count n) ? {
    (n .<= 180) ? {
      .sector ((n .< 45) ? {0} : {(n .< 90) ? {1} : {(n .< 135) ? {2} : {3}}});
      draw-search [Whole n, sector, 0, 64]
    } : {$!!.invalid-degrees}
  } : {$!!.invalid-degrees}};
.segments {.v _; [[[0, 0], G.Coordinates axis], [[0, 0], G.Coordinates v]]};
.covers {.a _; .i (a .0); .target (Whole (a .1));
  F.Nested [i, point target]};
; .a (DrawDegree 30); .b (DrawDegree 120);
; [covers [a .1, 30], covers [b .1, 120], F.Within [a .1, Whole 1], F.Within [b .1, Whole 1]]
# [<>, <>, <>, <>]
; segments ((DrawDegree 90) .0)
# [[[0, 0], [1, 0]], [[0, 0], [0, 64]]]

```
## C55 — radius, diameter, and certified circumference

Construct three points on the unit circle as scaled D2 states:
(5,0)/5, (3,4)/5, (0,5)/5. Norm certificates establish the same radius.
The other quadrants are quarter turns. The two quadrant chords have
squared integer lengths 20 and 10 before scaling by five. Refine
their square roots using exact rational bisection on [0,10].

For adjacent equal-length numerator rays u,v, the tangent polygon's
arc upper bound on the unit circle is 2*cross(u,v)/(25+dot(u,v)).
This is the rational half-angle identity, not a computed trigonometric
function. Summing chords and tangent segments and multiplying by four
and radius yields lower/upper circumference bounds.
```
.circle-points [Plane [5, 0, 0, 0], Plane [3, 4, 0, 0], Plane [0, 5, 0, 0]];
.d1 {.n _; Denum [0, [n, 0]]};
.as-ratio {.d _; R.Pack [d, d1 1]};
.chord-target {.a _; .u (a .0); .v (a .1); as-ratio (G.Norm2 (v - u))};
.root-bracket {.target _;
  F.Refine [F.Interval [Whole 0, Whole 10], Ratio [1, 0, 16, 0], 8, F.SqrtStep, target]};
.tangent-upper {.a _; .u (a .0); .v (a .1);
  .num (Multiply [Whole 2, as-ratio (G.Cross [u, v])]);
  .den (Add [Whole 25, as-ratio (G.Dot [u, v])]);
  Divide [num, den]};
.unit-perimeter {.p _; .a [p .0, p .1]; .b [p .1, p .2];
  .t1 (chord-target a); .t2 (chord-target b);
  .r1 (root-bracket t1); .r2 (root-bracket t2);
  .i1 (r1 .1); .i2 (r2 .1);
  .lo (Multiply [Ratio [4, 0, 5, 0], Add [i1 .0, i2 .0]]);
  .hi (Multiply [Whole 4, Add [tangent-upper a, tangent-upper b]]);
  [F.Interval [lo, hi], F.SqrtEncloses [t1, i1], F.SqrtEncloses [t2, i2]]};
.Circle {.r _;
  (is-count r) ? {
    (r .> 0) ? {
      .unit (unit-perimeter circle-points); .i (unit .0); .radius (Whole r);
      [radius, Add [radius, radius], F.Interval [Multiply [radius, i .0], Multiply [radius, i .1]], unit .1, unit .2]
    } : {$!!.invalid-radius}
  } : {$!!.invalid-radius}};
; [circle-points & {.v _; G.Signed (G.Norm2 v)}, circle-points & {.v _; G.Signed (G.Norm2 (G.QuarterTurn v))}]
# [[25, 25, 25], [25, 25, 25]]
; .c (Circle 1); .d (Circle 3); .i (c .2); .j (d .2);
; [Value (c .0), Value (c .1), c .3, c .4, Less [Whole 6, i .0], Less [i .1, Whole 7], Equal [j .0, Multiply [Whole 3, i .0]], Equal [j .1, Multiply [Whole 3, i .1]]]
# [1, 2, <>, <>, <>, <>, <>, <>]
; Circle 0
# $!!.invalid-radius

```
## C56 — angle facts from constructed rays and polygons

Cross two nonperpendicular lines at the origin. Opposite rays are
constructed by a KD half turn. Measure the four consecutive angles,
derive their sum and the adjacent straight angle, and check equality
of the vertical pair. For polygons, form interior angles from the
reverse incoming edge and outgoing edge, after checking closure.
PolygonAngles accepts only strictly convex closed polygons: every
nonincident vertex must lie strictly on the same side of every edge.
It refuses concave, degenerate, crossing, or open edge lists rather
than reporting smaller angles as reflex interior angles.
```
.around {.r _; [Angle [r .0, r .1, 7], Angle [r .1, r .2, 7], Angle [r .2, r .3, 7], Angle [r .3, r .0, 7]]};
.same-relative {.a _; .u (a .0); .v (a .1);
  .x (Compose [G.Conjugate u, v]); .y (Compose [G.Conjugate (reverse u), reverse v]);
  ((zero (G.X (x - y))) ? {zero (G.Y (x - y))})};
.same-angle {.a _; .x (a .0); .y (a .1);
  (Equal [x .0, y .0]) ? {Equal [x .1, y .1]}};
.total {.xs _; sum-intervals [xs, 0, point (Whole 0)]};
; .a (Plane [1, 0, 0, 0]); .b (Plane [1, 1, 0, 0]);
; .r (around [a, b, reverse a, reverse b]);
; [r & Bounds, Bounds (total r), Bounds (sum-interval [r .0, r .1]), same-angle [r .0, r .2], same-angle [r .1, r .3]]
# [[[45, 45], [135, 135], [45, 45], [135, 135]], [360, 360], [180, 180], <>, <>]
; .a (Plane [0, 1, 0, 0]); .b (Plane [0, 1, 1, 0]);
; .r (around [a, b, reverse a, reverse b]);
; [Bounds (total r), Bounds (sum-interval [r .1, r .2]), same-angle [r .0, r .2]]
# [[360, 360], [180, 180], <>]
; .a (Plane [2, 1, 0, 0]); .b (Plane [3, 5, 0, 0]);
; .r (around [a, b, reverse a, reverse b]);
; [same-relative [a, b], same-angle [r .0, r .2], same-angle [r .1, r .3], covers [total r, 360], covers [sum-interval [r .0, r .1], 180]]
# [<>, <>, <>, <>, <>]
.edge-sum {.a _; .xs (a .0); .i (a .1); .acc (a .2);
  (i = xs.#) ? {acc} : {edge-sum [xs, i + 1, acc + (xs (.0 + i))]}};
.vertices-from {.a _; .xs (a .0); .i (a .1); .acc (a .2);
  (i = xs.#) ? {[]} : {
    [acc] + (vertices-from [xs, i + 1, acc + (xs (.0 + i))])
  }};
.side-faults {.a _; .edges (a .0); .vertices (a .1); .i (a .2); .j (a .3); .sign (a .4);
  (j = edges.#) ? {0} : {
    .next ((i + 1) %% edges.#);
    .rest (side-faults [edges, vertices, i, j + 1, sign]);
    (j = i) ? {rest} : {(j = next) ? {rest} : {
      .offset ((vertices (.0 + j)) - (vertices (.0 + i)));
      .cross (G.Cross [edges (.0 + i), offset]);
      .bad ((sign = 1) ? {((cross .0) .> (cross .1)) ? {0} : {1}} : {
        ((cross .0) .< (cross .1)) ? {0} : {1}});
      bad + rest
    }}
  }};
.convex-faults {.a _; .edges (a .0); .vertices (a .1); .i (a .2); .sign (a .3);
  (i = edges.#) ? {0} : {
    .bad (side-faults [edges, vertices, i, 0, sign]);
    .empty ((nonzero (edges (.0 + i))) ? {0} : {1});
    (bad + empty) + (convex-faults [edges, vertices, i + 1, sign])
  }};
.convex {.edges _; .v (vertices-from [edges, 0, Plane [0, 0, 0, 0]]);
  .turn (G.Cross [edges .0, edges .1]);
  ((turn .0) .> (turn .1)) ? {(convex-faults [edges, v, 0, 1]) = 0} : {
    ((turn .0) .< (turn .1)) ? {(convex-faults [edges, v, 0, 0]) = 0} : {()}
  }};
.interior-from {.a _; .xs (a .0); .i (a .1);
  (i = xs.#) ? {[]} : {
    .next ((i + 1) %% xs.#);
    [Angle [reverse (xs (.0 + i)), xs (.0 + next), 7]] + (interior-from [xs, i + 1])
  }};
.PolygonAngles {.xs _; (xs.# .>= 3) ? {
  (xs.# .<= 8) ? {
    .sum (edge-sum [xs, 0, Plane [0, 0, 0, 0]]);
    (nonzero sum) ? {$!!.open-polygon} : {(convex xs) ? {interior-from [xs, 0]} : {$!!.nonconvex-polygon}}
  } : {$!!.polygon-bound}
} : {$!!.polygon-bound}};
; .triangle [Plane [1, 0, 0, 0], Plane [0, 1, 1, 0], Plane [0, 0, 0, 1]];
; .angles (PolygonAngles triangle);
; [angles & Bounds, Bounds (total angles)]
# [[[45, 45], [45, 45], [90, 90]], [180, 180]]
; .a (Plane [2, 1, 0, 0]); .b (G.QuarterTurn a);
; .angles (PolygonAngles [a, b, reverse a, reverse b]);
; [angles & Bounds, Bounds (total angles)]
# [[[90, 90], [90, 90], [90, 90], [90, 90]], [360, 360]]
; PolygonAngles [axis, axis, axis]
# $!!.open-polygon
; .bowtie [Plane [1, 1, 0, 0], Plane [0, 0, 1, 0], Plane [1, 0, 0, 1], Plane [0, 0, 1, 0]];
; .vertices (vertices-from [bowtie, 0, Plane [0, 0, 0, 0]]);
; [vertices & G.Coordinates, [0, 1, 2, 3] & {.i _; side-faults [bowtie, vertices, i, 0, 1]}, convex bowtie]
# [[[0, 0], [1, 1], [0, 1], [1, 0]], [1, 0, 1, 2], ()]
; PolygonAngles bowtie
# $!!.nonconvex-polygon
; PolygonAngles [Plane [2, 0, 0, 0], Plane [0, 2, 0, 0], Plane [0, 0, 1, 1], Plane [0, 1, 1, 0], Plane [0, 0, 0, 2]]
# $!!.nonconvex-polygon
; PolygonAngles [axis, axis, reverse axis, reverse axis]
# $!!.nonconvex-polygon
; .clockwise [axis, Plane [0, 0, 0, 1], reverse axis, Plane [0, 1, 0, 0]];
; [convex clockwise, Bounds (total (PolygonAngles clockwise))]
# [<>, [360, 360]]

