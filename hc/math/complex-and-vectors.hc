#!/usr/bin/env hc
```
# Complex numbers and linear geometry

Concepts from 017.09 — Recount: The Concept Bar.

For the four-slot signed Denum product, place real and imaginary parts in slots
zero and one. Slots two and three hold their opposed orientations. Other
examples use Denum loads as coordinates or coefficients.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
.loads {Denum [0, _]};
.argand {.z _; [(z .0) - (z .2), (z .1) - (z .3)]};
.norm2 {.v _; ((v .0) ** 2) + ((v .1) ** 2)};
.dot {.ab _; .a (ab .0); .b (ab .1); (((a .0) * (b .0)) + ((a .1) * (b .1))) + ((a .2) * (b .2))};

```
## M5 — Complex number, conjugate, modulus, and argument

Construct 3+4i and its conjugate with native Denum orientation. Their product
has real value 25, and the argument is in the first quadrant with tangent 4/3.
```
; .z (loads [3, 4, 0, 0]);
; .bar (z.conjugate ());
; [argand z, argand bar, argand (z * bar), (norm2 (argand z)) ** (1 / 2), (z .1) / (z .0)]
# [[3, 4], [3, -4], [25, 0], 5, 4/3]

```
## M6 — Euler form, de Moivre, and roots of unity

Use i = exp(iπ/2). Repeated native Denum multiplication gives the four powers
predicted by exp(ikπ/2).
```
; .i (loads [0, 1, 0, 0]);
; .i2 (i * i);
; .i3 (i2 * i);
; .i4 (i3 * i);
; [argand i, argand i2, argand i3, argand i4]
# [[0, 1], [-1, 0], [0, -1], [1, 0]]

```
## M7 — Matrix, determinant, inverse and transformation

Store the matrix rows in a Denum in row order. Transform (4,3), then apply the
adjugate divided by the determinant to recover it.
```
; .m (loads [2, 1, 1, 3]);
; .a (m .0);
; .b (m .1);
; .c (m .2);
; .d (m .3);
; .det ((a * d) - (b * c));
; .x ((a * 4) + (b * 3));
; .y ((c * 4) + (d * 3));
; [det, [x, y], [((d * x) - (b * y)) / det, ((a * y) - (c * x)) / det]]
# [5, [11, 13], [4, 3]]

```
## M12 — Dot and cross products, line, and plane

The cross product of (2,1,0) and (1,0,1) is the normal to their plane. Both
direction vectors are perpendicular to that normal, and so is the point at
parameter five on the first vector’s line.
```
; .a (loads [2, 1, 0]);
; .b (loads [1, 0, 1]);
; .nx (((a .1) * (b .2)) - ((a .2) * (b .1)));
; .ny (((a .2) * (b .0)) - ((a .0) * (b .2)));
; .nz (((a .0) * (b .1)) - ((a .1) * (b .0)));
; .n [nx, ny, nz];
; .p (a & {5 * _});
; [n, dot [a, n], dot [b, n], dot [p, n]]
# [[1, -2, -1], 0, 0, 0]

```
## M13 — Polar coordinates

For (3,4), report radius and the cosine and sine identifying its angle in the
first quadrant. Multiplying them by the radius reconstructs the point.
```
; .p (loads [3, 4]);
; .r (((norm2 p) ** (1 / 2)).##);
; .cos ((p .0) / r);
; .sin ((p .1) / r);
; [r, cos, sin, [r * cos, r * sin]]
# [5, 3/5, 4/5, [3, 4]]

```
## M16 — Ellipse and hyperbola

Choose exact rational points on x²/25+y²/9=1 and x²/9−y²/16=1. Each Denum stores
coordinate numerators and their common denominator.
```
; .ell (loads [20, 9, 5]);
; .hyp (loads [15, 16, 3]);
; .ex ((ell .0) / (ell .2));
; .ey ((ell .1) / (ell .2));
; .hx ((hyp .0) / (hyp .2));
; .hy ((hyp .1) / (hyp .2));
; [((ex ** 2) / 25) + ((ey ** 2) / 9), ((hx ** 2) / 9) - ((hy ** 2) / 16)]
# [1, 1]
