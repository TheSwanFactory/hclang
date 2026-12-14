#!/usr/bin/env hc
```
# C34, C55, C56 — finite certified geometry candidates

Transport Figure 12 planar rotation and Figure 13 polygon enclosures
into HC. Admit the ideal Euclidean plane, degree convention of 360 per
full turn, and the usual inscribed-chord / circumscribed-tangent
inequalities for circle arcs. Neither pi nor a trigonometric oracle is
an input. All rational arithmetic is constructed through Ratio.

These are ungraded candidates. Angle measurement accepts nonzero rank-two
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
K <- './hc/constructive.hc';
V <- './hc/refinable.hc';
P <- './hc/polynomial.hc';
.Bounds F.Bounds;
.is-count {_ ~ (0.<>)};
.half (Ratio [1, 0, 2, 0]);
.cw (Plane [0, 0, 0, 1]);
.opposite (Plane [0, 0, 1, 0]);
.reverse {.v _; Compose [v, opposite]};
.minus {.a _; (a .0) + (D.opposite (a .1))};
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
.Angle G.Angle;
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
; .a (G.AngleTo [axis,Plane [100,2,0,0],Ratio [1,0,4,0]]);
; .b (G.AngleTo [axis,Plane [100,4,0,0],Ratio [1,0,4,0]]);
; [a .0,b .0,Less [(a .1) .1,(b .1) .0],F.Within [a .1,Ratio [1,0,4,0]]]
# [“converged”, “converged”, <>, <>]

```
Draw an acute degree request by searching a finite rational grid.
In the first octant the ray (64,k) increases monotonically with k.
Reflect it across x=y, or rotate by a quarter turn, to cover the
remaining octants of the upper half-plane. Return the two line
segments from the common origin, and certify their measured angle
bracket intersects the requested degree. Refuse a request if the
grid cannot meet it; do not silently round the desired degree.
```
.grid-ray {.a _; .sector (a .0); .k (a .1); .j ((64 - k).#);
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
        (mid = 0) ? {$!!.angle-grid-exhausted} : {draw-search [goal, sector, lo, ((mid - 1).#)]}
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

Construct three points on the unit circle as scaled rank-two states:
(5,0)/5, (3,4)/5, (0,5)/5. Norm certificates establish the same radius.
The other quadrants are quarter turns. The two quadrant chords have
squared integer lengths 20 and 10 before scaling by five. Refine
their square roots using exact rational bisection on [0,10].

For adjacent equal-length numerator rays u,v, the tangent polygon's
arc upper bound on the unit circle is 2*cross(u,v)/(25+dot(u,v)).
This is the rational half-angle identity, not a computed trigonometric
function. Summing chords and tangent segments and multiplying by four
and radius yields an independent coarse circumference bound. The
requested-precision circumference is instead 2r times the counted
opposition-stop PiTo enclosure, with the input tolerance divided by 2r.
```
.circle-points [Plane [5, 0, 0, 0], Plane [3, 4, 0, 0], Plane [0, 5, 0, 0]];
.tally {.n _; Denum [0, 1, [n, 0]]};
.as-ratio {.d _; R.Pack [d, tally 1]};
.chord-target {.a _; .u (a .0); .v (a .1); as-ratio (G.Norm2 (minus [v, u]))};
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
.CircleTo {.a _; .r (a .0); .tol (a .1);
  ((is-count r) ? {r .> 0}) ? {
    .diameter (Multiply [Whole 2,Whole r]); .p (K.PiTo (Divide [tol,diameter]));
    .i (p .1);
    [p .0,F.Interval [Multiply [diameter,i .0],Multiply [diameter,i .1]],p .2]
  } : {$!!.invalid-radius}};
.Circle {.r _;
  (is-count r) ? {
    (r .> 0) ? {
      .unit (unit-perimeter circle-points); .radius (Whole r);
      .rated (CircleTo [r,Multiply [radius,half]]);
      [radius, Add [radius, radius], rated .1, unit .1, unit .2]
    } : {$!!.invalid-radius}
  } : {$!!.invalid-radius}};
; [circle-points & {.v _; G.Signed (G.Norm2 v)}, circle-points & {.v _; G.Signed (G.Norm2 (G.QuarterTurn v))}]
# [[25, 25, 25], [25, 25, 25]]
; .c (Circle 1); .d (Circle 3); .i (c .2); .j (d .2);
; [Value (c .0), Value (c .1), c .3, c .4, Less [Whole 6, i .0], Less [i .1, Whole 7], Equal [j .0, Multiply [Whole 3, i .0]], Equal [j .1, Multiply [Whole 3, i .1]]]
# [1, 2, <>, <>, <>, <>, <>, <>]
; Circle 0
# $!!.invalid-radius
; .a (CircleTo [1,half]); .b (CircleTo [1,Ratio [1,0,4,0]]);
; [a .0,b .0,F.Within [a .1,half],F.Within [b .1,Ratio [1,0,4,0]],F.Nested [a .1,b .1]]
# [“converged”, “converged”, <>, <>, <>]

```
## C56 — angle facts from constructed rays and polygons

Cross two nonperpendicular lines at the origin. Opposite rays are
constructed by a ranked half turn. Measure consecutive counterclockwise angles in the supplied cyclic order, including reflex gaps,
validate nonzero distinct rays and exactly one cyclic descent in the
exact half-plane/cross-product ordering, then derive their sum and the adjacent straight angle, and check equality
of the vertical pair. For polygons, form interior angles from the
reverse incoming edge and outgoing edge, after checking closure.
PolygonAngles accepts only strictly convex closed polygons: every
nonincident vertex must lie strictly on the same side of every edge.
It refuses concave, degenerate, crossing, or open edge lists rather
than reporting smaller angles as reflex interior angles.
```
.around-from {.a _; .r (a .0); .i (a .1); .n (a .2);
  (i = r.#) ? {[]} : {
    .next ((i + 1) %% r.#);
    [G.OrientedAngle [r (.0 + i),r (.0 + next),n]] + (around-from [r,i + 1,n])
  }};
.ray-half {.v _; .y (G.Y v);
  (negative y) ? {1} : {((zero y) ? {negative (G.X v)}) ? {1} : {0}}};
.ray-before {.a _; .u (a .0); .v (a .1); .h (ray-half u); .k (ray-half v);
  (h = k) ? {positive (G.Cross [u,v])} : {h .< k}};
.cycle-check {.a _; .r (a .0); .i (a .1); .wraps (a .2);
  (i = r.#) ? {(wraps = 1) ? {<>} : {$!!.ray-order}} : {
    .u (r (.0 + i)); .v (r (.0 + ((i + 1) %% r.#)));
    (((ray-before [u,v]) ? {1} : {(ray-before [v,u]) ? {2} : {0}}) = 0) ? {$!!.duplicate-ray} : {
      .w ((ray-before [u,v]) ? {wraps} : {wraps + 1});
      cycle-check [r,i + 1,w]
    }
  }};
.CyclicRays {.r _; (r.# .>= 2) ? {
  (((r &| {.v _; (nonzero v) ? {[]} : {[1]}}).#) = 0) ? {cycle-check [r,0,0]} : {$!!.zero-ray}
} : {$!!.ray-count}};
.around {.r _; .valid (CyclicRays r); valid ? {around-from [r,0,7]}};
; .r (around [axis,Plane [1,1,0,0],Plane [0,1,0,0]]);
; [r & Bounds,Bounds (sum-intervals [r,0,point (Whole 0)])]
# [[[45, 45], [45, 45], [270, 270]], [360, 360]]
.same-relative {.a _; .u (a .0); .v (a .1);
  .x (Compose [G.Conjugate u, v]); .y (Compose [G.Conjugate (reverse u), reverse v]);
  ((zero (G.X (minus [x, y]))) ? {zero (G.Y (minus [x, y]))})};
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
      .offset (minus [vertices (.0 + j), vertices (.0 + i)]);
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


.failed {.v _; ((v $!{“$failed”}) = “$failed”)};
.observed-from {.a _; .xs (a .0); .i (a .1); .acc (a .2);
  (i = xs.#) ? {acc} : {
    .obs (xs (.0 + i));
    (failed obs) ? {obs} : {
      ((obs .0) = “converged”) ? {observed-from [xs,i + 1,acc + [obs .1]]} : {$!!.observation-not-converged}
    }
  }};
.Observations {.xs _; observed-from [xs,0,[]]};
.around-to-from {.a _; .r (a .0); .i (a .1); .tol (a .2); .acc (a .3);
  (i = r.#) ? {acc} : {
    .next ((i + 1) %% r.#);
    .obs (G.OrientedAngleTo [r (.0 + i),r (.0 + next),tol]);
    (failed obs) ? {obs} : {around-to-from [r,i + 1,tol,acc + [obs .1]]}
  }};
.AroundTo {.a _; .r (a .0); .tol (a .1);
  .valid (CyclicRays r);
  (failed valid) ? {valid} : {
    (Less [Whole 0,tol]) ? {
      .parts (around-to-from [r,0,Divide [tol,Whole (r.#)],[]]);
      (failed parts) ? {parts} : {[parts,total parts]}
    } : {$!!.invalid-tolerance}
  }};
; .r [axis,Plane [3,4,0,0],Plane [0,1,0,0]]; .a (AroundTo [r,Whole 3]);
; [F.Nested [a .1,point (Whole 360)],F.Within [a .1,Whole 3],Less [Whole 180,((a .0) .2) .0]]
# [<>, <>, <>]
; AroundTo [[axis,Plane [0,1,0,0],Plane [1,1,0,0]],Whole 3]
# $!!.ray-order
; AroundTo [[axis,Plane [2,0,0,0],Plane [0,1,0,0]],Whole 3]
# $!!.duplicate-ray
; AroundTo [[axis,Plane [0,0,0,0]],Whole 3]
# $!!.zero-ray
; AroundTo [[axis,Plane [0,1,0,0]],Whole 0]
# $!!.invalid-tolerance
; AroundTo [[axis,Plane [1,1,0,0]],Ratio [1,0,1000,0]]
# $!!.angle-resource-bound
; .r (AroundTo [[Plane [0,1,0,0],axis,Plane [1,1,0,0]],Whole 3]);
; Bounds (r .1)
# [360, 360]
```
## E31 — ruler-and-compass intersection and perpendicular-bisector locus

Two equal-radius circles with centres at (−a,0) and (a,0) meet
at (0,±sqrt(r²−a²)). Here a and r are positive Counts, a<r<=16.
The squared height is constructed from the radii and the half-span.
A rational bracket certifies the positive intersection; the other
is its reflection. A candidate rational point on the locus can be
checked by comparing squared distances to the two centres.
```
A <- './hc/analysis.hc';
L <- './hc/linear.hc';
.Negate R.Negate;
.Square A.Square;
.root-ratio {.a _; .t (a .0); .tol (a .1); .n (a .2);
  F.Refine [F.Interval [Whole 0, Add [t, Whole 1]], tol, n, F.SqrtStep, t]};
.Compass {.a _; .span (a .0); .r (a .1);
  ((is-count span) ? {is-count r}) ? {
    (((span .> 0) ? {(span .< r)}) ? {(r .<= 16)}) ? {
      .t (Subtract [Square (Whole r), Square (Whole span)]);
      .b (F.SqrtTo [(((t .0) - (t .1)).#),Ratio [1,0,4,0]]);
      [t, b .1, F.Interval [Negate ((b .1) .1), Negate ((b .1) .0)], F.SqrtEncloses [t, b .1]]
    } : {$!!.compass-domain}
  } : {$!!.compass-domain}};
.BisectorLocus {.a _; .span (a .0); .p (a .1);
  .left [Negate span, Whole 0]; .right [span, Whole 0];
  Equal [L.Norm2 (L.ZipSubtract [p, left]), L.Norm2 (L.ZipSubtract [p, right])]};
; .a (Compass [3, 5]);
; [Value (a .0), a .3, F.Nested [a .1, point (Whole 4)], F.Nested [a .2, point (Negate (Whole 4))], BisectorLocus [Whole 3, L.Vector [0, 4]], BisectorLocus [Whole 3, L.Vector [1, 4]]]
# [16, <>, <>, <>, <>, ()]
; .a (Compass [5, 13]);
; [Value (a .0), a .3, F.Nested [a .1, point (Whole 12)], BisectorLocus [Whole 5, [Whole 0, Negate (Whole 12)]]]
# [144, <>, <>, <>]
; Compass [5, 5]
# $!!.compass-domain

; .a (Compass [1,2]);
; [Value (a .0),a .3,F.Within [a .1,Ratio [1,0,4,0]]]
# [3, <>, <>]
```
## E33, E35 — trigonometric functions and compound angles

A rational unit ray is [u,s] with norm²(u)=s² and s>0.
Cosine and sine are its signed projected coordinates divided by s;
tangent is their ratio and refuses a vertical ray. The angle reading
is independently computed by Angle. Compound angles multiply rank-two
rays, and their denominators multiply as Ratio states. The identities
are checked on signed values, including non-axis rotations.
```
.UnitTrig {.a _; .u (a .0); .s (a .1);
  (is-count s) ? {(s .> 0) ? {
    (Equal [as-ratio (G.Norm2 u), Square (Whole s)]) ? {
      [Divide [as-ratio (G.X u), Whole s], Divide [as-ratio (G.Y u), Whole s]]
    } : {$!!.not-unit-rotation}
  } : {$!!.not-unit-rotation}} : {$!!.not-unit-rotation}};
.Tangent {.a _; .v (UnitTrig a); Divide [v .1, v .0]};
.CompoundTrig {.a _; .u (a .0); .v (a .1);
  .x (UnitTrig u); .y (UnitTrig v);
  .raw (Compose [u .0, v .0]); .scale (Multiply [Whole (u .1), Whole (v .1)]);
  .cos (Divide [as-ratio (G.X raw), scale]); .sin (Divide [as-ratio (G.Y raw), scale]);
  .sumcos (Subtract [Multiply [x .0, y .0], Multiply [x .1, y .1]]);
  .sumsin (Add [Multiply [x .1, y .0], Multiply [x .0, y .1]]);
  [cos, sin, Equal [cos, sumcos], Equal [sin, sumsin], Equal [Add [Square cos, Square sin], Whole 1]]};
; .a [Plane [3, 4, 0, 0], 5];
; .b (UnitTrig a);
; [b & Value, Value (Tangent a), F.Within [Angle [axis, a .0, 7], Whole 1], Equal [Add [Square (b .0), Square (b .1)], Whole 1]]
# [[3/5, 4/5], 4/3, <>, <>]
; .a [Plane [0, 5, 12, 0], 13]; .b (UnitTrig a);
; [b & Value, Value (Tangent a), Equal [Add [Square (b .0), Square (b .1)], Whole 1]]
# [[-12/13, 5/13], -5/12, <>]
; .a [Plane [3, 4, 0, 0], 5]; .b (CompoundTrig [a, a]);
; [Value (b .0), Value (b .1), b .2, b .3, b .4]
# [-7/25, 24/25, <>, <>, <>]
; .a [Plane [3, 4, 0, 0], 5]; .b (CompoundTrig [a, [G.Conjugate (a .0), 5]]);
; [Value (b .0), Value (b .1), b .2, b .3, b .4]
# [1, 0, <>, <>, <>]
; UnitTrig [Plane [1, 1, 0, 0], 2]
# $!!.not-unit-rotation

.RayTrigTo {.a _; .u (a .0); .tol (a .1); .n ((G.Signed (G.Norm2 u)).#);
  (n = 0) ? {$!!.zero-ray} : {
    .len (V.Root n); .x (V.Exact (as-ratio (G.X u))); .y (V.Exact (as-ratio (G.Y u)));
    Observations [V.ReadTo [V.Divide [x,len],tol],V.ReadTo [V.Divide [y,len],tol]]
  }};
; .u (Plane [1,1,0,0]); .i (RayTrigTo [u,Ratio [1,0,8,0]]);
; [F.Within [i .0,Ratio [1,0,8,0]],F.Within [i .1,Ratio [1,0,8,0]],F.Nested [i .0,i .1],Less [half,(i .0) .0],Less [(i .0) .1,Whole 1]]
# [<>, <>, <>, <>, <>]
; RayTrigTo [Plane [0,0,0,0],Whole 1]
# $!!.zero-ray
; RayTrigTo [Plane [1,1,0,0],Whole 0]
# $!!.invalid-tolerance
```
## E33 — Trigonometry of a degree request

Construct a rational ray approximating the requested angle with
DrawDegree and observe its Euclidean length through a square-root
certificate. The measured degree interval contains the request
and has width at most one degree. For sine and cosine, the admitted
unit-circle Lipschitz bound is one per radian; pi<4 implies one
degree is less than 1/45 radians. Expand the signed normalized-ray
coordinate brackets by that bound. For tangent divide the two
intervals only when the cosine interval excludes zero. The exact
axis cases avoid introducing error at 0,90,180.
```
.min-ratio {.a _; (Less a) ? {a .0} : {a .1}};
.max-ratio {.a _; (Less a) ? {a .1} : {a .0}};
.QuotientInterval {.a _; .x (a .0); .y (a .1);
  (((Less [y .1,Whole 0]) ? {1} : {(Less [Whole 0,y .0]) ? {1} : {0}}) = 1) ? {
    .p (Divide [x .0,y .0]); .q (Divide [x .0,y .1]); .r (Divide [x .1,y .0]); .s (Divide [x .1,y .1]);
    F.Interval [min-ratio [min-ratio [p,q],min-ratio [r,s]],max-ratio [max-ratio [p,q],max-ratio [r,s]]]
  } : {$!!.tangent-pole}};
.expand-coordinate {.a _; .i (a .0); .err (a .1);
  F.Interval [max-ratio [Negate (Whole 1),Subtract [i .0,err]],min-ratio [Whole 1,Add [i .1,err]]]};
.trig-ray {.d _;
  .v (d .0);
  .n (G.Norm2 v);
  .r (F.SqrtTo [n .0, Ratio [1, 0, 16, 0]]);
  .len (r .1);
  .err (Divide [F.Width (d .1), Whole 45]);
  .x (expand-coordinate [QuotientInterval [point (as-ratio (G.X v)), len], err]);
  .y (expand-coordinate [QuotientInterval [point (as-ratio (G.Y v)), len], err]);
  [x, y]};
.TrigDegree {.deg _;
  (deg = 0) ? {[point (Whole 1), point (Whole 0)]} : {
    (deg = 90) ? {[point (Whole 0), point (Whole 1)]} : {
      (deg = 180) ? {[point (Negate (Whole 1)), point (Whole 0)]} : {
        trig-ray (DrawDegree deg)
      }
    }
  }};
.TangentDegree {.deg _; .i (TrigDegree deg); QuotientInterval [i .1,i .0]};
; .a (TrigDegree 30); .b (TrigDegree 120);
; [F.Nested [a .1,point half],F.Nested [b .0,point (Negate half)],Less [Whole 0,(a .0) .0],Less [(b .0) .1,Whole 0]]
# [<>, <>, <>, <>]
; [F.Bounds (TangentDegree 0),F.Bounds (TangentDegree 180)]
# [[0, 0], [0, 0]]
; TangentDegree 90
# $!!.tangent-pole

```
## E34, E10 — radians, arc length, sector area and π

Use the counted Circle circumference bracket at its default precision;
SectorTo below propagates an explicit output tolerance. A fraction
q of a full turn corresponds to radians q*C/r, arc q*C, and sector
area r*arc/2. The input degree Count is restricted to 0..360 and the
radius to a positive Count. No π literal is used.
```
.scale-interval {.a _; .s (a .0); .i (a .1);
  F.Interval [Multiply [s, i .0], Multiply [s, i .1]]};
.PiBounds {.c (Circle 1); scale-interval [half, c .2]};
.Sector {.a _; .r (a .0); .deg (a .1);
  (is-count deg) ? {(deg .<= 360) ? {
    .c (Circle r); .fraction (Ratio [deg, 0, 360, 0]);
    .arc (scale-interval [fraction, c .2]);
    [scale-interval [R.Reciprocal (c .0), arc], arc, scale-interval [Multiply [c .0, half], arc]]
  } : {$!!.sector-domain}} : {$!!.sector-domain}};
; .a (Sector [2, 90]); .b (Sector [4, 180]); .p (PiBounds ());
; [F.Nested [scale-interval [half, p], a .0], F.Nested [p, b .0], Equal [((a .1) .0), ((a .2) .0)], Equal [((b .2) .1), Multiply [Whole 2, (b .1) .1]]]
# [<>, <>, <>, <>]
; .p (PiBounds ()); .a (Sector [3, 60]);
; [Less [Whole 3, p .0], Less [p .1, Ratio [7, 0, 2, 0]], F.Nested [p, a .1], Equal [((a .2) .0), Multiply [Ratio [3, 0, 2, 0], (a .1) .0]]]
# [<>, <>, <>, <>]
; Sector [2, 361]
# $!!.sector-domain
.SectorTo {.a _; .r (a .0); .deg (a .1); .tol (a .2);
  ((is-count r) ? {(r .> 0) ? {(is-count deg) ? {deg .<= 360}}}) ? {
    .rad (Whole r); .q (Ratio [deg,0,360,0]);
    .s (Multiply [Whole 2,q]); .arc-scale (Multiply [s,rad]);
    .area-scale (Multiply [q,Multiply [rad,rad]]);
    .cap (Add [Whole 1,Add [s,Add [arc-scale,area-scale]]]);
    .p (K.PiTo (Divide [tol,cap])); .i (p .1);
    [p .0,scale-interval [s,i],scale-interval [arc-scale,i],scale-interval [area-scale,i]]
  } : {$!!.sector-domain}};
; .a (SectorTo [1,90,half]); .b (SectorTo [1,90,Ratio [1,0,4,0]]);
; [a .0,b .0,F.Within [b .1,Ratio [1,0,4,0]],F.Within [b .2,Ratio [1,0,4,0]],F.Within [b .3,Ratio [1,0,4,0]],F.Nested [a .3,b .3]]
# [“converged”, “converged”, <>, <>, <>, <>]

```
## E36 — sine and cosine rules, and triangle area

Construct a triangle from two rank-two sides u,v meeting at the origin.
Positive Count lengths a,b,c must certify norm²(u), norm²(v),
norm²(v-u). Noncollinear triangles only. Sines follow from the
absolute cross product at each vertex divided by adjacent lengths;
cosine follows from the dot product. The three sine-rule ratios,
the cosine-law reconstructed opposite side squared, and the
area (cross/2) are computed rather than entered. In TriangleMetricTo,
construct the product of the two positive lengths as sqrt(uu*vv)
from their counted squared metrics. This avoids recursively rereading
a product of two roots inside each normalized coordinate.
```
.TriangleRules {.a _; .u (a .0); .v (a .1); .l (a .2); .m (a .3); .n (a .4);
  .cross (A.Abs (as-ratio (G.Cross [u, v])));
  .valid (((Equal [as-ratio (G.Norm2 u), Square l]) ? {Equal [as-ratio (G.Norm2 v), Square m]}) ? {Equal [as-ratio (G.Norm2 (minus [v, u])), Square n]});
  ((valid) ? {A.Positive cross}) ? {
    ((A.Positive l) ? {((A.Positive m) ? {A.Positive n})}) ? {
      .s0 (Divide [cross, Multiply [l, m]]); .s1 (Divide [cross, Multiply [l, n]]); .s2 (Divide [cross, Multiply [m, n]]);
      .cos (Divide [as-ratio (G.Dot [u, v]), Multiply [l, m]]);
      .c2 (Subtract [Add [Square l, Square m], Multiply [Whole 2, Multiply [Multiply [l, m], cos]]]);
      [Divide [n, s0], Divide [m, s1], Divide [l, s2], c2, Multiply [cross, half], cos]
    } : {$!!.triangle-domain}
  } : {$!!.triangle-domain}};
; (TriangleRules [Plane [3, 0, 0, 0], Plane [0, 4, 0, 0], Whole 3, Whole 4, Whole 5]) & Value
# [5, 5, 5, 25, 6, 0]
; (TriangleRules [Plane [14, 0, 0, 0], Plane [5, 12, 0, 0], Whole 14, Whole 13, Whole 15]) & Value
# [65/4, 65/4, 65/4, 225, 84, 5/13]

.TriangleMetricTo {.a _; .u (a .0); .v (a .1); .tol (a .2);
  .cross (A.Abs (as-ratio (G.Cross [u,v])));
  (A.Positive cross) ? {
    (A.Positive tol) ? {
      .uu ((G.Signed (G.Norm2 u)).#); .vv ((G.Signed (G.Norm2 v)).#);
      .l (V.Root uu); .m (V.Root vv); .n (V.Root ((G.Signed (G.Norm2 (minus [v, u]))).#));
      .prod (V.Root (uu * vv));
      .cos (V.Divide [V.Exact (as-ratio (G.Dot [u,v])),prod]);
      .sin (V.Divide [V.Exact cross,prod]);
      .reads (Observations [V.ReadTo [l,tol],V.ReadTo [m,tol],V.ReadTo [n,tol],V.ReadTo [cos,tol],V.ReadTo [sin,tol]]);
      (failed reads) ? {reads} : {reads + [Multiply [cross,half]]}
    } : {$!!.invalid-tolerance}
  } : {$!!.triangle-domain}};
; .t (TriangleMetricTo [Plane [1,1,0,0],Plane [0,1,0,0],Ratio [1,0,2,0]]);
; [F.SqrtEncloses [Whole 2,t .0],F.Nested [t .1,point (Whole 1)],F.Nested [t .2,point (Whole 1)],F.Nested [t .3,t .4],Value (t .5)]
# [<>, <>, <>, <>, 1/2]
; TriangleMetricTo [Plane [0,0,0,0],Plane [0,1,0,0],Whole 1]
# $!!.triangle-domain
; TriangleMetricTo [Plane [1,1,0,0],Plane [0,1,0,0],Whole 0]
# $!!.invalid-tolerance
```
## E37 — equation of a circle, tangent, and angle in a semicircle

Points satisfy x²+y²=r² by native norm. At an admitted point the
quarter-turned radius is tangent (zero dot). Construct antipodal
diameter endpoints; their displacement rays from the given point
are perpendicular by the same metric. Exclude diameter endpoints.
```
.CircleTheorem {.a _; .r (a .0); .p (a .1);
  (is-count r) ? {(r .> 0) ? {
    .endpoint (Plane [r, 0, 0, 0]); .other (reverse endpoint);
    (Equal [as-ratio (G.Norm2 p), Square (Whole r)]) ? {
      .u (minus [endpoint, p]); .v (minus [other, p]); .t (G.QuarterTurn p);
      ((nonzero u) ? {nonzero v}) ? {
        [as-ratio (G.Norm2 p), G.IsRight [p, t], G.IsRight [u, v], G.Coordinates t]
      } : {$!!.diameter-endpoint}
    } : {$!!.off-circle}
  } : {$!!.invalid-radius}} : {$!!.invalid-radius}};
; .a (CircleTheorem [5, Plane [3, 4, 0, 0]]);
; [Value (a .0), a .1, a .2, a .3]
# [25, <>, <>, [-4, 3]]
; .a (CircleTheorem [13, Plane [0, 5, 12, 0]]);
; [Value (a .0), a .1, a .2, a .3]
# [169, <>, <>, [-5, -12]]

```
## E41, E42 — straight lines, gradients, bearing and projections

Nonvertical lines are represented by [slope, intercept] in Ratio
states. A parallel line preserves slope; a perpendicular line
uses the negative reciprocal (horizontal/vertical cases refused
by this representation). A bearing is clockwise from north,
using the existing unsigned degree observer and the east sign.
Plan/elevation are projections of [east,north,height]. Scale
drawings use a positive Ratio factor.
```
.LineEquation {.a _; .p (a .0); .q (a .1);
  .run (Subtract [q .0, p .0]); .rise (Subtract [q .1, p .1]);
  (Equal [run, Whole 0]) ? {$!!.vertical-line} : {
    .m (Divide [rise, run]); [m, Subtract [p .1, Multiply [m, p .0]]]
  }};
.LineY {.a _; .line (a .0); Add [Multiply [line .0, a .1], line .1]};
.Through {.a _; .m (a .0); .p (a .1); [m, Subtract [p .1, Multiply [m, p .0]]]};
.Perpendicular {.a _; .m (a .0);
  (Equal [m, Whole 0]) ? {$!!.vertical-line} : {Through [Negate (R.Reciprocal m), a .1]}};
; .m (LineEquation [L.Vector [1, 2], L.Vector [3, 6]]); .p (Through [m .0, L.Vector [0, 3]]); .q (Perpendicular [m .0, L.Vector [2, 4]]);
; [m & Value, p & Value, q & Value, Value (LineY [q, Whole 2]), Value (Multiply [p .0, q .0])]
# [[2, 0], [2, 3], [-1/2, 5], 4, -1]
; .m (LineEquation [L.Vector [0, 3], L.Vector [2, 1]]); .q (Perpendicular [m .0, L.Vector [1, 2]]);
; [m & Value, q & Value]
# [[-1, 3], [1, 1]]
.BearingTo {.a _; .v (a .0); .reflected (G.Conjugate v);
  .obs (G.OrientedAngleTo [G.Plane [0,0,0,1],reflected,a .1]);
  (failed obs) ? {obs} : {obs .1}};
.Bearing {.v _; BearingTo [v,Ratio [45,0,64,0]]};
.Drawing {.a _; .v (a .0); .z (a .1); .scale (a .2);
  (A.Positive scale) ? {
    .plan [as-ratio (G.X v), as-ratio (G.Y v)]; .elev [plan .0, z];
    [Bearing v, L.Scale [scale, plan], L.Scale [scale, elev]]
  } : {$!!.scale-domain}};
; .a (Drawing [Plane [3, 3, 0, 0], Whole 2, Ratio [1, 0, 2, 0]]);
; [Bounds (a .0), (a .1) & Value, (a .2) & Value]
# [[45, 45], [3/2, 3/2], [3/2, 1]]
; .a (Drawing [Plane [0, 3, 3, 0], Whole 4, Ratio [1, 0, 4, 0]]);
; [Bounds (a .0), (a .1) & Value, (a .2) & Value]
# [[315, 315], [-3/4, 3/4], [-3/4, 1]]
; .a (BearingTo [Plane [1,100,0,0],Ratio [1,0,4,0]]); .b (BearingTo [Plane [3,100,0,0],Ratio [1,0,4,0]]);
; [Less [a .1,b .0],F.Within [a,Ratio [1,0,4,0]],F.Within [b,Ratio [1,0,4,0]]]
# [<>, <>, <>]
.ImplicitLine {.a _; .p (a .0); .q (a .1);
  .u (Subtract [q .0,p .0]); .v (Subtract [q .1,p .1]);
  ((Equal [u,Whole 0]) ? {Equal [v,Whole 0]}) ? {$!!.coincident-points} : {
    .b (Negate u); [v,b,Add [Multiply [v,p .0],Multiply [b,p .1]]]
  }};
.OnLine {.a _; .l (a .0); .p (a .1); Equal [Add [Multiply [l .0,p .0],Multiply [l .1,p .1]],l .2]};
; .l (ImplicitLine [L.Vector [2,1],L.Vector [2,5]]);
; [l & Value,OnLine [l,L.Vector [2,7]],OnLine [l,L.Vector [3,7]]]
# [[4, 0, 8], <>, ()]
; BearingTo [Plane [0,0,0,0],Whole 1]
# $!!.zero-ray
; BearingTo [Plane [1,1,0,0],Whole 0]
# $!!.invalid-tolerance
; BearingTo [Plane [1,1,0,0],Ratio [1,0,1000,0]]
# $!!.angle-resource-bound
```
## M11 — arc length, volume of revolution and mean of a function

For a straight graph joining (0,y0) to (w,y1), w>0, y0,y1>=0,
arc length is a norm enclosure. Revolving around the horizontal
axis produces a frustum (including a cone or cylinder). Its volume
is constructed by integrating the squared retained linear polynomial
and multiplying by a retained π expression. Mean value is the
constructed polynomial integral divided by width. Disk area and
slicing are admitted analytic premises. No general curved arc or
arbitrary integration technique is claimed.
```
.RevolveLine {.a _; .w (a .0); .y0 (a .1); .y1 (a .2);
  (((A.Positive w) ? {A.Nonnegative y0}) ? {A.Nonnegative y1}) ? {
    .delta [w, Subtract [y1, y0]]; .len (L.NormBounds [delta, Ratio [1, 0, 4, 0], 12]);
    .p [y0,Divide [Subtract [y1,y0],w]];
    .coefficient (P.Area [P.Multiply [p,p],Whole 0,w]);
    .area (P.Area [p,Whole 0,w]);
    .volume (V.Multiply [V.Exact coefficient,V.Pi]);
    [len .1,(V.ReadTo [volume,Whole 4]) .1,Divide [area,w],coefficient,F.SqrtEncloses [L.Norm2 delta,len .1]]
  } : {$!!.revolution-domain}};
; .a (RevolveLine [Whole 3, Whole 0, Whole 4]);
; [F.Nested [a .0, point (Whole 5)], Value (a .2), Value (a .3), a .4]
# [<>, 2, 16, <>]
; .a (RevolveLine [Whole 2, Whole 3, Whole 3]);
; [F.Nested [a .0, point (Whole 2)], Value (a .2), Value (a .3), a .4]
# [<>, 3, 18, <>]

```
## M11 — Curved arc length, revolution and mean value

For the parabola y=x² on [0,b], b a positive Count, use the admitted
arc integrand sqrt(1+4x²). Partition at x=b*k/n. Its metric values
are sqrt(n²+4b²k²)/n and monotonically increase, so lower and upper
rectangle sums using their certified rational bounds enclose the
arc length. Construct the volume coefficient by integrating the
squared polynomial; construct its mean by integration. Admit the
disk/arc integral contracts, but not their closed-form coefficients.
```
.metric-at {.a _; .b (a .0); .n (a .1); .k (a .2);
  .bk (b * k);
  .target ((n * n) + ((4 * bk) * bk));
  .root (F.SqrtTo [target, Ratio [1, 0, 8, 0]]);
  scale-interval [R.Reciprocal (Whole n), root .1]};
.arc-from {.a _; .b (a .0); .n (a .1); .k (a .2); .prev (a .3); .lo (a .4); .hi (a .5);
  (k = n) ? {F.Interval [lo,hi]} : {
    .next (metric-at [b,n,k + 1]);
    .width (Ratio [b,0,n,0]);
    arc-from [b,n,k + 1,next,Add [lo,Multiply [width,prev .0]],Add [hi,Multiply [width,next .1]]]
  }};
.fourth {.x _; Square (Square x)};
.parabola-domain {.a _; .b (a .0); .n (a .1);
  (is-count b) ? {
    (b .> 0) ? {
      (b .<= 2) ? {
        (is-count n) ? {(n .> 0) ? {(n .<= 4)}} : {()}
      } : {()}
    } : {()}
  } : {()}};
.parabola-answer {.a _; .b (a .0); .n (a .1); .arc (a .2);
  .r (Whole b);
  .p (P.FromCounts [0,0,1]);
  .vol (P.Area [P.Multiply [p,p],Whole 0,r]);
  .area (P.Area [p,Whole 0,r]);
  .mean (Divide [area, r]);
  .vol-check (F.Nested [A.IntegralBounds [fourth, Whole 0, r, n, 1], point vol]);
  .area-check (F.Nested [A.IntegralBounds [Square, Whole 0, r, n, 1], point area]);
  [arc,(V.ReadTo [V.Multiply [V.Exact vol,V.Pi],Whole 1]) .1,mean,vol-check,area-check]};
.ParabolaRevolution {.a _; .b (a .0); .n (a .1);
  (parabola-domain [b, n]) ? {
    parabola-answer [b, n, arc-from [b, n, 0, metric-at [b, n, 0], Whole 0, Whole 0]]
  } : {$!!.parabola-domain}};
; .a (ParabolaRevolution [1,2]); .b (ParabolaRevolution [1,4]);
; [Less [Whole 1,(a .0) .0],Less [(a .0) .1,Whole 2],F.Nested [a .0,b .0],Value (b .2),a .3,a .4,b .3,b .4]
# [<>, <>, <>, 1/3, <>, <>, <>, <>]
; .a (ParabolaRevolution [2,2]);
; [Value (a .2),a .3,a .4,Less [Whole 19,(a .1) .0]]
# [4/3, <>, <>, <>]

```
## E10, E34 — Exact retained π expressions for a sector

A fraction of a full turn yields a retained π multiple, not a
fixed decimal bracket. The coefficient follows from radius and
turn fraction. Read the same state at different requested widths.
```
.SectorExpressions {.a _; .r (a .0); .q (a .1); .two (Multiply [Whole 2,q]);
  [V.Multiply [V.Exact two,V.Pi],V.Multiply [V.Exact (Multiply [two,r]),V.Pi],V.Multiply [V.Exact (Multiply [q,Square r]),V.Pi]]};
; .s (SectorExpressions [Whole 2,Ratio [1,0,4,0]]); .a (V.ReadTo [s .2,Whole 1]); .b (V.ReadTo [s .2,half]);
; [a .0,b .0,F.Within [b .1,half],Less [Whole 3,(b .1) .0],Less [(b .1) .1,Whole 4]]
# [“converged”, “converged”, <>, <>, <>]
