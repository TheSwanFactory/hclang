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
P <- './hc/polynomial.hc';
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
## E47, E48 — Polynomial continuity and derivatives with derived bounds

Retain the coefficient state rather than trusting a numerical function
and a supplied Lipschitz/curvature constant. On |x|<=B, the triangle
inequality gives |p(x)|<=sum |c_k| B^k. Generate this bound on p'
and p'' using the polynomial derivative map. For |h|<=rho,
B=|x|+rho covers the neighbourhood. The mean-value and Taylor
remainder inequalities for polynomials are admitted analytic facts;
their constants are constructed from coefficients, not caller assertions.
For requested width ε, use h=min(1,ε/(1+M)) with M the derived
curvature bound on |h|<=1. The exact derivative is independently retained. This does not yet
prove those inequalities for all constructive functions.
```
.bound-from {.a _; .p (a .0); .b (a .1); .i (a .2); .acc (a .3);
  (i = p.#) ? {acc} : {
    bound-from [p,b,i + 1,Add [acc,Multiply [A.Abs (p (.0 + i)),A.Pow [b,i]]]]
  }};
.PolynomialBound {.a _; bound-from [a .0,a .1,0,Whole 0]};
.LocalBounds {.a _; .p (a .0); .x (a .1); .rho (a .2);
  (A.Positive rho) ? {
    .d (P.Derivative p); .b (Add [A.Abs x,rho]);
    [PolynomialBound [d,b],PolynomialBound [P.Derivative d,b]]
  } : {$!!.neighbourhood-domain}};
.ContinuityRadius {.a _; .p (a .0); .x (a .1); .eps (a .2);
  (A.Positive eps) ? {
    .b (LocalBounds [p,x,Whole 1]); .m (b .0);
    .d (Divide [eps,Add [Whole 1,m]]);
    .radius ((Less [d,Whole 1]) ? {d} : {Whole 1});
    [radius,m,Multiply [m,radius]]
  } : {$!!.invalid-tolerance}};
.PolynomialSecant {.a _; .p (a .0); .x (a .1); .h (a .2);
  (Equal [h,Whole 0]) ? {$!!.zero-step} : {
    .b (LocalBounds [p,x,A.Abs h]); .m (b .1);
    .s (Divide [Subtract [P.Evaluate [p,Add [x,h]],P.Evaluate [p,x]],h]);
    .err (Divide [Multiply [m,A.Abs h],Whole 2]);
    [F.Interval [Subtract [s,err],Add [s,err]],P.Evaluate [P.Derivative p,x],m]
  }};
; .p (P.FromCounts [0,0,0,1]); .r (PolynomialSecant [p,Whole 2,Ratio [1,0,16,0]]);
; [Value (r .1),Value (r .2),F.Nested [r .0,F.Interval [Whole 12,Whole 12]],Less [F.Width (r .0),Whole 1]]
# [12, 99/8, <>, <>]
; .p (P.FromCounts [0,0,0,1]); .r (ContinuityRadius [p,Whole 2,Ratio [1,0,4,0]]);
; [r & Value,Less [r .2,Ratio [1,0,4,0]],Less [Whole 0,r .0]]
# [[1/112, 27, 27/112], <>, <>]
; .p (P.FromCounts [5]); .r (ContinuityRadius [p,Whole 2,Whole 2]);
; r & Value
# [1, 0, 0]
; PolynomialSecant [P.FromCounts [0,1],Whole 2,Whole 0]
# $!!.zero-step

.PolynomialDerivativeTo {.a _; .p (a .0); .x (a .1); .tol (a .2);
  (A.Positive tol) ? {
    .b (LocalBounds [p,x,Whole 1]); .m (b .1);
    .candidate (Divide [tol,Add [Whole 1,m]]);
    .h ((Less [candidate,Whole 1]) ? {candidate} : {Whole 1});
    .obs (PolynomialSecant [p,x,h]); .i (obs .0);
    (F.Within [i,tol]) ? {[“converged”,i,obs .1,h,m]} : {$!!.derivative-width}
  } : {$!!.invalid-tolerance}};
; .p (P.FromCounts [0,0,0,1]); .a (PolynomialDerivativeTo [p,Whole 2,Ratio [1,0,4,0]]); .b (PolynomialDerivativeTo [p,Whole 2,Ratio [1,0,16,0]]);
; [a .0,b .0,Value (a .2),Value (b .2),F.Within [a .1,Ratio [1,0,4,0]],F.Within [b .1,Ratio [1,0,16,0]],F.Nested [a .1,F.Interval [a .2,a .2]],F.Nested [b .1,F.Interval [b .2,b .2]],Less [b .3,a .3]]
# [“converged”, “converged”, 12, 12, <>, <>, <>, <>, <>]
; .a (PolynomialDerivativeTo [P.FromCounts [5],Whole 2,Ratio [1,0,16,0]]); .b (PolynomialDerivativeTo [P.FromCounts [1,3],Whole 2,Ratio [1,0,16,0]]);
; [F.Bounds (a .1),F.Bounds (b .1)]
# [[0, 0], [3, 3]]
; PolynomialDerivativeTo [P.FromCounts [1,3],Whole 2,Whole 0]
# $!!.invalid-tolerance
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
## E50 — Stationary points, tangents, normals and inflection

Compute derivative coefficients twice from the retained polynomial.
At a supplied candidate, first derivative zero identifies stationarity;
a positive or negative second derivative gives the usual local
classification. A sign change of the second derivative of a cubic
across its zero gives an inflection. The derivative defines the tangent
and its reciprocal opposition defines the normal (vertical at zero slope).
```
.PointGeometry {.a _; .p (a .0); .x (a .1);
  .d (P.Derivative p); .s (P.Evaluate [d,x]); .y (P.Evaluate [p,x]);
  .c (P.Evaluate [P.Derivative d,x]);
  .t [Subtract [y,Multiply [s,x]],s];
  .normal ((Equal [s,Whole 0]) ? {[“vertical”,x]} : {
    .m (R.Negate (R.Reciprocal s)); [“affine”,[Subtract [y,Multiply [m,x]],m]]
  });
  [y,s,c,t,normal]};
; .p [Whole 4,Negate (Whole 4),Whole 1]; .a (PointGeometry [p,Whole 2]); .b (PointGeometry [p,Whole 3]);
; [(P.Derivative p) & Value,[a .0,a .1,a .2] & Value,(a .4) .0,Value ((a .4) .1),P.Read (b .3),P.Read ((b .4) .1)]
# [[-4, 2], [0, 0, 2], “vertical”, 2, [-5, 2], [5/2, -1/2]]
; .p (P.FromCounts [0,0,0,1]); .dd (P.Derivative (P.Derivative p));
; [Value (P.Evaluate [dd,Negate (Whole 1)]),Value (P.Evaluate [dd,Whole 0]),Value (P.Evaluate [dd,Whole 1]),Value (P.Evaluate [P.Derivative p,Whole 0])]
# [-6, 0, 6, 0]

```
## E51, E52 — Constructed polynomial antiderivative and quadrature

Integrate a polynomial by inverting its derivative coefficient map;
verify that differentiating the result reconstructs every original
coefficient. Reject a purported antiderivative that fails this identity,
even if its area lies inside a finite quadrature bracket. Compare the
constructed area with independent monotone quadrature. The analytic
FTC on polynomial functions is used here; arbitrary functions and
all integration techniques are not claimed.
```
.AntiderivativeOK {.a _; P.Equal [a .0,P.Derivative (a .1)]};
; .p (P.FromCounts [0,0,1]); .g (P.Integral [p,Whole 0]);
; [P.Read g,AntiderivativeOK [p,g],Value (P.Area [p,Whole 0,Whole 2]),Value (P.Area [p,Whole 1,Whole 3])]
# [[0, 0, 0, 1/3], <>, 8/3, 26/3]
; .p (P.FromCounts [0,0,1]); .g (P.Integral [p,Whole 0]); .wrong (P.Add [g,[Whole 0,Ratio [1,0,8,0]]]);
; [AntiderivativeOK [p,wrong],AntiderivativeOK [p,P.Add [g,[Whole 9]]]]
# [(), <>]
; .p (P.FromCounts [0,0,1]); .a (A.IntegralBounds [A.Square,Whole 0,Whole 2,4,1]); .b (A.IntegralBounds [A.Square,Whole 0,Whole 2,8,1]); .v (P.Area [p,Whole 0,Whole 2]);
; [F.Bounds a,F.Bounds b,F.Nested [a,b],F.Nested [b,F.Interval [v,v]],Value (A.Trapezium [A.Square,Whole 0,Whole 2,4,1])]
# [[7/4, 15/4], [35/16, 51/16], <>, <>, 11/4]

```
## E53 — Numerical differential equation

Apply the supplied slope function at each finite step. The constant
coefficient growth comparison below uses the admitted exponential
solution; a general certified ODE construction remains open.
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
The polynomial bracket accepts an exact endpoint zero as a point
interval, otherwise requires opposite endpoint signs.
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
.PolynomialSignStep {.a _; .p (a .0); .i (a .1); .mid (F.Midpoint i);
  .y (P.Evaluate [p,mid]); .lo (P.Evaluate [p,i .0]);
  (Equal [y,Whole 0]) ? {F.Interval [mid,mid]} : {
    (Less [Multiply [lo,y],Whole 0]) ? {F.Interval [i .0,mid]} : {F.Interval [mid,i .1]}
  }};
.PolynomialRootTo {.a _; .p (a .0); .i (a .1); .tol (a .2);
  (Less [Whole 0,tol]) ? {
    (Less [i .1,i .0]) ? {$!!.invalid-interval} : {
      .lo (P.Evaluate [p,i .0]); .hi (P.Evaluate [p,i .1]);
      (Equal [lo,Whole 0]) ? {[“converged”,F.Interval [i .0,i .0],0]} : {
        (Equal [hi,Whole 0]) ? {[“converged”,F.Interval [i .1,i .1],0]} : {
          (Less [Multiply [lo,hi],Whole 0]) ? {
            F.Refine [i,tol,F.RateSteps [F.Width i,tol],PolynomialSignStep,p]
          } : {$!!.no-sign-change}
        }
      }
    }
  } : {$!!.invalid-tolerance}};
; .p [Negate (Whole 2),Whole 0,Whole 0,Whole 1]; .i (F.Interval [Whole 1,Whole 2]); .r (PolynomialRootTo [p,i,Ratio [1,0,8,0]]);
; [r .0,F.Within [r .1,Ratio [1,0,8,0]],Less [P.Evaluate [p,(r .1) .0],Whole 0],Less [Whole 0,P.Evaluate [p,(r .1) .1]]]
# [“converged”, <>, <>, <>]
; .p [Negate (Whole 1),Whole 1]; .a (PolynomialRootTo [p,F.Interval [Whole 1,Whole 2],Whole 1]); .b (PolynomialRootTo [p,F.Interval [Whole 0,Whole 1],Whole 1]);
; [a .0,F.Bounds (a .1),b .0,F.Bounds (b .1)]
# [“converged”, [1, 1], “converged”, [1, 1]]
; PolynomialRootTo [[Negate (Whole 1),Whole 1],F.Interval [Whole 1,Whole 2],Whole 0]
# $!!.invalid-tolerance
; PolynomialRootTo [[Negate (Whole 1),Whole 1],F.Interval [Whole 2,Whole 3],Whole 1]
# $!!.no-sign-change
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
## M15 — Second-order initial-value problem and simple harmonic motion

For y''=a*y'+b*y with rational coefficients satisfying
|a|+|b|<=1, construct the trajectory from initial displacement
and velocity at zero. Rewrite the equation as the first-order
system z'=[v,a*v+b*y]. In the maximum norm its linear map has
norm at most one. The Taylor terms are generated by applying
that map to the previous term and scaling by t/(k+1); the
initial term is [y0,v0]. For |t|<=1, each omitted term after the
first omitted term has a majorant ratio at most one half.
The remainder norm is at most twice that first majorant.
The returned intervals enclose y and y', with the acceleration
interval obtained from the same differential equation.

The matrix exponential convergence and termwise differentiation
are admitted analytic facts. The recurrence solves the coefficient
equations and provides an effective error bound without assuming
an arbitrary real or supplying the closed-form trajectory.
Execution accepts degrees 0..6; the tail certificate remains valid
at every admitted degree, not just a successful sample.

For simple harmonic motion, rescale time by positive omega:
tau=omega*t and z=[y,y'/omega]. The normalized equation is
y_tau_tau=-y. Observe at rational tau in [-1,1], then rescale
the velocity and acceleration. No sine, cosine or host transcendental
oracle is used and initial phase is not fixed to a quarter turn.
```
L <- './hc/linear.hc';
.max-ratio {.a _; (Less a) ? {a .1} : {a .0}};
.system-map {.a _; .c (a .0); .z (a .1);
  [z .1,Add [Multiply [c .0,z .1],Multiply [c .1,z .0]]]};
.taylor-from {.a _; .c (a .0); .t (a .1); .n (a .2); .k (a .3);
  .term (a .4); .sum (a .5); .major (a .6);
  .step (Divide [t,Whole (k + 1)]);
  .next (L.Scale [step,system-map [c,term]]);
  .bound (Multiply [A.Abs step,major]);
  (k = n) ? {[sum,Multiply [Whole 2,bound],next]} : {
    taylor-from [c,t,n,k + 1,next,L.ZipAdd [sum,next],bound]
  }};
.around {.a _; F.Interval [Subtract [a .0,a .1],Add [a .0,a .1]]};
.scale-interval {.a _; .c (a .0); .i (a .1);
  (Less [c,Whole 0]) ? {
    F.Interval [Multiply [c,i .1],Multiply [c,i .0]]
  } : {F.Interval [Multiply [c,i .0],Multiply [c,i .1]]}};
.add-interval {.a _; .i (a .0); .j (a .1);
  F.Interval [Add [i .0,j .0],Add [i .1,j .1]]};
.SecondOrder {.a _; .c (a .0); .z (a .1); .t (a .2); .n (a .3);
  (is-count n) ? {(n .<= 6) ? {
    ((A.Nonnegative (Subtract [Whole 1,Add [A.Abs (c .0),A.Abs (c .1)]])) ? {A.Nonnegative (Subtract [Whole 1,A.Abs t])}) ? {
      .m (max-ratio [A.Abs (z .0),A.Abs (z .1)]);
      .s (taylor-from [c,t,n,0,z,z,m]); .v (s .0); .err (s .1);
      .y (around [v .0,err]); .speed (around [v .1,err]);
      .acc (add-interval [scale-interval [c .0,speed],scale-interval [c .1,y]]);
      [y,speed,acc,v,err]
    } : {$!!.ode-domain}
  } : {$!!.ode-degree}} : {$!!.ode-degree}};
.Harmonic {.a _; .w (a .0); .y (a .1); .v (a .2); .t (a .3); .n (a .4);
  (A.Positive w) ? {
    .r (SecondOrder [[Whole 0,Negate (Whole 1)],[y,Divide [v,w]],Multiply [w,t],n]);
    [r .0,scale-interval [w,r .1],scale-interval [A.Square w,r .2],r .4]
  } : {$!!.frequency-domain}};
; .r (SecondOrder [[Whole 0,Whole 0],[Whole 2,Whole 3],Whole 0,3]);
; [F.Bounds (r .0),F.Bounds (r .1),F.Bounds (r .2)]
# [[2, 2], [3, 3], [0, 0]]
; .r (SecondOrder [[Whole 0,Whole 0],[Whole 2,Whole 3],Ratio [1,0,2,0],4]);
; [(r .3) & Value,F.Nested [r .0,F.Interval [Ratio [7,0,2,0],Ratio [7,0,2,0]]],F.Bounds (r .2)]
# [[7/2, 3], <>, [0, 0]]
; .t (Ratio [1,0,2,0]); .c [Whole 0,Whole 1]; .z [Whole 1,Whole 1];
; .r (SecondOrder [c,z,t,3]); .s (SecondOrder [c,z,t,5]);
; [F.Nested [r .0,s .0],F.Nested [r .1,s .1],Less [s .4,r .4],F.Nested [A.ExpBounds [t,4],s .0],R.Equal [((s .0) .0),((s .2) .0)]]
# [<>, <>, <>, <>, <>]
; .r (Harmonic [Whole 2,Whole 3,Whole 0,Ratio [1,0,4,0],4]);
; [Less [Ratio [5,0,2,0],(r .0) .0],Less [(r .0) .1,Whole 3],Less [Negate (Whole 3),(r .1) .0],Less [(r .1) .1,Negate (Whole 2)],Equal [(r .2) .0,Multiply [Negate (Whole 4),(r .0) .1]]]
# [<>, <>, <>, <>, <>]
; .r (Harmonic [Whole 1,Whole 0,Whole 2,Ratio [1,0,2,0],4]);
; [Less [Ratio [9,0,10,0],(r .0) .0],Less [(r .0) .1,Whole 1],Less [Ratio [17,0,10,0],(r .1) .0],Less [(r .1) .1,Whole 2],Equal [(r .2) .1,Negate ((r .0) .0)]]
# [<>, <>, <>, <>, <>]
; Harmonic [Whole 0,Whole 1,Whole 0,Whole 1,4]
# $!!.frequency-domain
; SecondOrder [[Whole 1,Whole 1],[Whole 1,Whole 0],Whole 1,4]
# $!!.ode-domain
; SecondOrder [[Whole 0,Whole 1],[Whole 1,Whole 0],Whole 1,7]
# $!!.ode-degree
