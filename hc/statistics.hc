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
