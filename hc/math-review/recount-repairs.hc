#!/usr/bin/env hc
```
# Recount review experiments — NOT part of the graded submission

Follow-up to PR #610 and Figure 017.12c/017.12e. These are candidate
constructions against v0.65.0, not executed in the authoring environment.
Keep hc/math/MANIFEST.md and the original 56/133 grade unchanged until
testdoc execution and independent review. Run from a v0.65.0 checkout:

    deno task hc hc/math-review/recount-repairs.hc --testdoc

Count arithmetic for loop indices and signed load readouts is scaffolding.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
.tally {Denum [0, [_]]};
.signed {.d _; (d .0) - (d .1)};
.group {.a _; .n (a .0); .k (a .1); .shares (n / k);
  .q (shares (.0 + ((k - 1).##))); .used ((tally q) * (tally k));
  [q, signed (n - used)]};

```
## C52 — Native duration grouping

Use spread by 60 to obtain the smallest share (whole hours); reconstruct
the used minutes by native multiplication and read the residual. This is
not a claim that arbitrary Denum spread is scalar division.
```
; .duration (((tally 45) 35) 75);
; [group [duration, 60], [59, 60, 119, 120] & {group [tally _, 60]}]
# [[2, 35], [[0, 59], [1, 0], [1, 59], [2, 0]]]

```
## C44 — Complete divisor search

For positive n, enumerate every candidate from 1 through Size(n).
The recursion is finite and not capped at 12. Classify by the number
of divisors. Restrict this routine to positive integers.
```
.factors-from {.a _; .n (a .0); .k (a .1);
  (k .> n.##) ? {[]} : {
    .qr (group [n, k]); .rest (factors-from [n, k + 1]);
    ((qr .1) = 0) ? {[k] + rest} : {rest}}};
.factors {factors-from [tally _, 1]};
.classify {.n _; .fs (factors n);
  (n = 1) ? {“neither”} : {(fs.# = 2) ? {“prime”} : {“composite”}}};
; [1, 13, 49, 91, 169] & {.n _; [factors n, classify n]}
# [[[1], “neither”], [[1, 13], “prime”], [[1, 7, 49], “composite”], [[1, 7, 13, 91], “composite”], [[1, 13, 169], “composite”]]

```
## E19 — Parameterized nth terms

Zero-based indexing: n=0 returns the first term. Iterate Apply for
arithmetic growth and native product for geometric growth. The domain
here is nonnegative initial values, differences, ratios and indices.
The index is external scaffolding, not the Count returned by KD product.
```
.arithmetic-at {.a _; .v (a .0); .step (a .1); .n (a .2);
  (n = 0) ? {v} : {arithmetic-at [v step, step, ((n - 1).##)]}};
.geometric-at {.a _; .v (a .0); .ratio (a .1); .n (a .2);
  (n = 0) ? {v} : {geometric-at [v * ratio, ratio, ((n - 1).##)]}};
; [0, 1, 5] & {.n _; [(arithmetic-at [tally 2, 3, n]).##, (geometric-at [tally 2, tally 3, n]).##]}
# [[2, 2], [5, 6], [17, 486]]

```
## C33 — Right angle of a constructed square

Rotate a non-axis edge by a KD quarter-turn, then repeat to close a square.
Read its two signed coordinates as D1 states. Derive orthogonality and
equal nonzero squared lengths, under the declared planar dot-product
observer. No supplied degree value is used as proof.
```
.x-state {.v _; Denum [0, [v .0, v .2]]};
.y-state {.v _; Denum [0, [v .1, v .3]]};
.dot {.a _; .u (a .0); .v (a .1);
  signed (((x-state u) * (x-state v)) + ((y-state u) * (y-state v)))};
; .edge (Denum [0, [3, 4, 0, 0]]);
; .quarter (Denum [0, [0, 1, 0, 0]]);
; .b (edge * quarter);
; .c (b * quarter);
; .d (c * quarter);
; .loop (((edge + b) + c) + d);
; [dot [edge, b], dot [b, c], dot [c, d], dot [d, edge], [edge, b, c, d] & {.v _; dot [v, v]}, signed (x-state loop), signed (y-state loop)]
# [0, 0, 0, 0, [25, 25, 25, 25], 0, 0]

```
## C15 — Multiplicative comparison as a native grouping

For an exact positive integral scale factor, group the larger size by the
smaller size and rebuild by native multiplication. A nonintegral case
retains its remainder rather than silently treating the quotient as exact.
```
; .small (tally 4);
; .large (tally 12);
; .qr (group [large, small.##]);
; [signed (large - small), qr, ((tally (qr .0)) * small).## = large.##, group [tally 13, small.##]]
# [8, [3, 0], <>, [3, 1]]

```
## M1 — Uniform finite event algebra

Admit equiprobability explicitly for the Cartesian product of two fair
binary trials. The exact probability is a numerator/positive-denominator
pair, not a floating-point quotient. Independence follows when
|A intersection B| * |S| = |A| * |B| by native tally products.
Conditional probability retains the pair [joint count, condition count];
this example conditions only on nonempty events. No probability law is
inferred from a quadratic norm.
```
.event-count {.a _; .space (a .0); .event (a .1);
  .hits (space &| {.outcome _; (event outcome) ? {[1]} : {[]}});
  (Denum [0, hits]).##};
.independent {.a _; .joint (a .0); .total (a .1); .left (a .2); .right (a .3);
  ((tally joint) * (tally total)).## = ((tally left) * (tally right)).##};
; .coin (Denum [0, [0, 1]]);
; .space (coin &|& coin);
; .all (event-count [space, {<>}]);
; .first (event-count [space, {(_ .0) = 0}]);
; .second (event-count [space, {(_ .1) = 0}]);
; .both (event-count [space, {.p _; ((p .0) = 0) ? {(p .1) = 0} : {()}}]);
; .p-joint (Denum [0, [both, all]]);
; .p-conditional (Denum [0, [both, first]]);
; [p-joint & {_}, p-conditional & {_}, independent [both, all, first, second], independent [first, all, first, first]]
# [[1, 4], [1, 2], <>, ()]
