#!/usr/bin/env hc
```
# Differential calculus, integration, and numerical methods

Concepts from 017.09 — Recount: The Concept Bar.

Denum loads hold integer coordinates or partition sizes. The examples use exact
HC quotients for rational steps and areas.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
.loads {Denum [0, _]};
.square {_ ** 2};
A <- './hc/analysis.hc';
R <- './hc/ratio.hc';
F <- './hc/refinement.hc';
.Whole R.Whole;
.Ratio R.Ratio;
.Value R.Value;
.Add R.Add;
.Subtract R.Subtract;
.Multiply R.Multiply;
.Divide R.Divide;
.Negate R.Negate;
.Less R.Less;
.Equal R.Equal;

```
## E47, E48 — Continuity and derivative

For the square procedure, use the Lipschitz bound on the stated
neighbourhood and the second-derivative bound of 2. Refine the secant
enclosure to the requested tolerance, or report exhaustion.
```
; .r (A.DerivativeRefine [A.Square,Whole 3,Whole 1,Whole 2,Ratio [1,0,4,0],4]);
; [r .0,F.Bounds (r .1),F.Within [r .1,Ratio [1,0,4,0]]]
# [“converged”, [6, 25/4], <>]
; F.Bounds (A.DerivativeBounds [A.Square,Negate (Whole 2),Ratio [1,0,2,0],Whole 2])
# [-4, -3]
; .c (A.ContinuityCheck [A.Square,Whole 2,Ratio [1,0,4,0],Whole 5]);
; [Value (c .0),Value (c .1),c .2]
# [17/16, 5/4, <>]
; .c (A.ContinuityCheck [A.Square,Whole 1,Ratio [1,0,8,0],Whole 3]);
; [Value (c .0),Value (c .1),c .2]
# [17/64, 3/8, <>]
```
## E49 — Product, quotient, chain, implicit and parametric differentiation

A first-order jet is a pair of Ratio states [value, tangent]. Its
tangent is the coefficient of a formal first-order perturbation.
Lift constants with tangent zero and an independent variable with
tangent one. Multiplication constructs the degree-zero and
degree-one terms of the product, discarding the degree-two term.
For division, solve the constant and first-order coefficients of
the product of quotient and denominator. Thus the quotient
rule follows by reconstruction. Composition is ordinary HC
procedure composition on these jets: no derivative of a compound
function is supplied as input.

This is a forward differentiation algebra for functions constructed
from these operations, not a symbolic AST rewriter or a differentiator
for arbitrary opaque HC procedures. The ordinary first-order
differentiability and implicit-function hypotheses are admitted.
For implicit differentiation construct the two partial derivatives
of the defining relation by independent tangent seeds. At a point
of the zero set with nonzero second partial, solve the tangent
constraint. For parametric curves take the ratio of the two
tangents, refusing a zero horizontal derivative.
```
.Jet {.a _; [a .0,a .1]};
.Constant {.x _; Jet [x,Whole 0]};
.Variable {.x _; Jet [x,Whole 1]};
.JetAdd {.a _; .x (a .0); .y (a .1);
  [Add [x .0,y .0],Add [x .1,y .1]]};
.JetSubtract {.a _; .x (a .0); .y (a .1);
  [Subtract [x .0,y .0],Subtract [x .1,y .1]]};
.JetMultiply {.a _; .x (a .0); .y (a .1);
  [Multiply [x .0,y .0],Add [Multiply [x .0,y .1],Multiply [x .1,y .0]]]};
.JetDivide {.a _; .x (a .0); .y (a .1);
  (Equal [y .0,Whole 0]) ? {$!!.jet-zero-denominator} : {
    .q (Divide [x .0,y .0]);
    [q,Divide [Subtract [x .1,Multiply [q,y .1]],y .0]]
  }};
.JetSquare {.x _; JetMultiply [x,x]};
.JetCube {.x _; JetMultiply [JetSquare x,x]};
.JetShift {.x _; JetAdd [x,Constant (Whole 1)]};
.JetProduct {.x _; JetMultiply [JetSquare x,JetShift x]};
.JetQuotient {.x _; JetDivide [JetSquare x,JetShift x]};
.JetChain {.x _; JetSquare (JetShift x)};
.SlopeOf {.a _; .f (a .0); .x (a .1); (f (Variable x)) .1};
.JetRead {_ & Value};
.circle-relation {.a _; JetSubtract [JetAdd [JetSquare (a .0),JetSquare (a .1)],Constant (a .2)]};
.ImplicitSlope {.a _; .f (a .0); .x (a .1); .y (a .2); .context (a .3);
  .u (f [Variable x,Constant y,context]); .v (f [Constant x,Variable y,context]);
  (Equal [u .0,Whole 0]) ? {
    (Equal [v .1,Whole 0]) ? {$!!.vertical-tangent} : {
      .s (Divide [Negate (u .1),v .1]);
      [u .1,v .1,s,Equal [Add [u .1,Multiply [v .1,s]],Whole 0]]
    }
  } : {$!!.not-on-curve}};
.ParametricSlope {.a _; .f (a .0); .g (a .1); .t (a .2);
  .u (f (Variable t)); .v (g (Variable t));
  (Equal [u .1,Whole 0]) ? {$!!.vertical-tangent} : {
    [u .0,v .0,u .1,v .1,Divide [v .1,u .1]]
  }};
; .x (Variable (Whole 2));
; [JetRead (JetProduct x),JetRead (JetQuotient x),JetRead (JetChain x)]
# [[12, 16], [4/3, 8/9], [9, 6]]
; .x (Variable (Negate (Whole 2)));
; [JetRead (JetProduct x),JetRead (JetQuotient x),JetRead (JetChain x)]
# [[-4, 8], [-4, 0], [1, -2]]
; .x (Variable (Ratio [1,0,2,0])); .q (JetQuotient x);
; [JetRead q,JetRead (JetMultiply [q,JetShift x]),JetRead (JetSquare x)]
# [[1/6, 5/9], [1/4, 1], [1/4, 1]]
; .f {.x _; JetAdd [JetSquare x,Constant (Whole 3)]};
; [Value (SlopeOf [f,Whole 4]),Value (SlopeOf [f,Negate (Whole 3)])]
# [8, -6]
; .r (ImplicitSlope [circle-relation,Whole 3,Whole 4,Whole 25]);
; [Value (r .0),Value (r .1),Value (r .2),r .3]
# [6, 8, -3/4, <>]
; .r (ImplicitSlope [circle-relation,Negate (Whole 4),Whole 3,Whole 25]);
; [Value (r .2),r .3]
# [4/3, <>]
; [(ParametricSlope [JetSquare,JetCube,Whole 2]) & Value,(ParametricSlope [JetSquare,JetCube,Negate (Whole 1)]) & Value]
# [[4, 8, 4, 12, 3], [1, -1, -2, 3, -3/2]]
; JetQuotient (Variable (Negate (Whole 1)))
# $!!.jet-zero-denominator
; ImplicitSlope [circle-relation,Whole 1,Whole 1,Whole 25]
# $!!.not-on-curve
; ImplicitSlope [circle-relation,Whole 5,Whole 0,Whole 25]
# $!!.vertical-tangent
; ParametricSlope [JetSquare,JetCube,Whole 0]
# $!!.vertical-tangent

```
## E50 — Stationary point and convexity

For (x−2)², read first derivatives on each side of the minimum and at it. The
second derivative is the constant positive slope of the first derivative.
```
; .samples (loads [1, 2, 3]);
; [samples & {2 * (_ - 2)}, 2]
# [[-2, 0, 2], 2]

```
## E51, E52 — Quadrature and Fundamental Theorem of Calculus

Darboux sums enclose the integral on a monotone interval. A supplied
candidate antiderivative is checked against both the area bounds and
a finite derivative enclosure. This is a scoped consistency witness,
not a universal proof of FTC or all integration techniques.
```
.cube-third {.x _; Divide [A.Cube x,Whole 3]};
; .a (A.IntegralBounds [A.Square,Whole 0,Whole 2,4,1]); .b (A.IntegralBounds [A.Square,Whole 0,Whole 2,8,1]);
; [F.Bounds a,F.Bounds b,F.Nested [a,b],Value (A.Trapezium [A.Square,Whole 0,Whole 2,4,1])]
# [[7/4, 15/4], [35/16, 51/16], <>, 11/4]
; .a (A.FTCWitness [A.Square,cube-third,Whole 0,Whole 2,4,1]);
; .b (A.FTCWitness [A.Square,cube-third,Whole 1,Whole 3,4,1]);
; [Value (a .0),a .2,Value (b .0),b .2]
# [8/3, <>, 26/3, <>]
; .d (A.DerivativeBounds [cube-third,Whole 2,Ratio [1,0,8,0],Whole 5]);
; [Less [(d .0),Whole 4],Less [Whole 4,(d .1)]]
# [<>, <>]
```
## E53 — Numerical differential equation

Apply the supplied slope function at each finite step, rather than
supply a closed-form solution as input.
```
; .grow {_ .1};
; (A.Euler [grow,Whole 0,Whole 1,Ratio [1,0,2,0],2]) & Value
# [1, 9/4]
; .rhs {.a _; Multiply [Whole 2,a .0]};
; (A.Euler [rhs,Whole 0,Whole 3,Ratio [1,0,2,0],4]) & Value
# [2, 6]
; F.Bounds (A.GrowthBounds [Whole 2,Negate (Whole 1),Whole 1,3])
# [8/11, 3/4]
```
## E54 — Numerical sign change, iteration, Newton and trapezium

Bracket a sign-changing root of the continuous increasing function
x²−target on the nonnegative axis, then refine with native products.
A separate Newton iteration supplies a nested root enclosure.
```
.SignRoot {.a _; .t (a .0); .lo (a .1); .hi (a .2);
  ((Less [A.Square lo,t]) ? {Less [t,A.Square hi]}) ? {
    F.Refine [F.Interval [lo,hi],a .3,12,F.SqrtStep,t]
  } : {$!!.no-sign-change}};
; .r (SignRoot [Whole 2,Whole 1,Whole 2,Ratio [1,0,8,0]]);
; [r .0,F.SqrtEncloses [Whole 2,r .1],F.Within [r .1,Ratio [1,0,8,0]]]
# [“converged”, <>, <>]
; .r (SignRoot [Whole 5,Whole 2,Whole 3,Ratio [1,0,8,0]]);
; [r .0,F.SqrtEncloses [Whole 5,r .1],F.Within [r .1,Ratio [1,0,8,0]]]
# [“converged”, <>, <>]
; SignRoot [Whole 5,Whole 0,Whole 2,Whole 1]
# $!!.no-sign-change
; .t (Whole 2); .x (Ratio [3,0,2,0]); .next (A.NewtonRoot [t,x]);
; [Value next,F.Nested [A.RootBounds [t,x],A.RootBounds [t,next]],Value (A.Trapezium [A.Square,Whole 0,Whole 2,4,1])]
# [17/12, <>, 11/4]
```
## M10 — Effective improper integrals and reduction formulae

For p>=2, integrate x^(-p) on [1,B] using the power
antiderivative. Its remaining tail is 1/((p-1)*B^(p-1)).
Doubling B shrinks the tail by at least half. The constructed
cutoff and tail enclosure are passed to the rate-derived
observer, which chooses the necessary number of stages from
the requested precision. This is a constructive improper
integral for the stated family, not a general convergence test.

For I_n = integral of x^n exp(x) on [0,1], integration by parts
gives I_n=e-n*I_(n-1). The recurrence constructs the signed
coefficients of e and 1 for any admitted index. Independently,
termwise integration of the exponential series gives
sum over k of 1/(k!*(n+k+1)); its tail after degree m is at most
2/((m+1)!*(n+m+2)). Intersect the two enclosures. The integration
identities and series-tail justification are analytic premises,
not results inferred from sample agreement.
```
.is-count {_ ~ (0.<>)};
.improper-view {.a _; .p (a .0); .b (a .1); .m ((p - 1).##);
  .cap (R.Reciprocal (Whole m));
  .tail (Divide [cap,A.Pow [b,m]]);
  F.Interval [Subtract [cap,tail],cap]};
.improper-advance {.a _; Add [a .1,a .1]};
.ImproperTo {.a _; .p (a .0); .tol (a .1);
  (is-count p) ? {
    ((p .>= 2) ? {(p .<= 8)}) ? {
      F.Observe [p,Whole 1,improper-view,improper-advance,R.Reciprocal (Whole ((p - 1).##)),tol]
    } : {$!!.improper-domain}
  } : {$!!.improper-domain}};
.ReductionStep {.a _; .n (Whole (a .0)); .prev (a .1);
  [Subtract [Whole 1,Multiply [n,prev .0]],Negate (Multiply [n,prev .1])]};
.reduce-from {.a _; .n (a .0); .k (a .1); .v (a .2);
  (k .> n) ? {v} : {reduce-from [n,k + 1,ReductionStep [k,v]]}};
.Reduction {.n _; (is-count n) ? {
  (n .<= 8) ? {reduce-from [n,1,[Whole 1,Negate (Whole 1)]]} : {$!!.reduction-domain}
} : {$!!.reduction-domain}};
.reduction-view {.a _; .v (a .0); .e (a .1); .c (v .0); .b (v .1);
  .p (Add [Multiply [c,e .0],b]); .q (Add [Multiply [c,e .1],b]);
  (Less [p,q]) ? {F.Interval [p,q]} : {F.Interval [q,p]}};
.integral-series {.a _; .n (a .0); .m (a .1); .k (a .2); .term (a .3); .sum (a .4);
  .s (Add [sum,Divide [term,Whole (n + k + 1)]]);
  .next (Divide [term,Whole (k + 1)]);
  (k = m) ? {
    F.Interval [s,Add [s,Divide [Multiply [Whole 2,next],Whole (n + k + 2)]]]
  } : {integral-series [n,m,k + 1,next,s]}};
.IntegralReduce {.a _; .n (a .0); .m (a .1);
  (is-count n) ? {(n .<= 8) ? {(is-count m) ? {(m .<= 6) ? {
    .c (Reduction n); .i (reduction-view [c,A.ExpBounds [Whole 1,m]]);
    .j (integral-series [n,m,0,Whole 1,Whole 0]);
    [c,F.Intersection [i,j],i,j]
  } : {$!!.reduction-domain}} : {$!!.reduction-domain}} : {$!!.reduction-domain}} : {$!!.reduction-domain}};
; .r (ImproperTo [2,Ratio [1,0,8,0]]); .s (ImproperTo [2,Ratio [1,0,32,0]]);
; [r .0,r .2,F.Bounds (r .1),s .2,F.Bounds (s .1),F.Nested [r .1,s .1]]
# [“converged”, 3, [7/8, 1], 5, [31/32, 1], <>]
; .r (ImproperTo [3,Ratio [1,0,32,0]]);
; [r .0,r .2,F.Bounds (r .1),F.Within [r .1,Ratio [1,0,32,0]]]
# [“converged”, 2, [15/32, 1/2], <>]
; ImproperTo [1,Whole 1]
# $!!.improper-domain
; ImproperTo [2,Whole 0]
# $!!.invalid-tolerance
; [0,1,2,3,4,5] & {.n _; (Reduction n) & Value}
# [[1, -1], [0, 1], [1, -2], [-2, 6], [9, -24], [-44, 120]]
; .a (IntegralReduce [1,4]); .b (IntegralReduce [2,4]);
; [F.Bounds (a .1),Less [Ratio [7,0,10,0],(b .1) .0],Less [(b .1) .1,Ratio [3,0,4,0]],F.Nested [b .2,b .1],F.Nested [b .3,b .1]]
# [[1, 1], <>, <>, <>, <>]
; .a (IntegralReduce [3,3]); .b (IntegralReduce [3,5]);
; [Less [Ratio [1,0,2,0],(b .1) .0],Less [(b .1) .1,Ratio [3,0,5,0]],F.Nested [a .1,b .1]]
# [<>, <>, <>]
; IntegralReduce [9,4]
# $!!.reduction-domain

```
## M15 — Second-order equation and simple harmonic motion

For y=3cos(2t), y″=−4y. Read amplitude and angular frequency from Denum loads. A
signed Denum quarter-turn advances the sampled phase by π/2 each time. Its real
component gives displacement, and multiplying by −4 gives acceleration.

This checks sampled phase states under a supplied differential law. It does
not solve a general second-order initial-value problem or certify that an
arbitrary-time trajectory satisfies that law.
```
; .motion (loads [3, 2]);
; .start (loads [motion .0, 0, 0, 0]);
; .quarter (loads [0, 1, 0, 0]);
; .q1 (start * quarter);
; .q2 (q1 * quarter);
; .q3 (q2 * quarter);
; [start, q1, q2, q3] & {.z _; .y ((z .0) - (z .2));
;   [y, 0 - ((square (motion .1)) * y)]}
# [[3, -12], [0, 0], [-3, 12], [0, 0]]
