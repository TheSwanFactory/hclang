#!/usr/bin/env hc
```
# Powers, roots, and prime factors

Concepts from 017.09 — Recount: The Concept Bar.

Use Denum multiplication to build powers and products. A separate load can
record each prime’s exponent.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
R <- './hc/ratio.hc';
V <- './hc/refinable.hc';
F <- './hc/refinement.hc';
.tally {Denum [0, [_]]};
.power {.a _; .base (a .0); .n (a .1);
  (n = 0) ? {tally 1} : {Denums.kd_star [base, power [base, ((n - 1).#)]]}};
.whole-roots {.a _; .target (a .0); .degree (a .1); .candidates (a .2);
  candidates &| {.n _; .result (power [tally n, degree]);
    ((Denums.kd_total result) = (Denums.kd_total target)) ? {[n]} : {[]}}};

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
; [(Denums.kd_star [square, cube]).##, fifth.##, cube-square.## = direct.##, 1 / cube.##, whole-roots [tally 64, 3, candidates], half-power]
# [32, 32, <>, 1/8, [4], [5]]

; .a (V.Root 2); .b (V.Divide [V.Exact (R.Whole 1),a]);
; .r (V.ReadTo [a,R.Ratio [1,0,8,0]]); .s (V.ReadTo [b,R.Ratio [1,0,8,0]]);
; [r .0,s .0,F.SqrtEncloses [R.Whole 2,r .1],F.Within [s .1,R.Ratio [1,0,8,0]],R.Less [R.Whole 0,(s .1) .0],R.Less [(s .1) .1,R.Whole 1]]
# [“converged”, “converged”, <>, <>, <>, <>]
