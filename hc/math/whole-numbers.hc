#!/usr/bin/env hc
```
# Counting, place value, and units

Concepts from 017.09 — Recount: The Concept Bar.

Apply counts arrivals independently of their Size. A one-load Denum then serves
as a tally, and an ordered vector of loads can hold digits or scale marks.
Signed sums, products and differences lift tallies to rank-one Denums `[p, n]`
and use ranked `+`, `*` and the `opposite`.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
R <- './hc/ratio.hc';
A <- './hc/analysis.hc';
Q <- './hc/quantity.hc';
.tally {Denum [0, [_]]};
.lift {.d _; ((d.rank) = 0) ? {Denum [0, 1, [Denums.load_sum (d & {_}), 0]]} : {d}};
.plus {.a _; (lift (a .0)) + (lift (a .1))};
.times {.a _; (lift (a .0)) * (lift (a .1))};
.minus {.a _; (lift (a .0)) + (Denums.opposite (lift (a .1)))};
.amount {.d _; ((lift d).####) .0};
.ten (tally 10);
.hundred (times [ten, ten]);
.thousand (times [hundred, ten]);
.place {.d _; plus [times [tally (d .0), hundred], plus [times [tally (d .1), ten], tally (d .2)]]};
.oriented {Denum [0, 1, [_, 0]]};
.signed amount;
.steps {.a _; .start (a .0); .step (a .1);
  .up1 (start step); .up2 (up1 step);
  .down (minus [oriented (amount up2), oriented step]);
  [amount start, amount up1, amount up2, signed down, signed (minus [down, oriented step])]};

```
## C1 — Counting in steps

Accumulate three arrivals of Size two. Read the resulting positions forward and
backward.
```
; [steps [tally 0, 1], steps [tally 3, 2], steps [tally 5, 5], steps [tally 20, 10]]
# [[0, 1, 2, 1, 0], [3, 5, 7, 5, 3], [5, 10, 15, 10, 5], [20, 30, 40, 30, 20]]

```
## C2 — The number line

Locate 47 between consecutive tens and compare its position to both marks.
```
; .previous (tally 40);
; .next (previous 10);
; .position ((tally 40) 7);
; [previous.##, position.##, next.##, (previous.##) .< (position.##), (position.##) .< (next.##), (position.##) = ((tally 47).##)]
# [40, 47, 50, <>, <>, <>]

```
## C3 — Place value

Interpret the three loads as hundreds, tens, and units.
```
; .n (place (Denum [0, [2, 0, 7]]));
; [amount n, amount (plus [n, hundred])]
# [207, 307]

```
## C4 — Powers of ten

Scaling is multiplication or exact division by a counted power of ten,
not the largest pile from a sharing operation.
```
.ScaleUp {.a _; R.Multiply [a .0,A.Pow [R.Whole 10,a .1]]};
.ScaleDown {.a _; R.Divide [a .0,A.Pow [R.Whole 10,a .1]]};
; [ten.##,hundred.##,thousand.##,R.Value (ScaleUp [R.Whole 24,2]),R.Value (ScaleDown [R.Whole 2450,2]),R.Value (ScaleDown [R.Whole 3,1])]
# [10, 100, 1000, 2400, 49/2, 3/10]
; R.Value (ScaleUp [R.Ratio [0,7,2,0],3])
# -3500

```

## C5 — Reading equal divisions

Construct equal rational steps between two supplied readings, including
a single whole divided into nonintegral marks.
```
.marks-from {.a _; .x (a .0); .step (a .1); .n (a .2);
  (n = 0) ? {[x]} : {[x] + (marks-from [R.Add [x,step],step,((n - 1).#)])}};
.ScaleMarks {.a _; .n (a .2);
  ((n ~ (0.<>)) ? {(n .> 0) ? {n .<= 32}}) ? {
    marks-from [a .0,R.Divide [R.Subtract [a .1,a .0],R.Whole n],n]
  } : {$!!.scale-domain}};
; (ScaleMarks [R.Whole 0,R.Whole 100,4]) & R.Value
# [0, 25, 50, 75, 100]
; (ScaleMarks [R.Whole 0,R.Whole 1,4]) & R.Value
# [0, 1/4, 1/2, 3/4, 1]
; (ScaleMarks [R.Negate (R.Whole 2),R.Whole 1,2]) & R.Value
# [-2, -1/2, 1]
; ScaleMarks [R.Whole 0,R.Whole 1,0]
# $!!.scale-domain

```

## C6 — Rounding

Split 267 into a multiple of ten and a remainder, then round to the nearer
multiple.
```
; .n (tally 267);
; .tens (n / 10);
; .lower (times [tally (tens .9), ten]);
; .upper (lower 10);
; .down (signed (minus [n, lower]));
; .up (signed (minus [upper, n]));
; [lower.##, upper.##, (down .< up) ? {lower.##} : {upper.##}]
# [260, 270, 270]

```
## C7 — Unit conversion

Convert three and a half metres into centimetres and back.
```
; .m (Q.Quantity [R.Ratio [7,0,2,0],Q.Metre]); .cm (Q.Convert [m,Q.Centimetre]);
; [Q.Value cm,Q.Value (Q.Convert [cm,Q.Metre]),Q.Equal [m,cm]]
# [350, 7/2, <>]

```
## C8 — Odd and even

Even quantities split into two equal groups. Odd quantities leave one extra unit.
```
; .same-pair {.n _; .pair ((tally n) / 2); (pair .0) = (pair .1)};
; [0, 1, 6, 7] & same-pair
# [<>, (), <>, ()]

```
## C42 — Zero

Zero arrivals and a zero load total are independent observations; a present
Denum's represented Size is still at least one.
```
; .empty (Denum [0, []]);
; .seven (tally 7);
; [empty.#, empty.##, amount empty, amount (plus [empty, seven]), amount (times [seven, tally 0])]
# [0, 1, 0, 7, 0]

```
## C43 — Negative positions

Keep positive and negative steps in two loads. Their difference gives a
temperature after cooling through zero.
```
; .one (oriented 1);
; .two (plus [one, one]);
; .zero (minus [minus [two, one], one]);
; .below (minus [zero, one]);
; .next (minus [below, one]);
; [two, minus [two, one], zero, below, next] & signed
# [2, 1, 0, -1, -2]

```
## C50 — Linear sequence

The index is a Count; the term is a signed Ratio. Apply to a tally
cannot represent negative arrivals, so the state retains the direction.
```
.LinearTerm {.a _; .n (a .2);
  (n ~ (0.<>)) ? {R.Add [a .0,R.Multiply [a .1,R.Whole n]]} : {$!!.sequence-index}};
; [0,1,2] & {.n _; R.Value (LinearTerm [R.Whole 4,R.Whole 3,n])}
# [4, 7, 10]
; [0,1,2,3] & {.n _; R.Value (LinearTerm [R.Whole 4,R.Negate (R.Whole 3),n])}
# [4, 1, -2, -5]
; [0,1,2,3] & {.n _; R.Value (LinearTerm [R.Whole 1,R.Ratio [0,1,2,0],n])}
# [1, 1/2, 0, -1/2]
