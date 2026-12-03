#!/usr/bin/env hc
```
# Quantities, measurement, and data

Concepts from 017.09 — Recount: The Concept Bar.

Keep observations as individual loads where their ordering matters, and use Size
to total quantities measured in a common unit.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
.tally {Denum [0, [_]]};

```
## C51 — Measured quantities

Use independent Denums for centimetres, grams, and millilitres. Store warming
and cooling in separate temperature loads.
```
; .length ((tally 100) 25);
; .mass ((tally 500) 250);
; .capacity ((tally 1000) 500);
; .heat (Denum [0, [18, 4]]);
; [length.##, mass.##, capacity.##, (heat .0) - (heat .1)]
# [125, 750, 1500, 14]

```
## C52 — Elapsed time

Add durations in minutes, then separate elapsed hours and remaining minutes.
```
; .trip (((tally 45) 35) 15);
; .minutes trip.##;
; .r (minutes %% 60);
; [(minutes - r) / 60, r, trip.#]
# [1, 35, 2]

```
## C53 — Money and change

Add prices in minor units and use opposed Denum loads to calculate the change
from 500 pence.
```
; .bill ((tally 175) + (tally 240));
; .change ((tally 500) - bill);
; (change .0) - (change .1)
# 85

```
## C54, E40 — Volume and surface area

Read the dimensions of a cuboid from three loads. Compute unit-cube volume and
the total area of its six faces.
```
; .box (Denum [0, [2, 3, 5]]);
; .w (tally (box .0));
; .h (tally (box .1));
; .d (tally (box .2));
; .wh (w * h);
; .wd (w * d);
; .hd (h * d);
; .faces ((wh + wd) + hd);
; [(wh * d).##, (faces + faces).##]
# [30, 62]

```
## C58 — Data display

Convert frequencies to bars in category order. There are two, three, and one
observations.
```
; .frequencies (Denum [6, [2, 3, 1]]);
; frequencies & {_ “*”}
# [“**”, “***”, “*”]

```
## C59 — Arithmetic mean

Build a one-load sum by applying each observation. Divide Size by the number of
arrivals.
```
; .observations ((((tally 0) 3) 6) 12);
; (observations.##) / (observations.#)
# 7
