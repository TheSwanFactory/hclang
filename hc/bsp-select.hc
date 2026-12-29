#!/usr/bin/env hc
```
# What selects the Cayley–Dickson sign law

Explore 024.34 asks why the Denum Elevator uses this particular sign law. Up to
a change of reference, it finds that the Cayley–Dickson law (BSP, Bitwise
Skew-Parity) is the only sign law that satisfies four conditions on every
Floor. That entry checks the answer by linear algebra over 𝔽₂ in Python. This
testdoc checks it in HC, on the sign law the shipped ranked Denum product `*`
computes, for every Floor the Denum reaches, up to the sedenions:
https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/latest/issues/024-denum-elevator/024.34-HCL-Opus55-What-selects-BSP.md

## The setting

Floors are numbered as in `hc/hotel.hc`. Floor 0 is Root, and a Room on Floor
n is a label of n - 1 bits, with the oldest Refinement as the lowest bit. A
sign law among the Rooms of one Floor multiplies the numbers of the next. So
the 8 Rooms of Floor 4 carry the octonions, and are called the octonion Floor
below. The 16 Rooms of Floor 5 carry the sedenions, and are the sedenion Floor.
Explore 024.34 numbers a Floor by its bits, which is one lower.

Rooms combine by XOR, and Zero is the label 0. A sign law, or Twist,
gives one bit w(a, b) for each ordered pair: 0 when e_a e_b lands on
+e_{a⊕b}, and 1 when it lands on -e_{a⊕b}. A Twist answers 0 whenever either
Room is Zero.

A **reference choice** flips which way some Rooms count as positive. Flipping
the set f changes w(a, b) by f(a) ⊕ f(b) ⊕ f(a⊕b). Two Twists that differ by a
reference choice are the same law, written from a different reference.

Two observations survive every reference choice:

- the **Square** w(a, a);
- the **Contrast bit** of a triple, w(b, c) ⊕ w(a⊕b, c) ⊕ w(a, b⊕c) ⊕ w(a, b).
  It says whether the two groupings (ab)c and a(bc) give the same sign.

Explore 024.31f shows that together they determine a Twist up to reference
choice. So if a Twist's Square or Contrast bit differs from another's anywhere,
no reference choice can make the two laws agree.

A triple is **independent** when its three Rooms span three dimensions: all
are nonzero and distinct, and the third is not the XOR of the other two.
Otherwise it is **dependent**. On a Floor of size M, a triple is **newly
independent** when it is independent, but its three Rooms taken mod M/2 (that
is, with the newest Refinement dropped) are not.

## The four conditions

1. **Presence.** Every nonzero Room squares to 1.
2. **No Contrast without divergence.** Every dependent triple has Contrast bit 0.
3. **Contrast at every new divergence.** Every newly independent triple has
   Contrast bit 1.
4. **Heredity.** Each Floor's law is the previous Floor's law on its older
   Rooms. Checking conditions 1–3 on every Floor of a single table imposes this
   automatically.

## The Denum's sign law

`xor` looks XOR up in a 16 × 16 table, computed once. `e [n, i]` is the width-n
basis list with a single load at slot i, and its `.###` is that basis Denum.
`sgn [d, x, y]` multiplies `e_x` by `e_y` in dimension d, and reads whether the
product lands on the negative slot of e_{x⊕y}. `w` is the sedenion sign law,
16 × 16, computed once. A smaller Floor's law is its corner, and `at [w, x, y]`
reads w(x, y).
```
.range {.n _; (n = 0) ? {[]} : {(range ((n - 1).#)) + [((n - 1).#)]}};
.half {.n _; ((n - (n %% 2)) / 2).#};
.bitxor {.a _; .u (a .0); .v (a .1);
  ((u + v) = 0) ? {0} : {(((u %% 2) + (v %% 2)) %% 2) + (2 * (bitxor [half u, half v]))}};
.N 16;
.xors ((range N) & {.u _; (range N) & {.v _; bitxor [u, v]}});
.xor {.a _; (xors (.0 + (a .0))) (.0 + (a .1))};
.e {.a _; .n (a .0); .i (a .1); ((i [0]) + [1]) + ((((n - i) - 1).#) [0])};
KD <- './hc/denum.hc';
.rank-of {.n _; (n .<= 2) ? {1} : {1 + (rank-of ((n / 2).#))}};
.product {.a _; .d (a .0); .r (rank-of (2 * d));
  (KD.Denum ((e [(2 * d), (a .1)]) | [.*% r;])) * (KD.Denum ((e [(2 * d), (a .2)]) | [.*% r;]))};
.sgn {.a _; .d (a .0); ((product a) & {_}) (.0 + ((xor [(a .1), (a .2)]) + d))};
.w ((range N) & {.x _; (range N) & {.y _; sgn [N, x, y]}});
.at {.a _; ((a .0) (.0 + (a .1))) (.0 + (a .2))};
```
Rows 1 and 2 of the sedenion law are printed below; its corners are the laws
of the smaller Floors. They say that e1 and e2 square to -1 (1 on the
diagonal), and that e1 e2 = +e3 while e2 e1 = -e3.
```
; w .1
# [0, 1, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1]
; w .2
# [0, 1, 1, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0]
```
## The conditions as equations

Every condition is an equation over 𝔽₂ on at most four cells of a table:

- a Square equation says w(x, x) = 1;
- a Contrast equation says the four cells of a triple's Contrast bit sum to 0
  (dependent) or 1 (newly independent).

`indep [x, y, z]` is 1 for an independent triple. `kind [h, x, y, z]` sorts a
triple on a Floor of half-size h: 1 for dependent, 2 for newly independent,
and 0 for independent before the newest Refinement, which no condition
constrains. `cells [x, y, z]` lists the cells of the Contrast bit, dropping
those that name Zero, since they are always 0.

`equations M` lists Floor M's equations as [cells, value, M, kind], with kind 0
for a Square. `eqs` collects them for every Floor, from size 2 up to 16, in
order. `broken v` lists the [M, kind] of every equation that table v fails.
`tally v` counts them by Floor and kind, as [Squares, dependent, newly
independent] for each Floor.
```
.nz {.x _; (x = 0) ? {0} : {1}};
.ne {.a _; ((a .0) = (a .1)) ? {0} : {1}};
.indep {.a _; .x (a .0); .y (a .1); .z (a .2);
  (((nz x) * (nz y)) * (nz z)) * (((ne [x, y]) * (ne [x, z])) * ((ne [y, z]) * (ne [(xor [x, y]), z])))};
.kind {.a _; .h (a .0); .x (a .1); .y (a .2); .z (a .3);
  ((indep [x, y, z]) = 0) ? {1} : {((indep [(x %% h), (y %% h), (z %% h)]) = 0) ? {2} : {0}}};
.cells {.a _; .x (a .0); .y (a .1); .z (a .2);
  [[y, z], [(xor [x, y]), z], [x, (xor [y, z])], [x, y]] |& {.c _; ((nz (c .0)) * (nz (c .1))) = 1}};
.equations {.M _; .h (half M); .X (range M);
  .squares (X &| {.x _; (x = 0).! ? {[[[[x, x]], 1, M, 0]]}});
  .triples (X &| {.x _; X &| {.y _; X &| {.z _; .k (kind [h, x, y, z]); (k = 0).! ? {[[(cells [x, y, z]), (k - 1), M, k]]}}}});
  squares + triples};
.eqs ([2, 4, 8, 16] &| {equations _});
.broken {.v _; eqs &| {.q _;
  .ones (((q .0) |& {.c _; (at [v, (c .0), (c .1)]) = 1}).#);
  (((ones + (q .1)) %% 2) = 0).! ? {[[(q .2), (q .3)]]}}};
.tally {.v _; .b (broken v);
  [2, 4, 8, 16] & {.M _; [0, 1, 2] & {.k _; (b |& {_ = [M, k]}).#}}};
```
On the sedenion Floor there are 15 Square equations, 1576 dependent triples
and 1176 newly independent ones. The Denum's law satisfies every equation on
every Floor:
```
.sedenion (eqs |& {(_ .2) = 16});
; [0, 1, 2] & {.k _; (sedenion |& {(_ .3) = k}).#}
# [15, 1576, 1176]
; tally w
# [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]
```
# Uniqueness: the law builds itself

Suppose another Twist v satisfies the same conditions. First choose a
reference so that v agrees with w on the **anchor cells**: one cell for each
Room x with two or more Contrasts, namely (h, x ⊕ h), where h is x's newest
Contrast. This is always possible. Flipping such a Room x changes its own
anchor cell, and otherwise only the anchor cells of Rooms built on top of x,
so the anchors can be matched one Room at a time, oldest first. The flips
left over, those that change no anchor cell, change no cell at all. On the
sedenions there are 1 + 3 + 7 = 11 anchor cells.

Then deduce. Go through `eqs` once, in order. Whenever an equation has exactly
one unknown cell, that cell is forced: it must take the one value that
satisfies the equation. If one pass forces every cell, the conditions leave no
freedom, and v is w.

`anchored` is the starting table: 0 when either Room is Zero, w's value on an
anchor cell, and 2 for unknown. `Solver` carries the table through the
equations. When an equation has exactly one unknown cell, it answers a new
Solver with that cell set; otherwise it answers nil, which keeps the table as
it was.
```
.ones {.x _; (x = 0) ? {0} : {(x %% 2) + (ones (half x))}};
.anchor {.a _; .x (a .0); .y (a .1); ((ones x) = 1) ? {((nz y) = 1) ? {(y .< x) ? {1} : {0}} : {0}} : {0}};
.anchored ((range N) & {.x _; (range N) & {.y _; (((nz x) * (nz y)) = 0) ? {0} : {((anchor [x, y]) = 1) ? {at [w, x, y]} : {2}}}});
.put {.a _; .x ((a .1) .0); .y ((a .1) .1); .s (a .2);
  (a .0) && {.r _; ((r .0) = (.0 + x)) ? {(r .1) && {.p _; ((p .0) = (.0 + y)) ? {s} : {p .1}}} : {r .1}}};
.Solver {[.t _; .apply {.q _; .cs (q .0);
  .unknown (cs |& {.c _; (at [t, (c .0), (c .1)]) = 2});
  .set ((cs |& {.c _; (at [t, (c .0), (c .1)]) = 1}).#);
  ((unknown.#) = 1) ? {Solver (put [t, (unknown .0), (((q .1) + set) %% 2)])}};]};
.deduced ((eqs | (Solver anchored)) .t);
.count {.a _; .v (a .0); .s (a .1); ((v &| {_}) |& {_ = s}).#};
.differ (((range N) &|& (range N)) |& (.x, .y)^{((at [deduced, x, y]) = (at [w, x, y])).!});
```
The anchors fix 11 cells, leaving 214 of the 225 nonzero cells unknown. One
pass forces all 214, none remains unknown, and the deduced table is the
Denum's law in every cell:
```
; [count [anchored, 2], count [deduced, 2], differ.#]
# [214, 0, 0]
```
As a control, the same single pass without the newly-independent equations
leaves 144 cells unknown, so the deduction is not automatic. The witnesses
below show that the freedom left without births is real.
```
.nobirths (eqs |& {((_ .3) = 2).!});
; count [((nobirths | (Solver anchored)) .t), 2]
# 144
```
# Every condition is needed

For each condition there is a law that satisfies the other three on every
Floor but fails that one. Each is w flipped on a set of cells. `flip [w, z]`
flips w wherever the closure z answers 1 for the pair [x, y].

Failing an equation already shows that such a law is not w under another reference:
the Denum's law satisfies every equation, and a reference choice changes no
Square and no Contrast bit.
```
.flip {.a _; .v (a .0); .z (a .1);
  (range N) & {.x _; (range N) & {.y _; ((at [v, x, y]) + (z [x, y])) %% 2}}};
.upper {.x _; (x .>= 8) ? {1} : {0}};
.distinct {.p _; ne [(p .0), (p .1)]};
```
**Without presence.** Flip every cell whose two Rooms both use the newest
Refinement, the diagonal included. This adds a coincidence term, which changes
no Contrast bit, but 8 Rooms now square to 0.
```
.nopresence (flip [w, {.p _; (upper (p .0)) * (upper (p .1))}]);
; tally nopresence
# [[0, 0, 0], [0, 0, 0], [0, 0, 0], [8, 0, 0]]
```
**Without condition 2.** Flip every pair of distinct Rooms that both use the
newest Refinement. Squares and births are untouched, but 336 dependent triples
now carry Contrast.
```
.nodependent (flip [w, {.p _; ((distinct p) * (upper (p .0))) * (upper (p .1))}]);
; tally nodependent
# [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 336, 0]]
```
**Without condition 3.** Flip the six ordered pairs of distinct Rooms in the
plane {e1, e8, e1⊕e8}. Presence and condition 2 still hold everywhere, but 288
newly independent triples lose their Contrast. This law also refutes the weaker
Hypothesis 024.33, which asked only for conditions 1 and 2.
```
.inplane {.x _; (x = 1) ? {1} : {(x = 8) ? {1} : {(x = 9) ? {1} : {0}}}};
.nobirth (flip [w, {.p _; ((distinct p) * (inplane (p .0))) * (inplane (p .1))}]);
; tally nobirth
# [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 288]]
```
**Without heredity.** This law satisfies every condition on the sedenion Floor
itself, but not on the octonion Floor below it. It flips 24 cells among the
Rooms 2, 5, 7, 10, 13 and 15: the plane {2, 5, 7} on the octonion Floor and
its lifts. The octonion Floor now misses Contrast on 96 newly independent
triples.
```
.lifted [[2, 5], [2, 7], [2, 13], [2, 15], [5, 2], [5, 7], [5, 10], [5, 15], [7, 2], [7, 5], [7, 10], [7, 13], [10, 5], [10, 7], [10, 13], [10, 15], [13, 2], [13, 7], [13, 10], [13, 15], [15, 2], [15, 5], [15, 10], [15, 13]];
.nohered (flip [w, {.p _; (lifted |& {_ = p}).#}]);
; tally nohered
# [[0, 0, 0], [0, 0, 0], [0, 0, 96], [0, 0, 0]]
```
## Reading the result

On every Floor the Denum reaches, the four conditions leave exactly one law up
to reference choice, and it is the law the Denum ships. Each condition is
needed: drop any one, and a different law satisfies the other three.

024.34 reads the conditions as principles. Every Room is noticed alike.
Grouping leaves no trace without divergence, and is always observable at a new
divergence. Adding a Refinement never rewrites the law among older Rooms. The
Python check there continues to Rooms of seven bits, which are on Floor 8.
This testdoc covers Floors 2 to 5, the Floors the Denum reaches, and says
nothing about higher Floors.
```
