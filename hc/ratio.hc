#!/usr/bin/env hc
```
# Exact signed ratios over Denums (Figure 017.13)

A ratio is a four-load Denum [p,n,q,r] representing (p−n)/(q−r).
The denominator must be strictly positive after orientation normalization.
The four loads are a structural carrier, NOT a D2 number; do not apply KD
multiplication to the entire ratio. Split it into two D1 states first.
No gcd reduction or cancellation is required. Count is not a history or an
iteration index. Operations accept values constructed by Ratio.
The only numerical quotient is Value, the terminal observation of one state.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
.is-count {_ ~ (0.<>)};
.is-array {_ ~ ([].<>)};
.valid-parts {.a _; (is-array a) ? {
  (a.# = 4) ? {((a &| {(is-count _) ? {[1]} : {[]}}).#) = 4} : {()}
} : {()}};
.Ratio {.a _; (valid-parts a) ? {
  ((a .2) = (a .3)) ? {$!!.ratio-zero-denominator} : {
    ((a .2) .> (a .3)) ? {Denum [0, a]} :
      {Denum [0, [a .1, a .0, a .3, a .2]]}
  }
} : {$!!.invalid-ratio}};
.Numerator {.a _; Denum [0, [a .0, a .1]]};
.Denominator {.a _; Denum [0, [a .2, a .3]]};
.Pack {.a _; .n (a .0); .d (a .1); Ratio [n .0, n .1, d .0, d .1]};
.Whole {Ratio [_, 0, 1, 0]};
.Negate {.a _; Ratio [a .1, a .0, a .2, a .3]};
.Add {.a _; .x (a .0); .y (a .1);
  .nx (Numerator x); .ny (Numerator y);
  .dx (Denominator x); .dy (Denominator y);
  Pack [((nx * dy) + (ny * dx)), dx * dy]};
.Subtract {.a _; Add [a .0, Negate (a .1)]};
.Multiply {.a _; .x (a .0); .y (a .1);
  Pack [(Numerator x) * (Numerator y), (Denominator x) * (Denominator y)]};
.Reciprocal {.a _; Ratio [a .2, a .3, a .0, a .1]};
.Divide {.a _; .x (a .0); .y (a .1);
  ((y .0) = (y .1)) ? {$!!.ratio-zero-denominator} :
    {Multiply [x, Reciprocal y]}};
.CrossDifference {.a _; .x (a .0); .y (a .1);
  ((Numerator x) * (Denominator y)) - ((Numerator y) * (Denominator x))};
.Equal {.d (CrossDifference _); (d .0) = (d .1)};
.Less {.d (CrossDifference _); (d .0) .< (d .1)};
.Value {.a _; ((a .0) - (a .1)) / ((a .2) - (a .3))};

```
## Exact arithmetic, signs and comparison

Use native D1 addition, opposition and multiplication. Read each answer only
at the boundary. Equivalent unreduced ratios compare equal.
```
; .a (Ratio [1, 0, 3, 0]);
; .b (Ratio [1, 0, 6, 0]);
; [Value (Add [a, b]), Value (Subtract [b, a]), Value (Multiply [a, b]), Value (Divide [a, b])]
# [1/2, -1/6, 1/18, 2]
; .a (Ratio [2, 0, 0, 4]);
; .b (Ratio [0, 3, 0, 9]);
; [Value a, Value b, Value (Reciprocal a), Value (Multiply [a, b])]
# [-1/2, 1/3, -2, -1/6]
; .a (Ratio [4, 2, 6, 2]);
; .b (Ratio [1, 0, 2, 0]);
; [Equal [a, b], Less [a, b], Less [Negate a, b], Equal [Subtract [a, b], Whole 0]]
# [<>, (), <>, <>]
; Ratio [1, 0, 2, 2]
# $!!.ratio-zero-denominator
; Reciprocal (Whole 0)
# $!!.ratio-zero-denominator
; Divide [Whole 2, Ratio [5, 5, 1, 0]]
# $!!.ratio-zero-denominator
; Ratio [1, 2, 3]
# $!!.invalid-ratio
