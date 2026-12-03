#!/usr/bin/env hc
```
# Differential calculus, integration, and numerical methods

Concepts from 017.09 — Recount: The Concept Bar.

Denum loads hold integer coordinates or partition sizes. The examples use exact
HC quotients for rational steps and areas.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
.loads {Denum [0, _]};
.square {_ ** 2};
A <- './hc/analysis.hc';
R <- './hc/ratio.hc';
F <- './hc/refinement.hc';
.Whole R.Whole;
.Ratio R.Ratio;
.Value R.Value;
.Add R.Add;
.Subtract R.Subtract;
.Multiply R.Multiply;
.Divide R.Divide;
.Negate R.Negate;
.Less R.Less;
.Equal R.Equal;

```
## E47, E48 — Continuity and derivative

For the square procedure, use the Lipschitz bound on the stated
neighbourhood and the second-derivative bound of 2. Refine the secant
enclosure to the requested tolerance, or report exhaustion.
```
; .r (A.DerivativeRefine [A.Square,Whole 3,Whole 1,Whole 2,Ratio [1,0,4,0],4]);
; [r .0,F.Bounds (r .1),F.Within [r .1,Ratio [1,0,4,0]]]
# [“converged”,[6,25/4],<>]
; F.Bounds (A.DerivativeBounds [A.Square,Negate (Whole 2),Ratio [1,0,2,0],Whole 2])
# [-4,-3]
; .c (A.ContinuityCheck [A.Square,Whole 2,Ratio [1,0,4,0],Whole 5]);
; [Value (c .0),Value (c .1),c .2]
# [17/16,5/4,<>]
; .c (A.ContinuityCheck [A.Square,Whole 1,Ratio [1,0,8,0],Whole 3]);
; [Value (c .0),Value (c .1),c .2]
# [17/64,3/8,<>]
```
## E49 — Product, quotient, and chain rules

At x=2, combine the values and slopes of x² and x+1. For the chain rule use the
derivative of (x+1)².
```
; .x ((loads [2]).##);
; .f (square x);
; .df (2 * x);
; .g (x + 1);
; .dg 1;
; [(df * g) + (f * dg), ((df * g) - (f * dg)) / (square g), (2 * g) * dg]
# [16, 8/9, 6]

```
## E50 — Stationary point and convexity

For (x−2)², read first derivatives on each side of the minimum and at it. The
second derivative is the constant positive slope of the first derivative.
```
; .samples (loads [1, 2, 3]);
; [samples & {2 * (_ - 2)}, 2]
# [[-2, 0, 2], 2]

```
## E51, E52 — Quadrature and Fundamental Theorem of Calculus

Darboux sums enclose the integral on a monotone interval. A supplied
candidate antiderivative is checked against both the area bounds and
a finite derivative enclosure. This is a scoped consistency witness,
not a universal proof of FTC or all integration techniques.
```
.cube-third {.x _; Divide [A.Cube x,Whole 3]};
; .a (A.IntegralBounds [A.Square,Whole 0,Whole 2,4,1]); .b (A.IntegralBounds [A.Square,Whole 0,Whole 2,8,1]);
; [F.Bounds a,F.Bounds b,F.Nested [a,b],Value (A.Trapezium [A.Square,Whole 0,Whole 2,4,1])]
# [[7/4,15/4],[35/16,51/16],<>,11/4]
; .a (A.FTCWitness [A.Square,cube-third,Whole 0,Whole 2,4,1]);
; .b (A.FTCWitness [A.Square,cube-third,Whole 1,Whole 3,4,1]);
; [Value (a .0),a .2,Value (b .0),b .2]
# [8/3,<>,26/3,<>]
; .d (A.DerivativeBounds [cube-third,Whole 2,Ratio [1,0,8,0],Whole 5]);
; [Less [(d .0),Whole 4],Less [Whole 4,(d .1)]]
# [<>,<>]
```
## E53 — Numerical differential equation

Apply the supplied slope function at each finite step, rather than
supply a closed-form solution as input.
```
; .grow {_ .1};
; (A.Euler [grow,Whole 0,Whole 1,Ratio [1,0,2,0],2]) & Value
# [1,9/4]
; .rhs {.a _; Multiply [Whole 2,a .0]};
; (A.Euler [rhs,Whole 0,Whole 3,Ratio [1,0,2,0],4]) & Value
# [2,6]
; F.Bounds (A.GrowthBounds [Whole 2,Negate (Whole 1),Whole 1,3])
# [8/11,3/4]
```
## E54 — Numerical sign change, iteration, Newton and trapezium

Bracket a sign-changing root of the continuous increasing function
x²−target on the nonnegative axis, then refine with native products.
A separate Newton iteration supplies a nested root enclosure.
```
.SignRoot {.a _; .t (a .0); .lo (a .1); .hi (a .2);
  ((Less [A.Square lo,t]) ? {Less [t,A.Square hi]}) ? {
    F.Refine [F.Interval [lo,hi],a .3,12,F.SqrtStep,t]
  } : {$!!.no-sign-change}};
; .r (SignRoot [Whole 2,Whole 1,Whole 2,Ratio [1,0,8,0]]);
; [r .0,F.SqrtEncloses [Whole 2,r .1],F.Within [r .1,Ratio [1,0,8,0]]]
# [“converged”,<>,<>]
; .r (SignRoot [Whole 5,Whole 2,Whole 3,Ratio [1,0,8,0]]);
; [r .0,F.SqrtEncloses [Whole 5,r .1],F.Within [r .1,Ratio [1,0,8,0]]]
# [“converged”,<>,<>]
; SignRoot [Whole 5,Whole 0,Whole 2,Whole 1]
# $!!.no-sign-change
; .t (Whole 2); .x (Ratio [3,0,2,0]); .next (A.NewtonRoot [t,x]);
; [Value next,F.Nested [A.RootBounds [t,x],A.RootBounds [t,next]],Value (A.Trapezium [A.Square,Whole 0,Whole 2,4,1])]
# [17/12,<>,11/4]
```
## M10 — Improper integral and a reduction formula

The integral of 1/x² from 1 to b is 1−1/b. The Denum cutoff doubles, showing the
remainder shrinking to zero. For the integral of x^n exp(x) from 0 to 1,
integration by parts gives I_n = e − n I_(n−1) when n is positive. A Denum pair
stores the nonnegative magnitudes of the coefficients. Starting from I_0 = e−1
gives I_1 = 1, I_2 = e−2 and I_3 = 6−2e.
```
; .cutoffs (loads [2, 4, 8]);
; .degree (loads [1, 2, 3]);
; .i0 (loads [1, 1]);
; .i1 (loads [((degree .0) * (i0 .1))]);
; .i2 (loads [1, (degree .1) * (i1 .0)]);
; .i3 (loads [((((degree .2) * (i2 .0)) - 1).##), (degree .2) * (i2 .1)]);
; [cutoffs & {1 - (1 / _)}, i1.##, i2 & {_}, i3 & {_}]
# [[1/2, 3/4, 7/8], 1, [1, 2], [2, 6]]

```
## M11 — Arc length, volume of revolution and mean value

For y=x on [0,2], the arc length is √8. Compute its square exactly. Revolving it
around the x-axis gives a cone with volume (8/3)π. The function’s mean equals
its triangular area divided by the width.
```
; .end (loads [2, 2]);
; .run (end .0);
; .rise (end .1);
; .area ((run * rise) / 2);
; [(square run) + (square rise), ((square rise) * run) / 3, area / run]
# [8, 8/3, 1]

```
## M15 — Second-order equation and simple harmonic motion

For y=3cos(2t), y″=−4y. Read amplitude and angular frequency from Denum loads. A
signed Denum quarter-turn advances the sampled phase by π/2 each time. Its real
component gives displacement, and multiplying by −4 gives acceleration.
```
; .motion (loads [3, 2]);
; .start (loads [motion .0, 0, 0, 0]);
; .quarter (loads [0, 1, 0, 0]);
; .q1 (start * quarter);
; .q2 (q1 * quarter);
; .q3 (q2 * quarter);
; [start, q1, q2, q3] & {.z _; .y ((z .0) - (z .2));
;   [y, 0 - ((square (motion .1)) * y)]}
# [[3, -12], [0, 0], [-3, 12], [0, 0]]

```
## M17 — Method of differences

The sampled terms of 1/k−1/(k+1) telescope. Compute their sum and compare it
with the difference of the endpoints.
```
; .ks (loads [1, 2, 3]);
; .terms (ks & {.k _; (1 / k) - (1 / (k + 1))});
; [((terms .0) + (terms .1)) + (terms .2), 1 - (1 / ((ks .2) + 1))]
# [3/4, 3/4]
