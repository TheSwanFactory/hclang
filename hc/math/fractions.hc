#!/usr/bin/env hc
```
# Fractions, ratios, and proportional scaling

Concepts from 017.09 — Recount: The Concept Bar.

A two-load Denum holds a numerator and a positive denominator. Arithmetic
constructs new loads from rank-one tallies `[n, 0]` with ranked `+` and `*`,
subtracting by adding the `opposite`. The observed quotient is used to read the
result. In sharing examples, loads hold the equal parts directly.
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
.signed-tally {Denum [0, 1, [_, 0]]};
.amount {.t _; (t.####) .0};
.times {.a _; (signed-tally (a .0)) * (signed-tally (a .1))};
.cross {.a _; .p (a .0); .q (a .1);
  [times [p .0, q .1], times [q .0, p .1], times [p .1, q .1]]};
.add-fractions {.c (cross _); .n ((c .0) + (c .1));
  Denum [0, [amount n, amount (c .2)]]};
.subtract-fractions {.c (cross _); .n ((c .0) + (Denums.opposite (c .1)));
  Denum [0, [(((n .0) - (n .1)).#), amount (c .2)]]};
.multiply-fractions {.a _; .p (a .0); .q (a .1);
  Denum [0, [amount (times [p .0, q .0]), amount (times [p .1, q .1])]]};
.reciprocal {.p _; Denum [0, [p .1, p .0]]};
.share {.a _; .parts ((tally (a .0)) / (a .2));
  .total (times [parts .0, a .1]); amount total};

```
## C22, E22 — Exact ratio and direct or inverse proportion

Form both shares as exact Ratio states. Do not use a largest load of
spread as an exact quotient when the total is not a multiple.
```
.Allocate {.a _; .total (Whole (a .0)); .p (Whole (a .1)); .q (Whole (a .2));
  .sum (Add [p,q]); [Multiply [total,Divide [p,sum]],Multiply [total,Divide [q,sum]]]};
; (Allocate [35,3,4]) & Value
# [15, 20]
; (Allocate [31,2,3]) & Value
# [62/5, 93/5]
; [Value (Divide [Whole 25,Whole 3]),Value (Divide [Whole 25,Whole 6])]
# [25/3, 25/6]
```
## C23, C24 — Equal rational parts and fraction of a quantity

Each equal part is a Ratio, even when the whole is not divisible into
integer counts. Apply the same unit fraction to every part, then
construct selected parts and reconstruct the original total.
```
.parts-from {.a _; .p (a .0); .n (a .1); .i (a .2);
  (i = n) ? {[]} : {[p] + (parts-from [p,n,i + 1])}};
.EqualParts {.a _; .n (a .1);
  ((n ~ (0.<>)) ? {(n .> 0) ? {n .<= 32}}) ? {
    .p (Divide [Whole (a .0),Whole n]); parts-from [p,n,0]
  } : {$!!.part-domain}};
.FractionOf {.a _; Multiply [Whole (a .0),Ratio [a .1,0,a .2,0]]};
; .a (EqualParts [10,4]); .b (EqualParts [7,3]);
; [a & Value,b & Value,Equal [Multiply [a .0,Whole 4],Whole 10],Value (FractionOf [10,3,4]),Value (FractionOf [7,2,3])]
# [[5/2, 5/2, 5/2, 5/2], [7/3, 7/3, 7/3], <>, 15/2, 14/3]
; EqualParts [5,0]
# $!!.part-domain
```
## C28, C29 — Equivalent fractions and comparison

Equal scaled loads give the same quotient. Compare with a third fraction.
```
; .a (Denum [0, [2, 3]]);
; .b (Denum [0, (a & {.x _; x + x})]);
; .equal (cross [a, b]);
; .proper (cross [a, Denum [0, [3, 4]]]);
; .improper (cross [Denum [0, [5, 4]], Denum [0, [7, 6]]]);
; [(amount (equal .0)) = (amount (equal .1)), (amount (proper .0)) .< (amount (proper .1)), (amount (improper .0)) .> (amount (improper .1))]
# [<>, <>, <>]

```
## C47 — Percentage

Convert 25 hundredths to its decimal form and to a percentage of 80.
```
; .part (Denum [0, [25, 100]]);
; .scaled (multiply-fractions [Denum [0, [80, 1]], part]);
; [fraction part, fraction scaled]
# [1/4, 20]

```
## E8 — Recurring decimals

Use exact Denum long division. The first repeated remainder identifies
the cycle and distinguishes it from a terminating expansion. Return
[digits through the first repeat, zero-based cycle start (or []), remainder]. Refuse
denominators above 32 to bound the finite remainder search.
```
.group-digit {.a _; .n (a .0); .d (a .1); .t (tally n); .spread (t / d);
  .q (spread (.0 + ((d - 1).#))); .rem ((signed-tally n) + (Denums.opposite (times [q, d])));
  [q, (((rem .0) - (rem .1)).#)]};
.remainder-index {.a _; .xs (a .0); .r (a .1); .i (a .2);
  (i = xs.#) ? {i} : {((xs (.0 + i)) = r) ? {i} : {remainder-index [xs,r,i + 1]}}};
.cycle-from {.a _; .r (a .0); .d (a .1); .seen (a .2); .digits (a .3);
  (r = 0) ? {[digits,[],r]} : {
    .i (remainder-index [seen,r,0]);
    (i .< seen.#) ? {
      [digits,i,r]
    } : {
      .g (group-digit [amount (times [r, 10]),d]);
      cycle-from [g .1,d,seen + [r],digits + [g .0]]
    }
  }};
.DecimalCycle {.a _; .n (a .0); .d (a .1);
  ((n ~ (0.<>)) ? {(d ~ (0.<>)) ? {(d .> 0) ? {(d .<= 32) ? {n .< d}}}}) ? {
    cycle-from [n,d,[],[]]
  } : {$!!.decimal-domain}};
; DecimalCycle [2,7]
# [[2, 8, 5, 7, 1, 4], 0, 2]
; DecimalCycle [1,6]
# [[1, 6], 1, 4]
; DecimalCycle [1,8]
# [[1, 2, 5], [], 0]
; DecimalCycle [1,0]
# $!!.decimal-domain

```
## E8 — Reconstruct a recurring decimal

For a prefix of m digits followed by a nonempty repeated block of k
digits, multiply the repeated part by 10^k and subtract itself.
The remaining counted block divided by 10^k−1 is its exact value;
shift both prefix and repeated part by 10^m. Leading zeroes count
as places. Digits supplied here are finite Counts in 0..9.
```
A <- './hc/analysis.hc';
.digit-value {.a _; .ds (a .0); .i (a .1); .n (a .2);
  (i = ds.#) ? {n} : {digit-value [ds,i + 1,Add [Multiply [n,Whole 10],Whole (ds (.0 + i))]]}};
.RecurringFraction {.a _; .prefix (a .0); .cycle (a .1);
  (cycle.# .> 0) ? {
    .p (digit-value [prefix,0,Whole 0]); .q (digit-value [cycle,0,Whole 0]);
    .repeat (Divide [q,R.Subtract [A.Pow [Whole 10,cycle.#],Whole 1]]);
    Divide [Add [p,repeat],A.Pow [Whole 10,prefix.#]]
  } : {$!!.empty-cycle}};
; [Value (RecurringFraction [[],[2,8,5,7,1,4]]),Value (RecurringFraction [[1],[6]]),Value (RecurringFraction [[],[0,3]])]
# [2/7, 1/6, 1/33]
```
## E22 — Direct and inverse proportion

Construct the invariant k from a given paired observation; the
relation is then retained as mode and coefficient. Predict a second
observation using the constructed invariant, with positive inputs.
```
.Proportion {.a _; .x (a .0); .y (a .1); .mode (a .2);
  (R.Less [Whole 0,x]) ? {
    (mode = “direct”) ? {[mode,Divide [y,x]]} : {
      (mode = “inverse”) ? {[mode,Multiply [x,y]]} : {$!!.proportion-mode}
    }
  } : {$!!.proportion-domain}};
.Predict {.a _; .f (a .0); .x (a .1);
  (R.Less [Whole 0,x]) ? {
    ((f .0) = “direct”) ? {Multiply [f .1,x]} : {Divide [f .1,x]}
  } : {$!!.proportion-domain}};
; .f (Proportion [Whole 3,Whole 12,“direct”]); .g (Proportion [Whole 3,Whole 12,“inverse”]);
; [Value (Predict [f,Whole 5]),Value (Predict [g,Whole 5])]
# [20, 36/5]
