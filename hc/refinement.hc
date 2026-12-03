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
