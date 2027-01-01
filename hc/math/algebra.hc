#!/usr/bin/env hc
```
# Algebra, functions, and equations

Concepts from 017.09 — Recount: The Concept Bar.

Use ordered Denum loads for coefficients, roots, or samples. The computations
read those loads as exact HC numbers.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
R <- './hc/ratio.hc';
L <- './hc/linear.hc';
A <- './hc/analysis.hc';
P <- './hc/polynomial.hc';
Q <- './hc/quantity.hc';
V <- './hc/refinable.hc';
.Whole R.Whole;
.Ratio R.Ratio;
.Add R.Add;
.Subtract R.Subtract;
.Multiply R.Multiply;
.Divide R.Divide;
.Value R.Value;
.Equal R.Equal;
.Less R.Less;
.Negate R.Negate;
.point {Denum _};
.linear {.a _; .m (point [a .0]); .c (point [a .1]); .x (point [a .2]);
  ((m * x) + c).##};

```
## C49, E11, E16, E23 — Formula, terms, graph and rate

The affine function has separately constructed coefficient, variable
and constant terms. Generate ordered graph vertices and recover the
slope from two distinct points using native Ratio arithmetic.
```
.Affine {.a _; Add [Multiply [a .0,a .2],a .1]};
.Graph {.a _; .m (a .0); .b (a .1); .xs (a .2);
  xs & {.x _; [x,Affine [m,b,x]]}};
.Gradient {.a _; .u (a .0); .v (a .1);
  Divide [Subtract [v .1,u .1],Subtract [v .0,u .0]]};
; .p (Graph [Whole 3,Whole 2,[0,1,4] & Whole]);
; [p & L.Read,Value (Gradient [p .0,p .2]),Value ((p .0) .1)]
# [[[0, 2], [1, 5], [4, 14]], 3, 2]
; .p (Graph [Negate (Whole 2),Whole 5,[0,1,3] & Whole]);
; [p & L.Read,Value (Gradient [p .0,p .2]),Value ((p .0) .1)]
# [[[0, 5], [1, 3], [3, -1]], -2, 5]
; [Value (Divide [Whole 150,Whole 3]),Value (Divide [Whole 135,Whole 2])]
# [50, 135/2]
.PolynomialGraph {.a _; .p (a .0); .xs (a .1); xs & {.x _; [x,P.Evaluate [p,x]]}};
; (PolynomialGraph [P.FromCounts [1,0,1],[0,1,2,3] & Whole]) & L.Read
# [[0, 1], [1, 2], [2, 5], [3, 10]]
```
## E23 — Compound rate

Keep distance and duration as dimensional states. The rate constructed
from metres and seconds is converted to kilometres per hour by
composing unit scales. Recover distance by multiplying
the rate by the duration.
```
.Rate {.a _; .distance (a .0); .seconds (a .1);
  (Less [Whole 0,seconds]) ? {
    .d (Q.Quantity [distance,Q.Metre]); .t (Q.Quantity [seconds,Q.Second]);
    .speed (Q.Divide [d,t]); .kmh (Q.Convert [speed,Q.KilometresPerHour]);
    [Q.Magnitude speed,Q.Magnitude kmh,Q.Magnitude (Q.Convert [Q.Multiply [speed,t],Q.Metre])]
  } : {$!!.duration-domain}};
; (Rate [Whole 150,Whole 30]) & Value
# [5, 18, 150]
; (Rate [Whole 135,Whole 12]) & Value
# [45/4, 81/2, 135]
; Rate [Whole 10,Whole 0]
# $!!.duration-domain

```
## E12 — Identity and equation

An affine map is represented by its two exact coefficients, not by
sampled values. Scaling a map constructs its slope and intercept.
Equality of both coefficients is the criterion for equality of affine
functions on the rational domain. An equation against a constant
instead constructs a restricted solution by inversion.
```
.ScaleAffine {.a _; .k (a .0); .f (a .1);
  [Multiply [k,f .0],Multiply [k,f .1]]};
.SameAffine {.a _; .f (a .0); .g (a .1);
  (Equal [f .0,g .0]) ? {Equal [f .1,g .1]}};
.SolveAffine {.a _; .f (a .0); .y (a .1);
  (Equal [f .0,Whole 0]) ? {
    (Equal [f .1,y]) ? {[“all”]} : {[“none”]}
  } : {[“one”,Divide [Subtract [y,f .1],f .0]]}};
; .f (ScaleAffine [Whole 3,[Whole 1,Whole 2]]); .g (ScaleAffine [Whole 2,[Whole 1,Whole 3]]);
; [f & Value,SameAffine [f,[Whole 3,Whole 6]],SameAffine [f,g],Value ((SolveAffine [f,Whole 15]) .1)]
# [[3, 6], <>, (), 3]
; .f (ScaleAffine [Negate (Whole 2),[Whole 3,Whole 4]]);
; [f & Value,SameAffine [f,[Negate (Whole 6),Negate (Whole 8)]],Value ((SolveAffine [f,Whole 1]) .1)]
# [[-6, -8], <>, -3/2]
; [SolveAffine [[Whole 0,Whole 2],Whole 2],SolveAffine [[Whole 0,Whole 2],Whole 3]]
# [[“all”], [“none”]]
```
## E13 — Solving linear, quadratic and simultaneous equations

Construct the inverse of a nonconstant affine relation. Solve a
monic quadratic with an integer root in an explicitly finite search
range by deriving the other root from the coefficient sum.
A nonsingular 2 by 2 system uses the constructed matrix inverse.
This is scoped numerical coefficient algebra, not a general symbolic
equation solver.
```
.QuadraticAt {.a _; .b (a .0); .c (a .1); .x (a .2);
  Add [Multiply [Add [x,b],x],c]};
.find-root {.a _; .b (a .0); .c (a .1); .i (a .2);
  (i .> 32) ? {[]} : {
    .x (Ratio [i,16,1,0]);
    (Equal [QuadraticAt [b,c,x],Whole 0]) ? {
      [x,Negate (Add [b,x])]
    } : {find-root [b,c,i + 1]}
  }};
.Roots {.a _; .b (a .0); .c (a .1);
  ((Less [A.Abs b,Whole 17]) ? {Less [A.Abs c,Whole 17]}) ? {
    .disc (Subtract [A.Square b,Multiply [Whole 4,c]]);
    (Less [disc,Whole 0]) ? {[“no-real-roots”,[]]} : {
      .rs (find-root [b,c,0]); (rs.# = 0) ? {[“no-integer-root-in-range”,[]]} : {[“exact”,rs]}
    }
  } : {$!!.quadratic-domain}};
.SolveSystem {.a _; .m (a .0); .y (a .1); L.Apply [L.Inverse m,y]};
; .f [Whole 3,Whole 2]; .r (SolveAffine [f,Whole 14]);
; [r .0,Value (r .1),Equal [Affine [f .0,f .1,r .1],Whole 14],((Roots [Negate (Whole 5),Whole 6]) .1) & Value]
# [“one”, 4, <>, [2, 3]]
; .f [Negate (Whole 2),Whole 5]; .r (SolveAffine [f,Whole 8]);
; [Value (r .1),((Roots [Whole 1,Negate (Whole 6)]) .1) & Value,Roots [Whole 0,Whole 2],Roots [Whole 0,Negate (Whole 2)]]
# [-3/2, [-3, 2], [“no-real-roots”, []], [“no-integer-root-in-range”, []]]
; .m (L.Matrix [[2,1],[1,3]]); .y (L.Vector [11,13]); .x (SolveSystem [m,y]);
; [L.Read x,L.Read (L.Apply [m,x])]
# [[4, 3], [11, 13]]
; .m (L.Matrix [[1,2],[3,1]]); .y (L.Vector [7,11]); .x (SolveSystem [m,y]);
; [L.Read x,L.Read (L.Apply [m,x])]
# [[3, 2], [7, 11]]
```
## E14 — Inequality and solution set

For a*x+b<c, construct an open rational half-line. Its orientation
depends on the sign of a; constant cases give the entire domain or
the empty set. Membership is evaluated on the constructed set. NonStrictMember
includes a finite boundary, while preserving the all/none tags.
It closes an existing strict solution set; it is not a separate solver
for a nonstrict constant inequality when b=c. The numeric guard in
NonStrictMember keeps the empty-set nil result in the final branch. `??` answers
the nil of the test after it, where `?` would answer `[]`.
```
.HalfLine {.a _; .m (a .0); .b (a .1); .c (a .2);
  (Equal [m,Whole 0]) ? {
    (Less [b,c]) ? {[“all”]} : {[“none”]}
  } : {
    .cut (Divide [Subtract [c,b],m]);
    (Less [m,Whole 0]) ? {[“above”,cut]} : {[“below”,cut]}
  }};
.Member {.a _; .s (a .0); .x (a .1); .kind (s .0);
  (kind = “all”) ? {<>} : {
    (kind = “below”) ?? {Less [x,s .1]} : {
      (kind = “above”) ?? {Less [s .1,x]} : {()}
    }
  }};
; .s (HalfLine [Whole 2,Whole 1,Whole 8]);
; [s .0,Value (s .1),Member [s,Whole 3],Member [s,Ratio [7,0,2,0]],Member [s,Whole 4]]
# [“below”, 7/2, <>, (), ()]
; .s (HalfLine [Negate (Whole 3),Whole 2,Whole 8]);
; [s .0,Value (s .1),Member [s,Negate (Whole 3)],Member [s,Negate (Whole 2)],Member [s,Whole 0]]
# [“above”, -2, (), (), <>]
; [Member [HalfLine [Whole 0,Whole 1,Whole 2],Whole 100],Member [HalfLine [Whole 0,Whole 2,Whole 1],Whole 0]]
# [<>, ()]
.NonStrictMember {.a _; .s (a .0); .x (a .1);
  ((((s .0) = “none”) ? {0} : {1}) = 1) ?? {(Member a) ? {<>} : {Equal [s .1,x]}} : {()}};
; .s (HalfLine [Whole 2,Whole 1,Whole 8]);
; [NonStrictMember [s,Whole 3],NonStrictMember [s,Ratio [7,0,2,0]],NonStrictMember [s,Whole 4]]
# [<>, <>, ()]
; [NonStrictMember [HalfLine [Whole 0,Whole 2,Whole 1],Whole 5],NonStrictMember [HalfLine [Whole 0,Whole 1,Whole 2],Whole 5]]
# [(), <>]
; .s (HalfLine [Negate (Whole 1),Whole 0,Whole 2]);
; [NonStrictMember [s,Negate (Whole 2)],NonStrictMember [s,Negate (Whole 3)],NonStrictMember [s,Whole 0]]
# [<>, (), <>]
```
## E15 — Composition and inverse of affine functions

Construct the composition and inverse as coefficient pairs, not a
hand-reversed numerical expression. A zero slope has no inverse.
```
.ComposeAffine {.a _; .f (a .0); .g (a .1);
  [Multiply [g .0,f .0],Add [Multiply [g .0,f .1],g .1]]};
.InverseAffine {.f _; (Equal [f .0,Whole 0]) ? {$!!.noninvertible-function} : {
  [R.Reciprocal (f .0),Divide [Negate (f .1),f .0]]
}};
.ApplyAffine {.a _; .f (a .0); Affine [f .0,f .1,a .1]};
; .f (ComposeAffine [[Whole 2,Whole 1],[Whole 3,Whole 4]]); .i (InverseAffine f);
; [f & Value,i & Value,Value (ApplyAffine [f,Whole 5]),Value (ApplyAffine [i,ApplyAffine [f,Whole 5]])]
# [[6, 7], [1/6, -7/6], 37, 5]
; .f [Negate (Whole 2),Whole 5]; .i (InverseAffine f);
; [Value (ApplyAffine [i,ApplyAffine [f,Ratio [3,0,2,0]]]),(ComposeAffine [f,i]) & Value]
# [3/2, [1, 0]]
; InverseAffine [Whole 0,Whole 1]
# $!!.noninvertible-function
```
## E17, M8 — Retained polynomial factors, remainders and roots

Construct coefficient positions by multiplying linear factors, retain
the polynomial, then match coefficients by synthetic division. The
remainder theorem follows by substituting the divisor's root in the
reconstructed identity p=(x-r)q+s, rather than assuming the remainder
equals a separately evaluated value.
```
; .p (P.FromRoots ([2,3,4] & Whole)); .d (P.DivideLinear [p,Whole 5]);
; [P.Read p,P.Read (d .0),Value (d .1),P.Equal [p,P.Add [P.Multiply [P.FromRoots [Whole 5],d .0],[d .1]]],Equal [P.Evaluate [p,Whole 5],d .1]]
# [[-24, 26, -9, 1], [6, -4, 1], 6, <>, <>]
; .p (P.FromRoots ([1,2,3,4] & Whole)); .d (P.DivideLinear [p,Whole 2]);
; [P.Read p,P.Read (d .0),Value (d .1),P.Equal [p,P.Multiply [P.FromRoots [Whole 2],d .0]]]
# [[24, -50, 35, -10, 1], [-12, 19, -8, 1], 0, <>]

```
## E11, E12, E15, E21 — Polynomials as objects of terms

The ordered position of a Ratio coefficient identifies a term's
degree in the formal variable. Construct binomial expansions by
multiplication, compose retained polynomials and compare every
coefficient to establish polynomial identities, not sampled equality.
```
; .p (P.FromCounts [1,1]); .cube (P.Multiply [P.Multiply [p,p],p]); .q (P.FromCounts [1,3,3,1]);
; [P.Read cube,P.Equal [cube,q],P.Equal [cube,P.FromCounts [1,3,2,1]],Value (P.Evaluate [cube,Whole 2])]
# [[1, 3, 3, 1], <>, (), 27]
; .p (P.FromCounts [0,0,1]); .q (P.FromCounts [1,2]); .f (P.Compose [p,q]);
; [P.Read f,Value (P.Evaluate [f,Whole 3]),Equal [P.Evaluate [f,Whole 3],P.Evaluate [p,P.Evaluate [q,Whole 3]]]]
# [[1, 4, 4], 49, <>]

```
## E18 — Quadratic discriminant and completing the square

For a*x²+b*x+c with nonzero a, construct the vertex coordinates,
discriminant and normalized square target. Return root brackets
rather than a host square root. A negative discriminant returns
no rationally enclosed real roots. The exact coefficient state
remains available even for an irrational root.
```
F <- './hc/refinement.hc';
.QuadraticForm {.a _; .m (a .0); .b (a .1); .c (a .2);
  (Equal [m,Whole 0]) ? {$!!.zero-leading-coefficient} : {
    .h (Divide [Negate b,Multiply [Whole 2,m]]);
    .k (Subtract [c,Multiply [m,A.Square h]]);
    .disc (Subtract [A.Square b,Multiply [Whole 4,Multiply [m,c]]]);
    [m,h,k,disc,Divide [Negate k,m]]
  }};
.VertexAt {.a _; .f (a .0); .x (a .1);
  Add [Multiply [f .0,A.Square (Subtract [x,f .1])],f .2]};
.RootBrackets {.a _; .f (a .0); .tol (a .1); .t (f .4); .h (f .1);
  (Less [t,Whole 0]) ? {[“no-real-roots”,[]]} : {
    .r (F.Refine [F.Interval [Whole 0,Add [t,Whole 1]],tol,12,F.SqrtStep,t]); .i (r .1);
    [r .0,[F.Interval [Subtract [h,i .1],Subtract [h,i .0]],F.Interval [Add [h,i .0],Add [h,i .1]]]]
  }};
; .f (QuadraticForm [Whole 1,Negate (Whole 6),Whole 5]);
; .result (RootBrackets [f,Ratio [1,0,8,0]]); .rs (result .1);
; [f & Value,Value (VertexAt [f,Whole 4]),F.Nested [rs .0,F.Interval [Whole 1,Whole 1]],F.Nested [rs .1,F.Interval [Whole 5,Whole 5]],F.Within [rs .0,Ratio [1,0,8,0]],result .0]
# [[1, 3, -4, 16, 4], -3, <>, <>, <>, “converged”]
; .f (QuadraticForm [Whole 2,Whole 4,Whole 2]);
; [f & Value,Value (VertexAt [f,Whole 0])]
# [[2, -1, 0, 0, 0], 2]
; .f (QuadraticForm [Whole 1,Whole 0,Whole 2]);
; [Value (f .3),RootBrackets [f,Ratio [1,0,8,0]]]
# [-8, [“no-real-roots”, []]]
; .f (QuadraticForm [Whole 1,Whole 0,Negate (Whole 2)]);
; .r (RootBrackets [f,Ratio [1,0,100000,0]]);
; r .0
# “exhausted”
; QuadraticForm [Whole 0,Whole 1,Whole 2]
# $!!.zero-leading-coefficient
; .f (QuadraticForm [Whole 2,Whole 3,Whole 1]); .h (f .1); .p (P.Add [P.Multiply [[f .0],P.Multiply [[Negate h,Whole 1],[Negate h,Whole 1]]],[f .2]]);
; [P.Read p,P.Equal [p,[Whole 1,Whole 3,Whole 2]]]
# [[1, 3, 2], <>]
```
## E24 — Rational expressions and partial fractions

For (p*x+q)/((x+a)(x+b)) with distinct a,b, construct coefficients
A,B of A/(x+a)+B/(x+b) by solving the numerator coefficient equations
A+B=p and b*A+a*B=q. Compare the reconstructed coefficients, then
evaluate both procedures at nonsingular inputs. This is a finite
coefficient construction for two distinct linear factors.
```
.PartialFractions {.a _; .p (a .0); .q (a .1); .u (a .2); .v (a .3);
  (Equal [u,v]) ? {$!!.repeated-factor} : {
    .m [[Whole 1,Whole 1],[v,u]];
    L.Apply [L.Inverse m,[p,q]]
  }};
.RationalAt {.a _; .f (a .0); .x (a .1);
  Divide [Affine [f .0,f .1,x],Multiply [Add [x,f .2],Add [x,f .3]]]};
.DecomposedAt {.a _; .f (a .0); .c (a .1); .x (a .2);
  Add [Divide [c .0,Add [x,f .2]],Divide [c .1,Add [x,f .3]]]};
; .f [Whole 0,Whole 1,Whole 0,Whole 1]; .c (PartialFractions f);
; [c & Value,Equal [RationalAt [f,Whole 3],DecomposedAt [f,c,Whole 3]],Equal [RationalAt [f,Whole 2],DecomposedAt [f,c,Whole 2]]]
# [[1, -1], <>, <>]
; .f [Whole 3,Whole 7,Whole 1,Whole 4]; .c (PartialFractions f);
; [c & Value,Equal [Add [c .0,c .1],f .0],Equal [Add [Multiply [f .3,c .0],Multiply [f .2,c .1]],f .1],Equal [RationalAt [f,Whole 2],DecomposedAt [f,c,Whole 2]]]
# [[4/3, 5/3], <>, <>, <>]
; PartialFractions [Whole 1,Whole 2,Whole 3,Whole 3]
# $!!.repeated-factor
; .f [Whole 3,Whole 7,Whole 1,Whole 4]; .c (PartialFractions f);
; .u [f .2,Whole 1]; .v [f .3,Whole 1]; .den (P.Multiply [u,v]); .num (P.Add [P.Multiply [[c .0],v],P.Multiply [[c .1],u]]);
; [P.Read den,P.Read num,P.Equal [num,[f .1,f .0]]]
# [[4, 5, 1], [7, 3], <>]
```
## E27 — Parametric and Cartesian equations

Generate a rational parabola with parameter t, x=t+a and y=t²+b.
Eliminate the parameter by recovering t=x−a and evaluate the
Cartesian equation, comparing it with the constructed y coordinate.
```
.Parametric {.a _; .t (a .0); [Add [t,a .1],Add [A.Square t,a .2]]};
.Eliminate {.a _; .x (a .0); .y (a .1);
  (Equal [x .1,Whole 0]) ? {$!!.constant-parameter} : {
    .inverse [Divide [Negate (x .0),x .1],R.Reciprocal (x .1)]; P.Compose [y,inverse]
  }};
.Cartesian {.a _; .p (Eliminate [[a .1,Whole 1],[a .2,Whole 0,Whole 1]]); P.Evaluate [p,a .0]};
; .p (Parametric [Whole 3,Whole 2,Whole 1]);
; [L.Read p,Equal [p .1,Cartesian [p .0,Whole 2,Whole 1]]]
# [[5, 10], <>]
; .p (Parametric [Negate (Whole 2),Whole 1,Negate (Whole 3)]);
; [L.Read p,Equal [p .1,Cartesian [p .0,Whole 1,Negate (Whole 3)]]]
# [[-1, 1], <>]
; .p (Eliminate [[Whole 2,Whole 3],[Whole 1,Whole 2,Whole 1]]);
; [P.Read p,Value (P.Evaluate [p,Whole 8]),P.Equal [P.Compose [p,[Whole 2,Whole 3]],[Whole 1,Whole 2,Whole 1]]]
# [[1/9, 2/9, 1/9], 9, <>]
```
## E28 — Deduction, exhaustion, contradiction, counterexample

Every Count n can be divided into pairs with residue 0 or 1:
n=2q+r. Construct q by native spread, reconstruct n by product
and addition, and verify the residue. Tallies are rank-one Denums:
ranked `+` and `*` reconstruct, and adding the opposite exposes the
residue. The four residue pairs
exhaust the possible parities of two Counts. Construct their sum
and its parity, rather than entering the truth table. This is a
finite certificate of the parity deduction: the quotient parts
are even by construction and only the two residual parts can
change parity. The same table exhibits a counterexample to
"every sum is even". A successor has residue 1-r, so the
hypothesis that both successive Counts are even is incompatible
with every admissible residue. These are domain-specific proof
constructions, not a general proof-search engine.

For the odd-sum induction step, partition the next square into
four rectangles with edge lengths n and 1. Native Cart enumerates
the four products; their sum reconstructs (n+1)^2. The three new
parts are the next odd load. This constructs the induction step
from an arbitrary Count n, conditional on distributivity of
native tally multiplication; it does not infer induction from
a finite list of observed examples.
```
.is-count {_ ~ (0.<>)};
.tally {Denum [.*% 1; _, 0]};
.add {.a _; (a .0) + (a .1)};
.times {.a _; (a .0) * (a .1)};
.amount {(_.####) .0};
.PairDecompose {.n _; (is-count n) ? {
  .t (tally n); .parts ((Denum [n]) / 2); .q (tally (parts .1));
  .used (times [q, tally 2]); .diff (t + (Denums.opposite used));
  .r (tally ((amount diff).#));
  [q,r,(amount (add [used, r])) = n,(amount r) .< 2]
} : {$!!.proof-domain}};
.ResidueRow {.p _; .x (tally (p .0)); .y (tally (p .1));
  .s (PairDecompose (amount (add [x, y])));
  [p,amount (s .1),((amount (s .1)) = 0),((amount x) = (amount y))]};
.ResidueTable { (point [0,1]) &|& (point [0,1]) };
.SuccessorRow {.r _; .s (PairDecompose (amount (add [tally r, tally 1])));
  [r,amount (s .1),((r = 0) ?? {((amount (s .1)) = 0)} : {()})]};
.DeduceParity {.a _; .x (PairDecompose (a .0)); .y (PairDecompose (a .1));
  .sum (PairDecompose (amount (add [tally (a .0), tally (a .1)])));
  [((amount (x .1)) = (amount (y .1))),((amount (sum .1)) = 0),x .2,y .2,sum .2,x .3,y .3,sum .3]};
.OddStep {.n _; (is-count n) ? {
  .side (point [n,1]); .cells (side &|& side);
  .areas (cells & {.p _; times [tally (p .0), tally (p .1)]});
  .old (areas .0); .border (add [add [areas .1, areas .2], areas .3]);
  .new (add [old, border]); .edge (add [tally n, tally 1]);
  .odd (add [add [tally n, tally n], tally 1]);
  [amount old,amount border,amount new,((amount border) = (amount odd)),((amount new) = (amount (times [edge, edge])))]
} : {$!!.proof-domain}};
; (ResidueTable ()) & ResidueRow
# [[[0, 0], 0, <>, <>], [[0, 1], 1, (), ()], [[1, 0], 1, (), ()], [[1, 1], 0, <>, <>]]
; [0,1] & SuccessorRow
# [[0, 1, ()], [1, 0, ()]]
; [DeduceParity [17,25],DeduceParity [18,25],DeduceParity [0,8]]
# [[<>, <>, <>, <>, <>, <>, <>, <>], [(), (), <>, <>, <>, <>, <>, <>], [<>, <>, <>, <>, <>, <>, <>, <>]]
; [OddStep 0,OddStep 4,OddStep 12]
# [[0, 1, 1, <>, <>], [16, 9, 25, <>, <>], [144, 25, 169, <>, <>]]
; PairDecompose (Ratio [1,0,2,0])
# $!!.proof-domain

```
## E13, E18 — Retained quadratic root expressions

Complete the square and retain the root as an expression over an
integer numerator and denominator. The rational square-root identity
sqrt(p/q)=sqrt(p)/sqrt(q) holds for p>=0 and q>0. Negative discriminant
is distinguished from an irrational but constructible solution.
```
.QuadraticExpressions {.a _; .f (QuadraticForm a); .t (f .4); .h (V.Exact (f .1));
  (Less [t,Whole 0]) ? {[“no-real-roots”,[]]} : {
    .p (((t .0) - (t .1)).#); .q (((t .2) - (t .3)).#);
    .root (V.Divide [V.Root p,V.Root q]);
    [“real”,[V.Subtract [h,root],V.Add [h,root]]]
  }};
; .rs (QuadraticExpressions [Whole 1,Whole 0,Negate (Whole 2)]); .roots (rs .1);
; .a (V.ReadTo [roots .0,Ratio [1,0,4,0]]); .b (V.ReadTo [roots .1,Ratio [1,0,4,0]]);
; [rs .0,a .0,b .0,Less [(a .1) .1,Negate (Whole 1)],F.SqrtEncloses [Whole 2,b .1],F.Within [b .1,Ratio [1,0,4,0]]]
# [“real”, “converged”, “converged”, <>, <>, <>]
; QuadraticExpressions [Whole 1,Whole 0,Whole 2]
# [“no-real-roots”, []]
