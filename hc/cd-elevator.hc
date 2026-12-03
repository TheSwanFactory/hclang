#!/usr/bin/env hc
```
# The Cayley–Dickson Space Elevator, run on the Denum product

`hc/cd-cable.hc` checks the cable: Cayley–Dickson doubling acts on the
curvature of the Denum's sign law by one successor (T01). This file rides the
elevator. It takes the curvature relation H of the Denum's sedenion law, then
forgets every coordinate and reconstructs, from H alone, the zero, the Fano
core, the tail atom, the floors, the sheet pairing, the addition law and the
shell modulus, as T04 says it can:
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

## The relation, and its reach

H is the cable's `k16`: the curvature of the sign law read from the Denum
product, on V₄, the 16 sedenion labels. The Denum is ruled to reach the
sedenions and no further (spec a23, 15c §1), so V₄ holds the Fano core and one
tail atom, the first floor above the core. Each higher floor repeats the same
steps one level up.

T04 is a theorem about the infinite direct limit, whose predicates quantify
over all of X. Here they are evaluated on V₄. The witnesses 016.07 uses for
level 4 lie inside V₄, so the cut is exact there, and the tail space above it
is taken to be {0}.

The helpers `has`, `without`, `ones`, `index` and `image` handle finite lists
of points and compare them only by equality.
```
Cable <- './hc/cd-cable.hc';
.range (Cable.range);
.xor (Cable.xor);
.half (Cable.half);
.h (Cable.k16);
.X (range (h.#));
.H {.a _; ((h (.0 + (a .2))) (.0 + (a .0))) (.0 + (a .1))};
.has {.a _; .x (a .0); ((a .1) &| {.y _; (y = x) ? {[1]} : {[]}}).#};
.without {.a _; .b (a .1); (a .0) &| {.x _; ((has [x, b]) = 0) ? {[x]} : {[]}}};
.ones {.l _; (l &| {.v _; (v = 1) ? {[1]} : {[]}}).#};
.index {.a _; .x (a .0); .l (a .1); ((range (l.#)) &| {.k _; ((l (.0 + k)) = x) ? {[k]} : {[]}}) .0};
.image {.a _; (a .2) (.0 + (index [(a .0), (a .1)]))};
```
## Reconstruction from H alone

**The zero** is the one direction s whose diagonal H(a, a, s) is 0 at every a.
`zeros` lists every such direction, and there is exactly one. **Polarization**
at that zero, B_s(a, b) = H(a, b, s) ⊕ H(a, z, s) ⊕ H(z, b, s) ⊕ H(z, z, s),
cancels every endpoint-separable term. **The flat locus** A is the set of
nonzero directions whose B_s vanishes, and **the radical** R_s is the set of
rows a on which B_s vanishes.
```
.zeros (X &| {.s _; ((ones (X & {.a _; H [a, a, s]})) = 0) ? {[s]} : {[]}});
.z (zeros .0);
.B (X & {.s _; .hs (h (.0 + s)); .zs (hs (.0 + z));
  X & {.a _; .ha (hs (.0 + a)); .az (ha (.0 + z));
    X & {.b _; ((((ha (.0 + b)) + az) + (zs (.0 + b))) + (zs (.0 + z))) %% 2}}});
.R (B & {.bs _; X &| {.a _; ((ones (bs (.0 + a))) = 0) ? {[a]} : {[]}}});
.A (X &| {.s _; (s = z) ? {[]} : {(((R (.0 + s)).#) = (X.#)) ? {[s]} : {[]}}});
.nonflat (without [X, [z] + A]);
; zeros
# [0]
; A
# [1, 2, 3, 4, 5, 6, 7, 8]
```
**The defect** c(s) = |A ∖ R_s| of a nonflat direction counts the flat
directions its radical misses: j + 2 at level j when the lower part is flat. In
V₄ every nonflat direction is at level 4 over a flat core point, so every
defect is 6.
```
.defect {.s _; (without [A, R (.0 + s)]).#};
; nonflat & {defect _}
# [6, 6, 6, 6, 6, 6, 6]
```
**The tail.** T₄ is the intersection of the radicals with defect 6. Its atom v₄
is the one flat point in T₄ ∖ {0}, and **the core** U is the zero with the flat
points outside T₄.
```
.meet {.l _; X &| {.x _; ((l &| {.r _; ((has [x, r]) = 0) ? {[1]} : {[]}}).#) = 0 ? {[x]} : {[]}}};
.T4 (meet (nonflat &| {.s _; ((defect s) = 6) ? {[R (.0 + s)]} : {[]}}));
.v4 (((without [T4, [z]]) &| {.x _; ((has [x, A]) = 1) ? {[x]} : {[]}}) .0);
.U ([z] + (without [A, T4]));
; [T4, v4, U]
# [[0, 8], 8, [0, 1, 2, 3, 4, 5, 6, 7]]
```
**The sheet pairing** τ₄ sends the zero to v₄, and each other core point r to
the one nonflat direction s whose radical holds T₄ and meets the core in exactly
{0, r}. `candidates` lists every direction that qualifies for each r, so
uniqueness is checked, not assumed. **The floor** V₄ is U ∪ τ₄(U).
```
.candidates (U & {.r _; (r = z) ? {[v4]} : {
  nonflat &| {.s _; .rs (R (.0 + s));
    .outside ((without [T4, rs]).#);
    .meets (rs &| {.x _; ((has [x, U]) = 1) ? {[x]} : {[]}});
    .two (((meets.#) = 2) ? {(has [z, meets]) + (has [r, meets])} : {0});
    ((outside = 0) ? {(two = 2) ? {[s]} : {[]}} : {[]})}}});
.tau (candidates & {_ .0});
.V4 (U + tau);
; candidates
# [[8], [9], [10], [11], [12], [13], [14], [15]]
; [(without [X, V4]).#, (without [V4, X]).#]
# [0, 0]
```
**Addition.** At the first rung, H(a, b, τ(s)) ⊕ H(a, b, s) is Fano incidence:
it is 0 exactly when a, b, s are dependent. The sum of distinct nonzero x and y
is the one other nonzero core point w with incidence 0. Addition then extends
over the sheet: a point is a core point, lifted through τ or not, and sums add
the lifts bitwise. `fano` answers the list of candidates, so uniqueness is
checked here too.
```
.fano {.a _; .x (a .0); .y (a .1);
  (x = z) ? {[y]} : {(y = z) ? {[x]} : {(x = y) ? {[z]} : {
    (without [U, [z, x, y]]) &| {.w _;
      (((H [x, y, w]) + (H [x, y, image [w, U, tau]])) %% 2 = 0) ? {[w]} : {[]}}}}}};
.coord {.p _; .e (has [p, tau]); [((e = 1) ? {image [p, tau, U]} : {p}), e]};
.point {.a _; ((a .1) = 1) ? {image [(a .0), U, tau]} : {a .0}};
.plus {.a _; .p (coord (a .0)); .q (coord (a .1));
  point [(fano [(p .0), (q .0)]) .0, ((p .1) + (q .1)) %% 2]};
; (U &| {.x _; U &| {.y _; (((fano [x, y]).#) = 1) ? {[]} : {[[x, y]]}}}).#
# 0
```
**The shell residual** Δ₃(a, b, s) = H(a, b, τ(s)) ⊕ H(a, b, s) ⊕ I₃(a, b, s)
compares the core with the floor above it. Here I₃ is rank three, computed with
the recovered addition, and the class of Δ₃ modulo affine functions is the
shell modulus. It vanishes: the Denum's doubling from the octonions to the
sedenions is the classical, undeformed successor, q = 0.
```
.rank3 {.a _; .x (a .0); .y (a .1); .s (a .2);
  .zeros ((((x = z) ? {1} : {0}) + ((y = z) ? {1} : {0})) + ((s = z) ? {1} : {0}));
  (zeros = 0) ? {(x = y) ? {0} : {(x = s) ? {0} : {(y = s) ? {0} : {
    ((plus [x, y]) = s) ? {0} : {1}}}}} : {0}};
.residual ((without [U, [z]]) &| {.s _; .ts (image [s, U, tau]);
  U &| {.x _; U &| {.y _;
    ((((H [x, y, ts]) + (H [x, y, s])) + (rank3 [x, y, s])) %% 2 = 0) ? {[]} : {[[x, y, s]]}}}});
; residual.#
# 0
```
## The reconstruction against the original floors

Only now do coordinates come back. Each point's recovered coordinates are its
label's bits: the core part is the label mod 8, and the sheet bit is bit 3. The
Fano sum is XOR on the core. Recovered addition acts on the sheet bit bitwise,
so together these make it XOR everywhere. `misplaced` lists the points whose
coordinates differ, and `missum` the core pairs whose sum does.
```
.misplaced (X &| {.p _; .c (coord p);
  (((c .0) = (p %% 8)) ? {((c .1) = ((p .>= 8) ? {1} : {0})) ? {0} : {1}} : {1}) = 0 ? {[]} : {[p]}});
.missum (U &| {.x _; U &| {.y _; (((fano [x, y]) .0) = (xor [x, y])) ? {[]} : {[[x, y]]}}});
; [misplaced, missum]
# [[], []]
```
The recovered core carries the Denum's own octonion floor. On U, H agrees with
the curvature of the octonion sign law, computed by a separate Denum product at
width 16. `floor` lists the triples that disagree.
```
.floor {.o (Cable.curvature (Cable.table 8));
  U &| {.s _; U &| {.x _; U &| {.y _;
    .original (((o (.0 + (index [s, U]))) (.0 + (index [x, U]))) (.0 + (index [y, U])));
    ((H [x, y, s]) = original) ? {[]} : {[[x, y, s]]}}}}};
; (floor ()).#
# 0
```
## Symmetry

T04's automorphism statement for this sector is Aut(H) ≅ Stab(q). With q = 0
the stabilizer is all of GL(3,2), acting on the core and fixing the tail atom.
In model coordinates, `linear [g1, g2, g4]` is the map of V₄ that sends the core
basis 1, 2, 4 to g1, g2, g4 and fixes the tail. `breaks φ` counts the triples
where H(φa, φb, φs) differs from H(a, b, s). Two maps, a cycle of order 7 and a
transvection, preserve H. `generate` closes them under composition on the
core, and the group they generate has order 168: it is all of GL(3,2). 168 is
also the number of ordered bases of 𝔽₂³, the same count as the positive
squares of the first crack.
```
.on {.a _; .g (a .0); .x (a .1);
  (xor [xor [(((x %% 2) = 1) ? {g .0} : {0}), ((((half x) %% 2) = 1) ? {g .1} : {0})], ((x .>= 4) ? {g .2} : {0})]).##};
.linear {.g _; X & {.x _; .c (x %% 8); (xor [on [g, c], ((x - c).##)]).##}};
.breaks {.phi _; (X &| {.s _; .fs (phi (.0 + s)); X &| {.a _; .fa (phi (.0 + a)); X &| {.b _;
  ((H [a, b, s]) = (H [fa, phi (.0 + b), fs])) ? {[]} : {[1]}}}}).#};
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
