#!/usr/bin/env hc
```
# Nonsymbolic arithmetic composition witnesses after 017.13a

Every mathematical result is a Ratio or rank-one Denum until terminal
observation. Counts select indices, candidate divisors and recurrence
lengths. Finite guards are explicit. E2's finite prefix is a witness
of an extensible enumeration, not an assertion that a finite program
has constructed all real numbers or an actual completed infinity.
```
D <- './hc/denum.hc';
R <- './hc/ratio.hc';
A <- './hc/analysis.hc';
F <- './hc/refinement.hc';
P <- './hc/polynomial.hc';
V <- './hc/refinable.hc';
.Denum D.Denum;
.Whole R.Whole;
.Ratio R.Ratio;
.Add R.Add;
.Subtract R.Subtract;
.Multiply R.Multiply;
.Divide R.Divide;
.Equal R.Equal;
.Less R.Less;
.Value R.Value;
.Negate R.Negate;
.Pow A.Pow;
.Square A.Square;
.is-count {_ ~ (0.<>)};
.tally {Denum [0, 1, [_, 0]]};
.signed {(_.####) .0};
.fraction {.a _; Ratio [a .0, 0, a .1, 0]};
.group {.a _; .n (a .0); .k (a .1);
  (is-count n) ? {(is-count k) ? {(k .> 0) ? {
    .spread ((Denum [0, [n]]) / k); .q (spread (.0 + ((k - 1).#)));
    .r ((tally n) + (D.opposite ((tally q) * (tally k))));
    [q, (signed r).#]
  } : {$!!.zero-divisor}} : {$!!.invalid-count}} : {$!!.invalid-count}};
```
## E2 — rational, real and infinite-set witnesses

Inject natural indices into exact rational states n/(n+1). Adjacent
terms differ and approach one; indices are not bounded in the defining
operation. The finite prefix is bounded for test execution. A specified irrational quantity is a state family with a certified
rate of approach, not a host float or an arbitrary real. The intended
substitute is constructive sufficiency (Figure 017.08b §2.4 and
017.08d), not completion of an infinite totality.
```
.RationalTerm {.n _; (is-count n) ? {Divide [Whole n, Add [Whole n, Whole 1]]} : {$!!.invalid-count}};
.prefix {.a _; .i (a .0); .n (a .1);
  (i = n) ? {[]} : {[RationalTerm i] + (prefix [i + 1, n])}};
.Prefix {.n _; (is-count n) ? {(n .<= 8) ? {prefix [0, n]} : {$!!.prefix-bound}} : {$!!.prefix-bound}};
; [(Prefix 4) & Value, Less [RationalTerm 19, RationalTerm 20], Value (Subtract [Whole 1, RationalTerm 20])]
# [[0, 1/2, 2/3, 3/4], <>, 1/21]
; .r (F.SqrtTo [2, fraction [1, 4]]); .s (F.SqrtTo [2, fraction [1, 100]]);
; [r .0, F.SqrtEncloses [Whole 2, r .1], F.Within [r .1, fraction [1, 4]], s .0, F.Nested [r .1, s .1], F.Within [s .1, fraction [1, 100]]]
# [“converged”, <>, <>, “converged”, <>, <>]

; .a (V.Add [V.Root 2,V.Root 3]); .r (V.ReadTo [a,fraction [1,8]]);
; [r .0,F.Within [r .1,fraction [1,8]],Less [Whole 3,(r .1) .0],Less [(r .1) .1,Whole 4]]
# [“converged”, <>, <>, <>]
; .x (fraction [1,3]); .y (fraction [1,2]); .m (Divide [Add [x,y],Whole 2]);
; [Value m,Less [x,m],Less [m,y]]
# [5/12, <>, <>]
```
## E6 — standard form

For a nonzero Ratio, normalize its magnitude to [1,10) using powers
of ten. The exponent is a signed Ratio constructed by unit steps.
The budget is bounded to 8 shifts; refuse rather than misnormalize.
Return coefficient, exponent and reconstructed value.
```
.standard-from {.a _; .x (a .0); .e (a .1); .scale (a .2); .n (a .3);
  .mag (A.Abs x);
  (Less [mag, Whole 1]) ? {
    (n = 0) ? {$!!.standard-bound} : {
      standard-from [Multiply [x, Whole 10], Subtract [e, Whole 1], Divide [scale, Whole 10], ((n - 1).#)]
    }
  } : {
    (Less [mag, Whole 10]) ? {[x, e, Multiply [x, scale]]} : {
      (n = 0) ? {$!!.standard-bound} : {
        standard-from [Divide [x, Whole 10], Add [e, Whole 1], Multiply [scale, Whole 10], ((n - 1).#)]
      }
    }
  }};
.Standard {.x _; (Equal [x, Whole 0]) ? {[Whole 0, Whole 0, Whole 0]} : {
  standard-from [x, Whole 0, Whole 1, 8]
}};
; (Standard (Whole 4200)) & Value
# [21/5, 3, 4200]
; (Standard (Negate (fraction [7, 2000]))) & Value
# [-7/2, -3, -7/2000]
; (Standard (Multiply [Whole 4200,fraction [3,100]])) & Value
# [63/50, 2, 126]
; (Standard (Add [Whole 4200,Whole 800])) & Value
# [5, 3, 5000]

```
## E7 — prime factorisation, HCF and LCM

Trial division of n by ascending candidates uses Denum spread and
reconstruction. A successful division retains the candidate; failure
advances it. Termination at one gives a prime factor list by the
least-divisor property. Euclid uses the same native remainder.
The positive whole input domain is explicitly bounded by 256.
```
.valid-target {.n _; (is-count n) ? {((n .> 0) ? {(n .<= 256)})} : {()}};
.primes-from {.a _; .n (a .0); .k (a .1);
  (n = 1) ? {[]} : {
    .g (group [n, k]);
    ((g .1) = 0) ? {[k] + (primes-from [g .0, k])} : {primes-from [n, k + 1]}
  }};
.PrimeFactors {.n _; (valid-target n) ? {primes-from [n, 2]} : {$!!.factor-domain}};
.gcd-from {.a _; .x (a .0); .y (a .1);
  (y = 0) ? {x} : {.g (group [x, y]); gcd-from [y, g .1]}};
.HCF {.a _; ((valid-target (a .0)) ? {valid-target (a .1)}) ? {
  Whole (gcd-from a)
} : {$!!.factor-domain}};
.LCM {.a _; .g (HCF a); Divide [Multiply [Whole (a .0), Whole (a .1)], g]};
.rebuild {.a _; .xs (a .0); .i (a .1); .acc (a .2);
  (i = xs.#) ? {acc} : {rebuild [xs, i + 1, Multiply [acc, Whole (xs (.0 + i))]]}};
; .p (PrimeFactors 84); .q (PrimeFactors 45);
; [p, q, Value (rebuild [p, 0, Whole 1]), Value (HCF [84, 45]), Value (LCM [84, 45])]
# [[2, 2, 3, 7], [3, 3, 5], 84, 3, 1260]
; [PrimeFactors 91, PrimeFactors 1, Value (HCF [24, 36]), Value (LCM [24, 36])]
# [[7, 13], [], 12, 72]
; PrimeFactors 0
# $!!.factor-domain

```
## E21 — counting, factorial, combinations and binomial expansion

The Cartesian product of two finite sets is built with Cart; factorial
is repeated native multiplication, choose is an exact ratio of
factorials. Expand (x+y)^n via constructed coefficients and compare
to native repeated product. The bound on n is 8.
```
.fact-from {.a _; .n (a .0); .acc (a .1);
  (n = 0) ? {acc} : {fact-from [((n - 1).#), Multiply [acc, Whole n]]}};
.Factorial {.n _; (is-count n) ? {(n .<= 8) ? {fact-from [n, Whole 1]} : {$!!.factorial-bound}} : {$!!.factorial-bound}};
.Choose {.a _; .n (a .0); .k (a .1);
  (is-count k) ? {(is-count n) ? {(k .<= n) ? {
    Divide [Factorial n, Multiply [Factorial k, Factorial ((n - k).#)]]
  } : {$!!.choose-domain}} : {$!!.choose-domain}} : {$!!.choose-domain}};
.expand-from {.a _; .x (a .0); .y (a .1); .n (a .2); .k (a .3);
  (k .> n) ? {[]} : {
    .c (Choose [n, k]);
    .term (Multiply [c, Multiply [Pow [x, ((n - k).#)], Pow [y, k]]]);
    [term] + (expand-from [x, y, n, k + 1])
  }};
.Expansion {.a _; .n (a .2); (is-count n) ? {(n .<= 8) ? {expand-from [a .0, a .1, n, 0]} : {$!!.factorial-bound}} : {$!!.factorial-bound}};
.sum-from {.a _; .xs (a .0); .i (a .1); .s (a .2);
  (i = xs.#) ? {s} : {sum-from [xs, i + 1, Add [s, xs (.0 + i)]]}};
.ProductRule {.a _; .x (Denum [0, a .0]); .y (Denum [0, a .1]); .pairs (x &|& y);
  .count (Denum [0, pairs & {1}]); count};
; .terms (Expansion [Whole 2, Whole 1, 3]);
; [Value (Factorial 5), Value (Choose [5, 2]), terms & Value, Equal [sum-from [terms, 0, Whole 0], Pow [Whole 3, 3]], (ProductRule [[1, 2], [3, 4, 5]]).##]
# [120, 10, [8, 12, 6, 1], <>, 6]
; .terms (Expansion [Whole 1, Whole 3, 2]);
; [terms & Value, Value (Choose [7, 0]), Value (Choose [7, 7]), Equal [sum-from [terms, 0, Whole 0], Pow [Whole 4, 2]]]
# [[1, 6, 9], 1, 1, <>]

.binomial-from {.a _; .p (a .0); .n (a .1); .k (a .2);
  (n = 0) ? {p} : {binomial-from [P.Multiply [p,k],((n - 1).#),k]}};
.BinomialPolynomial {.a _; binomial-from [[Whole 1],a .2,[a .0,a .1]]};
; .p (BinomialPolynomial [Whole 2,Whole 1,3]);
; [P.Read p,Value (P.Evaluate [p,Whole 1]),P.Equal [p,[Whole 8,Whole 12,Whole 6,Whole 1]]]
# [[8, 12, 6, 1], 27, <>]
```
## E25, E26 — modulus, asymptote and graph transformations

For positive x>=N, |1/x|<=1/N by order of positive ratios;
this is a scoped horizontal asymptote certificate, not sampling
alone. The graph transformation y=s*f(x-a)+b preserves the
constructed coordinate pair for arbitrary supplied numerical f.
```
.ReciprocalCurve {.x _; (A.Positive x) ? {R.Reciprocal x} : {$!!.curve-domain}};
.Asymptote {.a _; .x (a .0); .n (a .1);
  ((A.Positive n) ? {A.Nonnegative (Subtract [x, n])}) ? {
    .y (ReciprocalCurve x); .cap (R.Reciprocal n);
    [y, cap, A.Nonnegative (Subtract [cap, y])]
  } : {$!!.asymptote-domain}};
.GraphPoint {.a _; .f (a .0); .x (a .1); .shift (a .2); .scale (a .3); .lift (a .4);
  [x, Add [Multiply [scale, f (Subtract [x, shift])], lift]]};
; .b (Asymptote [Whole 20, Whole 10]);
; [Value (A.Abs (Negate (Whole 7))), Value (b .0), Value (b .1), b .2]
# [7, 1/20, 1/10, <>]
; .b (Asymptote [fraction [13, 2], Whole 5]);
; [Value (b .0), Value (b .1), b .2]
# [2/13, 1/5, <>]
; Asymptote [Whole 2, Whole 4]
# $!!.asymptote-domain
; [GraphPoint [Square, Whole 3, Whole 1, Whole 2, Whole 4], GraphPoint [Square, Whole 1, Whole 2, Negate (Whole 1), Whole 3]] & {_ & Value}
# [[3, 12], [1, 2]]

; .f (P.FromCounts [0,1,1]); .g (P.Compose [f,[Whole 0,Negate (Whole 2)]]);
; [P.Read g,Value (P.Evaluate [g,Whole 3]),P.Equal [g,[Whole 0,Negate (Whole 2),Whole 4]]]
# [[0, -2, 4], 30, <>]
```
## M14 — hyperbolic functions

At t=log(q), q>0, exp(t)=q and exp(-t)=1/q. The hyperbolic
functions constructed from that pair satisfy their quadratic
identity in exact Ratio arithmetic. Logarithm is not evaluated
as an external oracle.
```
.Hyperbolic {.q _; (A.Positive q) ? {
  .inv (R.Reciprocal q); .c (Divide [Add [q, inv], Whole 2]); .s (Divide [Subtract [q, inv], Whole 2]);
  [c, s, Divide [s, c], Subtract [Square c, Square s]]
} : {$!!.hyperbolic-domain}};
; (Hyperbolic (Whole 2)) & Value
# [5/4, 3/4, 3/5, 1]
; (Hyperbolic (fraction [1, 3])) & Value
# [5/3, -4/3, -4/5, 1]

```
## M14 — Direct argument enclosures

For a supplied rational t in [-1,1], construct exp(t) and exp(-t)
independently with certified series bounds. Addition and opposition
then enclose cosh and sinh; dividing by the positive cosh interval
encloses tanh. Use odd/even symmetry to extend the positive case.
```
.HyperbolicBounds {.a _; .t (a .0); .n (a .1); .x (A.Abs t);
  .p (A.ExpBounds [x,n]); .q (A.ExpBounds [Negate x,n]);
  .c (F.Interval [Divide [Add [p .0,q .0],Whole 2],Divide [Add [p .1,q .1],Whole 2]]);
  .sl (Divide [Subtract [p .0,q .1],Whole 2]); .su (Divide [Subtract [p .1,q .0],Whole 2]);
  .lo ((Less [sl,Whole 0]) ? {Whole 0} : {sl});
  .s (F.Interval [lo,su]);
  .u (F.Interval [Divide [lo,c .1],Divide [su,c .0]]);
  (Less [t,Whole 0]) ? {[c,F.Interval [Negate (s .1),Negate (s .0)],F.Interval [Negate (u .1),Negate (u .0)]]} : {[c,s,u]}
};
; .p (HyperbolicBounds [fraction [1,2],3]); .q (HyperbolicBounds [Negate (fraction [1,2]),3]);
; [Equal [(p .0) .0,(q .0) .0],Equal [(p .1) .0,Negate ((q .1) .1)],Equal [(p .2) .1,Negate ((q .2) .0)],Less [Whole 0,(p .1) .0]]
# [<>, <>, <>, <>]
; .p (HyperbolicBounds [Whole 0,3]);
; p & F.Bounds
# [[1, 1], [0, 0], [0, 0]]

```
## M17 — method of differences

Construct each successive difference of a numerical procedure
and add it. Compare with the independently constructed endpoint
difference. Bound the number of terms; no symbolic rewriting.
```
.telescope-from {.a _; .f (a .0); .i (a .1); .n (a .2); .acc (a .3);
  (n = 0) ? {acc} : {
    .j (Add [i, Whole 1]); .d (Subtract [f i, f j]);
    telescope-from [f, j, ((n - 1).#), Add [acc, d]]
  }};
.Telescope {.a _; .f (a .0); .start (a .1); .n (a .2);
  (is-count n) ? {(n .<= 8) ? {
    .sum (telescope-from [f, start, n, Whole 0]);
    .ends (Subtract [f start, f (Add [start, Whole n])]);
    [sum, ends, Equal [sum, ends]]
  } : {$!!.telescoping-bound}} : {$!!.telescoping-bound}};
; .a (Telescope [R.Reciprocal, Whole 1, 3]); .b (Telescope [Square, Whole 2, 4]);
; [Value (a .0), a .2, Value (b .0), b .2]
# [3/4, <>, -32, <>]

```
## M17 — Construct polynomial differences rather than assume the summand

A retained polynomial antidifference is checked by coefficient equality.
For degree at most two, solve the triangular coefficient equations for
an antidifference of degree at most three, with constant zero. This
constructs the difference for a supplied summand, not the other way round.
```
.ForwardDifference {.p _; P.Subtract [P.Compose [p,P.FromCounts [1,1]],p]};
.AntiDifference {.p _; (p.# .<= 3) ? {
  .a (Divide [P.Coefficient [p,2],Whole 3]);
  .b (Divide [Subtract [P.Coefficient [p,1],Multiply [Whole 3,a]],Whole 2]);
  .c (Subtract [Subtract [P.Coefficient [p,0],a],b]);
  [Whole 0,c,b,a]
} : {$!!.difference-degree}};
; .p (P.FromCounts [0,0,1]); .q (AntiDifference p);
; [P.Read q,P.Equal [ForwardDifference q,p],Value (Subtract [P.Evaluate [q,Whole 5],P.Evaluate [q,Whole 1]])]
# [[0, 1/6, -1/2, 1/3], <>, 30]
; .p (P.FromCounts [2,3]); .q (AntiDifference p);
; [P.Read q,P.Equal [ForwardDifference q,p],Value (Subtract [P.Evaluate [q,Whole 4],P.Evaluate [q,Whole 0]])]
# [[0, 1/2, 3/2, 0], <>, 26]
