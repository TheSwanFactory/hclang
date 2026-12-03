#!/usr/bin/env hc
```
# Finite probability and statistics over Ratio states

An empirical distribution consists of rows [Ratio outcome, Count weight].
Weights count occurrences, including repeated or zero-weight categories;
the positive total is required. Numerical arithmetic stays in Ratio
states until readout. A separate probability vector represents an exact
finite probability law. This does not assert a probability interpretation
of the KD norm. Domains below are explicitly finite.
```
R <- './hc/ratio.hc';
F <- './hc/refinement.hc';
A <- './hc/analysis.hc';
.Ratio R.Ratio;
.Whole R.Whole;
.Add R.Add;
.Subtract R.Subtract;
.Multiply R.Multiply;
.Divide R.Divide;
.Negate R.Negate;
.Equal R.Equal;
.Less R.Less;
.Value R.Value;
.Square A.Square;
.is-count {_ ~ (0.<>)};
.is-array {_ ~ ([].<>)};
.valid-row {.row _; (is-array row) ? {((row.# = 2) ? {is-count (row .1)})} : {()}};
.weight-from {.a _; .rows (a .0); .i (a .1); .total (a .2);
  (i = rows.#) ? {total} : {
    weight-from [rows, i + 1, Add [total, Whole ((rows (.0 + i)) .1)]]
  }};
.valid-rows {.rows _;
  (is-array rows) ? {
    ((rows.# .> 0) ? {(rows.# .<= 32)}) ? {
      (((rows &| {(valid-row _) ? {[1]} : {[]}}).#) = rows.#)
    } : {()}
  } : {()}};
.Weight {.rows _; (valid-rows rows) ? {
  .n (weight-from [rows, 0, Whole 0]);
  (Equal [n, Whole 0]) ? {$!!.empty-distribution} : {n}
} : {$!!.invalid-distribution}};
.Sample {_ & {.x _; [x, 1]}};
.CountSample {_ & {.x _; [Whole x, 1]}};
.moments-from {.a _; .rows (a .0); .i (a .1); .sum (a .2); .squares (a .3);
  (i = rows.#) ? {[sum, squares]} : {
    .row (rows (.0 + i)); .x (row .0); .w (Whole (row .1));
    moments-from [rows, i + 1, Add [sum, Multiply [w, x]], Add [squares, Multiply [w, Square x]]]
  }};
.Moments {.rows _; .n (Weight rows);
  .s (moments-from [rows, 0, Whole 0, Whole 0]); .mean (Divide [s .0, n]);
  [mean, Subtract [Divide [s .1, n], Square mean]]};
.event-from {.a _; .rows (a .0); .event (a .1); .i (a .2); .acc (a .3);
  (i = rows.#) ? {acc} : {
    .row (rows (.0 + i));
    event-from [rows, event, i + 1, (event (row .0)) ? {Add [acc, Whole (row .1)]} : {acc}]
  }};
.EventWeight {.a _; event-from [a .0, a .1, 0, Whole 0]};
.Probability {.a _; Divide [EventWeight a, Weight (a .0)]};
.Conditional {.a _; .rows (a .0); .p (a .1); .q (a .2);
  Divide [EventWeight [rows, {.x _; (p x) ? {q x} : {()}}], EventWeight [rows, q]]};
.Independent {.a _; .rows (a .0); .p (a .1); .q (a .2);
  Equal [Probability [rows, {.x _; (p x) ? {q x} : {()}}],
         Multiply [Probability [rows, p], Probability [rows, q]]]};
```
## M1, M2, M3: weighted events and moments

The central second moment is E[X²]−E[X]². Correlation uses
covariance and the product of variances; correlation squared is exact
even when the unsquared coefficient is irrational. Constant samples
have undefined correlation. Population moments, not sample-corrected
estimators, are returned.
```
.Correlation {.a _; .x (a .0); .y (a .1);
  ((x.# = y.#) ? {(x.# .> 0)}) ? {
    .mx (Moments (Sample x)); .my (Moments (Sample y));
    .xy ((x |&| y) & Multiply); .mxy (Moments (Sample xy));
    .cov (Subtract [mxy .0, Multiply [mx .0, my .0]]);
    .den (Multiply [mx .1, my .1]);
    (Equal [den, Whole 0]) ? {$!!.constant-sample} : {
      [cov, Divide [Square cov, den]]
    }
  } : {$!!.sample-shape}};
; .rows [[Whole 0, 1], [Whole 2, 2], [Whole 4, 1]];
; [(Moments rows) & Value, Value (Probability [rows, {Less [Whole 1, _]}]), Value (Conditional [rows, {Equal [_, Whole 4]}, {Less [Whole 1, _]}])]
# [[2, 2], 3/4, 1/3]
; (Moments [[Negate (Whole 1), 2], [Whole 3, 1]]) & Value
# [1/3, 32/9]
; (Correlation [[1, 2, 3] & Whole, [2, 4, 6] & Whole]) & Value
# [4/3, 1]
; (Correlation [[1, 2, 3] & Whole, [6, 4, 2] & Whole]) & Value
# [-4/3, 1]
; (Correlation [[1, 2, 3] & Whole, [1, 3, 1] & Whole]) & Value
# [0, 0]
; Correlation [[1, 1] & Whole, [1, 2] & Whole]
# $!!.constant-sample
; Moments [[Whole 2, 0]]
# $!!.empty-distribution

```
## M3, M4: exact binomial law and one-sided hypothesis test

For each independent Bernoulli trial, shift the previous law one
slot with probability p, and retain its slot with probability 1−p.
No precomputed binomial coefficients are used. Mass and expectation
are checked after construction. Reject n>8 or p outside [0,1].
The p-value here is explicitly the inclusive upper tail P(X>=k);
no two-sided or composite-null claim is made.
```
.slot {.a _; .xs (a .0); .i (a .1);
  (i .< xs.#) ? {xs (.0 + i)} : {Whole 0}};
.bernoulli-from {.a _; .xs (a .0); .p (a .1); .q (a .2); .i (a .3);
  (i .> xs.#) ? {[]} : {
    .left ((i = 0) ? {Whole 0} : {slot [xs, ((i - 1).##)]});
    .right (slot [xs, i]);
    .mass (Add [Multiply [p, left], Multiply [q, right]]);
    [mass] + (bernoulli-from [xs, p, q, i + 1])
  }};
.binomial-from {.a _; .p (a .0); .q (a .1); .n (a .2); .xs (a .3);
  (n = 0) ? {xs} : {
    binomial-from [p, q, ((n - 1).##), bernoulli-from [xs, p, q, 0]]
  }};
.Binomial {.a _; .n (a .0); .p (a .1);
  (is-count n) ? {(n .<= 8) ? {
    (A.Nonnegative p) ? {(A.Nonnegative (Subtract [Whole 1, p])) ? {
      binomial-from [p, Subtract [Whole 1, p], n, [Whole 1]]
    } : {$!!.probability-domain}} : {$!!.probability-domain}
  } : {$!!.binomial-bound}} : {$!!.binomial-bound}};
.law-moments {.a _; .xs (a .0); .i (a .1); .mass (a .2); .sum (a .3); .ss (a .4);
  (i = xs.#) ? {[mass, sum, Subtract [ss, Square sum]]} : {
    .p (xs (.0 + i)); .x (Whole i);
    law-moments [xs, i + 1, Add [mass, p], Add [sum, Multiply [x, p]], Add [ss, Multiply [Square x, p]]]
  }};
.LawMoments {.xs _; law-moments [xs, 0, Whole 0, Whole 0, Whole 0]};
.tail-from {.a _; .xs (a .0); .i (a .1); .acc (a .2);
  (i .>= xs.#) ? {acc} : {tail-from [xs, i + 1, Add [acc, xs (.0 + i)]]}};
.UpperTail {.a _; (is-count (a .1)) ? {tail-from [a .0, a .1, Whole 0]} : {$!!.invalid-count}};
.BinomialTest {.a _; .law (Binomial [a .0, a .1]); .p (UpperTail [law, a .2]); .alpha (a .3);
  (A.Positive alpha) ? {(A.Nonnegative (Subtract [Whole 1, alpha])) ? {
    [p, A.Nonnegative (Subtract [alpha, p])]
  } : {$!!.probability-domain}} : {$!!.probability-domain}};
; .law (Binomial [3, Ratio [1, 0, 2, 0]]);
; [law & Value, (LawMoments law) & Value, Value (UpperTail [law, 2])]
# [[1/8, 3/8, 3/8, 1/8], [1, 3/2, 3/4], 1/2]
; .law (Binomial [2, Ratio [1, 0, 3, 0]]);
; [law & Value, (LawMoments law) & Value]
# [[4/9, 4/9, 1/9], [1, 2/3, 4/9]]
; .a (BinomialTest [5, Ratio [1, 0, 2, 0], 5, Ratio [1, 0, 20, 0]]);
; .b (BinomialTest [5, Ratio [1, 0, 2, 0], 4, Ratio [1, 0, 20, 0]]);
; [Value (a .0), a .1, Value (b .0), b .1]
# [1/32, <>, 3/16, ()]
; Binomial [3, Ratio [5, 0, 4, 0]]
# $!!.probability-domain

```
## M3: certified Poisson masses and tail

For lambda in [0,1], the mass at zero is exp(-lambda), supplied
as an analytic interval. Subsequent weights multiply by lambda/k.
Return individual probability brackets and the residual mass bracket
after k. The latter is not a renormalization of the truncated law.
```
.interval-scale {.a _; .s (a .0); .i (a .1); F.Interval [Multiply [s, i .0], Multiply [s, i .1]]};
.poisson-from {.a _; .lambda (a .0); .last (a .1); .k (a .2); .w (a .3); .base (a .4);
  .mass (interval-scale [w, base]);
  (k = last) ? {[mass]} : {
    [mass] + (poisson-from [lambda, last, k + 1, Divide [Multiply [w, lambda], Whole (k + 1)], base])
  }};
.interval-total {.a _; .xs (a .0); .i (a .1); .lo (a .2); .hi (a .3);
  (i = xs.#) ? {F.Interval [lo, hi]} : {
    .x (xs (.0 + i)); interval-total [xs, i + 1, Add [lo, x .0], Add [hi, x .1]]
  }};
.Poisson {.a _; .lambda (a .0); .k (a .1); .n (a .2);
  (is-count k) ? {(k .<= 6) ? {
    (A.Nonnegative lambda) ? {(A.Nonnegative (Subtract [Whole 1, lambda])) ? {
      .base (A.ExpBounds [Negate lambda, n]); .ps (poisson-from [lambda, k, 0, Whole 1, base]);
      .sum (interval-total [ps, 0, Whole 0, Whole 0]);
      .lo (Subtract [Whole 1, sum .1]); .hi (Subtract [Whole 1, sum .0]);
      [ps, F.Interval [(A.Nonnegative lo) ? {lo} : {Whole 0}, hi]]
    } : {$!!.poisson-domain}} : {$!!.poisson-domain}
  } : {$!!.poisson-bound}} : {$!!.poisson-bound}};
; .a (Poisson [Whole 1, 2, 4]); .ps (a .0);
; [F.Bounds (ps .0), F.Bounds (ps .1), F.Bounds (ps .2), F.Bounds (a .1)]
# [[40/109, 24/65], [40/109, 24/65], [20/109, 12/65], [1/13, 9/109]]
; .a (Poisson [Whole 0, 2, 3]);
; [(a .0) & F.Bounds, F.Bounds (a .1)]
# [[[1, 1], [0, 0], [0, 0]], [0, 0]]
; Poisson [Whole 2, 2, 4]
# $!!.poisson-domain

```
## M2: weighted centre and spread

Order statistics depend on cumulative weight, not row order. For the
lower median choose the smallest positive-weight outcome whose
cumulative weight doubled is at least the total. For the upper median
use strictly greater. The median averages these two states.
```
.minimum-from {.a _; .xs (a .0); .i (a .1); .best (a .2);
  (i = xs.#) ? {best} : {
    .x (xs (.0 + i)); minimum-from [xs, i + 1, (Less [x, best]) ? {x} : {best}]
  }};
.maximum-from {.a _; .xs (a .0); .i (a .1); .best (a .2);
  (i = xs.#) ? {best} : {
    .x (xs (.0 + i)); maximum-from [xs, i + 1, (Less [best, x]) ? {x} : {best}]
  }};
.active {.rows _; rows &| {.row _; ((row .1) .> 0) ? {[row .0]} : {[]}}};
.cumulative-from {.a _; .rows (a .0); .candidate (a .1); .i (a .2); .acc (a .3);
  (i = rows.#) ? {acc} : {
    .row (rows (.0 + i));
    (Less [candidate, row .0]) ? {cumulative-from [rows, candidate, i + 1, acc]} : {
      cumulative-from [rows, candidate, i + 1, Add [acc, Whole (row .1)]]
    }
  }};
.CumulativeWeight {.a _; cumulative-from [a .0, a .1, 0, Whole 0]};
.median-candidates {.a _; .rows (a .0); .n (a .1); .xs (a .2); .strict (a .3);
  xs &| {.x _;
    .cum (CumulativeWeight [rows, x]);
    .twice (Multiply [Whole 2, cum]);
    .good ((strict = 1) ? {(Less [n, twice]) ? {1} : {0}} : {(A.Nonnegative (Subtract [twice, n])) ? {1} : {0}});
    (good = 1) ? {[x]} : {[]}
  }};
.Summary {.rows _; .n (Weight rows); .xs (active rows);
  .lo (minimum-from [xs, 1, xs .0]); .hi (maximum-from [xs, 1, xs .0]);
  .lower (median-candidates [rows, n, xs, 0]); .upper (median-candidates [rows, n, xs, 1]);
  .med (Divide [Add [minimum-from [lower, 1, lower .0], minimum-from [upper, 1, upper .0]], Whole 2]);
  .mom (Moments rows);
  [mom .0, med, Subtract [hi, lo], mom .1]};
; .sample (CountSample [9, 1, 5, 3]);
; [Value (CumulativeWeight [sample, Whole 1]), Value (CumulativeWeight [sample, Whole 3]), Value (CumulativeWeight [sample, Whole 5])]
# [1, 2, 3]
; (Summary (CountSample [9, 1, 5, 3])) & Value
# [9/2, 4, 8, 35/4]
; (Summary [[Whole 8, 1], [Whole 2, 3], [Whole 99, 0]]) & Value
# [7/2, 2, 6, 27/4]

```
## M3: normalized Gaussian density and CDF bounds

For |x|<=2, exp(-x²/2) is the square of exp(-x²/4).
The latter is constructed by the signed exponential certificate in
analysis.hc. A decreasing integrand on [0,2] gives Darboux bounds.
The unnormalized positive tail beyond two is bounded above by
exp(-2)/2, since 1<=t/2 there. Thus twice the integral on [0,2]
plus a certified tail enclosure supplies the normalization constant.
No pi, square-root oracle or Normal CDF table is needed.
CDF uses symmetry about zero and division of positive intervals.
The returned brackets can be coarse; no exact irrational value or
unrestricted real domain is asserted.
```
.GaussianKernel {.a _; .x (a .0); .n (a .1);
  (A.Nonnegative (Subtract [Whole 2, A.Abs x])) ? {
    .exp (A.ExpBounds [Negate (Divide [Square x, Whole 4]), n]);
    F.Interval [Square (exp .0), Square (exp .1)]
  } : {$!!.normal-domain}};
.gauss-from {.a _; .x (a .0); .h (a .1); .k (a .2); .n (a .3); .lo (a .4); .hi (a .5);
  (k = 0) ? {F.Interval [lo, hi]} : {
    .next (Add [x, h]);
    .left (GaussianKernel [x, n]); .right (GaussianKernel [next, n]);
    gauss-from [next, h, ((k - 1).##), n,
      Add [lo, Multiply [h, right .0]], Add [hi, Multiply [h, left .1]]]
  }};
.gauss-integral {.a _; .x (a .0); .k (a .1); .n (a .2);
  gauss-from [Whole 0, Divide [x, Whole k], k, n, Whole 0, Whole 0]};
.normal-domain {.a _; .x (a .0); .k (a .1); .n (a .2);
  (is-count k) ? {(is-count n) ? {
    ((k .> 0) ? {(k .<= 4)}) ? {
      (n .<= 4) ? {A.Nonnegative (Subtract [Whole 2, A.Abs x])}
    }
  }}};
.normalizer {.a _; .k (a .0); .n (a .1);
  .core (gauss-integral [Whole 2, k, n]); .edge (GaussianKernel [Whole 2, n]);
  F.Interval [Multiply [Whole 2, core .0], Add [Multiply [Whole 2, core .1], edge .1]]};
.quotient-interval {.a _; .x (a .0); .y (a .1);
  F.Interval [Divide [x .0, y .1], Divide [x .1, y .0]]};
.NormalDensity {.a _; (normal-domain a) ? {
  quotient-interval [GaussianKernel [a .0, a .2], normalizer [a .1, a .2]]
} : {$!!.normal-domain}};
.NormalCDF {.a _; .x (a .0); .k (a .1); .n (a .2);
  (normal-domain a) ? {
    .half (Ratio [1, 0, 2, 0]);
    .p (quotient-interval [gauss-integral [A.Abs x, k, n], normalizer [k, n]]);
    .lo ((Less [x, Whole 0]) ? {Subtract [half, p .1]} : {Add [half, p .0]});
    .hi ((Less [x, Whole 0]) ? {Subtract [half, p .0]} : {Add [half, p .1]});
    F.Interval [(A.Nonnegative lo) ? {lo} : {Whole 0},
                (Less [Whole 1, hi]) ? {Whole 1} : {hi}]
  } : {$!!.normal-domain}};
; .a (GaussianKernel [Whole 1, 3]); .b (GaussianKernel [Negate (Whole 1), 3]); .c (GaussianKernel [Whole 2, 3]);
; [Equal [a .0, b .0], Equal [a .1, b .1], Less [c .1, a .0]]
# [<>, <>, <>]
; .a (NormalCDF [Whole 1, 2, 3]); .b (NormalCDF [Negate (Whole 1), 2, 3]);
; [F.Bounds (NormalCDF [Whole 0, 2, 3]), Equal [Add [a .0, b .1], Whole 1], Equal [Add [a .1, b .0], Whole 1], Less [Ratio [1, 0, 2, 0], a .0]]
# [[1/2, 1/2], <>, <>, <>]
; .a (NormalDensity [Whole 0, 2, 3]); .b (NormalDensity [Whole 1, 2, 3]);
; [A.Positive (a .0), A.Positive (b .0), Less [b .1, a .1]]
# [<>, <>, <>]
; NormalCDF [Whole 3, 2, 3]
# $!!.normal-domain
