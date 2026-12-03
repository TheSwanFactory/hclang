#!/usr/bin/env hc
```
# Fractions, ratios, and proportional scaling

Concepts from 017.09 — Recount: The Concept Bar.

A two-load Denum holds a numerator and a positive denominator. Arithmetic
constructs new loads with native Denum tallies. The observed quotient is used
to read the result. In sharing examples, loads hold the equal parts directly.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
R <- './hc/ratio.hc';
.Whole R.Whole;
.Ratio R.Ratio;
.Add R.Add;
.Multiply R.Multiply;
.Divide R.Divide;
.Equal R.Equal;
.Value R.Value;
.tally {Denum [0, [_]]};
.fraction {.d _; (d .0) / (d .1)};
.times {.a _; (tally (a .0)) * (tally (a .1))};
.cross {.a _; .p (a .0); .q (a .1);
  [times [p .0, q .1], times [q .0, p .1], times [p .1, q .1]]};
.add-fractions {.c (cross _); .n ((c .0) + (c .1));
  Denum [0, [n.##, (c .2).##]]};
.subtract-fractions {.c (cross _); .n ((c .0) - (c .1));
  Denum [0, [(((n .0) - (n .1)).##), (c .2).##]]};
.multiply-fractions {.a _; .p (a .0); .q (a .1);
  Denum [0, [(times [p .0, q .0]).##, (times [p .1, q .1]).##]]};
.reciprocal {.p _; Denum [0, [p .1, p .0]]};
.share {.a _; .parts ((tally (a .0)) / (a .2));
  .amount (times [parts .0, a .1]); amount.##};

```
## C22, E22 — Exact ratio and direct or inverse proportion

Form both shares as exact Ratio states. Do not use a largest load of
spread as an exact quotient when the total is not a multiple.
```
.Allocate {.a _; .total (Whole (a .0)); .p (Whole (a .1)); .q (Whole (a .2));
  .sum (Add [p,q]); [Multiply [total,Divide [p,sum]],Multiply [total,Divide [q,sum]]]};
; (Allocate [35,3,4]) & Value
# [15,20]
; (Allocate [31,2,3]) & Value
# [62/5,93/5]
; [Value (Divide [Whole 25,Whole 3]),Value (Divide [Whole 25,Whole 6])]
# [25/3,25/6]
```
## C23, C24 — Equal rational parts and fraction of a quantity

Each equal part is a Ratio, even when the whole is not divisible into
integer counts. Apply the same unit fraction to every part, then
construct selected parts and reconstruct the original total.
```
.parts-from {.a _; .p (a .0); .n (a .1); .i (a .2);
  (i = n) ? {[]} : {[p]+(parts-from [p,n,i+1])}};
.EqualParts {.a _; .n (a .1);
  ((n ~ (0.<>)) ? {(n .> 0) ? {n .<= 32}}) ? {
    .p (Divide [Whole (a .0),Whole n]); parts-from [p,n,0]
  } : {$!!.part-domain}};
.FractionOf {.a _; Multiply [Whole (a .0),Ratio [a .1,0,a .2,0]]};
; .a (EqualParts [10,4]); .b (EqualParts [7,3]);
; [a & Value,b & Value,Equal [Multiply [a .0,Whole 4],Whole 10],Value (FractionOf [10,3,4]),Value (FractionOf [7,2,3])]
# [[5/2,5/2,5/2,5/2],[7/3,7/3,7/3],<>,15/2,14/3]
; EqualParts [5,0]
# $!!.part-domain
```
## C25, C26 — Position, improper fraction and mixed number

Take seven steps of one quarter. Read the point as one whole and three quarters.
```
; .parts (Denum [0, [7, 4]]);
; .distributed ((tally (parts .0)) / (parts .1));
; .whole (distributed .3);
; .base (times [whole, parts .1]);
; .residue ((tally (parts .0)) - base);
; .r (((residue .0) - (residue .1)).##);
; .rebuilt (base + (tally r));
; .ticks (Denum [0, [0, 1, 2, 3, 4, 5, 6, 7]]);
; .positions (ticks & {.n _; fraction (Denum [0, [n, parts .1]])});
; [positions, [whole, r, parts .1], rebuilt.##]
# [[0, 1/4, 1/2, 3/4, 1, 5/4, 3/2, 7/4], [1, 3, 4], 7]

```
## C27 — Fraction addition and subtraction

Operate on Denum loads, including a sum that passes a whole.
```
; .a (Denum [0, [1, 4]]);
; .b (Denum [0, [2, 4]]);
; .c (Denum [0, [5, 4]]);
; [fraction (add-fractions [a, b]), fraction (subtract-fractions [b, a]), fraction (add-fractions [c, b]), fraction (subtract-fractions [c, b])]
# [3/4, 1/4, 7/4, 3/4]

```
## C28, C29 — Equivalent fractions and comparison

Equal scaled loads give the same quotient. Compare with a third fraction.
```
; .a (Denum [0, [2, 3]]);
; .b (a + a);
; .equal (cross [a, b]);
; .proper (cross [a, Denum [0, [3, 4]]]);
; .improper (cross [Denum [0, [5, 4]], Denum [0, [7, 6]]]);
; [(equal .0).## = (equal .1).##, (proper .0).## .< (proper .1).##, (improper .0).## .> (improper .1).##]
# [<>, <>, <>]

```
## C30, C47 — Decimal fraction and percentage

Convert 25 hundredths to its decimal form and to a percentage of 80.
```
; .part (Denum [0, [25, 100]]);
; .scaled (multiply-fractions [Denum [0, [80, 1]], part]);
; [(part .0) / 100.0, fraction part, fraction scaled]
# [0.25, 1/4, 20]

```
## C48, E5 — Fraction products, quotients, and reciprocals

Reverse the two loads to get a reciprocal. Multiplying by it agrees with
division.
```
; .a (Denum [0, [2, 3]]);
; .b (Denum [0, [4, 5]]);
; .inverse (reciprocal b);
; .product (multiply-fractions [a, b]);
; .quotient (multiply-fractions [a, inverse]);
; [fraction product, fraction quotient, fraction (multiply-fractions [quotient, b]), fraction (multiply-fractions [b, inverse])]
# [8/15, 5/6, 2/3, 1]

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

Use exact Denum long division. The first repeated remainder identifies
the cycle and distinguishes it from a terminating expansion. Return
[digits through the first repeat, zero-based cycle start (or []), remainder]. Refuse
denominators above 32 to bound the finite remainder search.
```
.group-digit {.a _; .n (a .0); .d (a .1); .t (tally n); .spread (t / d);
  .q (spread (.0 + ((d - 1).##))); .rem (t - ((tally q) * (tally d)));
  [q, (((rem .0) - (rem .1)).##)]};
.remainder-index {.a _; .xs (a .0); .r (a .1); .i (a .2);
  (i = xs.#) ? {i} : {((xs (.0+i)) = r) ? {i} : {remainder-index [xs,r,i+1]}}};
.cycle-from {.a _; .r (a .0); .d (a .1); .seen (a .2); .digits (a .3);
  (r = 0) ? {[digits,[],r]} : {
    .i (remainder-index [seen,r,0]);
    (i .< seen.#) ? {
      [digits,i,r]
    } : {
      .g (group-digit [((tally r) * (tally 10)).##,d]);
      cycle-from [g .1,d,seen+[r],digits+[g .0]]
    }
  }};
.DecimalCycle {.a _; .n (a .0); .d (a .1);
  ((n ~ (0.<>)) ? {(d ~ (0.<>)) ? {(d .> 0) ? {(d .<= 32) ? {n .< d}}}}) ? {
    cycle-from [n,d,[],[]]
  } : {$!!.decimal-domain}};
; DecimalCycle [2,7]
# [[2,8,5,7,1,4],0,2]
; DecimalCycle [1,6]
# [[1,6],1,4]
; DecimalCycle [1,8]
# [[1,2,5],[],0]
; DecimalCycle [1,0]
# $!!.decimal-domain
```
## E9 — Bounds and error interval

A reading of 23 rounded to the nearest whole unit implies a half-open interval
under round-half-up.
```
; .reading ((tally 23).##);
; .half (fraction (Denum [0, [1, 2]]));
; [reading - half, reading + half, 22.5 .>= (reading - half), 23.5 .< (reading + half)]
# [45/2, 47/2, <>, ()]
