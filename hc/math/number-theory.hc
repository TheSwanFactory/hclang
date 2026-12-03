#!/usr/bin/env hc
```
# Powers, roots, and prime factors

Concepts from 017.09 — Recount: The Concept Bar.

Use Denum multiplication to build powers and products. A separate load can
record each prime’s exponent.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
.tally {Denum [0, [_]]};
.power {.a _; .base (a .0); .n (a .1);
  (n = 0) ? {tally 1} : {base * (power [base, ((n - 1).##)])}};
.whole-roots {.a _; .target (a .0); .degree (a .1); .candidates (a .2);
  candidates &| {.n _; .result (power [tally n, degree]);
    ((result.##) = (target.##)) ? {[n]} : {[]}}};

```
## E3 — Powers, roots, and index laws

Two products with a common base combine by adding indices. The exact cube root
of 64 is witnessed by cubing four.
```
; .base (tally 2);
; .square (power [base, 2]);
; .cube (power [base, 3]);
; .fifth (power [base, 2 + 3]);
; .candidates (Denum [0, [0, 1, 2, 3, 4, 5, 6]]);
; .cube-square (power [cube, 2]);
; .direct (power [base, 3 * 2]);
; .half-power (whole-roots [tally 25, 2, candidates]);
; [(square * cube).##, fifth.##, cube-square.## = direct.##, 1 / cube.##, whole-roots [tally 64, 3, candidates], half-power]
# [32, 32, <>, 1/8, [4], [5]]

```
## E4 — Surd and approximation

Keep √2 as the operation of taking the square root of the exact Denum Size.
Establish exact rational bounds before observing its approximation in floating
point.
```
; .n ((tally 2).##);
; .lo (1414 / 1000);
; .hi (1415 / 1000);
; [(lo ** 2) .< n, n .< (hi ** 2), n ** (1 / 2)]
# [<>, <>, 1.4142135623730951]

```
## E7 — Prime factors, HCF, and LCM

With prime bases 2 and 3, the loads [3,1] reconstruct 24 and [2,2] reconstruct
36. Take componentwise minima and maxima to obtain HCF and LCM.
```
; .a (Denum [0, [3, 1]]);
; .b (Denum [0, [2, 2]]);
; .rebuild {.v _; (2 ** (v .0)) * (3 ** (v .1))};
; .pairs ((a & {_}) |&| (b & {_}));
; .min (pairs & {.p _; ((p .0) .< (p .1)) ? {p .0} : {p .1}});
; .max (pairs & {.p _; ((p .0) .> (p .1)) ? {p .0} : {p .1}});
; [rebuild a, rebuild b, rebuild (Denum [0, min]), rebuild (Denum [0, max])]
# [24, 36, 12, 72]
