#!/usr/bin/env hc
```
# Combining, partitioning, and whole-number arithmetic

Concepts from 017.09 — Recount: The Concept Bar.

A rank-zero tally counts arrivals. Signed arithmetic lifts it to a rank-one
Denum `[p, n]`, whose two loads hold the positive and negative orientations;
read the represented integer as their difference. The all-load Size remains
available as a separate observation.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
R <- './hc/ratio.hc';
.tally {Denum [0, [_]]};
.lift {.d _; ((d.rank) = 0) ? {Denum [0, 1, [Denums.load_sum (d & {_}), 0]]} : {d}};
.plus {.a _; (lift (a .0)) + (lift (a .1))};
.times {.a _; (lift (a .0)) * (lift (a .1))};
.minus {.a _; (lift (a .0)) + (Denums.opposite (lift (a .1)))};
.amount {.d _; ((lift d).####) .0};
.signed amount;
.group {.a _; .n (a .0); .k (a .1); .shares (n / k);
  .q (shares (.0 + ((k - 1).#))); .used (times [tally q, tally k]);
  [q, signed (minus [n, used])]};

```
## C9 — Addition

Combine two positive tallies with ranked `+` on their rank-one lifts; `+` on
rank-zero Denums is natural concatenation.
```
; amount (plus [tally 4, tally 7])
# 11

```
## C10, C11 — Taking away and difference

Subtract in Denum orientation space by adding the `opposite`, then read the
positive surplus.
```
; signed (minus [tally 9, tally 4])
# 5

```
## C12, C13 — Equality and additive inverse

Check that restoring the removed amount recovers the original represented value.
```
; .a (Denum [0, 1, [9, 0]]);
; .b (Denum [0, 1, [4, 0]]);
; (signed (plus [minus [a, b], b])) = (signed a)
# <>

```
## C14 — Commutativity

Exchange the operands of the scalar tally sum and product.
```
; .a (tally 3);
; .b (tally 7);
; [(amount (plus [a, b])) = (amount (plus [b, a])), (amount (times [a, b])) = (amount (times [b, a]))]
# [<>, <>]

```
## C16 — Repeated addition and equal groups

Use Denum Apply for the repeated sum and ranked Denum `*` for the grouped
product.
```
; .row (tally 0);
; [(((row 4) 4) 4).##, amount (times [tally 3, tally 4])]
# [12, 12]

```
## C17, C18 — Sharing and remainder

The loads from sharing 14 among four recipients expose two extra units above the
base share of three.
```
; .fourteen (tally 14);
; .shares (fourteen / 4);
; [shares & {_}, group [fourteen, 4], group [tally 15, 5], group [tally 2, 4]]
# [[4, 4, 3, 3], [3, 2], [3, 0], [0, 2]]

.pack-groups {.a _; .left (a .0); .k (a .1);
  (left .< k) ? {[[],left]} : {
    .rest (pack-groups [((left - k).#),k]);
    [[k] + (rest .0),rest .1]
  }};
.GroupBySize {.a _; ((a .1) .> 0) ? {pack-groups a} : {$!!.zero-divisor}};
; [GroupBySize [14,4],GroupBySize [2,4],GroupBySize [15,5]]
# [[[4, 4, 4], 2], [[], 2], [[5, 5, 5], 0]]
; GroupBySize [5,0]
# $!!.zero-divisor
```
## C19 — Distributivity

Distribute a scalar multiplier across two Denum tallies.
```
; .a (tally 3);
; .b (tally 4);
; .c (tally 5);
; (amount (times [a, plus [b, c]])) = (amount (plus [times [a, b], times [a, c]]))
# <>

```
## C21 — One and two unknowns

Recover a missing addend from the total. For two unknowns, use their total and
their difference.
```
; .total (Denum [0, 1, [11, 0]]);
; .known (Denum [0, 1, [4, 0]]);
; .gap (Denum [0, 1, [3, 0]]);
; .twice-left (tally ((signed (plus [total, gap])).#));
; .twice-right (tally ((signed (minus [total, gap])).#));
; [signed (minus [total, known]), (group [twice-left, 2] .0), (group [twice-right, 2] .0), (group [tally 12, 3] .0)]
# [7, 7, 4, 4]

```
## C45 — Square and cube

Build square and cube tallies, then compare two groupings of the same Sizes.
```
; .a (tally 3);
; .b (tally 4);
; .two (tally 2);
; [amount (times [a, a]), amount (times [times [a, a], a]), amount (plus [two, times [a, b]]), amount (times [plus [two, a], b])]
# [9, 27, 14, 20]

```
## E1 — Signed integer operations and exact division

Integer sums, differences and products use signed Ratio operations.
Division returns an exact quotient, not a truncated integer.
```
; .a (R.Negate (R.Whole 12)); .b (R.Negate (R.Whole 3));
; [R.Value (R.Add [a,b]), R.Value (R.Subtract [a,b]), R.Value (R.Multiply [a,b]), R.Value (R.Divide [a,b])]
# [-15, -9, 36, 4]
; [R.Value (R.Divide [R.Whole 7,R.Whole 2]), R.Value (R.Divide [R.Negate (R.Whole 20),R.Whole 4]), R.Value (R.Divide [R.Whole 18,R.Negate (R.Whole 6)])]
# [7/2, -5, -3]
; R.Divide [R.Whole 1,R.Whole 0]
# $!!.ratio-zero-denominator
