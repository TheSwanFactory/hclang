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
V <- './hc/refinable.hc';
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
## M2 — Centre, spread and correlation

Use weighted moments and sorted-order cumulative weights; the
correlation observer does not assume symmetry of the data.
An exact ratio equality to one gives a unit square root directly;
nonunit variances still exercise a composed requested-width root.
```
; (S.Summary (S.CountSample [9,1,5,3])) & Value
# [9/2, 4, 8, 35/4]
; .a (S.Correlation [[1,2,3] & Whole,[2,5,6] & Whole]);
; .b (S.Correlation [[1,2,3] & Whole,[6,4,2] & Whole]);
; [Less [a .1,Whole 1], Less [Whole 0,a .0], Value (b .0), Value (b .1)]
# [<>, <>, -4/3, 1]
.RatioRoot {.q _; (Equal [q,Whole 1]) ? {V.Exact (Whole 1)} : {
  V.Divide [V.Root (((q .0) - (q .1)).##),V.Root (((q .2) - (q .3)).##)]
}};
.SignedCorrelationTo {.a _; .p (S.Correlation [a .0,a .1]); .r (RatioRoot (p .1));
  .s ((Less [p .0,Whole 0]) ? {V.Multiply [V.Exact (Negate (Whole 1)),r]} : {r});
  V.ReadTo [s,a .2]};
; .a (S.Moments (S.CountSample [0,1,1])); .r (V.ReadTo [RatioRoot (a .1),Ratio [1,0,2,0]]);
; [F.SqrtEncloses [Ratio [2,0,9,0],r .1],F.Within [r .1,Ratio [1,0,2,0]]]
# [<>, <>]
; .a (SignedCorrelationTo [[1,2,3] & Whole,[6,4,2] & Whole,Ratio [1,0,4,0]]);
; [F.Nested [a .1,F.Interval [Negate (Whole 1),Negate (Whole 1)]],F.Within [a .1,Ratio [1,0,4,0]]]
# [<>, <>]
```
## M3 — Random variable, expectation, variance and distributions

Generate the binomial law, Poisson masses and normal density/CDF
enclosures through the reusable counted distribution procedures.
```
; .law (S.Binomial [3,Ratio [1,0,2,0]]);
; [law & Value,(S.LawMoments law) & Value]
# [[1/8, 3/8, 3/8, 1/8], [1, 3/2, 3/4]]
; .law (S.Binomial [2,Ratio [1,0,3,0]]);
; [law & Value,(S.LawMoments law) & Value]
# [[4/9, 4/9, 1/9], [1, 2/3, 4/9]]
; .a (S.Poisson [Whole 1,2,4]); .b (S.Poisson [Whole 0,2,3]);
; [(a .0) & F.Bounds,F.Bounds (a .1),(b .0) & F.Bounds]
# [[[40/109, 24/65], [40/109, 24/65], [20/109, 12/65]], [1/13, 9/109], [[1, 1], [0, 0], [0, 0]]]
; .a (S.NormalCDF [Whole 1,2,3]); .b (S.NormalCDF [Negate (Whole 1),2,3]);
; [F.Bounds (S.NormalCDF [Whole 0,2,3]),Equal [Add [a .0,b .1],Whole 1],Equal [Add [a .1,b .0],Whole 1],Less [Ratio [1,0,2,0],a .0]]
# [[1/2, 1/2], <>, <>, <>]
; .a (S.NormalDensity [Whole 0,2,3]); .b (S.NormalDensity [Whole 1,2,3]);
; [A.Positive (a .0),A.Positive (b .0),Less [b .1,a .1]]
# [<>, <>, <>]
```
## M4 — Exact inclusive upper-tail hypothesis test

Compute the Bernoulli law by repeated native composition, and sum
all outcomes at least as extreme as the observed count. The separate
probability-ordered two-sided test sums every outcome whose mass is
no greater than the observed mass, including all ties.
```
; .a (S.BinomialTest [5,Ratio [1,0,2,0],5,Ratio [1,0,20,0]]);
; .b (S.BinomialTest [5,Ratio [1,0,2,0],4,Ratio [1,0,20,0]]);
; [Value (a .0),a .1,Value (b .0),b .1]
# [1/32, <>, 3/16, ()]
; .c (S.BinomialTest [3,Ratio [1,0,2,0],2,Ratio [1,0,20,0]]);
; [Value (c .0),c .1]
# [1/2, ()]

.probability-tail-from {.a _; .xs (a .0); .cut (a .1); .i (a .2); .sum (a .3);
  (i = xs.#) ? {sum} : {
    .p (xs (.0 + i)); .next ((Less [cut,p]) ? {sum} : {Add [sum,p]});
    probability-tail-from [xs,cut,i + 1,next]
  }};
.TwoSidedBinomial {.a _; .n (a .0); .k (a .2);
  ((k ~ (0.<>)) ? {k .<= n}) ? {
    .law (S.Binomial [n,a .1]); .cut (law (.0 + k));
    probability-tail-from [law,cut,0,Whole 0]
  } : {$!!.observation-domain}};
; [Value (TwoSidedBinomial [5,Ratio [1,0,2,0],0]),Value (TwoSidedBinomial [5,Ratio [1,0,2,0],2]),Value (TwoSidedBinomial [2,Ratio [1,0,3,0],2])]
# [1/16, 1, 1/9]
; TwoSidedBinomial [5,Ratio [1,0,2,0],6]
# $!!.observation-domain
