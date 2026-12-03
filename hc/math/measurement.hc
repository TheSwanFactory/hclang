#!/usr/bin/env hc
```
# Quantities, measurement, and data

Concepts from 017.09 — Recount: The Concept Bar.

Keep observations as individual loads where their ordering matters, and use Size
to total quantities measured in a common unit.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
R <- './hc/ratio.hc';
F <- './hc/refinement.hc';
K <- './hc/constructive.hc';
.Whole R.Whole;
.Ratio R.Ratio;
.Add R.Add;
.Subtract R.Subtract;
.Multiply R.Multiply;
.Divide R.Divide;
.Value R.Value;
.Less R.Less;
.tally {Denum [0, [_]]};

```
## C51 — Measured quantities

Accumulate length, mass and capacity. Read a temperature from a
constructed signed warming/cooling state and round a rational reading
to the nearest degree by comparing against half-degree boundaries.
```
.RoundTemperature {.a _; .t (a .0); .n (a .1); .half (Ratio [1,0,2,0]);
  .candidate (Ratio [n,40,1,0]); .hi (Add [candidate,half]);
  (n .> 80) ? {$!!.temperature-domain} : {
    (Less [t,Subtract [candidate,half]]) ? {$!!.temperature-domain} : {
      (Less [t,hi]) ? {candidate} : {RoundTemperature [t,n+1]}
    }
  }};
.Temperature {.a _; .heat ((Denum [0,[a .0,0]]) - (Denum [0,[a .1,0]]));
  .r (R.Pack [heat,Denum [0,[a .2,0]]]); RoundTemperature [r,0]};
; .length ((tally 100) 25); .mass ((tally 500) 250); .capacity ((tally 1000) 500);
; [length.##, mass.##, capacity.##, Value (Temperature [37,8,2]), Value (Temperature [2,9,2]), Value (Temperature [25,1,3])]
# [125,750,1500,15,-3,8]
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

```
## E40 — Sphere and composite-solid surface area and volume

Sphere radius is a positive Count. The pi enclosure is constructed by
opposition stopping, then scaled with exact Ratio arithmetic.
A composite rectangular solid uses two joined cuboids and removes both
copies of their common face from the exposed surface.
```
.scale-bounds {.a _; F.Interval [Multiply [a .0,(a .1) .0], Multiply [a .0,(a .1) .1]]};
.Sphere {.n _; ((n ~ (0.<>)) ? {n .> 0}) ? {
  .r (Whole n); .rr (Multiply [r,r]); .p ((K.PiTo (Ratio [1,0,4,0])) .1);
  .area (Multiply [Whole 4,rr]); .volume (Multiply [Ratio [4,0,3,0],Multiply [rr,r]]);
  [scale-bounds [area,p], scale-bounds [volume,p]]
} : {$!!.invalid-radius}};
.CompositeBox {.a _; .w (Whole (a .0)); .h (Whole (a .1)); .x (Whole (a .2)); .y (Whole (a .3));
  .face (Multiply [w,h]); .d (Add [x,y]);
  .surface (Multiply [Whole 2, Add [face, Multiply [Add [w,h],d]]]);
  [Multiply [face,d], surface]};
; .a (Sphere 1); .b (Sphere 2);
; [Less [Whole 12,(a .0) .0], Less [(a .0) .1,Whole 14], R.Equal [(b .0) .0,Multiply [Whole 4,(a .0) .0]], R.Equal [(b .1) .1,Multiply [Whole 8,(a .1) .1]]]
# [<>,<>,<>,<>]
; [(CompositeBox [2,3,1,4]) & Value,(CompositeBox [3,4,2,3]) & Value]
# [[30,62],[60,94]]
