#!/usr/bin/env hc
```
# Counting what is measured (Figure 017.17a, F5)

The unit is a state, not a variable name. Exact Ratio magnitudes
are paired with unit scales and dimensions. Unit conversions and
compound units are composed before terminal readout.
```
Q <- './hc/quantity.hc';
R <- './hc/ratio.hc';
.Whole R.Whole;
```
## C7, C51 — Measured quantities and unit conversion

```
; .a (Q.Quantity [Whole 3,Q.Metre]); .b (Q.Quantity [Whole 50,Q.Centimetre]);
; [Q.Value (Q.Add [a,b]),Q.Value (Q.Convert [Q.Add [a,b],Q.Centimetre])]
# [7/2, 350]
; .a (Q.Quantity [Whole 500,Q.Gram]); .b (Q.Quantity [R.Ratio [3,0,4,0],Q.Kilogram]);
; [Q.Value (Q.Add [a,b]),Q.Value (Q.Convert [Q.Add [a,b],Q.Kilogram])]
# [1250, 5/4]
; Q.Add [Q.Quantity [Whole 1,Q.Metre],Q.Quantity [Whole 1,Q.Kilogram]]
# $!!.dimension-mismatch
```
## C52 — Time and duration

Compute elapsed time on a single day by subtracting time coordinates
in a common duration unit; then convert the resulting duration.
Cross-midnight and calendars are not modeled by these linear states.
```
.time {.a _; Q.Add [Q.Quantity [Whole (a .0),Q.Hour],Q.Quantity [Whole (a .1),Q.Minute]]};
; .a (time [9,45]); .b (time [12,10]); .d (Q.Subtract [b,a]);
; [Q.Value (Q.Convert [d,Q.Minute]),Q.Value (Q.Convert [d,Q.Second]),Q.Value (Q.Convert [Q.Quantity [Whole 2,Q.Day],Q.Hour])]
# [145, 8700, 48]
```
## C53 — Money and change

```
; .a (Q.Quantity [Whole 5,Q.Pound]); .b (Q.Add [Q.Quantity [Whole 175,Q.Penny],Q.Quantity [Whole 240,Q.Penny]]);
; [Q.Value b,Q.Value (Q.Convert [Q.Subtract [a,b],Q.Penny])]
# [415, 85]
```
## E23 — Compound units and rate

```
; .d (Q.Quantity [Whole 135,Q.Metre]); .t (Q.Quantity [Whole 12,Q.Second]); .s (Q.Divide [d,t]);
; [Q.Value s,Q.Value (Q.Convert [s,Q.KilometresPerHour]),Q.Equal [Q.Multiply [s,t],d],Q.Read s]
# [45/4, 81/2, <>, [45/4, [1, 0, -1, 0, 0], 1]]
