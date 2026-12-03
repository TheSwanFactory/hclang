#!/usr/bin/env hc
```
# Finite analysis over constructed rational states

Functions here are HC procedures from Ratio to Ratio, not formal expressions.
No host transcendental arithmetic, numerical quotient between observations,
or symbolic differentiation is used. A bound on a derivative or monotonicity
over a real interval is an admitted analytic premise, not proved by sampling.
The certificates below are conditional on those premises. Step limits bound
recursion, not bit complexity: unreduced rational loads can grow quickly.
```
R <- './hc/ratio.hc';
F <- './hc/refinement.hc';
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
.Interval F.Interval;
.Bounds F.Bounds;
.half (Ratio [1, 0, 2, 0]);
.is-count {_ ~ (0.<>)};
.Positive {Less [Whole 0, _]};
.Nonnegative {((Less [_, Whole 0]) ? {1} : {0}) = 0};
.Abs {.x _; (Less [x, Whole 0]) ? {Negate x} : {x}};
.Square {.x _; Multiply [x, x]};
.Cube {.x _; Multiply [Square x, x]};
.PowFrom {.a _; .x (a .0); .n (a .1); .acc (a .2);
  (n = 0) ? {acc} : {PowFrom [x, ((n - 1).##), Multiply [acc, x]]}};
.Pow {.a _; .x (a .0); .n (a .1);
  (is-count n) ? {
    (n .<= 16) ? {PowFrom [x, n, Whole 1]} : {$!!.power-bound}
  } : {$!!.invalid-count}};

```
## Secants, continuity and a derivative enclosure

For h>0 and |f''|<=M on [x,x+h], the mean-value and integration
inequality gives |(f(x+h)-f(x))/h-f'(x)|<=M*h/2.
Continuity at x is witnessed separately by the bound |f(x+h)-f(x)|
<=L*|h| when |f'|<=L on the joining segment.
```
.Secant {.a _; .f (a .0); .x (a .1); .h (a .2);
  (Equal [h, Whole 0]) ? {$!!.zero-step} : {
    Divide [Subtract [f (Add [x, h]), f x], h]}};
.DerivativeBounds {.a _; .f (a .0); .x (a .1); .h (a .2); .m (a .3);
  ((Positive h) ? {Nonnegative m}) ? {
    .s (Secant [f, x, h]); .err (Multiply [Multiply [m, h], half]);
    Interval [Subtract [s, err], Add [s, err]]
  } : {$!!.invalid-derivative-bound}};
.ContinuityCheck {.a _; .f (a .0); .x (a .1); .h (a .2); .l (a .3);
  (Nonnegative l) ? {
    .diff (Abs (Subtract [f (Add [x, h]), f x]));
    .cap (Multiply [l, Abs h]);
    [diff, cap, Nonnegative (Subtract [cap, diff])]
  } : {$!!.invalid-continuity-bound}};
; .a (DerivativeBounds [Square, Whole 3, Ratio [1, 0, 4, 0], Whole 2]);
; .b (DerivativeBounds [Square, Whole 3, Ratio [1, 0, 8, 0], Whole 2]);
; [Bounds a, Bounds b, F.Nested [a, b], F.Within [b, Ratio [1, 0, 4, 0]]]
# [[6, 13/2], [6, 25/4], <>, <>]
; Bounds (DerivativeBounds [Square, Negate (Whole 2), Ratio [1, 0, 2, 0], Whole 2])
# [-4, -3]
; .c (ContinuityCheck [Square, Whole 2, Ratio [1, 0, 4, 0], Whole 5]);
; [Value (c .0), Value (c .1), c .2]
# [17/16, 5/4, <>]
; Secant [Square, Whole 1, Whole 0]
# $!!.zero-step
; DerivativeBounds [Square, Whole 1, Whole 1, Negate (Whole 2)]
# $!!.invalid-derivative-bound

```
## Monotone quadrature, trapezium rule and logarithm

An ordered partition creates lower and upper Darboux sums for a function
known monotone on the interval (either direction). The returned trapezium
estimate is their mean. The function's monotonicity is a premise; sampled
reversals are rejected, but lack of a sampled reversal is not a proof.
The interval bounds apply to the entire integral under that premise.
Log(x) on [1,2] is the integral of 1/t; no logarithm oracle is supplied.
```
.min {.a _; (Less a) ? {a .0} : {a .1}};
.max {.a _; (Less a) ? {a .1} : {a .0}};
.sum-partition {.a _; .f (a .0); .x (a .1); .h (a .2); .n (a .3); .lo (a .4); .hi (a .5); .up (a .6);
  (n = 0) ? {[lo, hi]} : {
    .next (Add [x, h]); .p (f x); .q (f next);
    .bad ((up = 1) ? {(Less [q, p]) ? {1} : {0}} : {(Less [p, q]) ? {1} : {0}});
    (bad = 1) ? {$!!.nonmonotone-samples} : {
      .l (Multiply [h, min [p, q]]); .u (Multiply [h, max [p, q]]);
      sum-partition [f, next, h, ((n - 1).##), Add [lo, l], Add [hi, u], up]
    }
  }};
.IntegralBounds {.a _; .f (a .0); .left (a .1); .right (a .2); .n (a .3); .up (a .4);
  (is-count n) ? {
    ((n .> 0) ? {(n .<= 16)}) ? {
      (Less [left, right]) ? {
        .h (Divide [Subtract [right, left], Whole n]);
        ((((up = 0) ? {1} : {(up = 1) ? {1} : {0}})) = 1) ? {
          Interval (sum-partition [f, left, h, n, Whole 0, Whole 0, up])
        } : {$!!.invalid-direction}
      } : {$!!.invalid-integration-domain}
    } : {$!!.partition-bound}
  } : {$!!.partition-bound}};
.Trapezium {.a _; F.Midpoint (IntegralBounds a)};
.LogBounds {.a _; .x (a .0); .n (a .1);
  (Equal [x, Whole 1]) ? {Interval [Whole 0, Whole 0]} : {
    ((Less [Whole 1, x]) ? {Nonnegative (Subtract [Whole 2, x])}) ? {
      IntegralBounds [R.Reciprocal, Whole 1, x, n, 0]
    } : {$!!.log-domain}
  }};
; .a (IntegralBounds [Square, Whole 0, Whole 2, 4, 1]);
; .b (IntegralBounds [Square, Whole 0, Whole 2, 8, 1]);
; [Bounds a, Bounds b, F.Nested [a, b], Value (Trapezium [Square, Whole 0, Whole 2, 4, 1])]
# [[7/4, 15/4], [35/16, 51/16], <>, 11/4]
; Bounds (IntegralBounds [Square, Whole 1, Whole 2, 2, 1])
# [13/8, 25/8]
; .a (LogBounds [Whole 2, 2]); .b (LogBounds [Whole 2, 4]);
; [Bounds a, F.Nested [a, b], Less [F.Width b, F.Width a], Bounds (LogBounds [Whole 1, 2])]
# [[7/12, 5/6], <>, <>, [0, 0]]
; LogBounds [Whole 3, 4]
# $!!.log-domain
; IntegralBounds [Square, Whole 0, Whole 1, 2, 0]
# $!!.nonmonotone-samples

```
## Exponential series with a tail certificate

For 0<=x<=1 and n>=0, t(k+1)=t(k)*x/(k+1).
After term n, the remaining sum is bounded by twice the next term
because every subsequent ratio is at most 1/2. The lower bound is
the partial sum. Negative x in [-1,0] uses reciprocal interval
endpoints. A finite interval is the certificate, not an exact real.
```
.exp-sum {.a _; .x (a .0); .n (a .1); .k (a .2); .term (a .3); .sum (a .4);
  .next (Divide [Multiply [term, x], Whole (k + 1)]);
  (k = n) ? {Interval [sum, Add [sum, Multiply [Whole 2, next]]]} : {
    exp-sum [x, n, k + 1, next, Add [sum, next]]
  }};
.ExpBounds {.a _; .x (a .0); .n (a .1);
  (is-count n) ? {
    (n .<= 6) ? {
      (Nonnegative (Subtract [Whole 1, Abs x])) ? {
        .i (exp-sum [Abs x, n, 0, Whole 1, Whole 1]);
        (Less [x, Whole 0]) ? {Interval [R.Reciprocal (i .1), R.Reciprocal (i .0)]} : {i}
      } : {$!!.exp-domain}
    } : {$!!.series-bound}
  } : {$!!.series-bound}};
; .a (ExpBounds [Whole 1, 3]); .b (ExpBounds [Whole 1, 4]);
; [Bounds a, Bounds b, F.Nested [a, b], Bounds (ExpBounds [Negate (Whole 1), 3])]
# [[8/3, 11/4], [65/24, 109/40], <>, [4/11, 3/8]]
; Bounds (ExpBounds [Ratio [1, 0, 2, 0], 2])
# [13/8, 5/3]
; ExpBounds [Whole 2, 4]
# $!!.exp-domain

```
## Newton refinement, numerical solution and Euler integration

For target t>0 and seed x>0, t/x and x straddle sqrt(t).
The arithmetic mean of x and t/x is a Newton step. Its new pair
provides a tighter enclosure, with no claim about arbitrary roots.
Euler integration accepts a numerical RHS procedure [t,y]->Ratio.
It returns a discrete trajectory endpoint, not an ODE error certificate.
```
.RootBounds {.a _; .t (a .0); .x (a .1);
  ((Positive t) ? {Positive x}) ? {
    .q (Divide [t, x]); Interval [min [x, q], max [x, q]]
  } : {$!!.root-domain}};
.NewtonRoot {.a _; .t (a .0); .x (a .1);
  ((Positive t) ? {Positive x}) ? {
    Multiply [Add [x, Divide [t, x]], half]
  } : {$!!.root-domain}};
.euler-from {.a _; .f (a .0); .t (a .1); .y (a .2); .h (a .3); .n (a .4);
  (n = 0) ? {[t, y]} : {
    euler-from [f, Add [t, h], Add [y, Multiply [h, f [t, y]]], h, ((n - 1).##)]
  }};
.Euler {.a _; .n (a .4); .h (a .3);
  (is-count n) ? {
    (n .<= 16) ? {
      (Less [Whole 0, h]) ? {euler-from a} : {$!!.invalid-step}
    } : {$!!.step-bound}
  } : {$!!.step-bound}};
; .t (Whole 2); .x (Ratio [3, 0, 2, 0]); .next (NewtonRoot [t, x]);
; [Value next, Bounds (RootBounds [t, next]), F.Nested [RootBounds [t, x], RootBounds [t, next]]]
# [17/12, [24/17, 17/12], <>]
; .t (Whole 5); .x (Whole 2); .next (NewtonRoot [t, x]);
; [Value next, F.Nested [RootBounds [t, x], RootBounds [t, next]]]
# [9/4, <>]
; .grow {_ .1};
; (Euler [grow, Whole 0, Whole 1, Ratio [1, 0, 2, 0], 2]) & Value
# [1, 9/4]
; .rhs {.a _; Multiply [Whole 2, a .0]};
; (Euler [rhs, Whole 0, Whole 3, Ratio [1, 0, 2, 0], 4]) & Value
# [2, 6]
; Euler [rhs, Whole 0, Whole 3, Whole 0, 4]
# $!!.invalid-step

```
## Tolerance-driven derivative refinement and an FTC witness

A derivative certificate at a smaller step is intersected with its
predecessor; empty intersection detects contradictory supplied premises.
A successful certificate meets the tolerance, while exhaustion retains
the best enclosure. The analytic derivative bound remains a premise.
```
.intersect {.a _; .x (a .0); .y (a .1);
  Interval [max [x .0, y .0], min [x .1, y .1]]};
.derivative-walk {.a _; .f (a .0); .x (a .1); .h (a .2); .m (a .3); .tol (a .4); .n (a .5); .i (a .6);
  (F.Within [i, tol]) ? {[“converged”, i, h, n]} : {
    (n = 0) ? {[“exhausted”, i, h, n]} : {
      .step (Multiply [h, half]);
      .next (intersect [i, DerivativeBounds [f, x, step, m]]);
      derivative-walk [f, x, step, m, tol, ((n - 1).##), next]
    }
  }};
.DerivativeRefine {.a _; .f (a .0); .x (a .1); .h (a .2); .m (a .3); .tol (a .4); .n (a .5);
  (is-count n) ? {
    (n .<= 8) ? {
      (Positive tol) ? {
        derivative-walk [f, x, h, m, tol, n, DerivativeBounds [f, x, h, m]]
      } : {$!!.invalid-tolerance}
    } : {$!!.step-bound}
  } : {$!!.step-bound}};
; .r (DerivativeRefine [Square, Whole 3, Whole 1, Whole 2, Ratio [1, 0, 4, 0], 4]);
; [r .0, Bounds (r .1), Value (r .2), r .3]
# [“converged”, [6, 25/4], 1/8, 1]
; .r (DerivativeRefine [Square, Whole 3, Whole 1, Whole 2, Ratio [1, 0, 16, 0], 1]);
; [r .0, Bounds (r .1), r .3]
# [“exhausted”, [6, 7], 0]

```
Given an independently specified antiderivative g of f, g(b)-g(a)
is the FTC area reading. Check that it falls in the independently
constructed quadrature enclosure. This is a numerical consistency
witness for the stated analytic relationship, not symbolic proof.
```
.FTCWitness {.a _; .f (a .0); .g (a .1); .l (a .2); .u (a .3); .n (a .4); .direction (a .5);
  .area (Subtract [g u, g l]); .bracket (IntegralBounds [f, l, u, n, direction]);
  [area, bracket, F.Nested [bracket, Interval [area, area]]]};
.cube-third {.x _; Divide [Cube x, Whole 3]};
; .a (FTCWitness [Square, cube-third, Whole 0, Whole 2, 4, 1]);
; [Value (a .0), Bounds (a .1), a .2]
# [8/3, [7/4, 15/4], <>]
; .a (FTCWitness [Square, cube-third, Whole 1, Whole 3, 4, 1]);
; [Value (a .0), a .2]
# [26/3, <>]

```
## Certified constant-rate growth and decay

For y'=k*y, y(0)=y0>=0 the admitted analytic solution is y0*exp(k*t).
Compose its exponential enclosure without calling host exp. The scope
is |k*t|<=1 and t>=0. The Euler method above remains a separate
numerical approximation for general numerical right-hand sides.
```
.GrowthBounds {.a _; .y (a .0); .k (a .1); .t (a .2); .n (a .3);
  ((Nonnegative y) ? {Nonnegative t}) ? {
    .i (ExpBounds [Multiply [k, t], n]);
    Interval [Multiply [y, i .0], Multiply [y, i .1]]
  } : {$!!.growth-domain}};
; Bounds (GrowthBounds [Whole 2, Whole 1, Whole 1, 3])
# [16/3, 11/2]
; Bounds (GrowthBounds [Whole 2, Negate (Whole 1), Whole 1, 3])
# [8/11, 3/4]

; [Value (Pow [Whole 2, 3]), Value (Pow [Whole 5, 0])]
# [8, 1]
