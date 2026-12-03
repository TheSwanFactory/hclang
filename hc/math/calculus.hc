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

```
## E47, E48 — Continuity and derivative

At x=3, f(x+h)−f(x) for f(x)=x² is h(6+h), which tends to zero. Divide by h and
use the successive Denum denominators to approach the derivative 6.
```
; .samples (loads [3, 2, 4, 8]);
; .x (samples .0);
; .slopes ([samples .1, samples .2, samples .3] & {.h (1 / _); ((square (x + h)) - (square x)) / h});
; [slopes, 2 * x]
# [[13/2, 25/4, 49/8], 6]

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
## E51, E52 — Area and the Fundamental Theorem of Calculus

Evaluate the antiderivative x³/3 at both endpoints to obtain the area under x².
Its derivative at the upper endpoint gives the integrand’s value there.
```
; .ends (loads [1, 3]);
; .anti {(_ ** 3) / 3};
; [(anti (ends .1)) - (anti (ends .0)), square (ends .1)]
# [26/3, 9]

```
## E53 — Differential equation

For y′=2x with initial value y(0)=3, construct y=x²+3. These samples give values
and slopes from the same rule.
```
; .xs (loads [0, 1, 2, 3]);
; xs & {.x _; [(square x) + 3, 2 * x]}
# [[3, 0], [4, 2], [7, 4], [12, 6]]

```
## E54 — Numerical iteration, Newton–Raphson, and trapezium rule

Take two Newton steps for √2. Then compute the composite trapezium estimate for
x² using widths from sharing two units across two intervals.
```
; .seed ((loads [3]).## / 2);
; .newton {.x _; (x + (2 / x)) / 2};
; .first (newton seed);
; .widths ((loads [2]) / 2);
; .h (widths .0);
; [first, newton first, h * (((square 0) + (square 2)) / 2 + (square 1))]
# [17/12, 577/408, 3]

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
