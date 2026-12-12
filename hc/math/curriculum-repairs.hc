#!/usr/bin/env hc
```
# Recount 017.13 curriculum integration

Run with the bundled v0.65.4 libraries or a matching checkout. These
checks deliberately exercise nonintegral shares, negative differences,
zero refusals and varied input sizes. Bounds are executable, not promises in comments.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
R <- './hc/ratio.hc';
.Ratio R.Ratio;
.Whole R.Whole;
.Add R.Add;
.Subtract R.Subtract;
.Multiply R.Multiply;
.Divide R.Divide;
.Negate R.Negate;
.Equal R.Equal;
.Less R.Less;
.Value R.Value;
G <- './hc/rotation.hc';
A <- './hc/analysis.hc';
.Plane G.Plane;
F <- './hc/refinement.hc';
V <- './hc/refinable.hc';
.is-count {_ ~ (0.<>)};
.tally {Denum [0, [_]]};
.signed {.d _; (d .0) - (d .1)};
.group {.a _; .n (a .0); .k (a .1);
  (is-count n) ? {(is-count k) ? {(k .> 0) ? {
    .t (tally n); .spread (t / k); .q (spread (.0 + ((k - 1).#)));
    .r (t - (Denums.kd_star [tally q, tally k]));
    [q, (signed r).#]
  } : {$!!.zero-divisor}} : {$!!.invalid-count}} : {$!!.invalid-count}};
.fraction {.a _; Ratio [a .0, 0, a .1, 0]};

```
## C15, C22, C24, E22 — exact multiplicative relationships and proportion

A ratio is constructed before observation; nonintegral quantities are
not rounded by spread. Direct and inverse scaling compose the ratios.
```
.compare {.a _; .x (Whole (a .0)); .y (Whole (a .1));
  [Subtract [y, x], Divide [y, x]]};
.allocate {.a _; .total (Whole (a .0)); .p (Whole (a .1)); .q (Whole (a .2));
  .sum (Add [p, q]); [Multiply [total, Divide [p, sum]], Multiply [total, Divide [q, sum]]]};
.share {.a _; Multiply [Whole (a .0), fraction [a .1, a .2]]};
; [compare [4, 13], compare [8, 2]] & {_ & Value}
# [[9, 13/4], [-6, 1/4]]
; [allocate [10, 2, 3], allocate [7, 1, 2]] & {_ & Value}
# [[4, 6], [7/3, 14/3]]
; [Value (share [10, 1, 3]), Value (share [7, 3, 4]), Value (Divide [Whole 24, Whole 5]), Value (Divide [Whole 24, Whole 10])]
# [10/3, 21/4, 24/5, 12/5]

```
## C25, C26, C27, C28, C29, C48, E5 — ordered fractional states

Advance the line by adding one fixed rational step; n is a bounded
iteration index. Mixed numbers use grouping for any positive denominator; compose them back into improper fractions.
Sign and zero-denominator behavior are handled by the ratio library.
```
.line-from {.a _; .point (a .0); .step (a .1); .n (a .2);
  (n = 0) ? {[point]} : {[point] + (line-from [Add [point, step], step, ((n - 1).#)])}};
.line {.a _; .d (a .0); .n (a .1);
  (is-count n) ? {(n .<= 8) ? {(is-count d) ? {(d .> 0) ? {
    line-from [Whole 0, fraction [1, d], n]
  } : {$!!.zero-divisor}} : {$!!.invalid-count}} : {$!!.index-bound}} : {$!!.invalid-count}};
.mixed {.a _; .g (group a); [g .0, g .1, a .1]};
.Improper {.a _; Add [Whole (a .0),fraction [a .1,a .2]]};
; [Value (Improper (mixed [9,5])),Value (Improper [3,2,7])]
# [9/5, 23/7]
; .l (line [3, 5]);
; [l & Value, Less [l .2, l .3], Equal [l .3, Whole 1], mixed [9, 5], mixed [11, 3]]
# [[0, 1/3, 2/3, 1, 4/3, 5/3], <>, <>, [1, 4, 5], [3, 2, 3]]
; .a (fraction [1, 6]); .b (fraction [1, 3]);
; [Value (Subtract [a, b]), Value (Add [a, b]), Value (Divide [a, b]), Equal [Multiply [a, Whole 2], b], Less [a, b]]
# [-1/6, 1/2, 1/2, <>, <>]
; .a (fraction [7, 5]); .b (fraction [3, 2]);
; [Value (Subtract [a, b]), Value (Multiply [a, b]), Value (Divide [a, b]), Value (R.Reciprocal b)]
# [-1/10, 21/10, 14/15, 2/3]
; Divide [Whole 1, Whole 0]
# $!!.ratio-zero-denominator

```
## C30, C47 — decimal place values and percentage

Long division constructs each decimal digit by multiplying the
remainder by a ten tally and grouping. Return [whole,digits,remainder].
Zero remainder is the finite-decimal certificate; nonzero is not silently
rounded. The requested number of places is bounded by code.
```
.digits {.a _; .r (a .0); .d (a .1); .n (a .2);
  (n = 0) ? {[[], r]} : {
    .g (group [Denums.kd_total (Denums.kd_star [tally r, tally 10]), d]);
    .next (digits [g .1, d, ((n - 1).#)]);
    [[g .0] + (next .0), next .1]}};
.decimal {.a _; .n (a .2);
  (is-count n) ? {(n .<= 8) ? {
    .g (group [a .0, a .1]); .tail (digits [g .1, a .1, n]);
    [g .0, tail .0, tail .1]
  } : {$!!.index-bound}} : {$!!.invalid-count}};
.percent {.a _; share [a .0, a .1, 100]};
.decimal-compose {.a _; .ds (a .0); .i (a .1); .v (a .2); .place (a .3);
  (i = ds.#) ? {v} : {
    decimal-compose [ds,i + 1,Add [v,Multiply [Whole (ds (.0 + i)),place]],Divide [place,Whole 10]]
  }};
.FromDecimal {.a _; decimal-compose [a .1,0,Whole (a .0),fraction [1,10]]};
; [Value (FromDecimal [2,[5,4]]),Value (FromDecimal [0,[0,7,5]]),Value (Multiply [Whole 100,Divide [Whole 3,Whole 8]])]
# [127/50, 3/40, 75/2]
; [decimal [1, 4, 2], decimal [3, 8, 3], decimal [1, 3, 3], Value (percent [70, 15])]
# [[0, [2, 5], 0], [0, [3, 7, 5], 0], [0, [3, 3, 3], 1], 21/2]

```
## C20, C44, C52 — factors and elapsed time

Search every positive divisor through n, with an explicit finite search
bound. Time conversion reuses the quotient and remainder constructor.
```
.factors-from {.a _; .n (a .0); .k (a .1);
  (k .> n) ? {[]} : {
    .g (group [n, k]); .rest (factors-from [n, k + 1]);
    ((g .1) = 0) ? {[k] + rest} : {rest}}};
.factors {.n _; (is-count n) ? {(n .> 0) ? {(n .<= 256) ? {
  factors-from [n, 1]
} : {$!!.search-bound}} : {$!!.invalid-factor-target}} : {$!!.invalid-factor-target}};
.classify {.n _; .fs (factors n);
  (n = 1) ? {“neither”} : {(fs.# = 2) ? {“prime”} : {“composite”}}};
; [1, 13, 91, 169] & {.n _; [factors n, classify n]}
# [[[1], “neither”], [[1, 13], “prime”], [[1, 7, 13, 91], “composite”], [[1, 13, 169], “composite”]]
; [59, 60, 119, 120, 155] & {group [_, 60]}
# [[0, 59], [1, 0], [1, 59], [2, 0], [2, 35]]
; .multiples ([1, 2, 7] & {.k _; Denums.kd_total (Denums.kd_star [tally 13, tally k])});
; multiples
# [13, 26, 91]
; factors 257
# $!!.search-bound

```
## C21, E1 — exact signed solutions

Search integral signed quotient candidates over [-32,32] by native
multiplication and equality. An absent integer solution is refused,
rather than truncating a rational answer. This is an intentionally
bounded solver, not a general symbolic inverse.
```
.candidate {.i _; Ratio [i, 32, 1, 0]};
.find-quotient {.a _; .x (a .0); .y (a .1); .i (a .2);
  (i .> 64) ? {$!!.no-bounded-integer-solution} : {
    .q (candidate i);
    (Equal [Multiply [q, y], x]) ? {q} : {find-quotient [x, y, i + 1]}}};
.integer-divide {.a _; (Equal [a .1, Whole 0]) ? {$!!.zero-divisor} : {find-quotient [a .0, a .1, 0]}};
.solve-sum-gap {.a _; .total (Whole (a .0)); .gap (Whole (a .1));
  [Divide [Add [total, gap], Whole 2], Divide [Subtract [total, gap], Whole 2]]};
; [solve-sum-gap [11, 3], solve-sum-gap [8, 2]] & {_ & Value}
# [[7, 4], [5, 3]]
; (solve-sum-gap [10,3]) & Value
# [13/2, 7/2]
; .a (Negate (Whole 12)); .b (Whole 3);
; [Value (Add [a, b]), Value (Subtract [a, b]), Value (Multiply [a, b]), Value (integer-divide [a, b])]
# [-9, -15, -36, -4]
; [Value (Subtract [Whole 17, Whole 9]), Value (integer-divide [Whole 35, Whole 5])]
# [8, 7]
; integer-divide [Whole 7, Whole 2]
# $!!.no-bounded-integer-solution

```
## C46 — Precedence, brackets, powers and four operations

Evaluate a bounded grammar: a Count operand, a parenthesized nested
array, or a flat expression of two or three operands. Powers precede
multiplication/division; these precede addition/subtraction. Equal
priority associates left except successive powers, which associate right.
Exponents must be whole integers between 0 and 16. All value arithmetic
is on Ratio states, and invalid operators and divisors are refused.
```
.rank {.t _; (t = “^”) ? {3} : {
  (t = “*”) ? {2} : {(t = “/”) ? {2} : {
    (t = “+”) ? {1} : {(t = “-”) ? {1} : {0}}
  }}
}};
.exponent-index {.a _; .e (a .0); .i (a .1);
  (i .> 16) ? {$!!.exponent-domain} : {
    (Equal [e,Whole i]) ? {i} : {exponent-index [e,i + 1]}
  }};
.op {.a _; .x (a .0); .t (a .1); .y (a .2);
  (t = “+”) ? {Add [x,y]} : {
    (t = “-”) ? {Subtract [x,y]} : {
      (t = “*”) ? {Multiply [x,y]} : {
        (t = “/”) ? {Divide [x,y]} : {
          (t = “^”) ? {A.Pow [x,exponent-index [y,0]]} : {$!!.invalid-operator}
        }
      }
    }
  }};
.precedence {.a _; (is-count a) ? {Whole a} : {
  (a ~ ([].<>)) ? {
    (a.# = 3) ? {op [precedence (a .0),a .1,precedence (a .2)]} : {
      (a.# = 5) ? {
        .x (precedence (a .0)); .y (precedence (a .2)); .z (precedence (a .4)); .p (a .1); .q (a .3);
        .rp (rank p); .rq (rank q);
        ((rp .> 0) ? {rq .> 0}) ? {
          (((rp .< rq) ? {1} : {(rp = 3) ? {(rq = 3) ? {1} : {0}} : {0}}) = 1) ? {
            op [x,p,op [y,q,z]]
          } : {op [op [x,p,y],q,z]}
        } : {$!!.invalid-operator}
      } : {$!!.invalid-expression}
    }
  } : {$!!.invalid-expression}
}};
; [[2,“+”,3,“*”,4],[2,“*”,3,“+”,4],[8,“-”,6,“/”,3],[12,“/”,3,“*”,2],[[2,“+”,3],“*”,4],[2,“*”,3,“^”,2]] & {.x _; Value (precedence x)}
# [14, 10, 6, 8, 20, 18]
; Value (precedence [2,“^”,3,“^”,2])
# 512
; precedence [4,“/”,0]
# $!!.ratio-zero-denominator
```
## E19, E45 — recurrence and compound interest

Iterate a ratio-valued recurrence on a bounded external index. Arithmetic
and geometric sequences use the same driver; growth and decay reuse
the multiplicative recurrence with a fractional factor.
```
.iterate {.a _; .v (a .0); .p (a .1); .n (a .2); .step (a .3);
  (n = 0) ? {v} : {iterate [step [v, p], p, ((n - 1).#), step]}};
.nth {.a _; .n (a .2); (is-count n) ? {(n .<= 8) ? {iterate a} : {$!!.index-bound}} : {$!!.invalid-count}};
.compound {.a _; nth [Whole (a .0), Add [Whole 1, a .1], a .2, Multiply]};
; [Value (nth [Whole 2, Negate (Whole 3), 5, Add]), Value (nth [Whole 8, fraction [1, 2], 3, Multiply]), Value (nth [Whole 5, Whole 7, 0, Add])]
# [-13, 1, 5]
; [Value (compound [100, fraction [1, 10], 2]), Value (compound [100, Negate (fraction [1, 10]), 2]), Value (compound [50, fraction [1, 5], 1])]
# [121, 81, 60]

.InferArithmetic {.a _; .d (Subtract [a .1,a .0]);
  (Equal [Subtract [a .2,a .1],d]) ? {[a .0,d]} : {$!!.not-arithmetic}};
.InferGeometric {.a _; (Equal [a .0,Whole 0]) ? {$!!.zero-first-term} : {
  .q (Divide [a .1,a .0]);
  (Equal [Multiply [a .1,q],a .2]) ? {[a .0,q]} : {$!!.not-geometric}
}};
; .a (InferArithmetic [Whole 8,Whole 5,Whole 2]); .b (InferGeometric [Whole 8,Whole 4,Whole 2]);
; [a & Value,b & Value,Value (nth [a .0,a .1,4,Add]),Value (nth [b .0,b .1,4,Multiply])]
# [[8, -3], [8, 1/2], -4, 1/2]
; InferArithmetic [Whole 1,Whole 2,Whole 4]
# $!!.not-arithmetic
```
## C31, C33, C56 — finite geometry witnesses

An actual triangle's side lengths are invariant under a KD quarter turn.
Derive opposite rays from multiplication by -1 instead of entering equal
angles. The crossing witness compares dot and cross states; it is not
yet the entire C56 bundle or an arbitrary degree measurement.
```
.shape-properties {.edges _; .closed (Denums.kd_add [Denums.kd_add [edges .0, edges .1], edges .2]);
  [edges & {.e _; G.Signed (G.Norm2 e)}, G.Coordinates closed]};
; .edges [Plane [3, 0, 0, 0], Plane [0, 4, 3, 0], Plane [0, 0, 0, 4]];
; [shape-properties edges, shape-properties (edges & G.QuarterTurn)]
# [[[9, 25, 16], [0, 0]], [[9, 25, 16], [0, 0]]]
; .a (Plane [2, 1, 0, 0]); .b (Plane [3, 5, 0, 0]); .half (Plane [0, 0, 1, 0]);
; .c (G.Compose [a, half]); .d (G.Compose [b, half]);
; [G.IsRight [a, G.QuarterTurn a], G.IsRight [a, b], G.Signed (G.Dot [a, b]), G.Signed (G.Dot [c, d]), G.Signed (G.Cross [a, b]), G.Signed (G.Cross [c, d])]
# [<>, (), 11, 11, 7, 7]

```
## C58, M1 — frequency and finite uniform event counts

Build counts by Apply, once per selected outcome. Display may render
the terminal Size but does not create the frequency. Ratios and the
independence criterion operate on exact counted events.
```
.count-event {.a _; .xs (a .0); .event (a .1); .i (a .2); .d (a .3);
  (i = xs.#) ? {d} : {
    .v (xs (.0 + i));
    count-event [xs, event, i + 1, (event v) ? {d 1} : {d}]}};
.count {.a _; count-event [a .0, a .1, 0, tally 0]};
.frequencies {.a _; .xs (a .0); .cats (a .1);
  cats & {.c _; count [xs, {_ = c}]}};
.probability {.a _; .n (count [a .0, a .1]); .d (count [a .0, {<>}]);
  fraction [Denums.kd_total n, Denums.kd_total d]};
.independent {.a _; .xs (a .0); .p (a .1); .q (a .2);
  .both (probability [xs, {.x _; (p x) ? {q x} : {()}}]);
  Equal [both, Multiply [probability [xs, p], probability [xs, q]]]};
.conditional {.a _; .xs (a .0); .p (a .1); .q (a .2);
  Divide [probability [xs, {.x _; (p x) ? {q x} : {()}}], probability [xs, q]]};
; .bars (frequencies [[0, 1, 0, 2, 1, 0], [0, 1, 2, 3]]);
; [bars & {Denums.kd_total _}, bars & {(Denums.kd_total _) “*”}]
# [[3, 2, 1, 0], [“***”, “**”, “*”, ()]]
; .coin (Denum [0, [0, 1]]); .space (coin &|& coin);
; .p {(_ .0) = 0}; .q {(_ .1) = 0};
; [Value (probability [space, p]), Value (conditional [space, p, q]), independent [space, p, q], independent [space, p, p]]
# [1/2, 1/2, <>, ()]
; conditional [[0, 1], {_ = 0}, {_ = 2}]
# $!!.ratio-zero-denominator

```
## E4 — Exact surd states and certified observations

A surd state [coefficient, radicand] denotes c*sqrt(n), where
c and n are exact nonnegative Counts. Extract square factors by
bounded native grouping and compare exact squared magnitudes.
For multiplication combine coefficients and radicands, then
simplify the constructed result. Observation uses SqrtTo;
the exact surd is not replaced by its approximation.
```
.square-factor {.a _; .n (a .0); .k (a .1);
  (k = 1) ? {[1,n]} : {
    .sq (Denums.kd_star [tally k, tally k]); .qr (group [n,Denums.kd_total sq]);
    ((qr .1) = 0) ? {[k,qr .0]} : {square-factor [n,((k - 1).#)]}
  }};
.Surd {.a _; .c (a .0); .n (a .1);
  ((is-count c) ? {(is-count n) ? {(n .<= 256)}}) ? {
    (n = 0) ? {[0,1]} : {
      .f (square-factor [n,16]); [Denums.kd_total (Denums.kd_star [tally c, tally (f .0)]),f .1]
    }
  } : {$!!.surd-domain}};
.SurdProduct {.a _; .x (a .0); .y (a .1);
  Surd [Denums.kd_total (Denums.kd_star [tally (x .0), tally (y .0)]),Denums.kd_total (Denums.kd_star [tally (x .1), tally (y .1)])]};
.SurdSquare {.s _; Multiply [A.Square (Whole (s .0)),Whole (s .1)]};
.SurdExpression {.s _; V.Multiply [V.Exact (Whole (s .0)),V.Root (s .1)]};
.SurdBounds {.a _; (V.ReadTo [SurdExpression (a .0),a .1]) .1};
; .s (Surd [1,72]); .p (SurdProduct [Surd [1,2],Surd [1,8]]);
; [s,p,Value (SurdSquare s),Value (SurdSquare p)]
# [[6, 2], [4, 1], 72, 16]
; .s (Surd [2,12]); .p (SurdProduct [Surd [1,3],Surd [1,5]]);
; [s,p,Value (SurdSquare s),Value (SurdSquare p)]
# [[4, 3], [1, 15], 48, 15]
; .s (Surd [1,2]); .i (SurdBounds [s,fraction [1,100]]);
; [F.SqrtEncloses [SurdSquare s,i],F.Within [i,fraction [1,100]]]
# [<>, <>]
; Surd [1,257]
# $!!.surd-domain

.SurdAdd {.a _; .x (a .0); .y (a .1);
  ((x .1) = (y .1)) ? {Surd [(x .0) + (y .0),x .1]} : {$!!.unlike-surds}};
; .a (SurdAdd [Surd [2,8],Surd [1,18]]);
; [a,Value (SurdSquare a)]
# [[7, 2], 98]
; .a (V.Divide [V.Exact (Whole 1),V.Root 2]); .b (V.Divide [V.Root 2,V.Exact (Whole 2)]);
; .i ((V.ReadTo [a,fraction [1,8]]) .1); .j ((V.ReadTo [b,fraction [1,8]]) .1);
; [F.Within [i,fraction [1,8]],F.Within [j,fraction [1,8]],Less [i .0,j .1],Less [j .0,i .1]]
# [<>, <>, <>, <>]
```
## E9 — Bounds, rounding and truncation

Construct half-open rounding and truncation intervals from a displayed
nonnegative reading and positive unit. Use native Ratio comparisons
for endpoint inclusion and native interval width for absolute error.
```
.MeasurementBounds {.a _; .x (a .0); .unit (a .1); .mode (a .2);
  ((Less [Whole 0,unit]) ? {A.Nonnegative x}) ? {
    (mode = “round”) ? {
      .half (Divide [unit,Whole 2]);
      F.Interval [Subtract [x,half],Add [x,half]]
    } : {(mode = “truncate”) ? {F.Interval [x,Add [x,unit]]} : {$!!.invalid-mode}}
  } : {$!!.measurement-domain}};
.InHalfOpen {.a _; .i (a .0); .x (a .1);
  (((Less [x,i .0]) ? {0} : {1}) = 1) ? {Less [x,i .1]}};
; .r (MeasurementBounds [Whole 23,Whole 1,“round”]); .t (MeasurementBounds [Whole 23,Whole 1,“truncate”]);
; [F.Bounds r,F.Bounds t,InHalfOpen [r,fraction [45,2]],InHalfOpen [r,fraction [47,2]],InHalfOpen [t,Whole 23],InHalfOpen [t,Whole 24]]
# [[45/2, 47/2], [23, 24], <>, (), <>, ()]
; .r (MeasurementBounds [fraction [71,10],fraction [1,10],“round”]); .t (MeasurementBounds [fraction [71,10],fraction [1,10],“truncate”]);
; [F.Bounds r,F.Bounds t,Value (F.Width r),Value (F.Width t)]
# [[141/20, 143/20], [71/10, 36/5], 1/10, 1/10]
; MeasurementBounds [Whole 1,Whole 0,“round”]
# $!!.measurement-domain
; .x (MeasurementBounds [Whole 3,Whole 1,“round”]); .y (MeasurementBounds [Whole 5,Whole 1,“round”]);
; [F.Bounds (V.IntervalAdd [x,y]),F.Bounds (V.IntervalMultiply [x,y]),F.Bounds (V.IntervalSubtract [x,y])]
# [[7, 9], [45/4, 77/4], [-3, -1]]
```
## C60 — canonical Roman numerals

Decode by native signed tallies, then greedily re-encode using the
canonical token table. Reject unrecognized symbols and noncanonical
spellings, and explicitly restrict the range to 1 through 3999.
```
.roman-table [[1000, [“M”]], [900, [“C”, “M”]], [500, [“D”]], [400, [“C”, “D”]], [100, [“C”]], [90, [“X”, “C”]], [50, [“L”]], [40, [“X”, “L”]], [10, [“X”]], [9, [“I”, “X”]], [5, [“V”]], [4, [“I”, “V”]], [1, [“I”]]];
.symbol-value {.s _;
  (s = “I”) ? {1} : {(s = “V”) ? {5} : {(s = “X”) ? {10} : {
    (s = “L”) ? {50} : {(s = “C”) ? {100} : {(s = “D”) ? {500} : {
      (s = “M”) ? {1000} : {0}
    }}
  }}}}};
.same-symbols {.a _; .x (a .0); .y (a .1);
  ((x.#) = (y.#)) ? {
    (((x |&| y) &| {.p _; ((p .0) = (p .1)) ? {[]} : {[1]}}).#) = 0
  }};
.oriented {Denum [0, [_, 0]]};
.decode-from {.a _; .xs (a .0); .i (a .1); .sum (a .2);
  (i = xs.#) ? {sum} : {
    .n (xs (.0 + i)); .j (i + 1);
    .next ((j = xs.#) ? {0} : {xs (.0 + j)});
    decode-from [xs, j, (n .< next) ? {sum - (oriented n)} : {Denums.kd_add [sum, oriented n]}]}};
.encode-from {.a _; .v (a .0); .i (a .1);
  ((signed v) = 0) ? {[]} : {
    .row (roman-table (.0 + i)); .w (oriented (row .0));
    .r (v - w);
    ((r .0) .< (r .1)) ? {encode-from [v, i + 1]} : {(row .1) + (encode-from [r, i])}}};
.roman {.xs _; .weights (xs & symbol-value);
  (((weights &| {(_ = 0) ? {[1]} : {[]}}).#) = 0) ? {
    .sum (decode-from [weights, 0, oriented 0]); .v (signed sum);
    (v .> 0) ? {(v .<= 3999) ? {
      (same-symbols [encode-from [sum, 0], xs]) ? {v} : {$!!.invalid-roman}
    } : {$!!.invalid-roman}} : {$!!.invalid-roman}
  } : {$!!.invalid-roman}};
; [“I”, “V”, “M”, “Q”] & symbol-value
# [1, 5, 1000, 0]
; encode-from [oriented 4, 0]
# [“I”, “V”]
; [[“I”, “V”], [“M”, “C”, “M”, “X”, “C”, “I”, “X”], [“M”, “M”, “X”, “X”, “V”, “I”]] & roman
# [4, 1999, 2026]
; roman [“Q”]
# $!!.invalid-roman
; roman [“I”, “I”, “X”]
# $!!.invalid-roman

```
## E17, M8 — bounded monic quadratic factor search

For x²+b*x+c, construct b and c from signed integer loads. Search
the integer root r and derive s=−b−r. Verify r*s=c and use Horner
evaluation for the factor theorem. Coefficient magnitudes are bounded
by code to 12; for nonzero c every integer root divides c and has
magnitude <=12; for c=0 the other root is −b, also within the bound.
Thus a failed search means no integer factorization in this domain.
```
.small-signed {.a _; (is-count (a .0)) ? {(is-count (a .1)) ? {
  ((a .0) .<= 12) ? {((a .1) .<= 12) ? {Ratio [a .0, a .1, 1, 0]} : {$!!.coefficient-bound}} : {$!!.coefficient-bound}
} : {$!!.invalid-count}} : {$!!.invalid-count}};
.find-root {.a _; .b (a .0); .c (a .1); .i (a .2);
  (i .> 24) ? {[]} : {
    .r (Ratio [i, 12, 1, 0]); .s (Negate (Add [b, r]));
    (Equal [Multiply [r, s], c]) ? {[r, s]} : {find-root [b, c, i + 1]}}};
.factor {.a _; find-root [small-signed (a .0), small-signed (a .1), 0]};
.horner {.a _; .b (small-signed (a .0)); .c (small-signed (a .1)); .x (a .2);
  Add [Multiply [Add [x, b], x], c]};
; [factor [[0, 5], [6, 0]], factor [[4, 0], [4, 0]], factor [[0, 1], [0, 6]], factor [[0, 0], [2, 0]]] & {_ & Value}
# [[2, 3], [-2, -2], [-2, 3], []]
; [Value (horner [[0, 5], [6, 0], Whole 2]), Value (horner [[0, 5], [6, 0], Whole 4]), Value (horner [[4, 0], [4, 0], Negate (Whole 2)])]
# [0, 2, 0]
