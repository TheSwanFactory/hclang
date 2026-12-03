#!/usr/bin/env hc
```
# Mechanics with exact units

Concepts from 017.09 — Recount: The Concept Bar.

A Denum’s load order records mass in kilograms, acceleration in metres per
second squared, elapsed seconds, and lever arm in metres.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;

```
## M18 — Kinematics, force, moment, energy, and momentum

Start from rest under constant acceleration. Compute final velocity and
displacement, then force, moment with a perpendicular lever arm, work, kinetic
energy, and momentum.
```
; .data (Denum [0, [2, 3, 4, 5]]);
; .m (data .0);
; .a (data .1);
; .t (data .2);
; .v (a * t);
; .s ((a * (t ** 2)) / 2);
; .force (m * a);
; [v, s, force, force * (data .3), force * s, (m * (v ** 2)) / 2, m * v]
# [12, 24, 6, 30, 144, 144, 24]
