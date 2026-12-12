#!/usr/bin/env hc
```
# Certified rational interval refinement over Denums (Figure 017.13)

Intervals are ordered pairs of Ratio states [lower, upper]. Arithmetic
and comparisons use ratio.hc; only Bounds performs numerical readout.
The driver accepts an interval, positive tolerance, Count step budget,
a refinement procedure, and its context. Each step must be nested and
strictly narrower. Return ["converged"|"exhausted"|"invalid-step",
interval, remaining budget]. A successful width test certifies the
enclosure size, not that an arbitrary step preserves a target property.
That invariant is the responsibility of the supplied procedure.

The square-root example supplies its own invariant:
0 <= lower <= upper, lower² <= target <= upper². It uses exact
bisection of a nonnegative whole target. No floating-point oracle.
The unreduced ratio representation can grow rapidly; the step budget
bounds calls, not memory, bit complexity, or recursion depth.
```
Ratios <- './hc/ratio.hc';
.Ratio Ratios.Ratio;
.Whole Ratios.Whole;
.Add Ratios.Add;
.Subtract Ratios.Subtract;
.Multiply Ratios.Multiply;
.Equal Ratios.Equal;
.Less Ratios.Less;
.Value Ratios.Value;
.is-count {_ ~ (0.<>)};
.Interval {.a _; (Less [a .1, a .0]) ? {$!!.invalid-interval} : {a}};
.Width {.a _; Subtract [a .1, a .0]};
.Bounds {.a _; [Value (a .0), Value (a .1)]};
.Midpoint {.a _; Multiply [Add a, Ratio [1, 0, 2, 0]]};
.not-less {.a _; ((Less a) ? {1} : {0}) = 0};
.Nested {.a _; .old (a .0); .new (a .1);
  ((not-less [new .1, new .0]) ? {not-less [new .0, old .0]}) ? {not-less [old .1, new .1]}};
.Within {.a _; .interval (a .0); .tol (a .1);
  not-less [tol, Width interval]};
.walk {.a _; .current (a .0); .tol (a .1); .budget (a .2);
  .step (a .3); .context (a .4);
  (Within [current, tol]) ? {[“converged”, current, budget]} : {
    (budget = 0) ? {[“exhausted”, current, budget]} : {
      .next (step [context, current]);
      (Nested [current, next]) ? {
        (Less [Width next, Width current]) ? {
          walk [next, tol, ((budget - 1).#), step, context]
        } : {[“invalid-step”, current, budget]}
      } : {[“invalid-step”, current, budget]}
    }
  }};
.Refine {.a _; .current (a .0); .tol (a .1); .budget (a .2);
  (is-count budget) ? {
    (Less [Whole 0, tol]) ? {
      (Less [current .1, current .0]) ? {$!!.invalid-interval} : {walk a}
    } : {$!!.invalid-tolerance}
  } : {$!!.invalid-budget}};
.SqrtStep {.a _; .target (a .0); .interval (a .1);
  .mid (Midpoint interval); .square (Multiply [mid, mid]);
  (Equal [square, target]) ? {Interval [mid, mid]} : {
    (Less [square, target]) ? {Interval [mid, interval .1]} : {Interval [interval .0, mid]}
  }};
.SqrtEncloses {.a _; .target (a .0); .interval (a .1);
  .lo (interval .0); .hi (interval .1);
  (((not-less [lo, Whole 0]) ? {not-less [hi, lo]}) ? {not-less [target, Multiply [lo, lo]]}) ? {not-less [Multiply [hi, hi], target]}};
.Sqrt {.a _; .n (a .0); .tol (a .1); .budget (a .2);
  (is-count n) ? {
    .target (Whole n);
    .upper (Add [target, Whole 1]);
    Refine [Interval [Whole 0, upper], tol, budget, SqrtStep, target]
  } : {$!!.invalid-root-target}};

```
## Interval refinement, rejection and square-root certificates
```
; .a (Interval [Whole 0, Whole 2]);
; .b (Interval [Ratio [1, 0, 2, 0], Whole 1]);
; [Bounds b, Value (Width b), Nested [a, b], Nested [b, a], Within [b, Ratio [1, 0, 2, 0]]]
# [[1/2, 1], 1/2, <>, (), <>]
; .a (Interval [Whole 0, Whole 2]);
; .result (Refine [a, Ratio [1, 0, 4, 0], 3, {_ .1}, 0]);
; [result .0, Bounds (result .1), result .2]
# [“invalid-step”, [0, 2], 3]
; .a (Interval [Whole 0, Whole 2]);
; .result (Refine [a, Ratio [1, 0, 4, 0], 3, {Interval [Whole 1, Whole 3]}, 0]);
; [result .0, Bounds (result .1), result .2]
# [“invalid-step”, [0, 2], 3]
; Interval [Whole 2, Whole 1]
# $!!.invalid-interval
; Refine [Interval [Whole 0, Whole 1], Whole 0, 2, {_ .1}, 0]
# $!!.invalid-tolerance

; .tol (Ratio [1, 0, 4, 0]);
; .r (Sqrt [2, tol, 8]);
; .i (r .1);
; [r .0, Bounds i, r .2, SqrtEncloses [Whole 2, i], Within [i, tol]]
# [“converged”, [21/16, 3/2], 4, <>, <>]
; .tol (Ratio [1, 0, 100, 0]);
; .r (Sqrt [2, tol, 1]);
; [r .0, Bounds (r .1), r .2, SqrtEncloses [Whole 2, r .1]]
# [“exhausted”, [0, 3/2], 0, <>]
; .i (SqrtStep [Whole 4, Interval [Whole 0, Whole 4]]);
; [Bounds i, SqrtEncloses [Whole 4, i], Equal [Width i, Whole 0]]
# [[2, 2], <>, <>]
; Sqrt [Ratio [1, 0, 2, 0], Whole 1, 2]
# $!!.invalid-root-target

```
## Constructive sufficiency: a rate-bearing observation, not a real-number completion

Figure 017.08b section 2.4 and 017.08d: a specified quantity is a
generative family of finite states with a certified rational enclosure
and an effective rate, not an arbitrary element of a completed continuum.

Observe accepts [context, seed, view, advance, initial-bound, tolerance].
Both view and advance are procedures on [context,state]. The caller
establishes the mathematical enclosure invariant and a rate of at most
B/2^k for the interval width at stage k. Observe computes the finite
stage ceiling from B and the requested positive rational tolerance,
rather than requiring a guessed budget. Each raw interval is checked
against that stage's rate, and intersected with the previous enclosure.
Disjoint enclosures and violations of the rate are refused. A valid
family terminates by the computed ceiling, because 2^k grows without
bound. These runtime checks do not prove an arbitrary supplied family
encloses a common target; that proof belongs to each construction.
The result is [status, interval, stages-used, current-rate, state].
No arbitrary real, equality of limits, or choice of a subsequence
is required. The mathematical termination statement assumes exact
Counts and adequate execution resources.
```
.half-rate (Ratio [1, 0, 2, 0]);
.plan-from {.a _; .bound (a .0); .tol (a .1); .k (a .2);
  (not-less [tol, bound]) ? {k} : {
    plan-from [Multiply [bound, half-rate], tol, k + 1]
  }};
.RateSteps {.a _; .bound (a .0); .tol (a .1);
  (Less [Whole 0, tol]) ? {
    (not-less [bound, Whole 0]) ? {plan-from [bound, tol, 0]} : {$!!.invalid-rate}
  } : {$!!.invalid-tolerance}};
.Intersection {.a _; .x (a .0); .y (a .1);
  .lo ((Less [x .0, y .0]) ? {y .0} : {x .0});
  .hi ((Less [x .1, y .1]) ? {x .1} : {y .1});
  (Less [hi, lo]) ? {$!!.disjoint-enclosures} : {Interval [lo, hi]}};
.observe-next {.a _; .context (a .0); .state (a .1); .view (a .2); .advance (a .3);
  .rate (a .4); .tol (a .5); .remaining (a .6); .k (a .7); .prior (a .8);
  .raw (view [context, state]);
  (Less [raw .1, raw .0]) ? {$!!.invalid-interval} : {
    (Within [raw, rate]) ? {
      (Less [raw .1, prior .0]) ? {$!!.disjoint-enclosures} : {
        (Less [prior .1, raw .0]) ? {$!!.disjoint-enclosures} : {
          .i (Intersection [prior, raw]);
          (Within [i, tol]) ? {[“converged”, i, k, rate, state]} : {
            (remaining = 0) ? {$!!.rate-contradiction} : {
              observe-next [context, advance [context, state], view, advance,
                Multiply [rate, half-rate], tol, ((remaining - 1).#), k + 1, i]
            }
          }
        }
      }
    } : {$!!.rate-violation}
  }};
.Observe {.a _; .context (a .0); .seed (a .1); .view (a .2); .advance (a .3); .rate (a .4); .tol (a .5);
  (Less [Whole 0, tol]) ? {
    (not-less [rate, Whole 0]) ? {
      .n (RateSteps [rate, tol]); .initial (view [context, seed]);
      observe-next [context, seed, view, advance, rate, tol, n, 0, initial]
    } : {$!!.invalid-rate}
  } : {$!!.invalid-tolerance}};
; [RateSteps [Whole 3, Ratio [1, 0, 8, 0]], RateSteps [Whole 1, Ratio [1, 0, 100, 0]], RateSteps [Whole 0, Whole 1]]
# [5, 7, 0]
; Bounds (Intersection [Interval [Whole 0, Whole 2], Interval [Whole 1, Whole 3]])
# [1, 2]
; Intersection [Interval [Whole 0, Whole 1], Interval [Whole 2, Whole 3]]
# $!!.disjoint-enclosures
; .view {_ .1};
; .bad {_ .1};
; Observe [0, Interval [Whole 0, Whole 2], view, bad, Whole 2, Whole 1]
# $!!.rate-violation
; .view {_ .1}; .disjoint {Interval [Whole 3, Whole 4]};
; Observe [0, Interval [Whole 0, Whole 2], view, disjoint, Whole 2, Whole 1]
# $!!.disjoint-enclosures
; RateSteps [Whole 1, Whole 0]
# $!!.invalid-tolerance

```
## Square root to a requested tolerance (E2, E4, E46)

Use a common-denominator dyadic state [lower tally, upper tally,
denominator tally] rather than repeatedly cross-multiplying unreduced
endpoint ratios. Each step doubles the denominator and endpoints;
the midpoint numerator is the sum of the old endpoint numerators.
The square comparison uses native Denum products against n*d².
The selected half preserves the root enclosure and halves its width;
an exact midpoint can collapse it. Starting at [0,n+1] supplies
B=n+1. All finite stages are generated by the same law. The family
represents sqrt(n) by its certified observations, not by an external
real-valued root operator. This is the scoped witness for E2.
```
Denums <- './hc/denum.hc';
.tally {Denums.Denum [0, [_]]};
.root-view {.a _; .s (a .1); .d (Denums.kd_total (s .2));
  Interval [Ratio [Denums.kd_total (s .0), 0, d, 0], Ratio [Denums.kd_total (s .1), 0, d, 0]]};
.root-advance {.a _; .n (a .0); .s (a .1);
  .lo (s .0); .hi (s .1); .d (s .2);
  .dd (Denums.kd_add [d, d]); .mid (Denums.kd_add [lo, hi]);
  .square (Denums.kd_total (Denums.kd_star [mid, mid]));
  .target (Denums.kd_total (Denums.kd_star [n, Denums.kd_star [dd, dd]]));
  (square = target) ? {[mid, mid, dd]} : {
    (square .< target) ? {[mid, Denums.kd_add [hi, hi], dd]} : {[Denums.kd_add [lo, lo], mid, dd]}
  }};
.SqrtTo {.a _; .n (a .0); .tol (a .1);
  (is-count n) ? {
    .upper (Denums.kd_add [tally n, tally 1]);
    Observe [tally n, [tally 0, upper, tally 1], root-view, root-advance, Whole (Denums.kd_total upper), tol]
  } : {$!!.invalid-root-target}};
; .tol (Ratio [1, 0, 100, 0]); .r (SqrtTo [2, tol]);
; [r .0, r .2, Bounds (r .1), SqrtEncloses [Whole 2, r .1], Within [r .1, tol]]
# [“converged”, 9, [723/512, 363/256], <>, <>]
; .tol (Ratio [1, 0, 1000, 0]); .r (SqrtTo [3, tol]);
; [r .0, r .2, SqrtEncloses [Whole 3, r .1], Within [r .1, tol], Nested [(SqrtTo [3, Ratio [1, 0, 10, 0]]) .1, r .1]]
# [“converged”, 12, <>, <>, <>]
; .r (SqrtTo [0, Ratio [1, 0, 16, 0]]);
; [r .0, SqrtEncloses [Whole 0, r .1], Within [r .1, Ratio [1, 0, 16, 0]]]
# [“converged”, <>, <>]
; SqrtTo [2, Whole 0]
# $!!.invalid-tolerance
