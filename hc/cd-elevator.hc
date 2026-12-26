#!/usr/bin/env hc
```
# The Cayley–Dickson Space Elevator, read from the Denum product

The Denum's signed product is a Cayley–Dickson product: a Denum of width 2N
holds a signed vector of the N-dimensional algebra, direction `a` positive at
slot `a` and negative at slot `a + N`, and `*` multiplies them (spec a23,
Figure 007.31). This file reads the basis sign law off that product and runs
the audited theorems of Explore 016 on it, in the order of the ledger:
https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/latest/issues/016-cayley-dickson-space-elevator/theorems/README.md

Part I is the cable and its first crack. Doubling acts on the curvature of the
sign law by one successor (T01), the first positive square appears in the
sedenions (T02), and a two-term product observes as zero (T03).

Part II is the elevator (T04). The completed curvature relation is disguised by
a permutation of its points. From the disguised relation alone, one repeated
construction recovers its zero, core, tail atoms, floors, addition and shell
moduli, and each recovered object is then checked through the permutation.

The Cayley–Dickson doubling rule itself is supplied, in `hc/denum.hc`, not
derived from counting, as Figure 007.31 states:
https://app.quilt.bio/b/protology/packages/occurrence/figure/tree/latest/issues/007-dial-theory/007.31-Unsigned-Denum-Realization-of-the-Cayley-Dickson-Ladder.md
Explore 017.11 ran T01–T03 in HC on tables it built by its own doubling:
https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/latest/issues/017-cayley-dickson-space-elevator-explained-linearly/017.11-Research-executed-classical-CD-HC-elevator-and-first-crack.md
Here every sign comes from the ranked Denum product `*` that HC ships. All measured signs and
census counts are computed from the shipped Denum product; expected values are
supplied independently by the audited theorems.

# Part I: the cable

## The sign law

Labels are combined by XOR. `bitxor` computes it, and `xor` looks it up in a
table of every pair below 32, computed once. That table bounds this file to 32
points, the most the elevator below needs.

`e [n, i]` is the basis list of width `n` with a single load at slot `i`, and
its `.###` is that basis Denum. `product [N, a, c]` multiplies `e_a` by `e_c` in
dimension N. `law N` multiplies every pair once and keeps each product's Size
and loads. `signs` reads w(a, c) from them: 0 when the product lands on
`+e_{a⊕c}`, 1 when it lands on `-e_{a⊕c}`, as a list of rows. The products are
computed once at each width the Denum supports: `laws` holds dimensions 2, 4
and 8, and `l16` the sedenions, with sign laws `lows` and `w16`. `block [w, N]`
is a law's restriction to the first N labels.
```
.half {.n _; ((n - (n %% 2)) / 2).#};
.bitxor {.a _; .u (a .0); .v (a .1);
  ((u + v) = 0) ? {0} : {(((u %% 2) + (v %% 2)) %% 2) + (2 * (bitxor [half u, half v]))}};
.range {.n _; (n = 0) ? {[]} : {(range ((n - 1).#)) + [((n - 1).#)]}};
.xors ((range 32) & {.u _; (range 32) & {.v _; bitxor [u, v]}});
.xor {.a _; (xors (.0 + (a .0))) (.0 + (a .1))};
.e {.a _; .n (a .0); .i (a .1); ((i [0]) + [1]) + ((((n - i) - 1).#) [0])};
KD <- './hc/denum.hc';
.rank-of {.n _; (n .<= 2) ? {1} : {1 + (rank-of ((n / 2).#))}};
.product {.a _; .d (a .0); .r (rank-of (2 * d));
  (KD.Denum ((e [(2 * d), (a .1)]) | [.*% r;])) * (KD.Denum ((e [(2 * d), (a .2)]) | [.*% r;]))};
.law {.d _; (range d) & {.x _; (range d) & {.y _; .p (product [d, x, y]); [p.##, p & {_}]}}};
.signs {.l _; .d (l.#); (range d) & {.x _; .row (l (.0 + x)); (range d) & {.y _;
  ((row (.0 + y)) .1) (.0 + ((xor [x, y]) + d))}}};
.laws ([2, 4, 8] & {law _});
.lows (laws & {signs _});
.l16 (law 16);
.w16 (signs l16);
.block {.a _; .w (a .0); (range (a .1)) & {.x _; .row (w (.0 + x)); (range (a .1)) & {.y _; row (.0 + y)}}};
.at {.a _; ((a .0) (.0 + (a .1))) (.0 + (a .2))};
.nu {.x _; (x = 0) ? {0} : {1}};
```
`signs` reads only the negative slot of `e_{a⊕c}`, so first the whole product
is checked: at every width, every basis product has Size 1, its one unit load
at `+e_{a⊕c}` or `-e_{a⊕c}`, and no other load. `routed` lists the pairs that
break this. A smaller algebra is the corner of a larger one: `corner w` counts
where a law computed at its own width differs from the corner of `w16`. The
checks below read the sedenion law and its corners.
```
.routed {.l _; .d (l.#); (range d) &| {.x _; .row (l (.0 + x)); (range d) &| {.y _;
  .p (row (.0 + y)); .loads (p .1); .k (xor [x, y]);
  .one (((p .0) = 1) ? {(((loads (.0 + k)) + (loads (.0 + (k + d)))) = 1) ? {1} : {0}} : {0});
  (one = 1) ? {[]} : {[[x, y]]}}}};
.corner {.w _; .d (w.#); .c (block [w16, d]);
  ((range d) &| {.x _; (range d) &| {.y _; ((at [w, x, y]) = (at [c, x, y])) ? {[]} : {[1]}}}).#};
; (laws + [l16]) & {(routed _).#}
# [0, 0, 0, 0]
; lows & {corner _}
# [0, 0, 0]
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
https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/latest/issues/016-cayley-dickson-space-elevator/theorems/T01-cayley-dickson-curvature-intertwining.md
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
σ J(a, c; s), where σ is the top bit of s and J(a, c; s) = [s = 0] ⊕
[rank{a, c, s} = 3].

`curvature w` is the whole relation of a law, stored as `[s][a][b]`. `k16`, the
sedenion relation, is computed once, and `kat [a, b, s]` reads it. A smaller
law's relation is the corner of `k16`. `J` is the reveal on 16 labels, also
computed once. `cable N` compares the Denum's curvature at 2N with the
successor of its curvature at N, on every triple. It answers two counts of
disagreeing triples: with the reveal, and without it.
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
.J ((range 16) & {.s _; (range 16) & {.a _; (range 16) & {.b _;
  (((s = 0) ? {1} : {0}) + (indep [a, b, s])) %% 2}}});
.cable {.n _; .m (2 * n);
  .gaps ((range m) &| {.s _; (range m) &| {.x _; (range m) &| {.y _;
    .sl (s %% n); .xl (x %% n); .yl (y %% n);
    .reveal (((s .>= n) ? {1} : {0}) * (((J (.0 + sl)) (.0 + xl)) (.0 + yl)));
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
with L before R, so that each unordered square is counted once. `squares N`
lists them, and the sedenion squares `sq16` are listed once.
https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/latest/issues/016-cayley-dickson-space-elevator/theorems/T02-first-sedenion-crack.md
```
.squares {.n _;
  (range n) &| {.s _; (s = 0) ? {[]} : {
    (range n) &| {.x _; (x .< (xor [x, s])) ? {
      (range n) &| {.y _; .keep ((y .< (xor [y, s])) ? {(x = y) ? {0} : {1}} : {0});
        (keep = 1) ? {[[s, x, y, kat [x, y, s]]]} : {[]}}} : {[]}}}}};
.positive {.sq _; sq &| {.q _; ((q .3) = 0) ? {[q]} : {[]}}};
.census {.sq _; .pos (positive sq);
  [sq.#, pos.#, (pos &| {.q _; ((q .1) .< (q .2)) ? {[q]} : {[]}}).#]};
.sq16 (squares 16);
```
The complex numbers, quaternions and octonions have no positive square. The
sedenions have 168 ordered and 84 unordered:
```
; census (squares 2)
# [0, 0, 0]
; census (squares 4)
# [6, 0, 0]
; census (squares 8)
# [84, 0, 0]
; census sq16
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
https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/latest/issues/016-cayley-dickson-space-elevator/theorems/T03-two-term-zero-divisor-incidence.md
```
.pair {.a _; .i (a .1); .j (a .2);
  (range (a .0)) & {.k _; ((k = i) ? {1} : {(k = j) ? {1} : {0}})}};
.zero-divisor {.zx (KD.Denum ((pair [32, 1, 10]) | [.*% 5;])); .zy (KD.Denum ((pair [32, 4, 31]) | [.*% 5;]));
  .zxy ((zx * zy) & {_});
  [((zxy &| {_ [1]}).#), (range 16) &| {.k _; .p (zxy (.0 + k)); .m (zxy (.0 + (k + 16)));
    ((p + m) = 0) ? {[]} : {[[k, p, m]]}}]};
; zero-divisor ()
# [4, [[5, 1, 1], [14, 1, 1]]]
```
# Part II: the elevator

T04 says that the completed curvature relation H, given alone, without a zero,
coordinates, addition or floors, reconstructs all of them:
https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/latest/issues/016-cayley-dickson-space-elevator/theorems/T04-bare-relation-reconstructs-its-floors.md
The definitions below follow the audited proof spine of Explore 016.07:
https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/latest/issues/016-cayley-dickson-space-elevator/016.07-Research-independent-bare-infinite-self-reconstruction-audit.md

## The completed relation, disguised

The Denum is ruled to reach the sedenions and no further (spec a23, 15c §1),
so its relation `k16` covers V₄: the Fano core and one tail atom. One step of
the successor, the supplied rule T01 checks above, completes it to V₅, 32
points with two tail atoms, so that the elevator has two rungs to climb. The
lower 16 points carry the Denum's own relation, and the upper sheet adds the
reveal J. Model coordinates are used here, to build the relation, and nowhere
in the reconstruction.

The relation is then disguised. `pi` sends model point x to (13x + 7) mod 32:
it moves the zero to 7, the tail atoms to 15 and 23, and scatters the core
across both sheets. `bare` is the completed relation on the disguised points,
`bare[s][a][b] = H(π⁻¹a, π⁻¹b, π⁻¹s)`. The reconstruction sees only `bare`.

The helpers `index`, `has`, `without`, `meet` and `image` handle finite lists
of points and compare them only by equality.
```
.index {.a _; .x (a .0); .l (a .1); ((range (l.#)) &| {.k _; ((l (.0 + k)) = x) ? {[k]} : {[]}}) .0};
.has {.a _; .x (a .0); ((a .1) &| {.y _; (y = x) ? {[1]} : {[]}}).#};
.without {.a _; .b (a .1); (a .0) &| {.x _; ((has [x, b]) = 0) ? {[x]} : {[]}}};
.meet {.a _; .X (a .0); .l (a .1); X &| {.x _; ((l &| {.r _; ((has [x, r]) = 0) ? {[1]} : {[]}}).#) = 0 ? {[x]} : {[]}}};
.image {.a _; (a .2) (.0 + (index [(a .0), (a .1)]))};
.pi ((range 32) & {.x _; ((13 * x) + 7) %% 32});
.unpi ((range 32) & {.y _; index [y, pi]});
.lower ((range 32) & {.x _; (unpi (.0 + x)) %% 16});
.bare ((range 32) & {.s _; .s0 (unpi (.0 + s)); .sl (s0 %% 16); .sig ((s0 .>= 16) ? {1} : {0});
  .ks (k16 (.0 + sl)); .js (J (.0 + sl));
  (range 32) & {.a _; .al (lower (.0 + a)); .ka (ks (.0 + al)); .ja (js (.0 + al));
    (range 32) & {.b _; .bl (lower (.0 + b)); ((ka (.0 + bl)) + (sig * (ja (.0 + bl)))) %% 2}}});
```
## The pipeline

The reconstruction is a short pipeline:

H → zero → radicals → flat locus and defects → tail flag → one rung, repeated
→ addition → shell residuals.

Its compression is the radical family R_s. Once the zero is known, the
radicals alone give the flat locus, the defects, the tail flag, the atoms and
every sheet pairing. H itself is consulted again only for Fano incidence and
the shell residuals. That the radicals determine these objects is what the
proof spine shows; it is not a claim that they determine H.

**The zero** is the direction s whose diagonal H(a, a, s) is 0 at every a.
`zeros h` lists every such direction, so uniqueness is checked. **The radical**
R_s is the set of rows a on which the polarization B_s(a, b) = H(a, b, s) ⊕
H(a, z, s) ⊕ H(z, b, s) ⊕ H(z, z, s) vanishes for every b. `radicals [h, z]`
reads each row of H against the zero row directly, without building B.
```
.zeros {.h _; .X (range (h.#));
  X &| {.s _; .hs (h (.0 + s)); ((X &| {.a _; (((hs (.0 + a)) (.0 + a)) = 1) ? {[1]} : {[]}}).# = 0) ? {[s]} : {[]}}};
.radicals {.a _; .h (a .0); .z (a .1); .X (range (h.#));
  h & {.hs _; .zrow (hs (.0 + z)); .zz (zrow (.0 + z));
    X &| {.p _; .row (hs (.0 + p)); .c (((row (.0 + z)) + zz) %% 2);
      ((X &| {.q _; ((((row (.0 + q)) + (zrow (.0 + q))) + c) %% 2 = 0) ? {[]} : {[1]}}).# = 0) ? {[p]} : {[]}}}};
.h bare;
.X (range (h.#));
.H {.a _; ((h (.0 + (a .2))) (.0 + (a .0))) (.0 + (a .1))};
.Z (zeros h);
.z (Z .0);
.R (radicals [h, z]);
; Z
# [7]
```
**The flat locus** A is the set of nonzero directions whose radical is
everything. In this sector it is the seven nonzero core points and one atom per
rung, so the number of rungs n is |A| − 7. **The defect** c(s) = |A ∖ R_s|
counts the flat directions a nonflat radical misses, and it is j + 2 at level j
over a flat lower part. **The tail flag** T_j is the intersection of the
radicals with defect j + 2, and the finite cut ends it with {0}. **The atom**
v_j is the flat point in T_j ∖ T_{j+1}, and **the core** U is the zero with the
flat points outside T₄. `atomsets` keeps every candidate, so uniqueness is
checked.
```
.A (X &| {.s _; (s = z) ? {[]} : {(((R (.0 + s)).#) = (X.#)) ? {[s]} : {[]}}});
.nonflat (without [X, [z] + A]);
.defect {.s _; (without [A, R (.0 + s)]).#};
.n (((A.#) - 7).#);
.flag (((range n) & {.i _; meet [X, nonflat &| {.s _; ((defect s) = (i + 6)) ? {[R (.0 + s)]} : {[]}}]}) + [[z]]);
.atomsets ((range n) & {.i _; (without [flag (.0 + i), flag (.0 + (i + 1))]) &| {.x _; ((has [x, A]) = 1) ? {[x]} : {[]}}});
.atoms (atomsets & {_ .0});
.U ([z] + (without [A, flag .0]));
; [n, flag, atomsets, U]
# [2, [[7, 15, 23, 31], [7, 23], [7]], [[15], [23]], [7, 1, 2, 8, 14, 20, 21, 27]]
```
## One rung, repeated

A rung takes a floor and its tail space and pairs each point r of the floor
with a point of the next sheet. τ(0) is the rung's atom. For any other r, τ(r)
is the nonflat direction whose radical holds the tail space and meets the floor
in exactly {0, r}. The next floor is the floor and its image. `rung [floor, i]`
answers every candidate for each r, and `climb` repeats the rung from the core
until the n rungs are used. Each rung records its floor, its candidates and its
pairing, and the top floor is the last rung's floor with its image.
```
.rung {.a _; .floor (a .0); .i (a .1); .t (flag (.0 + i));
  floor & {.r _; (r = z) ? {[atoms (.0 + i)]} : {
    nonflat &| {.s _; .rs (R (.0 + s));
      .outside ((without [t, rs]).#);
      .meets (rs &| {.x _; ((has [x, floor]) = 1) ? {[x]} : {[]}});
      .two (((meets.#) = 2) ? {(has [z, meets]) + (has [r, meets])} : {0});
      ((outside = 0) ? {(two = 2) ? {[s]} : {[]}} : {[]})}}}};
.climb {.a _; .floor (a .0); .i (a .1);
  (i = n) ? {[]} : {.c (rung [floor, i]); .tau (c & {_ .0});
    [[floor, c, tau]] + (climb [floor + tau, (i + 1)])}};
.rungs (climb [U, 0]);
.last (rungs (.0 + ((n - 1).#)));
.top ((last .0) + (last .2));
```
Every candidate set has one member, every image misses its floor, and no two
points share an image: each rung is a bijection onto a disjoint sheet. The top
floor is every point.
```
.faults {.rg _; .floor (rg .0); .tau (rg .2);
  [((rg .1) &| {.c _; ((c.#) = 1) ? {[]} : {[c]}}).#,
   (tau &| {.t _; ((has [t, floor]) = 0) ? {[]} : {[t]}}).#,
   ((range (tau.#)) &| {.k _; ((index [(tau (.0 + k)), tau]) = k) ? {[]} : {[k]}}).#]};
; [rungs & {faults _}, (without [X, top]).#, top.#]
# [[[0, 0, 0], [0, 0, 0]], 0, 32]
```
## Addition

At the first rung, H(a, b, τ(s)) ⊕ H(a, b, s) is Fano incidence: it is 0
exactly when a, b, s are dependent. The sum of distinct nonzero core points x
and y is the one other nonzero core point w with incidence 0. `fanot` keeps
every candidate.

Above the core, a point is a core point lifted through some of the rungs. `down`
peels a point back through the rungs, answering its core index and the rungs
it was lifted through as bits. Sums add the core parts by Fano and the lifts
bitwise, which is the sheet rule τ^ε(r) ⊕ τ^η(t) = τ^{ε⊕η}(r ⊕ t). `plus`
reads the Fano table and every point's peeled form, each computed once.
```
.fano {.a _; .x (a .0); .y (a .1); .t1 ((rungs .0) .2);
  (x = z) ? {[y]} : {(y = z) ? {[x]} : {(x = y) ? {[z]} : {
    (without [U, [z, x, y]]) &| {.w _; (((H [x, y, w]) + (H [x, y, image [w, U, t1]])) %% 2 = 0) ? {[w]} : {[]}}}}}};
.fanot (U & {.x _; U & {.y _; fano [x, y]}});
.coresum (fanot & {.row _; row & {.c _; index [(c .0), U]}});
.down {.a _; .p (a .0); .i (a .1);
  (i = 0) ? {[index [p, U], 0]} : {
    .rg (rungs (.0 + ((i - 1).#))); .e (has [p, rg .2]);
    .d (down [((e = 1) ? {image [p, rg .2, rg .0]} : {p}), ((i - 1).#)]);
    [d .0, (d .1) + (e * ((2 ** ((i - 1).#)).#))]}};
.info (X & {.p _; down [p, n]});
.keys (info & {.c _; (c .0) + (8 * (c .1))});
.labelled ((range (X.#)) & {.k _; index [k, keys]});
.plus {.a _; .p (info (.0 + (a .0))); .q (info (.0 + (a .1)));
  labelled (.0 + (((coresum (.0 + (p .0))) (.0 + (q .0))) + (8 * (xor [(p .1), (q .1)]))))};
; (fanot &| {.row _; row &| {.c _; ((c.#) = 1) ? {[]} : {[c]}}}).#
# 0
```
## Shell residuals

The shell residual of a rung, Δ(a, b, s) = H(a, b, τ(s)) ⊕ H(a, b, s) ⊕
I(a, b, s), compares a floor with the one above it, where I is rank three under
the recovered addition. Its class modulo affine functions is that rung's shell
modulus. `residual i` lists the triples where rung i's residual is not 0.

The first rung, from the octonion core to the sedenion floor, involves only the
Denum's relation: its residual checks the shipped product, whose doubling is
the classical, undeformed successor. The second rung's upper sheet was built by
the supplied successor, so its residual checks that construction. Both vanish:
the shell modulus is q = 0.
```
.rank3 {.a _; .x (a .0); .y (a .1); .s (a .2);
  .zs ((((x = z) ? {1} : {0}) + ((y = z) ? {1} : {0})) + ((s = z) ? {1} : {0}));
  (zs = 0) ? {(x = y) ? {0} : {(x = s) ? {0} : {(y = s) ? {0} : {((plus [x, y]) = s) ? {0} : {1}}}}} : {0}};
.residual {.i _; .rg (rungs (.0 + i)); .F (rg .0); .tau (rg .2);
  (without [F, [z]]) &| {.s _; .ts (image [s, F, tau]);
    F &| {.x _; F &| {.y _; ((((H [x, y, ts]) + (H [x, y, s])) + (rank3 [x, y, s])) %% 2 = 0) ? {[]} : {[[x, y, s]]}}}}};
; (range n) & {(residual _).#}
# [0, 0]
```
## Through the permutation

Only now does the disguise come off. `model p` is the model point behind p. The
recovered zero and atoms are the model's 0, 8 and 16. Every point's peeled form
is its model bits: the core part is the model point mod 8, and the lifts are its
bits 3 and 4. The recovered addition is model XOR. `misplaced` lists the points
whose peeled form differs, and `missum` the pairs, all 1024 of them, whose sum
does.
```
.model {.p _; unpi (.0 + p)};
.misplaced (X &| {.p _; .m (model p); .c (info (.0 + p));
  ((((model (U (.0 + (c .0)))) = (m %% 8)) ? {((c .1) = (((m - (m %% 8)) / 8).#)) ? {0} : {1}} : {1}) = 0) ? {[]} : {[p]}});
.missum (X &| {.x _; X &| {.y _; ((model (plus [x, y])) = (xor [model x, model y])) ? {[]} : {[[x, y]]}}});
; [model z, atoms & {model _}, misplaced, missum]
# [0, [8, 16], [], []]
```
The recovered core carries the Denum's own octonion floor. On U, H agrees with
the curvature of the octonion sign law, the one the Denum product computed at
width 16. `floor` lists the triples that disagree.
```
.k8 (curvature (lows .2));
.floor (U &| {.s _; U &| {.x _; U &| {.y _;
  ((H [x, y, s]) = (((k8 (.0 + (model s))) (.0 + (model x))) (.0 + (model y)))) ? {[]} : {[[x, y, s]]}}}});
; floor.#
# 0
```
## Symmetry

The reconstruction bounds the symmetries from above. A permutation of the points
that preserves H preserves everything defined from H: the zero, the radicals,
the defects, the flag, each atom, the core, every pairing and the addition. So
it is additive, fixes both atoms, maps the core to itself and commutes with
each τ. It is therefore determined by its action on the core, a linear bijection
of 𝔽₂³, and there are at most 168.

There are at least 168. In model coordinates, `linear [g1, g2, g4]` is the map
of V₄ that sends the core basis 1, 2, 4 to g1, g2, g4 and fixes the tail.
`breaks φ` counts the triples of the Denum's relation that φ does not preserve.
A cycle of order 7 and a transvection both preserve it. The successor commutes
with every such map, because rank is linear-invariant and the tail bit is
fixed, so they preserve the completed relation too. `generate` closes them
under composition, and they generate all 168 elements of GL(3,2). So the
symmetry group is GL(3,2), the stabilizer of q = 0, as T04 states. 168 is also
the number of ordered bases of 𝔽₂³, the same count as the positive squares of
the first crack.
```
.on {.a _; .g (a .0); .x (a .1);
  (xor [xor [(((x %% 2) = 1) ? {g .0} : {0}), ((((half x) %% 2) = 1) ? {g .1} : {0})], ((x .>= 4) ? {g .2} : {0})]).#};
.linear {.g _; (range 16) & {.x _; .c (x %% 8); (xor [on [g, c], ((x - c).#)]).#}};
.breaks {.phi _; .P (range 16); (P &| {.s _; .fs (phi (.0 + s)); P &| {.a _; .fa (phi (.0 + a)); P &| {.b _;
  ((kat [a, b, s]) = (kat [fa, phi (.0 + b), fs])) ? {[]} : {[1]}}}}).#};
.key {.t _; ((64 * (t .0)) + (8 * (t .1))) + (t .2)};
.generate {.gens _;
  .grow {.a _; .seen (a .0); .front (a .1);
    ((front.#) = 0) ? {seen} : {
      .cands (front &| {.f _; gens & {.g _; f & {.x _; on [g, x]}}});
      .ck (cands & {key _}); .sk (seen & {key _});
      .fresh ((range (cands.#)) &| {.k _; .kc (ck (.0 + k));
        ((has [kc, sk]) = 0) ? {((index [kc, ck]) = k) ? {[cands (.0 + k)]} : {[]}} : {[]}});
      grow [seen + fresh, fresh]}};
  grow [[[1, 2, 4]], [[1, 2, 4]]]};
; [breaks (linear [2, 4, 3]), breaks (linear [1, 2, 5]), (generate [[2, 4, 3], [1, 2, 5]]).#]
# [0, 0, 168]
```
## T05 and T06

T05 and its automorphism theorem T06 govern a different promised sector, the
zero-base projective family, as the ledger's caution 4 records:
https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/latest/issues/016-cayley-dickson-space-elevator/theorems/T05-generalized-projective-space-elevator.md
https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/latest/issues/016-cayley-dickson-space-elevator/theorems/T06-automorphisms-stabilize-shell-moduli.md
That family's relation vanishes identically on its core directions, so its
totally flat set U* = {s : H(a, b, s) = 0 for all a, b} has 2^m points with
m ≥ 3. A totally flat direction has a zero diagonal, and `zeros` found only one
such direction, so here U* = {0}. The Cayley–Dickson relation lies in T04's
fixed-Fano sector, not in T05's, and the applicable automorphism statement is
T04's, checked above.
```
