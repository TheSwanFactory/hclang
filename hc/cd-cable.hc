#!/usr/bin/env hc
```
# The Cayley–Dickson cable and the sedenion crack, read from the Denum product

The Denum's signed product is a Cayley–Dickson product: a Denum of width 2N
holds a signed vector of the N-dimensional algebra, direction `a` positive at
slot `a` and negative at slot `a + N`, and `*` multiplies them (spec a23,
Figure 007.31). This file reads the basis sign law off that product and checks
three audited theorems of Explore 016 against it, at every floor up to the
sedenions:

- T01, the curvature cable: the sign law lies in the invariant class 𝒲, and
  doubling acts on its curvature by one successor, K∘CD = S∘K.
  https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/latest/issues/016-cayley-dickson-space-elevator/theorems/T01-cayley-dickson-curvature-intertwining.md
- T02, the first crack: no matched square has positive holonomy below
  dimension 16, and at 16 exactly 168 ordered (84 unordered) do, one for each
  ordered basis of 𝔽₂³.
  https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/latest/issues/016-cayley-dickson-space-elevator/theorems/T02-first-sedenion-crack.md
- T03, two-term annihilation: a signed two-term pair whose product observes as
  zero. A Denum keeps both of its terms, so the zero is a balance of loads.
  https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/latest/issues/016-cayley-dickson-space-elevator/theorems/T03-two-term-zero-divisor-incidence.md

The Cayley–Dickson doubling rule itself is supplied, in `hc/denum.hc`, not
derived from counting, as Figure 007.31 states:
https://app.quilt.bio/b/protology/packages/occurrence/figure/tree/latest/issues/007-dial-theory/007.31-Unsigned-Denum-Realization-of-the-Cayley-Dickson-Ladder.md

What is new here is the source of the tables. Explore 017.11 ran the same
checks in HC on tables it built by its own doubling:
https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/latest/issues/017-cayley-dickson-space-elevator-explained-linearly/017.11-Research-executed-classical-CD-HC-elevator-and-first-crack.md
Here every sign comes from the Denum `*` that HC ships. All measured signs and
census counts are computed from the shipped Denum product; expected values are
supplied independently by the audited theorems.

This is the finite cable and its first crack. `hc/cd-elevator.hc` builds on it
to run the Space Elevator proper: the completed relation reconstructing its
floors (T04).
https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/latest/issues/016-cayley-dickson-space-elevator/theorems/README.md

## The sign law

Labels are combined by XOR. `bitxor` computes it, and `xor` looks it up in a
table of every pair below 32, computed once.

`e [n, i]` is the basis list of width `n` with a single load at slot `i`, and
its `.###` is that basis Denum. `product [N, a, c]` multiplies `e_a` by `e_c` in
dimension N. `law N` multiplies every pair once and keeps each product's Size
and loads. `signs` reads w(a, c) from them: 0 when the product lands on
`+e_{a⊕c}`, 1 when it lands on `-e_{a⊕c}`. `table N` is the whole law, a list
of rows. The sedenion products `l16` and law `w16` are computed once, and
`block [w, N]` is a law's restriction to the first N labels.
```
.half {.n _; ((n - (n %% 2)) / 2).##};
.bitxor {.a _; .u (a .0); .v (a .1);
  ((u + v) = 0) ? {0} : {(((u %% 2) + (v %% 2)) %% 2) + (2 * (bitxor [half u, half v]))}};
.range {.n _; (n = 0) ? {[]} : {(range ((n - 1).##)) + [((n - 1).##)]}};
.xors ((range 32) & {.u _; (range 32) & {.v _; bitxor [u, v]}});
.xor {.a _; (xors (.0 + (a .0))) (.0 + (a .1))};
.e {.a _; .n (a .0); .i (a .1); ((i [0]) + [1]) + ((((n - i) - 1).##) [0])};
.product {.a _; .d (a .0); ((e [(2 * d), (a .1)]).###) * ((e [(2 * d), (a .2)]).###)};
.law {.d _; (range d) & {.x _; (range d) & {.y _; .p (product [d, x, y]); [p.##, p & {_}]}}};
.signs {.l _; .d (l.#); (range d) & {.x _; .row (l (.0 + x)); (range d) & {.y _;
  ((row (.0 + y)) .1) (.0 + ((xor [x, y]) + d))}}};
.table {.d _; signs (law d)};
.l16 (law 16);
.w16 (signs l16);
.block {.a _; .w (a .0); (range (a .1)) & {.x _; .row (w (.0 + x)); (range (a .1)) & {.y _; row (.0 + y)}}};
.at {.a _; ((a .0) (.0 + (a .1))) (.0 + (a .2))};
.nu {.x _; (x = 0) ? {0} : {1}};
```
`sign` reads only the negative slot of `e_{a⊕c}`, so first the whole product is
checked: every sedenion basis product has Size 1, its one unit load at
`+e_{a⊕c}` or `-e_{a⊕c}`, and no other load. `routed l16` lists the pairs that
break this. A smaller algebra is the corner of a larger one: `corner N` counts
where the law computed at width 2N differs from the corner of `w16`.
```
.routed {.l _; .d (l.#); (range d) &| {.x _; .row (l (.0 + x)); (range d) &| {.y _;
  .p (row (.0 + y)); .loads (p .1); .k (xor [x, y]);
  .one (((p .0) = 1) ? {(((loads (.0 + k)) + (loads (.0 + (k + d)))) = 1) ? {1} : {0}} : {0});
  (one = 1) ? {[]} : {[[x, y]]}}}};
.corner {.d _; .w (table d); .c (block [w16, d]);
  ((range d) &| {.x _; (range d) &| {.y _; ((at [w, x, y]) = (at [c, x, y])) ? {[]} : {[1]}}}).#};
; (routed l16).#
# 0
; corner 8
# 0
```
The quaternions, with `e1 e2 = +e3` and `e2 e1 = -e3`:
```
; block [w16, 4]
# [[0, 0, 0, 0], [0, 1, 0, 1], [0, 1, 1, 0], [0, 0, 1, 1]]
```
## T01: the invariant class 𝒲

A sign law is in 𝒲 when w(b, b) = ν(b), so every imaginary unit squares to
-1, and w(c, a) = w(a, c) ⊕ δν(a, c), where ν(x) is 1 for x ≠ 0 and
δν(a, c) = ν(a) ⊕ ν(c) ⊕ ν(a⊕c). `lawful N` lists the pairs that break either
rule. The rules restrict to every corner, so the sedenion law covers the
smaller ones.
```
.lawful {.d _; .w (block [w16, d]);
  (range d) &| {.x _; (range d) &| {.y _;
    .diag ((x = y) ? {((at [w, x, x]) = (nu x)) ? {0} : {1}} : {0});
    .dnu ((((nu x) + (nu y)) + (nu (xor [x, y]))) %% 2);
    .tr ((((at [w, y, x]) + (at [w, x, y])) + dnu) %% 2);
    ((diag + tr) = 0) ? {[]} : {[[x, y]]}}}};
; (lawful 16).#
# 0
```
## T01: the cable

The curvature of a sign law on a square is the parity of its four corners:
K(w)(a, c; s) = w(a, c) ⊕ w(a⊕s, c) ⊕ w(a, c⊕s) ⊕ w(a⊕s, c⊕s). Doubling from
dimension N to 2N acts on curvature by one successor: the new curvature is the
old one, lifted by dropping the new top bit of each label, plus the reveal
J(a, c; s) = σ([s = 0] ⊕ [rank{a, c, s} = 3]), where σ is the top bit of s.
`curvature w` is the whole relation of a law, stored as `[s][a][b]`; `k16`, the
sedenion relation, is computed once, and `kat [a, b, s]` reads it. A smaller
law's relation is the corner of `k16`.
`cable N` compares the Denum's curvature at 2N with the successor of its
curvature at N, on every triple. It answers two counts of disagreeing triples:
with the reveal, and without it.
```
.curv {.a _; .w (a .0); .x (a .1); .y (a .2); .s (a .3);
  .xs (xor [x, s]); .ys (xor [y, s]);
  ((((at [w, x, y]) + (at [w, xs, y])) + (at [w, x, ys])) + (at [w, xs, ys])) %% 2};
.curvature {.w _; .d (w.#);
  (range d) & {.s _; (range d) & {.x _; (range d) & {.y _; curv [w, x, y, s]}}}};
.k16 (curvature w16);
.kat {.a _; ((k16 (.0 + (a .2))) (.0 + (a .0))) (.0 + (a .1))};
.indep {.a _; .x (a .0); .y (a .1); .z (a .2);
  .zero (((nu x) + (nu y)) + (nu z));
  .same ((x = y) ? {1} : {(x = z) ? {1} : {(y = z) ? {1} : {((xor [x, y]) = z) ? {1} : {0}}}});
  ((zero = 3) ? {(same = 0) ? {1} : {0}} : {0})};
.cable {.n _; .m (2 * n);
  .gaps ((range m) &| {.s _; (range m) &| {.x _; (range m) &| {.y _;
    .sl (s %% n); .xl (x %% n); .yl (y %% n);
    .sigma ((s .>= n) ? {1} : {0});
    .reveal (sigma * ((((sl = 0) ? {1} : {0}) + (indep [xl, yl, sl])) %% 2));
    .gap (((kat [x, y, s]) + (kat [xl, yl, sl])) %% 2);
    [[((gap + reveal) %% 2), gap]]}}});
  [(gaps &| {.g _; ((g .0) = 1) ? {[1]} : {[]}}).#, (gaps &| {.g _; ((g .1) = 1) ? {[1]} : {[]}}).#]};
```
With the reveal, the doubling from the octonions to the sedenions satisfies
K∘CD = S∘K on all 4096 triples. Without it, the comparison fails exactly where
the reveal is 1. That is its `[s = 0]` term on the 16² triples with s = 8,
and its rank-three term once for each of the 168 ordered bases of 𝔽₂³ and each
of the 4 lifts of a and c: 256 + 672 = 928. Below the octonions no three labels
are independent, so only the `[s = 0]` term remains:
```
; cable 8
# [0, 928]
; [cable 1, cable 2, cable 4]
# [[0, 4], [0, 16], [0, 64]]
```
## T02: the first crack

A matched square is a nonzero direction s with an ordered pair of distinct
cosets L = {a, a⊕s} and R = {c, c⊕s}, each named by its smaller label. Its sign
holonomy is positive when its curvature is 0. `census N` answers the number of
matched squares, the number with positive holonomy, and the number of those
with L before R, so that each unordered square is counted once.
```
.squares {.n _;
  (range n) &| {.s _; (s = 0) ? {[]} : {
    (range n) &| {.x _; (x .< (xor [x, s])) ? {
      (range n) &| {.y _; .keep ((y .< (xor [y, s])) ? {(x = y) ? {0} : {1}} : {0});
        (keep = 1) ? {[[s, x, y, kat [x, y, s]]]} : {[]}}} : {[]}}}}};
.positive {.sq _; sq &| {.q _; ((q .3) = 0) ? {[q]} : {[]}}};
.census {.d _; .sq (squares d); .pos (positive sq);
  [sq.#, pos.#, (pos &| {.q _; ((q .1) .< (q .2)) ? {[q]} : {[]}}).#]};
.sq16 (squares 16);
```
The complex numbers, quaternions and octonions have no positive square. The
sedenions have 168 ordered and 84 unordered:
```
; census 2
# [0, 0, 0]
; census 4
# [6, 0, 0]
; census 8
# [84, 0, 0]
; census 16
# [840, 168, 84]
```
T02 says why 168: write s = 8 ⊕ s′. A square is positive exactly when
(s′, a, c) is an ordered basis of 𝔽₂³, and there are 7 · 6 · 4 = 168 of those.
Every positive square crosses the two octonion halves with a basis below it,
and every square whose lower data is a basis is positive:
```
.basis {.q _; ((q .0) .>= 8) ? {indep [((q .0) %% 8), (q .1), (q .2)]} : {0}};
; [((positive sq16) &| {.q _; ((basis q) = 1) ? {[q]} : {[]}}).#, (sq16 &| {.q _; ((basis q) = 1) ? {[q]} : {[]}}).#]
# [168, 168]
```
## T03: a two-term zero divisor

x = e1 + e10 and y = e4 - e15 are nonzero, and their sedenion product is zero.
`pair [n, i, j]` is the width-n list with unit loads at slots i and j, so x
loads slots 1 and 10 and y loads slots 4 and 31, the negative slot of e15.
The product keeps all four of its terms, +e5 and +e14 in the positive half and
-e5 and -e14 in the negative: its Size is 4, nothing cancels. Every direction
is balanced, which is how a Denum observes zero.
```
.pair {.a _; .i (a .1); .j (a .2);
  (range (a .0)) & {.k _; ((k = i) ? {1} : {(k = j) ? {1} : {0}})}};
.zero-divisor {.zx ((pair [32, 1, 10]).###); .zy ((pair [32, 4, 31]).###);
  .zxy ((zx * zy) & {_});
  [(zx * zy).##, (range 16) &| {.k _; .p (zxy (.0 + k)); .m (zxy (.0 + (k + 16)));
    ((p + m) = 0) ? {[]} : {[[k, p, m]]}}]};
; zero-divisor ()
# [4, [[5, 1, 1], [14, 1, 1]]]
