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
Q <- './hc/quantity.hc';
P <- './hc/polynomial.hc';
V <- './hc/refinable.hc';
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
      (Less [t,hi]) ? {candidate} : {RoundTemperature [t,n + 1]}
    }
  }};
.Temperature {.a _; .heat ((Denum [0,1,[a .0,0]]) + (Denums.opposite (Denum [0,1,[a .1,0]])));
  .r (R.Pack [heat,Denum [0,[a .2,0]]]); RoundTemperature [r,0]};
; .length (Q.Add [Q.Quantity [Whole 1,Q.Metre],Q.Quantity [Whole 25,Q.Centimetre]]);
; .mass (Q.Add [Q.Quantity [Whole 500,Q.Gram],Q.Quantity [Ratio [1,0,4,0],Q.Kilogram]]);
; .capacity (Q.Add [Q.Quantity [Whole 1,Q.Litre],Q.Quantity [Whole 500,Q.Millilitre]]);
; [Q.Value (Q.Convert [length,Q.Centimetre]),Q.Value mass,Q.Value (Q.Convert [capacity,Q.Millilitre]),Value (Temperature [37,8,2]),Value (Temperature [2,9,2]),Value (Temperature [25,1,3])]
# [125, 750, 1500, 15, -3, 8]
```
## C53 — Money and change

Add prices in minor units and subtract from a quantity in pounds.
Conversion preserves currency dimension and exact value.
```
; .bill (Q.Add [Q.Quantity [Whole 175,Q.Penny],Q.Quantity [Whole 240,Q.Penny]]);
; .change (Q.Subtract [Q.Quantity [Whole 5,Q.Pound],bill]);
; Q.Value (Q.Convert [change,Q.Penny])
# 85

```
## C54, E40 — Volume and surface area

Read the dimensions of a cuboid from three loads. Compute unit-cube volume and
the total area of its six faces.
```
; .w (Q.Quantity [Whole 2,Q.Metre]); .h (Q.Quantity [Whole 3,Q.Metre]); .d (Q.Quantity [Whole 500,Q.Centimetre]);
; .wh (Q.Multiply [w,h]); .wd (Q.Multiply [w,d]); .hd (Q.Multiply [h,d]);
; .faces (Q.Add [Q.Add [wh,wd],hd]); .surface (Q.Add [faces,faces]); .volume (Q.Multiply [wh,d]);
; [Q.Value (Q.Convert [volume,Q.CubicMetre]),Q.Read surface]
# [30, [62, [2, 0, 0, 0, 0], 1]]

```
## C59 — Arithmetic mean

Sum exact signed observations, counting each observation once,
then share the signed sum equally. Refuse an empty sample.
```
.sum-from {.a _; .xs (a .0); .i (a .1); .s (a .2);
  (i = xs.#) ? {s} : {sum-from [xs,i + 1,Add [s,xs (.0 + i)]]}};
.Mean {.xs _; (xs.# .> 0) ? {
  Divide [sum-from [xs,0,Whole 0],Whole (xs.#)]
} : {$!!.empty-sample}};
; Value (Mean ([3,6,12] & Whole))
# 7
; Value (Mean [R.Negate (Whole 8),Whole 2,Whole 3])
# -1
; Value (Mean [Ratio [0,1,2,0],Ratio [3,0,2,0]])
# 1/2
; Mean []
# $!!.empty-sample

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
# [<>, <>, <>, <>]
; [(CompositeBox [2,3,1,4]) & Value,(CompositeBox [3,4,2,3]) & Value]
# [[30, 62], [60, 94]]

```
## E40 — Sphere volume as a retained π expression

A disk cross-section at x has squared radius r²−x². Admit the disk
area and slicing integral, but construct the polynomial integral,
not the closed-form sphere-volume coefficient. Keep π unevaluated
until a requested observation. Surface-area derivation remains open.
```
.SphereVolumeExpression {.r _; .rr (Multiply [r,r]);
  .p [rr,Whole 0,R.Negate (Whole 1)];
  V.Multiply [V.Exact (P.Area [p,R.Negate r,r]),V.Pi]};
; .r (SphereVolumeExpression (Whole 1)); .a (V.ReadTo [r,Whole 2]); .b (V.ReadTo [r,Whole 1]);
; [Value (P.Area [[Whole 1,Whole 0,R.Negate (Whole 1)],R.Negate (Whole 1),Whole 1]),a .0,b .0,F.Within [b .1,Whole 1],Less [Whole 3,(b .1) .0],Less [(b .1) .1,Whole 5]]
# [4/3, “converged”, “converged”, <>, <>, <>]
