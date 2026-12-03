#!/usr/bin/env hc
```
# Sample spaces, distributions, and inference

Concepts from 017.09 — Recount: The Concept Bar.

A Denum’s loads count outcomes, with Size as the total weight. Ordered loads can
also encode aligned samples when an outcome’s location matters.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
.loads {Denum [0, _]};
.event-count {.a _; .space (a .0); .event (a .1);
  .hits (space &| {.outcome _; (event outcome) ? {[1]} : {[]}});
  (Denum [0, hits]).##};

```
## M1 — Sample space, independence and conditional probability

Enumerate HH, HT, TH and TT with equal weights. Sum the HH and HT loads for the
first-head event. HH has probability 1/4 and probability 1/2 conditional on the
first head.
```
; .coin (loads [0, 1]);
; .space (coin &|& coin);
; .all (event-count [space, {<>}]);
; .first (event-count [space, {(_ .0) = 0}]);
; .second (event-count [space, {(_ .1) = 0}]);
; .both (event-count [space, {.pair _; ((pair .0) = 0) ? {(pair .1) = 0} : {()}}]);
; .joint (both / all);
; [space, joint, both / first, joint = ((first / all) * (second / all))]
# [[[0, 0], [0, 1], [1, 0], [1, 1]], 1/4, 1/2, <>]

```
## M2 — Centre, spread, and correlation

Two aligned samples lie on y=2x. Read each mean and range from the samples, then
compare covariance squared with the product of variances to verify perfect
positive correlation.
```
; .xs (loads [1, 2, 3]);
; .ys (loads [2, 4, 6]);
; .mx ((xs.##) / 3);
; .my ((ys.##) / 3);
; .dx ((xs .2) - mx);
; .dy ((ys .2) - my);
; .cov (((2 * dx) * dy) / 3);
; .vx ((2 * (dx ** 2)) / 3);
; .vy ((2 * (dy ** 2)) / 3);
; [mx, my, (xs .2) - (xs .0), (ys .2) - (ys .0), cov .> 0, (cov ** 2) = (vx * vy)]
# [2, 4, 2, 4, <>, <>]

```
## M3 — Random variable, expectation, variance, and three distributions

For two fair coin tosses the head count has weights [1,2,1]. The Poisson(1)
probabilities at 0 and 1 have equal weights after factoring out exp(−1). Normal
density has matching values one standard deviation on either side of the mean,
since their squared offsets agree.
```
; .heads (loads [1, 2, 1]);
; .mean (((heads .1) + (2 * (heads .2))) / (heads.##));
; .second (((heads .1) + (4 * (heads .2))) / (heads.##));
; .poisson (loads [1, 1]);
; .normal (loads [2, 3, 4]);
; [mean, second - (mean ** 2), (poisson .0) = (poisson .1), (((normal .0) - (normal .1)) ** 2) = (((normal .2) - (normal .1)) ** 2)]
# [1, 1/2, <>, <>]

```
## M4 — Exact hypothesis test

Convolve the fair-coin counts for five tosses by adding shifted copies of the
four-toss counts. Under the one-sided alternative of excess heads, five heads
has exact p=1/32 and rejects at 1/20.
```
; .left (loads [1, 4, 6, 4, 1, 0, 0, 0]);
; .right (loads [0, 1, 4, 6, 4, 1, 0, 0]);
; .weights (left + right);
; .p ((weights .5) / (weights.##));
; [weights & {_}, p, p .< (1 / 20)]
# [[1, 5, 10, 10, 5, 1, 0, 0], 1/32, <>]
