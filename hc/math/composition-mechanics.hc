#!/usr/bin/env hc
```
## M18 — mechanics from exact rational and linear composition

A particle in Euclidean coordinates has constant acceleration and
positive mass, with t>=0. Newton's law, constant-acceleration
kinematics and the standard classical kinetic energy relation are
admitted physical laws. This testdoc constructs their numerical
consequences, not a derivation of those laws from counting.
Time, mass and coordinate units are consistent but not embedded
as runtime units (hclang #362). Cross products give moment vectors.
All arithmetic uses Ratio and Linear; terminal observations only.
```
R <- './hc/ratio.hc';
L <- './hc/linear.hc';
A <- './hc/analysis.hc';
.Whole R.Whole;
.Ratio R.Ratio;
.Add R.Add;
.Subtract R.Subtract;
.Multiply R.Multiply;
.Divide R.Divide;
.Value R.Value;
.Equal R.Equal;
.half (Ratio [1, 0, 2, 0]);
.Kinetic {.a _; Multiply [Multiply [half, a .0], L.Norm2 (a .1)]};
.Motion {.a _; .m (a .0); .v0 (a .1); .acc (a .2); .t (a .3); .arm (a .4);
  ((A.Positive m) ? {A.Nonnegative t}) ? {
    .dv (L.Scale [t, acc]);
    .v (L.ZipAdd [v0, dv]);
    .s (L.ZipAdd [L.Scale [t, v0], L.Scale [Multiply [half, A.Square t], acc]]);
    .force (L.Scale [m, acc]);
    .moment (L.Cross [arm, force]);
    .work (L.Dot [force, s]);
    .deltaK (Subtract [Kinetic [m, v], Kinetic [m, v0]]);
    .p (L.Scale [m, v]);
    [v, s, force, moment, work, deltaK, p, Equal [work, deltaK]]
  } : {$!!.mechanics-domain}};
; .a (Motion [Whole 2, L.Vector [0, 0, 0], L.Vector [3, 0, 0], Whole 4, L.Vector [0, 5, 0]]);
; [L.Read (a .0), L.Read (a .1), L.Read (a .2), L.Read (a .3), Value (a .4), Value (a .5), L.Read (a .6), a .7]
# [[12, 0, 0], [24, 0, 0], [6, 0, 0], [0, 0, -30], 144, 144, [24, 0, 0], <>]
; .a (Motion [Whole 3, L.Vector [1, 2, 0], [Whole 0, R.Negate (Whole 2), Whole 0], Whole 2, L.Vector [4, 0, 0]]);
; [L.Read (a .0), L.Read (a .1), L.Read (a .2), L.Read (a .3), Value (a .4), Value (a .5), L.Read (a .6), a .7]
# [[1, -2, 0], [2, 0, 0], [0, -6, 0], [0, 0, -24], 0, 0, [3, -6, 0], <>]
; .a (Motion [Whole 4, L.Vector [2, 0, 0], [R.Negate (Whole 1), Whole 0, Whole 0], Whole 1, L.Vector [0, 2, 0]]);
; [L.Read (a .0), Value (a .4), Value (a .5), a .7]
# [[1, 0, 0], -6, -6, <>]
; Motion [Whole 0, L.Vector [0, 0, 0], L.Vector [1, 0, 0], Whole 2, L.Vector [0, 1, 0]]
# $!!.mechanics-domain

```
## M18 — Momentum conservation in an inelastic collision

Admit the isolated-system momentum balance and a common final
velocity. Construct it from the two incoming momentum vectors,
then check momentum is reconstructed. Energy need not be conserved.
```
.Collision {.a _; .m (a .0); .n (a .1); .u (a .2); .v (a .3);
  ((A.Positive m) ? {A.Positive n}) ? {
    .p (L.ZipAdd [L.Scale [m,u],L.Scale [n,v]]); .total (Add [m,n]);
    .w (L.Scale [R.Reciprocal total,p]); .after (L.Scale [total,w]);
    [w,p,after,Equal [L.Norm2 (L.ZipSubtract [p,after]),Whole 0]]
  } : {$!!.mechanics-domain}};
; .r (Collision [Whole 2,Whole 3,L.Vector [5,0,0],L.Vector [0,0,0]]);
; [L.Read (r .0),L.Read (r .1),L.Read (r .2),r .3]
# [[2, 0, 0], [10, 0, 0], [10, 0, 0], <>]
; .r (Collision [Whole 1,Whole 2,L.Vector [4,0,0],[R.Negate (Whole 1),Whole 0,Whole 0]]);
; [L.Read (r .0),L.Read (r .1),L.Read (r .2),r .3]
# [[2/3, 0, 0], [2, 0, 0], [2, 0, 0], <>]
