#!/usr/bin/env hc
```
# Fractions, ratios, and proportional scaling

Concepts from 017.09 — Recount: The Concept Bar.

A two-load Denum can hold a numerator and a positive denominator. The fraction
is the exact HC quotient of those observations. In sharing examples, each load
instead holds one part of a divided Size.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
.tally {Denum [0, [_]]};
.fraction {.d _; (d .0) / (d .1)};

```
## C22, E22 — Ratio and direct or inverse proportion

Read a two-load mix as a ratio. Doubling both loads preserves it. For a fixed
Size, doubling the number of recipients halves the share.
```
; .mix (Denum [0, [2, 3]]);
; .double (mix + mix);
; .pool (tally 24);
; [fraction mix, fraction double, ((pool / 3) .0), ((pool / 6) .0)]
# [2/3, 2/3, 8, 4]

```
## C23, C24 — Equal parts and fraction of a quantity

Share 12 evenly into quarters and take three of those equal parts.
```
; .quarters ((tally 12) / 4);
; [quarters & {_}, (quarters .0) + (quarters .1) + (quarters .2)]
# [[3, 3, 3, 3], 9]

```
## C25, C26 — Position, improper fraction and mixed number

Take seven steps of one quarter. Read the point as one whole and three quarters.
```
; .parts (Denum [0, [7, 4]]);
; .r ((parts .0) %% (parts .1));
; [fraction parts, ((parts .0) - r) / (parts .1), r / (parts .1)]
# [7/4, 1, 3/4]

```
## C27 — Fraction addition and subtraction

Use exact quotients whose denominators do not initially match.
```
; .a (fraction (Denum [0, [1, 2]]));
; .b (fraction (Denum [0, [1, 3]]));
; [a + b, a - b]
# [5/6, 1/6]

```
## C28, C29 — Equivalent fractions and comparison

Equal scaled loads give the same quotient. Compare with a third fraction.
```
; .a (Denum [0, [2, 3]]);
; .b (a + a);
; [(fraction a) = (fraction b), (fraction a) .< (fraction (Denum [0, [3, 4]]))]
# [<>, <>]

```
## C30, C47 — Decimal fraction and percentage

Convert 25 hundredths to its decimal form and to a percentage of 80.
```
; .part (Denum [0, [25, 100]]);
; [(part .0) / 100.0, (fraction part) * ((tally 80).##)]
# [0.25, 20]

```
## C48, E5 — Fraction products, quotients, and reciprocals

Reverse the two loads to get a reciprocal. Multiplying by it agrees with
division.
```
; .a (fraction (Denum [0, [2, 3]]));
; .b (fraction (Denum [0, [4, 5]]));
; .reciprocal (fraction (Denum [0, [5, 4]]));
; [a * b, a / b, a * reciprocal, b * reciprocal]
# [8/15, 5/6, 5/6, 1]

```
## E2 — Rationals in the reals and an infinite family

The first four terms of 1/n are distinct positive rational points on the real
line. The same rule works for every positive Count and strictly decreases as n
increases.
```
; [1, 2, 3, 4] & {fraction (Denum [0, [1, _]])}
# [1, 1/2, 1/3, 1/4]

```
## E6 — Standard form

Store the significand in tenths and the exponent in a third load.
```
; .parts (Denum [0, [32, 10, 5]]);
; ((parts .0) / (parts .1)) * (10 ** (parts .2))
# 320000

```
## E8 — Recurring decimals

Long division of 2/7 restores its initial remainder after six digits, so that
block repeats.
```
; .parts (Denum [0, [2, 7]]);
; .frac (fraction parts);
; .shifted (frac * (10 ** 6));
; .block (shifted - frac);
; [block, ((parts .0) * (10 ** 6)) %% (parts .1), block / ((10 ** 6) - 1)]
# [285714, 2, 2/7]

```
## E9 — Bounds and error interval

A reading of 23 rounded to the nearest whole unit implies a half-open interval
under round-half-up.
```
; .reading ((tally 23).##);
; .half (fraction (Denum [0, [1, 2]]));
; [reading - half, reading + half, 22.5 .>= (reading - half), 23.5 .< (reading + half)]
# [45/2, 47/2, <>, ()]
