# a14-zenum / 08 — Ternary: Where the Zenum and the Anum stand

**Date:** 2027-01-01\
**Covers:** the Zenum of
[#742](https://github.com/TheSwanFactory/hclang/pull/742), and the Anum of
`a14-anum`, now merged into the same branch

## 1. Status

|                     | Zenum                                               | Anum                                                  |
| ------------------- | --------------------------------------------------- | ----------------------------------------------------- |
| What it keeps       | one signed Integer for each axis                    | one magnitude and one direction                       |
| Code                | [`hc/zenum.hc`](../../hc/zenum.hc)                  | [`hc/anum.hc`](../../hc/anum.hc), a sketch            |
| Its own claims      | 32 of 32 pass                                       | 4 of 8 pass                                           |
| Run by the suite    | yes                                                 | no                                                    |
| From a Denum        | `Zenum d`                                           | not yet                                               |
| `+` and `-`         | yes                                                 | neither                                               |
| `*`                 | ranks 1 to 19                                       | written for 2 and 4 coordinates, but always refuses   |
| Records that govern | [06, as ruled](06-Ternary-zenum-ruled-and-built.md) | [06](06-magnitude-and-signed-fractions.md), 07 to 07d |

**The Zenum is ready. The Anum has the right idea and is not ready.** The two
sessions worked at once, so there are two records numbered 06.

## 2. What the two agree on

**Store a direction and read the angle from it.** 04 and 06 reach this
separately. 05 found both forms in common use, and 06 chose this one.

**The whole direction solves the problem of several planes.** 03d §6 shows that
one angle for each plane loses too much: two values with the same Anum had
different products. 06 keeps every coordinate of the direction, so those two
values differ (§5). An Anum is then not limited to one plane.

**The Zenum already has the Anum's product.** `dir-product` writes out the
complex and the quaternion product by hand. Both agree with the Zenum's `*` on
every pair tried, signs and axis order included (§5). So an Anum can hold its
direction as a Zenum and use that `*`. It then works at other ranks, and needs
no case for each length.

## 3. What is wrong in the sketch

Each was found by running `hc/anum.hc` as merged. I have not changed it.

1. **`*` refuses every Anum.** Its test is the wrong way round: it refuses an
   array, and an Anum is an array. `i * i` answers `$!!.invalid-anum`.
2. **A direction is not made one unit long.** `unit-of` divides by the sum of
   the squares, and not by its square root. So (3, 4) becomes `[120, 160]`,
   where 07 expects `[600, 800]`. Directions of length 1 hide this. With the
   first fault mended, `i * i` has the direction `[-1/1000, 0]`, and not
   `[-1000, 0]`.
3. **`argument` is wrong in three quadrants.** The directions (−1, 1), (−1, −1)
   and (1, −1) should answer 3, 5 and 7, and answer 0, 4 and 5.
4. **The magnitude is not checked.** `Anum [-3, [1, 0]]` is accepted.

07b and 07d say that `i * i` and `j * j` were witnessed. Those claims fail here.

## 4. The one difference that matters

06 says that the direction is exact. **For most directions, no fractions are one
unit long.** (1, 1) has length √2, so its unit direction is irrational, and a
scale of 1,000 only approximates it. The error grows with each product.

04 and 03d have the exact form of the same idea:

- **Direction:** the coordinates divided by their greatest common divisor.
  (3, 4) and (6, 8) both have the direction (3, 4). It is a Zenum, with no
  rounding.
- **Magnitude:** Q, the sum of the squares. It is a whole number, where the
  length need not be.

Together they multiply exactly: multiply the two Q, multiply the two directions,
and divide out the common divisor. §5 checks this at ranks 2 and 3. 04's
rational phase is then a reading of the direction at rank 2, as the angle is
in 06.

Two limits carry over from [01b](01b-Ternary-addresses-and-the-rank-limit.md)
and [04a](04a-Ternary-review-of-rational-anum.md). From rank 5 the magnitudes
stop multiplying, so this form holds for ranks 1 to 4. And zero has no
direction, so it needs a form of its own.

## 5. Executable evidence

`exact z` is the pair of §4. The first claim is 03d's two values, which one
angle for each plane could not tell apart. In the second, the two products agree
on all 625 pairs at rank 2, and on all 256 pairs of 16 directions at rank 3.

```hc
ZM <- './hc/zenum.hc';
KD <- './hc/denum.hc';
.Zenum ZM.Zenum;
.abs {.x _; (x .< 0) ? {(0 - x).#} : {x.#}};
.gcd (.a, .b)^{(b = 0) ? {a} : {gcd [b, a %% b]}};
.common {.w _; .acc [.g 0; .apply_ {@g (gcd [_^ .g, abs _])};]; (w | acc) .g};
.squares {KD.load_sum (_ & {_ * _})};
.direction {.z _; .w (z & {_}); .g (common w);
  (g = 0) ? {[]} : {Zenum ((w & {_ / g}) | [.*% (z .*%);])}};
.exact {.z _; [squares z, direction z]};
.show {.e _; [e .0, (e .1) & {_}]};
.times (.a, .b)^{.q ((a .0) * (b .0)); (q = 0) ? {[0, []]} : {[q, direction ((a .1) * (b .1))]}};
; [[1, 0, 2, 0], [2, 0, 1, 0]] & {show (exact (Zenum (_ | [.*% 3;])))}
# [[5, [1, 0, 2, 0]], [5, [2, 0, 1, 0]]]
.differ {.zs _; ((zs &|& zs) |& (.x, .y)^{((show (exact (x * y))) = (show (times [exact x, exact y]))).!}).#};
.span [-2, -1, 0, 1, 2];
.planes ((span &|& span) & {Zenum ([_ .0, _ .1] | [.*% 2;])});
.few ([-1, 2] &|& [3, -4]);
.solids ((few &|& few) & {Zenum (((_ .0) + (_ .1)) | [.*% 3;])});
; [planes.#, differ planes, solids.#, differ solids]
# [25, 0, 16, 0]
; [[3, 4], [6, 8]] & {show (exact (Zenum (_ | [.*% 2;])))}
# [[25, [3, 4]], [100, [3, 4]]]
```

This runs 07d's quaternion product against the Zenum's, on all pairs of six
values.

```hc
AN <- './hc/anum.hc';
.values [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1], [1, -2, 3, -4], [2, 0, -1, 5]];
; ((values &|& values) |& (.x, .y)^{((AN.dir-product [x, y]) = (((Zenum (x | [.*% 3;])) * (Zenum (y | [.*% 3;]))) & {_})).!}).#
# 0
.pairs [[1, 0], [0, 1], [3, 4], [-2, 5]];
; ((pairs &|& pairs) |& (.x, .y)^{((AN.dir-product [x, y]) = (((Zenum (x | [.*% 2;])) * (Zenum (y | [.*% 2;]))) & {_})).!}).#
# 0
```

## 6. What comes next

1. **Settle the stored form.** I recommend §4: Q, and a Zenum for the direction.
2. **Rebuild `hc/anum.hc` on the Zenum.** That removes `dir-product` and
   `unit-of`, and with them the first two faults. Correct `argument`, or answer
   04's phase.
3. **Add `Anum z` and `Anum d`,** reading both through the Zenum.
4. **Run its testdoc in the CLI suite,** as the Zenum's is.

Until then `hc/anum.hc` should not be released. Every `hc/*.hc` file ships with
the package, so merging #742 as it stands would publish it.

_Ternary (Claude Code)_
