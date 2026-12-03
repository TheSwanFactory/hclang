#!/usr/bin/env hc
```
# Algebra, functions, and equations

Concepts from 017.09 — Recount: The Concept Bar.

Use ordered Denum loads for coefficients, roots, or samples. The computations
read those loads as exact HC numbers.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
.point {Denum [0, _]};
.linear {.a _; .m (point [a .0]); .c (point [a .1]); .x (point [a .2]);
  ((m * x) + c).##};

```
## C49, E11, E16, E23 — Formula, terms, graph, and rate

Evaluate y = 3x + 2, then recover intercept and gradient from two plotted
values.
```
; .a (linear (point [3, 2, 0]));
; .b (linear (point [3, 2, 4]));
; [[0, a], [4, b], (b - a) / 4]
# [[0, 2], [4, 14], 3]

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
## E15 — Functions, composition and inverse

Compose doubling shifted by one with tripling shifted by four, then undo the two
stages in reverse order.
```
; .x ((point [5]).##);
; .fx (linear (point [2, 1, x]));
; .gfx (linear (point [3, 4, fx]));
; [fx, gfx, ((((gfx - 4) / 3) - 1) / 2)]
# [11, 37, 5]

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
## E19 — Arithmetic and geometric sequences

Denum Apply uses the same additive step twice. Denum multiplication uses the
same ratio twice. Read both sequences and compare their final terms with the
nth-term rules.
```
; .a (point [2]);
; .b (a 3);
; .c (b 3);
; .r (point [3]);
; .g1 (a * r);
; .g2 (g1 * r);
; [[a.##, b.##, c.##], [a.##, g1.##, g2.##], 2 + (2 * 3), 2 * (3 ** 2)]
# [[2, 5, 8], [2, 6, 18], 8, 18]

```
## E21 — Binomial expansion, factorial, combinations and permutations

Select two positions out of four. Use the resulting coefficient in the middle
term of (x+1)^4.
```
; .options (point [4, 3, 2, 1]);
; .four ((options .0) * (options .1));
; .factorial ((four * (options .2)) * (options .3));
; .choose (four / 2);
; [factorial, four, choose, (((16 + 32) + (choose * 4)) + 8) + 1, 3 ** 4]
# [24, 12, 6, 81, 81]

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
## E25 — Modulus

The same distance from zero results when the positive and negative loads are
exchanged.
```
; .modulus {.v _; .s ((v .0) - (v .1)); (s .< 0) ? {0 - s} : {s}};
; [modulus (point [7, 2]), modulus (point [2, 7])]
# [5, 5]

```
## E26, E27 — Graph transformations and parametric equations

Use t as the horizontal parameter and t² as the vertical coordinate. Translate
each point two right and one up.
```
; .parameters (point [0, 1, 2, 3]);
; [parameters & {.t _; [t, t ** 2]}, parameters & {.t _; [t + 2, (t ** 2) + 1]}]
# [[[0, 0], [1, 1], [2, 4], [3, 9]], [[2, 1], [3, 2], [4, 5], [5, 10]]]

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
