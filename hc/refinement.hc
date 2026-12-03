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
.Nested {.a _; .old (a .0); .new (a .1);
  (Less [new .1, new .0]) ? {()} : {
    (Less [new .0, old .0]) ? {()} : {
      (Less [old .1, new .1]) ? {()} : {<>}
    }
  }};
.Within {.a _; .interval (a .0); .tol (a .1);
  (Less [tol, Width interval]) ? {()} : {<>}};
.walk {.a _; .current (a .0); .tol (a .1); .budget (a .2);
  .step (a .3); .context (a .4);
  (Within [current, tol]) ? {[“converged”, current, budget]} : {
    (budget = 0) ? {[“exhausted”, current, budget]} : {
      .next (step [context, current]);
      (Nested [current, next]) ? {
        (Less [Width next, Width current]) ? {
          walk [next, tol, ((budget - 1).##), step, context]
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
    (Less [square, target]) ? {Interval [mid, interval .1]} :
      {Interval [interval .0, mid]}
  }};
.SqrtEncloses {.a _; .target (a .0); .interval (a .1);
  .lo (interval .0); .hi (interval .1);
  (Less [lo, Whole 0]) ? {()} : {
    (Less [hi, lo]) ? {()} : {
      (Less [target, Multiply [lo, lo]]) ? {()} :
        {(Less [Multiply [hi, hi], target]) ? {()} : {<>}}
    }
  }};
.Sqrt {.a _; .n (a .0); .tol (a .1); .budget (a .2);
  (is-count n) ? {
    .target (Whole n);
    .upper (Add [target, Whole 1]);
    Refine [Interval [Whole 0, upper], tol, budget, SqrtStep, target]
  } : {$!!.invalid-root-target}};

```
## Interval width, nesting, and rejection

The driver checks the width before using its budget. An identity step
cannot claim progress; a step that leaves the bracket is also rejected.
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

```
## Constructive square-root enclosure

Bisect the exact bracket [0,3] for sqrt(2) until its width is at most
1/4. The final squared endpoint tests independently check containment.
A tighter tolerance with insufficient budget reports exhaustion.
```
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
