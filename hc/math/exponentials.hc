#!/usr/bin/env hc
```
# Series, exponential growth, and logarithms

Concepts from 017.09 — Recount: The Concept Bar.

Use Denum tallies for geometric powers and Denum loads for degrees and
coefficients. Exact fractions let the finite approximations be inspected without
rounding.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
.tally {Denum [0, [_]]};
.loads {Denum [0, _]};

```
## E20, E46 — Series and limits

Take three terms of the geometric series with ratio 1/2. The exact tail after n
terms is 1/2^n, which tends to zero. The same bound holds for the function 1/x
on x ≥ 2^n.
```
; .powers (loads [1, 2, 3]);
; .terms (powers & {1 / (2 ** _)});
; .partial ((terms .0) + ((terms .1) + (terms .2)));
; [terms, partial, 1 - partial, 1 / (2 ** (powers .2))]
# [[1/2, 1/4, 1/8], 7/8, 1/8, 1/8]

```
## E43, M9 — The exponential and its Maclaurin series

Sum the first five reciprocal factorials to approximate e = exp(1). The
factorial loads are also the denominators of the degree-four Maclaurin
coefficients of exp(x).
```
; .factorials (loads [1, 1, 2, 6, 24]);
; .terms (factorials & {1 / _});
; [terms, (((terms .0) + (terms .1)) + ((terms .2) + (terms .3))) + (terms .4)]
# [[1, 1, 1/2, 1/6, 1/24], 65/24]

```
## E44 — Logarithm as inverse exponent

Multiply successive one-load Denums by two. Find the index at which the
exponential reaches Size eight.
```
; .base (tally 2);
; .square (base * base);
; .cube (square * base);
; .powers (loads [1, base.##, square.##, cube.##]);
; .target ((tally 8).##);
; .indexed ((powers & {_}) |&| [0, 1, 2, 3]);
; indexed &| {.pair _; ((pair .0) = target) ? {[pair .1]} : {[]}}
# [3]

```
## E45 — Compound growth and decay

Observe the original balance and the numerator and denominator of the growth
factor. Grow by 10% twice, then compare with two years of 10% decay.
```
; .account (loads [100, 11, 10, 9]);
; .principal (tally (account .0));
; .rate-up (tally (account .1));
; .base (tally (account .2));
; .rate-down (tally (account .3));
; .growth ((principal * rate-up) * rate-up);
; .decay ((principal * rate-down) * rate-down);
; .denominator (base * base);
; [(growth.##) / (denominator.##), (decay.##) / (denominator.##)]
# [121, 81]

```
## M14 — Hyperbolic functions

Set t = log(2), so exp(t) = 2 and exp(−t) = 1/2. Construct cosh and sinh from
this pair, then check cosh²(t)−sinh²(t)=1.
```
; .base ((tally 2).##);
; .cosh ((base + (1 / base)) / 2);
; .sinh ((base - (1 / base)) / 2);
; [cosh, sinh, ((cosh ** 2) - (sinh ** 2)) = 1]
# [5/4, 3/4, <>]
