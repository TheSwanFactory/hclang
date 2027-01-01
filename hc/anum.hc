#!/usr/bin/env hc
```
An Anum is one magnitude plus a unit direction given by signed fractions.
It is the lossy projection described in spec/a14-zenum/06.

The direction array length selects the algebra (2 = complex, 4 = quaternion, …).
No arithmetic is special-cased by rank; the product walks the length.
The principal argument is a derived reading, not the stored form.
```

.is-count {_ ~ (0.<>)};
.is-array {_ ~ ([].<>)};

```
A unit direction is an array of signed numbers, scaled so that its length is
1000. The magnitude is kept separate. The length is a square root, so most
directions are rounded (spec a14/08).
```
.norm2 {.w _; .acc [.t 0; .apply_ {@t ((_^ .t) + (_ * _))};]; (w | acc) .t};
.unit-of {.w _;
  .n (norm2 w);
  .len (n ** 0.5);
  (n = 0) ? {w} : {w & {(_ * 1000) / len}}};
.negate-dir {.w _; w & {(0 - _)}};

```
Product of two unit directions, dispatched by length.
Length 2 is complex multiplication.
Length 4 is quaternion multiplication (Hamilton).
Other lengths refuse until their algebra is supplied.
```
.dir-product {.a _; .x (a .0); .y (a .1);
  .n (x.#);
  ((n = (y.#)) ? {(n = 2)}) ? {
    .xr (x .0); .xi (x .1); .yr (y .0); .yi (y .1);
    [((xr * yr) - (xi * yi)), ((xr * yi) + (xi * yr))]
  } : {
    ((n = (y.#)) ? {(n = 4)}) ? {
      .aw (x .0); .ax (x .1); .ay (x .2); .az (x .3);
      .bw (y .0); .bx (y .1); .by (y .2); .bz (y .3);
      [
        (((aw * bw) - (ax * bx)) - (ay * by)) - (az * bz),
        (((aw * bx) + (ax * bw)) + (ay * bz)) - (az * by),
        (((aw * by) - (ax * bz)) + (ay * bw)) + (az * bx),
        (((aw * bz) + (ax * by)) - (ay * bx)) + (az * bw)
      ]
    } : {$!!.anum-rank-domain}
  }};

```
Minimal atan2 stand-in for demonstration: returns a Count standing for the
quadrant-aware argument in units of π/4. Not a real floating-point atan2.
```
.arg-of {.a _; .x (a .0); .y (a .1);
  (x = 0) ? {(y .> 0) ? {2} : {(y .< 0) ? {6} : {0}}} : {
    (y = 0) ? {(x .> 0) ? {0} : {4}} : {
      (y .> 0) ? {(x .> 0) ? {1} : {3}} : {(x .> 0) ? {7} : {5}}}}};

.anum-class [
    .*% 0;
    .magnitude 1;
    .direction [];
    .## {.d _^; d .magnitude};
    .argument {.d _^; .dir (d .direction);
      (dir.# .< 2) ? {0} : {arg-of [dir .0, dir .1]}};
    .opposite {.d _^;
      .o_ [.magnitude (d .magnitude); .direction (negate-dir (d .direction));];
      .o_.^ anum-class; o_};
    .* {.x _; .d _^;
      ((is-array x).!) ? {$!!.invalid-anum} : {
        .mag ((d .magnitude) * (x .magnitude));
        .dir (dir-product [d .direction, x .direction]);
        .u (unit-of dir);
        .p_ [.magnitude mag; .direction u;];
        .p_.^ anum-class; p_
      }};
    .toText {.d _^;
      “Anum ” [d .magnitude, d .direction]};
  ];

.Anum {.a _;
  (is-array a) ? {
    .mag (a .0);
    .dir (a .1);
    .n (norm2 dir);
    (n = 0) ? {$!!.invalid-anum} : {
      .u (unit-of dir);
      .d_ [.magnitude mag; .direction u;];
      .d_.^ anum-class;
      d_
    }
  } : {$!!.invalid-anum}};

```
Construction and readings.
```
; .a (Anum [5, [3, 4]]);
; [“” a, a.##, a.argument ()]
# [“Anum [5, [600, 800]]”, 5, 1]

; .b (Anum [1, [1, 0]]);
; b.argument ()
# 0

; .c (Anum [1, [0, 1]]);
; c.argument ()
# 2

; .d (Anum [1, [-1, 0]]);
; d.argument ()
# 4

; “” (a.opposite ())
# “Anum [5, [-600, -800]]”

; Anum [1, [0, 0]]
# $!!.invalid-anum

; .i (Anum [1, [0, 1]]);
; “” (i * i)
# “Anum [1, [-1000, 0]]”

; .j (Anum [1, [0, 0, 1, 0]]);
; “” (j * j)
# “Anum [1, [-1000, 0, 0, 0]]”

; [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]] & {(Anum [1, _]).argument ()}
# [0, 1, 2, 3, 4, 5, 6, 7]

; [“” (a * i), a * 5]
# [“Anum [5, [-800, 600]]”, $!!.invalid-anum]
