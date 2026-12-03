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
