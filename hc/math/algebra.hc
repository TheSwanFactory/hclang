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
.point {Denum [0, _]};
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
```
## E12 — Identity and equation

The distributive identity applies to every x. The equation 3(x+2)=15 picks out
just x=3 from these candidates.
```
; .xs (point [1, 2, 3, 4]);
; [xs & {.x _; (3 * (x + 2)) = ((3 * x) + 6)}, xs & {.x _; (3 * (x + 2)) = 15}]
# [[<>, <>, <>, <>], [(), (), <>, ()]]

```
## E13 — Solving linear, quadratic, and simultaneous equations

Isolate x in 3x+2=14, find the two roots of (x−2)(x−3)=0 by search, then recover
two unknowns from their sum and difference.
```
; .line (point [3, 2, 14]);
; .c (point [1, 0, 6]);
; .xs (point [0, 1, 2, 3, 4, 5]);
; .roots (xs &| {.x _; ((((x ** 2) + (c .2)) - (5 * x)) = 0) ? {[x]} : {[]}});
; .system (point [9, 3]);
; [((line .2) - (line .1)) / (line .0), roots, ((system.##) / 2), (((system .0) - (system .1)) / 2)]
# [4, [2, 3], 6, 3]

```
## E14 — Inequality and solution set

Find candidate Counts satisfying 2x+1 < 8. Isolating x gives the real solution x
< 7/2.
```
; .params (point [2, 1, 8]);
; .limit (((params .2) - (params .1)) / (params .0));
; [limit, (point [0, 1, 2, 3, 4, 5]) &| {.x _; (x .< limit) ? {[x]} : {[]}}]
# [7/2, [0, 1, 2, 3]]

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
## E17, M8 — Polynomial factors, remainders, and roots versus coefficients

The roots 2 and 3 give sum 5 and product 6, hence x²−5x+6. The remainder on
division by x−4 equals the value at 4.
```
; .roots (point [2, 3]);
; .r1 (point [roots .0]);
; .r2 (point [roots .1]);
; .sum (r1 + r2);
; .product (r1 * r2);
; .signed {.d _; (d .0) - (d .1)};
; .p {.x (point [_]); signed (((x * x) + product) - (sum * x))};
; .factored {.x (point [_]); signed ((x - r1) * (x - r2))};
; [sum.##, product.##, p (roots .0), p (roots .1), p 4, factored 1, p 1]
# [5, 6, 0, 0, 2, 2, 2]

```
## E18 — Quadratic discriminant and completing the square

For x²−6x+5, use the unsigned magnitudes of the coefficients to build the
discriminant and the vertex form (x−3)²−4.
```
; .c (point [1, 6, 5]);
; .b (c .1);
; .d ((b ** 2) - ((4 * (c .0)) * (c .2)));
; .h (b / 2);
; [h, (c .2) - (h ** 2), d, h - ((d ** (1 / 2)) / 2), h + ((d ** (1 / 2)) / 2)]
# [3, -4, 16, 1, 5]

```
## E24 — Rational expressions and partial fractions

For x=3, compare 1/(x(x+1)) and its decomposition. The identity follows by
combining the two numerators over the original common denominator.
```
; .x ((point [3]).##);
; .next (x + 1);
; [1 / (x * next), (1 / x) - (1 / next)]
# [1/12, 1/12]

```
## E27 — Parametric and Cartesian equations

Generate a rational parabola with parameter t, x=t+a and y=t²+b.
Eliminate the parameter by recovering t=x−a and evaluate the
Cartesian equation, comparing it with the constructed y coordinate.
```
.Parametric {.a _; .t (a .0); [Add [t,a .1],Add [A.Square t,a .2]]};
.Cartesian {.a _; Add [A.Square (Subtract [a .0,a .1]),a .2]};
; .p (Parametric [Whole 3,Whole 2,Whole 1]);
; [L.Read p,Equal [p .1,Cartesian [p .0,Whole 2,Whole 1]]]
# [[5, 10], <>]
; .p (Parametric [Negate (Whole 2),Whole 1,Negate (Whole 3)]);
; [L.Read p,Equal [p .1,Cartesian [p .0,Whole 1,Negate (Whole 3)]]]
# [[-1, 1], <>]
```
## E28 — Deduction, exhaustion, induction, and contradiction

The four pairs of residues modulo two exhaust the parity possibilities. The
table establishes that a sum is even exactly when its residues agree. The middle
rows refute the claim that every sum is even. For the induction example, the sum
of the first n odd numbers equals n². The base case is the empty sum. If the sum
after n arrivals is n², the next odd load 2n+1 makes the sum (n+1)². For
contradiction, if both a Count and its successor were even, their difference
would be divisible by two. The difference is one.
```
; .bits (point [0, 1]);
; .pairs (bits &|& bits);
; pairs & {.p _; .a (p .0); .b (p .1); [((a + b) %% 2) = 0, a = b]}
# [[<>, <>], [(), ()], [(), ()], [<>, <>]]
; .zero (point [0]);
; .next-odd {.d _; d ((2 * (d.#)) + 1)};
; .first (next-odd zero);
; .second (next-odd first);
; .third (next-odd second);
; [zero, first, second, third] & {.d _; (d.##) = ((d.#) ** 2)}
# [<>, <>, <>, <>]
; .successive (point [6, 7]);
; (((successive .1) - (successive .0)) %% 2) = 0
# ()
