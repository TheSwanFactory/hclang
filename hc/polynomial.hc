#!/usr/bin/env hc
```
# Retained polynomial states over exact counted ratios

A polynomial is a nonempty ordered array of Ratio states, constant
coefficient first. Positions identify powers of a single formal variable.
Zero trailing coefficients are allowed; equality compares all positions,
using zero for missing positions. This is a univariate coefficient
algebra, not arbitrary symbolic VACTing or a proof of all identities
in arbitrary mathematical structures.

Addition aligns positions. Multiplication counts every pair of terms
whose positions sum to the output position. Evaluation and composition
use Horner's recurrence. Monic linear division reconstructs coefficients
by matching positions, yielding a quotient and remainder. Differentiation
and integration use the power rule justified by the binomial expansion
of each finite power and its first-order term; integration is the inverse
of that coefficient transformation up to a constant. None needs a
host symbolic or numerical polynomial oracle.
```
R <- './hc/ratio.hc';
.Whole R.Whole;
.Value R.Value;
.FromCounts {_ & Whole};
.Read {_ & Value};
.max {.a _; ((a .0) .< (a .1)) ? {a .1} : {a .0}};
.Coefficient {.a _; .p (a .0); .i (a .1);
  (i .< p.#) ? {p (.0 + i)} : {Whole 0}};
.add-from {.a _; .p (a .0); .q (a .1); .i (a .2); .n (a .3);
  (i = n) ? {[]} : {
    [R.Add [Coefficient [p,i],Coefficient [q,i]]] + (add-from [p,q,i + 1,n])
  }};
.Add {.a _; add-from [a .0,a .1,0,max [(a .0).#,(a .1).#]]};
.Negate {_ & R.Negate};
.Subtract {.a _; Add [a .0,Negate (a .1)]};
.is-zero {_ &| {.v _; (R.Equal [v,Whole 0]) ? {[]} : {[1]}}};
.Equal {.a _; ((is-zero (Subtract a)).#) = 0};
.convolve {.a _; .p (a .0); .q (a .1); .k (a .2); .i (a .3); .sum (a .4);
  (i .> k) ? {sum} : {
    .j ((k - i).##);
    .term (R.Multiply [Coefficient [p,i],Coefficient [q,j]]);
    convolve [p,q,k,i + 1,R.Add [sum,term]]
  }};
.product-from {.a _; .p (a .0); .q (a .1); .k (a .2); .n (a .3);
  (k = n) ? {[]} : {
    [convolve [p,q,k,0,Whole 0]] + (product-from [p,q,k + 1,n])
  }};
.Multiply {.a _; .p (a .0); .q (a .1);
  ((p.# .> 0) ? {q.# .> 0}) ? {
    product-from [p,q,0,(((p.# + q.#) - 1).##)]
  } : {$!!.empty-polynomial}};
.eval-from {.a _; .p (a .0); .x (a .1); .n (a .2); .v (a .3);
  (n = 0) ? {v} : {
    .i ((n - 1).##);
    eval-from [p,x,i,R.Add [p (.0 + i),R.Multiply [x,v]]]
  }};
.Evaluate {.a _; ((a .0).# .> 0) ? {
  eval-from [a .0,a .1,(a .0).#,Whole 0]
} : {$!!.empty-polynomial}};
.compose-from {.a _; .p (a .0); .q (a .1); .n (a .2); .v (a .3);
  (n = 0) ? {v} : {
    .i ((n - 1).##);
    compose-from [p,q,i,Add [[p (.0 + i)],Multiply [q,v]]]
  }};
.Compose {.a _; .p (a .0); .q (a .1);
  ((p.# .> 0) ? {q.# .> 0}) ? {
    .i ((p.# - 1).##); compose-from [p,q,i,[p (.0 + i)]]
  } : {$!!.empty-polynomial}};
.from-roots {.a _; .xs (a .0); .i (a .1); .p (a .2);
  (i = xs.#) ? {p} : {
    from-roots [xs,i + 1,Multiply [p,[R.Negate (xs (.0 + i)),Whole 1]]]
  }};
.FromRoots {.xs _; from-roots [xs,0,[Whole 1]]};
.divide-from {.a _; .p (a .0); .r (a .1); .i (a .2); .v (a .3); .q (a .4);
  (i = 0) ? {[q,R.Add [p .0,R.Multiply [r,v]]]} : {
    .next (R.Add [p (.0 + i),R.Multiply [r,v]]);
    divide-from [p,r,((i - 1).##),next,[next] + q]
  }};
.DivideLinear {.a _; .p (a .0); .r (a .1);
  (p.# .> 1) ? {divide-from [p,r,((p.# - 1).##),Whole 0,[]]} : {
    (p.# = 1) ? {[[Whole 0],p .0]} : {$!!.empty-polynomial}
  }};
.derivative-from {.a _; .p (a .0); .i (a .1);
  (i = p.#) ? {[]} : {
    [R.Multiply [Whole i,p (.0 + i)]] + (derivative-from [p,i + 1])
  }};
.Derivative {.p _; (p.# .> 1) ? {derivative-from [p,1]} : {[Whole 0]}};
.integral-from {.a _; .p (a .0); .i (a .1);
  (i = p.#) ? {[]} : {
    [R.Divide [p (.0 + i),Whole (i + 1)]] + (integral-from [p,i + 1])
  }};
.Integral {.a _; [a .1] + (integral-from [a .0,0])};
.Area {.a _; .p (Integral [a .0,Whole 0]);
  R.Subtract [Evaluate [p,a .2],Evaluate [p,a .1]]};
```
## Polynomial state operations

```
; .p (FromRoots ([2,3,4] & Whole));
; [Read p,Value (Evaluate [p,Whole 5]),Equal [p,Multiply [FromRoots ([2,3] & Whole),FromRoots [Whole 4]]]]
# [[-24, 26, -9, 1], 6, <>]
; .p (FromRoots ([2,3,4] & Whole)); .d (DivideLinear [p,Whole 5]);
; [Read (d .0),Value (d .1),Equal [p,Add [Multiply [FromRoots [Whole 5],d .0],[d .1]]]]
# [[6, -4, 1], 6, <>]
; .p (FromRoots ([2,3,4] & Whole)); .d (DivideLinear [p,Whole 3]);
; [Read (d .0),Value (d .1),Equal [p,Multiply [FromRoots [Whole 3],d .0]]]
# [[8, -6, 1], 0, <>]
; .p (FromCounts [1,1]); .q (Multiply [p,p]); .z (Multiply [q,p]);
; [Read z,Read (Compose [FromCounts [0,0,1],p]),Equal [FromCounts [1],FromCounts [1,0,0]]]
# [[1, 3, 3, 1], [1, 2, 1], <>]
; .p (FromCounts [2,3,4]); .q (Integral [p,Whole 7]);
; [Read q,Equal [Derivative q,p],Value (Area [p,Whole 0,Whole 2]),Read (Derivative (Derivative p))]
# [[7, 2, 3/2, 4/3], <>, 62/3, [8]]
; .p (FromCounts [0,0,1]); .wrong (FromCounts [0,1,0,0]); 
; [Equal [Derivative (Integral [p,Whole 0]),p],Equal [Derivative (Add [Integral [p,Whole 0],wrong]),p]]
# [<>, ()]
; Multiply [[],FromCounts [1]]
# $!!.empty-polynomial
; Evaluate [[],Whole 2]
# $!!.empty-polynomial
