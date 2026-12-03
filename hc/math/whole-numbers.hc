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
.place {.d _; ((d .0) * 100) + ((d .1) * 10) + (d .2)};

```
## C1 — Counting in steps

Accumulate three arrivals of Size two. Read the resulting positions forward and
backward.
```
; .start (tally 0);
; .a (start 2);
; .b (a 2);
; .c (b 2);
; [start.##, a.##, b.##, c.##, b.##, a.##, start.##, c.#]
# [0, 2, 4, 6, 4, 2, 0, 3]

```
## C2 — The number line

Compare the positions reached by the two tallies.
```
; ((tally 4).##) .< ((tally 7).##)
# <>

```
## C3 — Place value

Interpret the three loads as hundreds, tens, and units.
```
; place (Denum [0, [2, 0, 7]])
# 207

```
## C4 — Powers of ten

Scale the single load by ten squared.
```
; ((tally 24) * (tally (10 ** 2))).##
# 2400

```
## C5 — Reading equal divisions

Spread 20 units across four intervals, then read the second mark.
```
; .scale ((tally 20) / 4);
; ((scale .0) + (scale .1))
# 10

```
## C6 — Rounding

Split 267 into a multiple of ten and a remainder, then round to the nearer
multiple.
```
; .n ((tally 267).##);
; .r (n %% 10);
; (n - r) + ((r .>= 5) ? {10} : {0})
# 270

```
## C7 — Unit conversion

Model 3 metres as three groups of 100 centimetres.
```
; ((tally 3) * (tally 100)).##
# 300

```
## C8 — Odd and even

Read the remainder when dividing each tally into pairs.
```
; [6, 7] & {((tally _).##) %% 2}
# [0, 1]

```
## C42 — Zero

Zero arrivals and zero total Size are independent observations.
```
; .empty (Denum [0, []]);
; [empty.#, empty.##]
# [0, 0]

```
## C43 — Negative positions

Keep positive and negative steps in two loads. Their difference gives a
temperature after cooling through zero.
```
; .steps (Denum [0, [2, 5]]);
; (steps .0) - (steps .1)
# -3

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

Interpret the loads for X, I, and V in XIV. I contributes negatively because it
precedes V.
```
; .xiv (Denum [0, [10, 1, 5]]);
; (xiv .0) + ((xiv .2) - (xiv .1))
# 14
