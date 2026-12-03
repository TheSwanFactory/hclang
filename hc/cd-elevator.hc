#!/usr/bin/env hc
```
# The Cayley–Dickson Space Elevator, run on the Denum product

`hc/cd-cable.hc` checks the cable: Cayley–Dickson doubling acts on the
curvature of the Denum's sign law by one successor (T01). This file rides the
elevator. It builds the completed curvature relation H from the Denum product,
then forgets every coordinate and reconstructs, from H alone, the zero, the
Fano core, the ordered tail atoms, every floor, the sheet pairings, the
addition law and the shell moduli, as T04 says it can:
https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/latest/issues/016-cayley-dickson-space-elevator/theorems/T04-bare-relation-reconstructs-its-floors.md

The definitions follow the audited proof spine of Explore 016.07, which also
states the conventions used here:
https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/latest/issues/016-cayley-dickson-space-elevator/016.07-Research-independent-bare-infinite-self-reconstruction-audit.md
The theorem ledger is the specification:
https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/latest/issues/016-cayley-dickson-space-elevator/theorems/README.md

Every step below is a definition in H and the objects already recovered. Labels
are only names for points. No XOR, no label arithmetic and no supplied zero
enter the reconstruction. Coordinates appear only afterwards, to check what was
recovered.

## Where the relation comes from, and where it stops

The Denum product is ruled to reach the sedenions and no further: arithmetic
refuses more than 32 completed slots (spec a23, 15c §1). Its relation is
therefore H on V₄, the 16 sedenion labels: the Fano core and one tail atom.
One step of T01's successor S(H) = Lift(H) ⊕ J completes it to V₅, the 32
labels of the next floor, so that two tail atoms exist and their order can be
recovered. `hc/cd-cable.hc` checks that S agrees with the Denum doubling at
every floor the Denum reaches.

T04 is a theorem about the infinite direct limit, whose predicates quantify
over all of X. Here they are evaluated on the finite cut V₅. For every level up
to 5, the witnesses 016.07 uses lie inside V₅, so the cut is exact there. The
cut knows nothing above level 5, so the tail space beyond it is taken to be
{0}.

## Construction

`relation w` is the curvature of a sign law w, stored as `[s][a][b]`. The law
is the cable's `w16`, read once from the Denum product. `successor [H, J]` doubles a relation: the lower sheet is the
old relation, and the upper sheet adds the reveal J(a, b; s) = [s = 0] ⊕
[rank{a, b, s} = 3].
```
Cable <- './hc/cd-cable.hc';
.range (Cable.range);
.xor (Cable.xor);
.half (Cable.half);
.table (Cable.table);
.curv (Cable.curv);
.indep (Cable.indep);
.relation {.w _; .d (w.#);
  (range d) & {.s _; (range d) & {.a _; (range d) & {.b _; curv [w, a, b, s]}}}};
.reveal {.d _; (range d) & {.s _; (range d) & {.a _; (range d) & {.b _;
  (((s = 0) ? {1} : {0}) + (indep [a, b, s])) %% 2}}}};
.successor {.h _; .n (h.#); .j (reveal n);
  (range (2 * n)) & {.s _; .sl (s %% n); .sig ((s .>= n) ? {1} : {0});
    (range (2 * n)) & {.a _; .al (a %% n);
      (range (2 * n)) & {.b _; .bl (b %% n);
        .low (((h (.0 + sl)) (.0 + al)) (.0 + bl));
        .rev (((j (.0 + sl)) (.0 + al)) (.0 + bl));
        (low + (sig * rev)) %% 2}}}};
.h4 (relation (Cable.w16));
.h5 (successor h4);
```
## Reconstruction from H alone

From here on, the only inputs are the points X and the relation H. The
helpers `has`, `without`, `ones`, `index` and `image` handle finite lists of
points and compare them only by equality.
```
.X (range (h5.#));
.H {.a _; ((h5 (.0 + (a .2))) (.0 + (a .0))) (.0 + (a .1))};
.has {.a _; .x (a .0); ((a .1) &| {.y _; (y = x) ? {[1]} : {[]}}).#};
.without {.a _; .b (a .1); (a .0) &| {.x _; ((has [x, b]) = 0) ? {[x]} : {[]}}};
.ones {.l _; (l &| {.v _; (v = 1) ? {[1]} : {[]}}).#};
.index {.a _; .x (a .0); .l (a .1); ((range (l.#)) &| {.k _; ((l (.0 + k)) = x) ? {[k]} : {[]}}) .0};
.image {.a _; (a .2) (.0 + (index [(a .0), (a .1)]))};
```
**The zero** is the one direction s whose diagonal H(a, a, s) is 0 at every a.
`zeros` lists every such direction, and there is exactly one.
**Polarization** at that zero, B_s(a, b) = H(a, b, s) ⊕ H(a, z, s) ⊕ H(z, b, s)
⊕ H(z, z, s), cancels every endpoint-separable term. **The flat locus** A is
the set of nonzero directions whose B_s vanishes, and **the radical** R_s is the
set of rows a on which B_s vanishes.
```
.zeros (X &| {.s _; ((ones (X & {.a _; H [a, a, s]})) = 0) ? {[s]} : {[]}});
.z (zeros .0);
.B (X & {.s _; .hs (h5 (.0 + s)); .zs (hs (.0 + z));
  X & {.a _; .ha (hs (.0 + a)); .az (ha (.0 + z));
    X & {.b _; ((((ha (.0 + b)) + az) + (zs (.0 + b))) + (zs (.0 + z))) %% 2}}});
.R (B & {.bs _; X &| {.a _; ((ones (bs (.0 + a))) = 0) ? {[a]} : {[]}}});
.A (X &| {.s _; (s = z) ? {[]} : {(((R (.0 + s)).#) = (X.#)) ? {[s]} : {[]}}});
.nonflat (without [X, [z] + A]);
; zeros
# [0]
; A
# [1, 2, 3, 4, 5, 6, 7, 8, 16]
```
**The defect** c(s) = |A ∖ R_s| of a nonflat direction counts the flat
directions its radical misses. It is j + 2 for a direction at level j whose
lower part is flat, and j + 3 when the lower part is nonflat. The levels are a
count, not a label. `defects` counts the nonflat directions with defect 6, 7
and 8:
```
.defect {.s _; (without [A, R (.0 + s)]).#};
.defects ([6, 7, 8] & {.c _; (nonflat &| {.s _; ((defect s) = c) ? {[s]} : {[]}}).#});
; defects
# [7, 8, 7]
```
**The tail flag.** T_j is the intersection of the radicals of the directions
with defect j + 2. Its atom v_j is the one flat point in T_j ∖ T_{j+1}, and
**the core** U is the zero with the flat points outside T₄.
```
.meet {.l _; X &| {.x _; ((l &| {.r _; ((has [x, r]) = 0) ? {[1]} : {[]}}).#) = 0 ? {[x]} : {[]}}};
.tail {.j _; meet (nonflat &| {.s _; ((defect s) = (j + 2)) ? {[R (.0 + s)]} : {[]}})};
.flag [tail 4, tail 5, [z]];
.atom {.j _; .t (flag (.0 + ((j - 4).##)));
  ((without [t, flag (.0 + ((j - 3).##))]) &| {.x _; ((has [x, A]) = 1) ? {[x]} : {[]}}) .0};
.U ([z] + (without [A, flag .0]));
; [flag .0, flag .1]
# [[0, 8, 16, 24], [0, 16]]
; [atom 4, atom 5]
# [8, 16]
; U
# [0, 1, 2, 3, 4, 5, 6, 7]
```
**The sheet pairing** τ_j sends the zero to v_j, and each other r of the floor
below to the one nonflat direction s whose radical holds T_j and meets that
floor in exactly {0, r}. `candidates [j, floor]` lists every direction that
qualifies for each r, so uniqueness is checked, not assumed. **The floors** are
V₃ = U and V_j = V_{j−1} ∪ τ_j(V_{j−1}).
```
.candidates {.a _; .j (a .0); .lower (a .1); .t (flag (.0 + ((j - 4).##)));
  lower & {.r _; (r = z) ? {[atom j]} : {
    nonflat &| {.s _; .rs (R (.0 + s));
      .outside ((without [t, rs]).#);
      .meets (rs &| {.x _; ((has [x, lower]) = 1) ? {[x]} : {[]}});
      .two (((meets.#) = 2) ? {(has [z, meets]) + (has [r, meets])} : {0});
      ((outside = 0) ? {(two = 2) ? {[s]} : {[]}} : {[]})}}}};
.c4 (candidates [4, U]);
.tau4 (c4 & {_ .0});
.V4 (U + tau4);
.c5 (candidates [5, V4]);
.tau5 (c5 & {_ .0});
.V5 (V4 + tau5);
; ((c4 + c5) &| {.c _; ((c.#) = 1) ? {[]} : {[c]}}).#
# 0
; tau4
# [8, 9, 10, 11, 12, 13, 14, 15]
; tau5
# [16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31]
; [(without [X, V5]).#, (without [V5, X]).#]
# [0, 0]
```
**Addition.** At the first rung, H(a, b, τ₄(s)) ⊕ H(a, b, s) is Fano
incidence: it is 0 exactly when a, b, s are dependent. The sum of distinct
nonzero x and y is the one other nonzero core point w with incidence 0.
Addition then extends sheet by sheet: a point is a core point lifted through
τ₄ and τ₅, and sums add the lifts bitwise. `fano` answers the list of
candidates, so uniqueness is checked here too.
```
.fano {.a _; .x (a .0); .y (a .1);
  (x = z) ? {[y]} : {(y = z) ? {[x]} : {(x = y) ? {[z]} : {
    (without [U, [z, x, y]]) &| {.w _;
      (((H [x, y, w]) + (H [x, y, image [w, U, tau4]])) %% 2 = 0) ? {[w]} : {[]}}}}}};
.coord {.p _;
  .e5 (has [p, tau5]); .p4 ((e5 = 1) ? {image [p, tau5, V4]} : {p});
  .e4 (has [p4, tau4]); .c ((e4 = 1) ? {image [p4, tau4, U]} : {p4});
  [c, e4, e5]};
.point {.a _; .p4 (((a .1) = 1) ? {image [(a .0), U, tau4]} : {a .0});
  ((a .2) = 1) ? {image [p4, V4, tau5]} : {p4}};
.plus {.a _; .p (coord (a .0)); .q (coord (a .1));
  point [(fano [(p .0), (q .0)]) .0, ((p .1) + (q .1)) %% 2, ((p .2) + (q .2)) %% 2]};
; (U &| {.x _; U &| {.y _; (((fano [x, y]).#) = 1) ? {[]} : {[[x, y]]}}}).#
# 0
```
**The shell residual** Δ_d(a, b, s) = H(a, b, τ_{d+1}(s)) ⊕ H(a, b, s) ⊕
I_d(a, b, s) compares each floor with the one above it. Here I_d is rank three,
computed with the recovered addition. Its class modulo affine functions is the
shell modulus q_d. `residual [floor, pairing]` lists the triples where it is
not 0.
```
.rank3 {.a _; .x (a .0); .y (a .1); .s (a .2);
  .zeros ((((x = z) ? {1} : {0}) + ((y = z) ? {1} : {0})) + ((s = z) ? {1} : {0}));
  (zeros = 0) ? {(x = y) ? {0} : {(x = s) ? {0} : {(y = s) ? {0} : {
    ((plus [x, y]) = s) ? {0} : {1}}}}} : {0}};
.residual {.a _; .lower (a .0); .up (a .1);
  (without [lower, [z]]) &| {.s _; .ts (image [s, lower, up]);
    lower &| {.x _; lower &| {.y _;
      ((((H [x, y, ts]) + (H [x, y, s])) + (rank3 [x, y, s])) %% 2 = 0) ? {[]} : {[[x, y, s]]}}}}};
```
The residual from the octonion core to the sedenion floor involves only the
relation the Denum computed. It vanishes: the Denum's doubling is the
classical, undeformed successor at its first rung. The next residual vanishes
by construction, since V₅ is the successor of V₄ with no shell term, so the
shell modulus is q = 0:
```
; (residual [U, tau4]).#
# 0
```
## The reconstruction against the original floors

Only now do coordinates come back. Each point's recovered coordinates are its
label's bits: the core part is the label mod 8, and the sheet bits are the
label's bits 3 and 4. The Fano sum is XOR on the core. Recovered addition acts
on coordinates bit by bit beyond the core, so together these make it XOR
everywhere. `misplaced` lists the points whose coordinates differ, and
`missum` the core pairs whose sum does.
```
.misplaced (X &| {.p _; .c (coord p); .bits [p %% 8, ((p %% 16) .>= 8) ? {1} : {0}, (p .>= 16) ? {1} : {0}];
  ((((c .0) = (bits .0)) ? {((c .1) = (bits .1)) ? {((c .2) = (bits .2)) ? {0} : {1}} : {1}} : {1}) = 0) ? {[]} : {[p]}});
.missum (U &| {.x _; U &| {.y _; (((fano [x, y]) .0) = (xor [x, y])) ? {[]} : {[[x, y]]}}});
; [misplaced, missum]
# [[], []]
```
The recovered core carries the Denum's own octonion floor. On U, H agrees with
the curvature of the octonion sign law, computed by a separate Denum product at
width 16. `floor [points, relation]` lists the triples that disagree.
```
.floor {.a _; .l (a .0); .h (a .1);
  l &| {.s _; l &| {.x _; l &| {.y _;
    .original (((h (.0 + (index [s, l]))) (.0 + (index [x, l]))) (.0 + (index [y, l])));
    ((H [x, y, s]) = original) ? {[]} : {[[x, y, s]]}}}}};
; (floor [U, relation (table 8)]).#
# 0
```
## Symmetry

T04's automorphism statement for this sector is Aut(H) ≅ Stab(q). With q = 0
the stabilizer is all of GL(3,2), acting on the core and fixing every tail
atom. In model coordinates, `linear [g1, g2, g4]` is the map of V₄ that sends
the core basis 1, 2, 4 to g1, g2, g4 and fixes the tail. `breaks φ` counts the
triples of V₄ where the Denum's relation is not preserved. The successor
commutes with such maps, since rank is linear-invariant and the tail bit is
fixed, so preserving V₄ preserves V₅. Two maps, a cycle of order 7 and a
transvection, preserve H. `generate` closes them under
composition on the core, and the group they generate has order 168: it is all
of GL(3,2). 168 is also the number of ordered bases of 𝔽₂³, the same count as
the positive squares of the first crack.
```
.on {.a _; .g (a .0); .x (a .1);
  (xor [xor [(((x %% 2) = 1) ? {g .0} : {0}), ((((half x) %% 2) = 1) ? {g .1} : {0})], ((x .>= 4) ? {g .2} : {0})]).##};
.linear {.g _; (range 16) & {.x _; .c (x %% 8); (xor [on [g, c], ((x - c).##)]).##}};
.at4 {.a _; ((h4 (.0 + (a .2))) (.0 + (a .0))) (.0 + (a .1))};
.breaks {.phi _; .P (range 16); (P &| {.s _; .fs (phi (.0 + s)); P &| {.a _; .fa (phi (.0 + a)); P &| {.b _;
  ((at4 [a, b, s]) = (at4 [fa, phi (.0 + b), fs])) ? {[]} : {[1]}}}}).#};
.key {.t _; ((64 * (t .0)) + (8 * (t .1))) + (t .2)};
.generate {.gens _;
  .grow {.a _; .seen (a .0); .front (a .1);
    ((front.#) = 0) ? {seen} : {
      .cands (front &| {.e _; gens & {.g _; e & {.x _; on [g, x]}}});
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
m ≥ 3. A totally flat direction has a zero diagonal, and `zeros` above found
only one such direction, so here U* = {0}. The Cayley–Dickson relation lies in
T04's fixed-Fano sector, not in T05's, and the applicable automorphism
statement is T04's, checked above.
```
