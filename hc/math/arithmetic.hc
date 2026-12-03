#!/usr/bin/env hc
```
# Combining, partitioning, and whole-number arithmetic

Concepts from 017.09 — Recount: The Concept Bar.

Two loads hold the positive and negative orientations. Read the represented
integer as their difference. The all-load Size remains available as a separate
observation.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
.tally {Denum [0, [_]]};
.signed {.d _; (d .0) - (d .1)};
.group {.a _; .n (a .0); .k (a .1); .shares (n / k);
  .q (shares (.0 + ((k - 1).##))); .used ((tally q) * (tally k));
  [q, signed (n - used)]};
.factors {.n _; [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] &| {
  .k _; .qr (group [n, k]); ((qr .1) = 0) ? {[k]} : {[]}}};

```
## C9 — Addition

Combine two positive tallies with native Denum addition.
```
; ((tally 4) + (tally 7)).##
# 11

```
## C10, C11 — Taking away and difference

Subtract in Denum orientation space, then read the positive surplus.
```
; signed ((tally 9) - (tally 4))
# 5

```
## C12, C13 — Equality and additive inverse

Check that restoring the removed amount recovers the original represented value.
```
; .a (Denum [0, [9, 0]]);
; .b (Denum [0, [4, 0]]);
; (signed ((a - b) + b)) = (signed a)
# <>

```
## C14 — Commutativity

Exchange the operands of the scalar tally sum and product.
```
; .a (tally 3);
; .b (tally 7);
; [(a + b).## = (b + a).##, (a * b).## = (b * a).##]
# [<>, <>]

```
## C15 — Additive and multiplicative comparisons

Compare a directed difference with a ratio of two Sizes.
```
; .a (tally 4);
; .b (tally 12);
; [signed (b - a), (b.##) / (a.##)]
# [8, 3]

```
## C16 — Repeated addition and equal groups

Use Denum Apply for the repeated sum and Denum multiplication for the grouped
product.
```
; .row (tally 0);
; [(((row 4) 4) 4).##, ((tally 3) * (tally 4)).##]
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

```
## C19 — Distributivity

Distribute a scalar multiplier across two Denum tallies.
```
; .a (tally 3);
; .b (tally 4);
; .c (tally 5);
; (a * (b + c)).## = ((a * b) + (a * c)).##
# <>

```
## C20, C44 — Factors, multiples, primes and composites

Find all divisors of two Sizes by filtering candidates on zero remainder.
```
; .a (tally 3);
; .b (tally 4);
; .product (a * b);
; [factors (tally 7), factors (tally 8), factors product, product.##, (product * a).##]
# [[1, 7], [1, 2, 4, 8], [1, 2, 3, 4, 6, 12], 12, 36]

```
## C21 — One and two unknowns

Recover a missing addend from the total. For two unknowns, use their total and
their difference.
```
; .total (Denum [0, [11, 0]]);
; .known (Denum [0, [4, 0]]);
; .gap (Denum [0, [3, 0]]);
; .twice-left (tally ((signed (total + gap)).##));
; .twice-right (tally ((signed (total - gap)).##));
; [signed (total - known), (group [twice-left, 2] .0), (group [twice-right, 2] .0), (group [tally 12, 3] .0)]
# [7, 7, 4, 4]

```
## C45, C46 — Square, cube, and precedence

Build square and cube tallies, then compare two groupings of the same Sizes.
```
; .a (tally 3);
; .b (tally 4);
; .two (tally 2);
; [(a * a).##, ((a * a) * a).##, (two + (a * b)).##, ((two + a) * b).##]
# [9, 27, 14, 20]

```
## E1 — Signed integer arithmetic

Use native Denum operations for addition, subtraction, and multiplication.
Divide the represented values where their quotient is an integer.
```
; .a (Denum [0, [0, 12]]);
; .b (Denum [0, [0, 3]]);
; .positive (Denum [0, [3, 0]]);
; .magnitude {.d _; ((d .0) .>= (d .1)) ? {((signed d).##)} : {(((d .1) - (d .0)).##)}};
; .divide {.p _; .l (p .0); .r (p .1); .q (group [tally (magnitude l), magnitude r] .0); (((signed l) .< 0) = ((signed r) .< 0)) ? {Denum [0, [q, 0]]} : {Denum [0, [0, q]]}};
; [signed (a + b), signed (a - b), signed (a * b), signed (divide [a, b]), signed (divide [a, positive])]
# [-15, -9, 36, 4, -4]
