#!/usr/bin/env hc
```
# Sample spaces, distributions, and inference

Concepts from 017.09 — Recount: The Concept Bar.

A Denum’s loads count outcomes, with Size as the total weight. Ordered loads can
also encode aligned samples when an outcome’s location matters.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
S <- './hc/statistics.hc';
R <- './hc/ratio.hc';
F <- './hc/refinement.hc';
A <- './hc/analysis.hc';
.Whole R.Whole;
.Ratio R.Ratio;
.Value R.Value;
.Less R.Less;
.Equal R.Equal;
.Add R.Add;
.Negate R.Negate;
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
## M2 — Centre, spread and correlation

Use weighted moments and sorted-order cumulative weights; the
correlation observer does not assume symmetry of the data.
```
; (S.Summary (S.CountSample [9,1,5,3])) & Value
# [9/2,4,8,35/4]
; .a (S.Correlation [[1,2,3] & Whole,[2,5,6] & Whole]);
; .b (S.Correlation [[1,2,3] & Whole,[6,4,2] & Whole]);
; [Less [a .1,Whole 1], Less [Whole 0,a .0], Value (b .0), Value (b .1)]
# [<>,<>,-4/3,1]
```
## M3 — Random variable, expectation, variance and distributions

Generate the binomial law, Poisson masses and normal density/CDF
enclosures through the reusable counted distribution procedures.
```
; .law (S.Binomial [3,Ratio [1,0,2,0]]);
; [law & Value,(S.LawMoments law) & Value]
# [[1/8,3/8,3/8,1/8],[1,3/2,3/4]]
; .law (S.Binomial [2,Ratio [1,0,3,0]]);
; [law & Value,(S.LawMoments law) & Value]
# [[4/9,4/9,1/9],[1,2/3,4/9]]
; .a (S.Poisson [Whole 1,2,4]); .b (S.Poisson [Whole 0,2,3]);
; [(a .0) & F.Bounds,F.Bounds (a .1),(b .0) & F.Bounds]
# [[[40/109,24/65],[40/109,24/65],[20/109,12/65]],[1/13,9/109],[[1,1],[0,0],[0,0]]]
; .a (S.NormalCDF [Whole 1,2,3]); .b (S.NormalCDF [Negate (Whole 1),2,3]);
; [F.Bounds (S.NormalCDF [Whole 0,2,3]),Equal [Add [a .0,b .1],Whole 1],Equal [Add [a .1,b .0],Whole 1],Less [Ratio [1,0,2,0],a .0]]
# [[1/2,1/2],<>,<>,<>]
; .a (S.NormalDensity [Whole 0,2,3]); .b (S.NormalDensity [Whole 1,2,3]);
; [A.Positive (a .0),A.Positive (b .0),Less [b .1,a .0]]
# [<>,<>,<>]
```
## M4 — Exact inclusive upper-tail hypothesis test

Compute the Bernoulli law by repeated native composition, and sum
all outcomes at least as extreme as the observed count.
```
; .a (S.BinomialTest [5,Ratio [1,0,2,0],5,Ratio [1,0,20,0]]);
; .b (S.BinomialTest [5,Ratio [1,0,2,0],4,Ratio [1,0,20,0]]);
; [Value (a .0),a .1,Value (b .0),b .1]
# [1/32,<>,3/16,()]
; .c (S.BinomialTest [3,Ratio [1,0,2,0],2,Ratio [1,0,20,0]]);
; [Value (c .0),c .1]
# [1/2,()]
