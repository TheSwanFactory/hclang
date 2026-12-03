#!/usr/bin/env hc
```
# Counting, place value, and units

Concepts from 017.09 — Recount: The Concept Bar.

Apply counts arrivals independently of their Size. A one-load Denum then serves
as a tally, and an ordered vector of loads can hold digits or scale marks.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
.tally {Denum [0, [_]]};
.ten (tally 10);
.hundred (ten * ten);
.thousand (hundred * ten);
.place {.d _; ((tally (d .0)) * hundred) + (((tally (d .1)) * ten) + (tally (d .2)))};
.oriented {Denum [0, [_, 0]]};
.signed {.d _; (d .0) - (d .1)};
.steps {.a _; .start (a .0); .step (a .1);
  .up1 (start step); .up2 (up1 step);
  .down ((oriented up2.##) - (oriented step));
  [start.##, up1.##, up2.##, signed down, signed (down - (oriented step))]};
.roman-value {.s _;
  (s = “I”) ? {1} : {(s = “V”) ? {5} : {(s = “X”) ? {10} : {
    (s = “L”) ? {50} : {(s = “C”) ? {100} : {(s = “D”) ? {500} : {1000}}}}}}};
.decode-roman {.a _; .xs (a .0); .i (a .1); .sum (a .2);
  (i = xs.#) ? {sum} : {
    .n (xs (.0 + i)); .j (i + 1);
    .next ((j = xs.#) ? {0} : {xs (.0 + j)});
    decode-roman [xs, j, (n .< next) ? {sum - (oriented n)} : {sum + (oriented n)}]}};
.roman {.weights (_ & roman-value); signed (decode-roman [weights, 0, oriented 0])};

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
; [n.##, (n + hundred).##]
# [207, 307]

```
## C4 — Powers of ten

Build powers of ten and scale up and down by them.
```
; .scaled ((tally 24) * hundred);
; [ten.##, hundred.##, thousand.##, scaled.##, ((scaled / 100) .0)]
# [10, 100, 1000, 2400, 24]

```
## C5 — Reading equal divisions

Spread one hundred units across four intervals and read the marks.
```
; .scale (hundred / 4);
; .first (tally (scale .0));
; .second (first (scale .1));
; .third (second (scale .2));
; [scale & {_}, [0, first.##, second.##, third.##, scale.##]]
# [[25, 25, 25, 25], [0, 25, 50, 75, 100]]

```
## C6 — Rounding

Split 267 into a multiple of ten and a remainder, then round to the nearer
multiple.
```
; .n (tally 267);
; .tens (n / 10);
; .lower ((tally (tens .9)) * ten);
; .upper (lower 10);
; .down (signed (n - lower));
; .up (signed (upper - n));
; [lower.##, upper.##, (down .< up) ? {lower.##} : {upper.##}]
# [260, 270, 270]

```
## C7 — Unit conversion

Convert three and a half metres into centimetres and back.
```
; .centimetres ((tally 3) * hundred);
; .half-metre (hundred / 2);
; .total (centimetres (half-metre .0));
; [total.##, (total.##) / (hundred.##)]
# [350, 7/2]

```
## C8 — Odd and even

Even quantities split into two equal groups. Odd quantities leave one extra unit.
```
; .same-pair {.n _; .pair ((tally n) / 2); (pair .0) = (pair .1)};
; [0, 1, 6, 7] & same-pair
# [<>, (), <>, ()]

```
## C42 — Zero

Zero arrivals and zero total Size are independent observations.
```
; .empty (Denum [0, []]);
; .seven (tally 7);
; [empty.#, empty.##, (empty + seven).##, (seven * (tally 0)).##]
# [0, 0, 7, 0]

```
## C43 — Negative positions

Keep positive and negative steps in two loads. Their difference gives a
temperature after cooling through zero.
```
; .one (oriented 1);
; .two (one + one);
; .zero (two - one - one);
; .below (zero - one);
; .next (below - one);
; [two, two - one, zero, below, next] & signed
# [2, 1, 0, -1, -2]

```
## C50 — Linear sequence

Use the arrival Count as the index and Size as the term after a step of three.
```
; .a (tally 4);
; .b (a 3);
; .c (b 3);
; [[a.#, a.##], [b.#, b.##], [c.#, c.##]]
# [[0, 4], [1, 7], [2, 10]]

```
## C60 — Roman numerals

Decode valid Roman numeral symbol lists. A symbol smaller than the following
one contributes in the opposed orientation.
```
; [roman [“X”, “I”, “V”], roman [“X”, “C”, “I”, “X”], roman [“M”, “C”, “M”]]
# [14, 99, 1900]
