#!/usr/bin/env hc

```
# Shannon's Hotel
## Recovering arithmetic from Counting and Contrast

A literate, executable white paper in Homoiconic C (HC).

### Abstract

Can arithmetic and geometry be observations of one underlying
construction? We start with Contrast, Orientation and Re-Entry,
admit independent binary Refinement, and construct the comparative
directions of Shannon's Hotel. Their same-Floor composition yields
the Fano plane. Two further operations on arbitrary finite Xorridors,
concatenation and Cartesian XOR, support two numerical observations:
Natural Count and Diaphoric excess. Counting the four kinds of
Cartesian encounter proves that both observations preserve addition
and multiplication. The integers are the quotient of the resulting
Diaphoric Pair arithmetic by equality of excess. The pyramid of
Floors, the Fano plane and the diagonal cube make visible what that
quotient forgets.

This paper is the HC counterpart of the [Shannon's Hotel v31
presentation](https://docs.google.com/presentation/d/1vkp3S-ESDgnfTPCkeMbPzzqQvpmTe_wb/edit).
Each executable passage constructs something or observes what has
already been constructed. The general arguments are mathematical;
finite HC claims are reproducible witnesses, not proofs by testing.

### 1. First things: what do we notice before we count?

The motivation is the search for a deeper geometry behind arithmetic.
The presentation takes inspiration from André Weil's mathematical
analogies and Simone Weil's discipline of attention: notice what is
there before imposing a concept. The contemporary discussion of
absolute shtuki, including Levent Alpöge's reported candidate, is an
analogy and an invitation, not a result of this paper. We establish
neither an absolute shtuka nor arithmetic geometry in its technical
scheme-theoretic sense.

[CORE Protology](https://radicalcentrism.org/2026/03/16/narrative-self-cafe-v17-protology-the-core-of-generative-systems/)
starts from three premises. Contrast is difference before either side
is privileged; Orientation is the choice of foreground and background;
Re-Entry is returning to that Contrast, either retaining orientation
(recurrence) or changing it (recursion).

We now admit independent binary Refinement: for each earlier history,
a new Contrast has both possible orientations. This independence and
finite enumeration are explicit construction assumptions; the HC
program is not a derivation of them from bare CORE. The host's finite
arrays, equality and counts are used as a constructive metalanguage,
not claimed to have been derived from no arithmetic at all.

### 2. Build the Hotel: Rooms, Tubes and Xorridors

Begin with Root, before any orientation is chosen. Root is not a Room.
Use the empty history as the seed for successive Refinements. For
each history, append either possible orientation. The labels 0 and 1
are conventional encodings, not numerical magnitudes of Rooms.

The following finite generator produces the complete orientation
histories at a given depth. At positive depth these are Room histories;
at depth zero it answers the single empty seed. Later the very same
binary enumeration will represent comparison strips instead.
```
Hotel <- './hc/hotel-pull.hc';

.strips {.n _; (n = 0) ? {[[]]} : {
  (strips ((n - 1).#)) &| {.s _; [s + [0], s + [1]]}
}};
; strips 0
# [[]]
; strips 1
# [[0], [1]]
; strips 2
# [[0, 0], [0, 1], [1, 0], [1, 1]]
; strips 3
# [[0, 0, 0], [0, 0, 1], [0, 1, 0], [0, 1, 1], [1, 0, 0], [1, 0, 1], [1, 1, 0], [1, 1, 1]]

```
Each Refinement doubles the possibilities. A Floor is a collection
of histories of equal length, but no particular Room is privileged
as origin. To pass from Rooms to directions, compare two Room
histories at corresponding positions. Agreement yields Identity
(circle, 0); disagreement yields Contrast (square, 1).

A Tube connects a pair of Rooms. A Xorridor is the equivalence class
of Tubes having the same ordered comparison strip. It is not a Room,
nor a path of successive Refinements. A starting Room and a Xorridor
determine a unique destination, and applying that direction twice
returns to the start. The empty comparison on Floor 0 is different
from the all-Identity (stay-put) comparison on a positive Floor.

We implement equal-width comparison by Zip and the existing Hotel
XOR kernel. It works equally for Room orientations and comparison
strips: the interpretation of the inputs is different. No comparison
position is dropped, including leading zeroes. This is the familiar
finite affine torsor of binary directions, presented by comparison
rather than by assigning an absolute Room origin.
```
.pointwise {.p _; .a (p .0); .b (p .1);
  a && {Hotel.bitxor [_.1, b (_.0)]}};
; pointwise [[0, 0, 0], [0, 0, 1]]
# [0, 0, 1]
; pointwise [[0, 0, 1], [0, 0, 0]]
# [0, 0, 1]
; pointwise [[1, 1, 0], [1, 1, 1]]
# [0, 0, 1]
; pointwise [[1, 1, 0], [1, 1, 0]]
# [0, 0, 0]
; pointwise [[1, 1, 0], [0, 0, 1]]
# [1, 1, 1]
; pointwise [[1, 1, 1], [0, 0, 1]]
# [1, 1, 0]

```
### 3. Discover geometry: the Fano plane

Follow two Xorridors on the same Floor. Their comparative directions
compose positionwise: two reversals restore Identity. Two distinct
nonzero directions a and b give the third direction a XOR b, distinct
from either. The three constitute an unordered Triad.

On Floor 3, eight comparison strips arise. The seven nonzero ones
are points; the XOR Triads are lines. Each pair of distinct points
lies on exactly one line, since XOR gives its uniquely determined
third point. Each line contains three points. There are 21 point
pairs, three per line, hence seven lines; this is the Fano plane.

To exhibit the incidence compactly, enumerate the comparison strips
in the order generated above. Their indices 0 through 7 are their
binary addresses, not counts of comparisons. The following enumerates
each Triad once: in increasing address order a, b, c, XOR gives c.
The inequality c > b selects the first two members of each Triad;
no incidence table is stored in the construction.
```
.triads ((Hotel.range 8) &| {.a _; (Hotel.range 8) &| {.b _;
  .c (Hotel.bitxor [a, b]);
  (a .< b) ? {((b .< c) ? {[[a, b, c]]} : {[]})} : {[]}}});
; pointwise [[1, 1, 0], [1, 0, 1]]
# [0, 1, 1]
; triads
# [[1, 2, 3], [1, 4, 5], [1, 6, 7], [2, 4, 6], [2, 5, 7], [3, 4, 7], [3, 5, 6]]
; triads.#
# 7

```
Geometry has appeared before assigning numerical magnitude to a Room.
The incidence theorem is also exercised independently in
[hotel-fano.hc](./hotel-fano.hc). Its points exclude the all-Identity
direction, which acts as the composition identity. We will return to
these same points after constructing arithmetic.

### 4. Natural arithmetic: count without looking at type

A binary address enumerates a Xorridor within a Floor. Natural Count
instead counts positions, so 101 has length three, not magnitude five.
The Natural observer does not distinguish Identity from Contrast.

Our arithmetic takes one Xorridor from each of two Hotels, possibly
on different Floors, and produces one Xorridor. Concatenation is
addition. It preserves every position in operand order.

Multiplication forms a rectangle of ordered encounters: every position
of the first strip meets every position of the second. Each encounter
yields one comparison via native XOR. Flatten in row-major order.
These are three separately inspectable stages; the Natural observer
needs only the fact that every encounter yields one occurrence.
There is no second, type-blind product constructor.

HC provides array concatenation (+), map (&), flat map (&|), native
Cart (&|&) and the immediate count observer (.#). The following
definitions use the existing Hotel XOR for composition. The chosen
row-major traversal is a convention, not a claim that ordered
multiplication is literally commutative.
```
.pairRows {.p _; .a (p .0); .b (p .1);
  a & {.x _; b & {[x, _]}}};
.composeRows {.rows _; rows & {.row _; row & {Hotel.bitxor _}}};
.flatten {.rows _; rows &| {_}};
.product {flatten (composeRows (pairRows _))};
.countEqual {.p _; .xs (p .0); .y (p .1);
  (xs &| {.x _; (x = y) ? {[1]} : {[]}}).#};
.tally {.a _; [countEqual [a, 0], countEqual [a, 1]]};
.natural {_.#};
.diaphoric {.t (tally _); (t .0) - (t .1)};
.A [0, 0, 0, 1];
.B [0, 1, 1];
; [natural [0, 1], natural [1, 0, 1]]
# [2, 3]
; [0, 1] + [1, 0, 1]
# [0, 1, 1, 0, 1]
; natural ([0, 1] + [1, 0, 1])
# 5
; natural (product [[0, 1], [1, 0, 1]])
# 6

```
The smaller rectangle makes the six encounters directly visible;
the four-by-three rectangle will be the running example for the
second reading. These claims expose the pair rows, their composed
rows, and the flattened strip, and independently compare against
native Cart.
```
; pairRows [A, B]
# [[[0, 0], [0, 1], [0, 1]], [[0, 0], [0, 1], [0, 1]], [[0, 0], [0, 1], [0, 1]], [[1, 0], [1, 1], [1, 1]]]
; composeRows (pairRows [A, B])
# [[0, 1, 1], [0, 1, 1], [0, 1, 1], [1, 0, 0]]
; product [A, B]
# [0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 0]
; A + B
# [0, 0, 0, 1, 0, 1, 1]
; [(flatten (pairRows [A, B])) = (A &|& B), (product [A, B]) = ((A &|& B) & {Hotel.bitxor _})]
# [<>, <>]
; pairRows [[0, 1], [1, 0, 1]]
# [[[0, 1], [0, 0], [0, 1]], [[1, 1], [1, 0], [1, 1]]]
; composeRows (pairRows [[0, 1], [1, 0, 1]])
# [[1, 0, 1], [0, 1, 0]]
; product [[0, 1], [1, 0, 1]]
# [1, 0, 1, 0, 1, 0]

```
### 5. Diaphoric arithmetic: attend to the comparison

Natural Count treats both kinds alike. But the comparisons do opposite
things: Identity preserves, Contrast reverses. Two reversals restore
Identity. If a multiplicative, unital integer reading distinguishes
these two comparisons, Identity reads +1 and Contrast must square
to +1; its distinct reading is therefore -1. This is a conditional
argument using ordinary integers as the target of the reading, not
a stipulation of signed multiplication inside the constructor.

For a whole strip match one Identity with one Contrast until one
kind is exhausted. The excess is positive if Identities remain and
negative if Contrasts remain. No matching step erases a comparison
from the constructed strip. We can retain the two nonnegative counts
as a Diaphoric Pair [p,m] and read Natural N = p+m or Diaphoric
D = p-m. The HC functions tally, natural and diaphoric above name
these separate observations.

The empty Xorridor and a nonempty balanced Xorridor have the same
excess but different Counts. Complementing every position reverses
the excess; concatenating a strip with its complement balances it.
An all-Identity strip, in contrast, preserves every orientation
when used as a direction, but has positive excess if nonempty.
```
; [[].#, diaphoric [], [0, 1].#, diaphoric [0, 1]]
# [0, 0, 2, 0]
; [diaphoric [0, 0, 0], diaphoric [1, 1, 1]]
# [3, -3]
; [diaphoric A, diaphoric (product [[1], A]), diaphoric (A + (product [[1], A]))]
# [2, -2, 0]

```
Consider the same two operands A and B, with four and three
comparisons. A has three Identities and one Contrast; B has one
Identity and two Contrasts. Their concatenation has seven positions
and excess +1. The same twelve encounters constructed earlier have
five Identities and seven Contrasts, hence excess -2.
Nothing in the product was altered to obtain these readings.
```
.blocks {.ps _;
  [[0, 0], [0, 1], [1, 0], [1, 1]] & {.k _; countEqual [ps, k]}};
; blocks (flatten (pairRows [A, B]))
# [3, 6, 1, 2]
; [tally A, tally B, tally (A + B), tally (product [A, B])]
# [[3, 1], [1, 2], [4, 3], [5, 7]]
; [natural (A + B), diaphoric (A + B), natural (product [A, B]), diaphoric (product [A, B])]
# [7, 1, 12, -2]
; [tally (product [[0, 1], [0, 1, 1]]), natural (product [[0, 1], [0, 1, 1]]), diaphoric (product [[0, 1], [0, 1, 1]])]
# [[3, 3], 6, 0]

```
The balanced product in the last claim is not empty. Every
encounter remains present even when the integer observer reads zero.
Multiplying by the one-Contrast strip complements a strip; twice
restores it. The empty strip annihilates under Cartesian product;
the singleton Identity is its unit. These distinctions matter
because the raw strip algebra contains information that its
numerical observations lose.
```
; [pairRows [[], B], pairRows [A, []]]
# [[], [[], [], [], []]]
; [product [[], A], product [A, []], product [[0], A], product [A, [0]]]
# [[], [], [0, 0, 0, 1], [0, 0, 0, 1]]
; product [[1], A]
# [1, 1, 1, 0]
; product [[1, 1], [1, 1]]
# [0, 0, 0, 0]
; [tally [], tally [0], tally [0, 0]]
# [[0, 0], [1, 0], [2, 0]]
; [(product [A, B]) = (product [B, A]), (tally (product [A, B])) = (tally (product [B, A]))]
# [(), <>]
; [(A + B) = (B + A), (tally (A + B)) = (tally (B + A))]
# [(), <>]
; [diaphoric (product [[1], A]), diaphoric (product [[1], (product [[1], A])])]
# [-2, 2]

```
### 6. Meet the integers: why the observations are arithmetic

The examples suggest laws, but examples alone do not establish
them. Let Xorridors a and b have Diaphoric Pairs (p,m) and (q,n),
all four components nonnegative finite counts.

**Addition.** Concatenation produces (p+q,m+n). Consequently

N(a+b) = (p+q)+(m+n) = N(a)+N(b).

D(a+b) = (p+q)-(m+n) = D(a)+D(b).

**Multiplication.** Partition the actual Cartesian encounters into
the four blocks Identity–Identity, Identity–Contrast,
Contrast–Identity and Contrast–Contrast. Their counts are pq, pn,
mq and mn respectively. XOR sends the first and last to Identity,
and the middle two to Contrast. Row-major flattening loses no
occurrence. Therefore the output pair is (pq+mn,pn+mq), and

N(a×b) = pq+mn+pn+mq = (p+m)(q+n).

D(a×b) = pq+mn-pn-mq = (p-m)(q-n).

Ordinary finite counting and distributivity in the proof
metalanguage justify these factorizations; we have not secretly
used signed multiplication to construct the output. The pair
operations are closed before either numerical reading. Commutativity
and distributivity hold at the pair level, inherited from finite
counts and the partition of encounters; they need not hold as
literal equalities of ordered strips.

**The quotient.** Mathematicians have long constructed the integers
from pairs of naturals. In this construction those pairs have
provenance: they count actual Xorridor comparisons. Two pairs
(p,m) and (q,n) represent the same integer precisely when p+n=q+m.
Their equivalence classes form the usual integers, with the
operations just established. Every integer has a homogeneous strip
representative (empty for zero). The Natural quotient is different:
it identifies equal totals, p+m=q+n. Both relations are congruences
for the pair operations, since the corresponding observations
preserve those operations. Neither reading determines the other.

The two-step loss is crucial:

    Xorridors (ordered comparisons)
                  |
          count by type
                  v
       Diaphoric Pairs (p,m)
           /              \
       p+m                p-m
    Naturals            Integers

Pairs forget arrangement; Naturals forget comparison kind; integers
forget balance. The latter is not a new construction of the
integers but a different way of seeing what the classical
construction leaves behind.

For example (2,0), (3,1) and (4,2) remain three distinct pairs
while all represent +2.
```
; [[tally [0, 0], natural [0, 0], diaphoric [0, 0]], [tally [0, 0, 0, 1], natural [0, 0, 0, 1], diaphoric [0, 0, 0, 1]], [tally [0, 0, 0, 0, 1, 1], natural [0, 0, 0, 0, 1, 1], diaphoric [0, 0, 0, 0, 1, 1]]]
# [[[2, 0], 2, 2], [[3, 1], 4, 2], [[4, 2], 6, 2]]
.sameNatural {.p _; (natural (p .0)) = (natural (p .1))};
.sameInteger {.p _; (diaphoric (p .0)) = (diaphoric (p .1))};
; [sameNatural [[0, 0], [0, 1]], sameInteger [[0, 0], [0, 1]]]
# [<>, ()]
; [sameNatural [[0], [0, 1, 0]], sameInteger [[0], [0, 1, 0]]]
# [(), <>]
; [sameInteger [([0] + B), ([0, 1, 0] + B)], sameInteger [(product [[0], B]), (product [[0, 1, 0], B])]]
# [<>, <>]
; [sameNatural [([0, 0] + B), ([0, 1] + B)], sameNatural [(product [[0, 0], B]), (product [[0, 1], B])]]
# [<>, <>]

```
### 7. Integer shadows across Floors: the reverse pyramid

Adding one Identity and one Contrast moves a Xorridor two Floors
higher without changing its integer shadow. If this pair encounters
any comparison, the two outputs still contain one of each kind;
so such an extension preserves the product excess on either side.
Every integer class has arbitrarily high representatives.

On Floor k, there are k+1 possible counts of Contrasts, w=0 through
k. The exact integer shadow is k-2w. The shadow has the parity of
k: odd Floors produce odd integers, even Floors produce even
integers. All Floors together produce the full integer line.
The number of strips at each level is the number of ways of
choosing w positions, the binomial coefficient C(k,w).

[Reverse pyramid figure](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/6a0adfc198e0ee37edd041a157fb1e4aa30ae15a6e5505a253e388dc412b6374/issues/006-fast-path-video-production/006.30d-Shtuka-integer-shadows-across-floors.svg):
align one representative of every pair on Floors 0–5 with its
integer shadow. The vertical position records Natural Count; the
horizontal axis records excess. The line forgets the vertical
coordinate. The following executable census retains multiplicity.
```
.shadowLevels {.n _; (Hotel.range (n + 1)) & {.w _; n - (2 * w)}};
.shadowCensus {.n _; .ds ((strips n) & {diaphoric _});
  (shadowLevels n) & {.k _; countEqual [ds, k]}};
; (Hotel.range 6) & {shadowLevels _}
# [[0], [1, -1], [2, 0, -2], [3, 1, -1, -3], [4, 2, 0, -2, -4], [5, 3, 1, -1, -3, -5]]
; (Hotel.range 6) & {shadowCensus _}
# [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1], [1, 5, 10, 10, 5, 1]]
; [diaphoric [], diaphoric [0, 1], diaphoric [0, 1, 0, 1]]
# [0, 0, 0]
; [diaphoric [0], diaphoric [0, 1, 0], diaphoric [0, 1, 0, 1, 0]]
# [1, 1, 1]
; [diaphoric [1], diaphoric [1, 0, 1], diaphoric [1, 0, 1, 0, 1]]
# [-1, -1, -1]

```
### 8. Integer shadows of the Fano plane

Return to the third Floor and read its seven nonzero addresses as
integers. The single-Contrast points read +1, the double-Contrast
points read -1 and the triple-Contrast point reads -3. The
all-Identity direction reads +3, outside the plane. A signed excess
does not tell us which point we had, or how it participates in XOR
incidence.

[Integer shadows of the Fano plane](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/6a0adfc198e0ee37edd041a157fb1e4aa30ae15a6e5505a253e388dc412b6374/issues/006-fast-path-video-production/006.30e-Shtuka-integer-shadows-of-the-fano-plane.svg).

Unlike Cartesian XOR arithmetic, pointwise XOR on one Floor is
not compatible with integer equivalence. Here two distinct points
have equal excess. Compose both with the same direction, and their
excesses become different. This is a precise witness to the loss
of relational information.
```
; (strips 3) & {diaphoric _}
# [3, 1, 1, -1, 1, -1, -1, -3]
; [diaphoric [0, 1, 0], diaphoric [1, 0, 0]]
# [1, 1]
; [pointwise [[0, 1, 0], [1, 0, 0]], pointwise [[1, 0, 0], [1, 0, 0]]]
# [[1, 1, 0], [0, 0, 0]]
; [diaphoric (pointwise [[0, 1, 0], [1, 0, 0]]), diaphoric (pointwise [[1, 0, 0], [1, 0, 0]])]
# [-1, 3]

```
### 9. Meeting the integers for the first time

Those eight comparison strips already form a cube. Its edges
connect strips differing at exactly one comparison. Stand it on
its body diagonal, with all-Identity at the top and all-Contrast
at the bottom. The four levels are +3, +1, -1 and -3. Each edge
changes the integer shadow by two; the exact multiplicities are
1, 3, 3, 1. This is a different geometry from Fano incidence.

[Diagonal cube figure](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/6a0adfc198e0ee37edd041a157fb1e4aa30ae15a6e5505a253e388dc412b6374/issues/006-fast-path-video-production/006.30f-Shtuka-integer-shadows-of-the-cube.svg).

Generate the edges by comparing all unordered vertex pairs. Keep
only those whose pointwise comparison contains exactly one Contrast.
```
.distance {.p _; ((tally (pointwise p)) .1)};
.vertices (strips 3);
.at {.p _; (p .0) (.0 + (p .1))};
.edges ((Hotel.range 8) &| {.i _; (Hotel.range 8) &| {.j _;
  (i .< j) ? {
    .a (at [vertices, i]); .b (at [vertices, j]);
    ((distance [a, b]) = 1) ? {[[a, b]]} : {[]}
  } : {[]}}});
.edgeChange {.p _; .a (diaphoric (p .0)); .b (diaphoric (p .1));
  ((a - b) = 2) ? {1} : {((b - a) = 2) ? {1} : {0}}};
; vertices & {diaphoric _}
# [3, 1, 1, -1, 1, -1, -1, -3]
; [vertices.#, edges.#, shadowCensus 3]
# [8, 12, [1, 3, 3, 1]]
; (edges &| {((edgeChange _) = 1) ? {[]} : {[_]}}).#
# 0
; vertices & {.a _; countEqual [(flatten edges), a]}
# [3, 3, 3, 3, 3, 3, 3, 3]

```
For every positive Floor k the same construction gives the
k-dimensional hypercube. In sign coordinates x_i = 1-2b_i,
the integer observation is the sum of the coordinates. In the
ordinary Euclidean picture the signed coordinate along the unit
body diagonal is that sum divided by the square root of k;
rescaling recovers the integer exactly. The constructive observer
itself needs no real coordinates, square root or Euclidean metric.
Floor zero has only its empty comparison and integer shadow zero.

We began with Contrast, not numerical magnitude. We constructed
Xorridors, observed two kinds of arithmetic, and recovered integers
as a quotient. This recalls Alpöge's description of meeting the
integers for the first time, as paraphrased in the presentation;
we do not claim his object is Shannon's Hotel.

**The integers are the shadow. The Hotel is the structure.**

What might we discover if we kept the structure that casts the
shadow?

---

## Appendix A. Reproducible arithmetic checks

The main paper supplies the general proof; these finite regressions
check the implementations against independently calculated expected
results. Floors 0–4 yield 31 strips and 961 ordered operand pairs.
Native Cart enumerates the operand pairs independently of pairRows.
The closed formulas are used only as an oracle. The final equality
is written on one line to ensure HC evaluates a complete comparison.
```
.allStrips ((Hotel.range 5) &| {strips _});
.cases (allStrips &|& allStrips);
.check {.v _; .a (v .0); .b (v .1);
  .u (tally a); .w (tally b);
  .p (u .0); .m (u .1); .q (w .0); .n (w .1);
  .c (product [a, b]); .s (a + b);
  .got [(tally s), (tally c), (natural s), (natural c), (diaphoric s), (diaphoric c),
   ((tally c) .0) + ((tally c) .1)];
  .want [[p + q, m + n], [(p * q) + (m * n), (p * n) + (m * q)],
   (a.#) + (b.#), (a.#) * (b.#),
   (diaphoric a) + (diaphoric b), (diaphoric a) * (diaphoric b), c.#];
  got = want};
; (Hotel.range 5) & {.n _; (strips n).#}
# [1, 2, 4, 8, 16]
; [allStrips.#, cases.#]
# [31, 961]
; (cases &| {(check _) ? {[]} : {[_]}}).#
# 0

```
Append balanced pairs to each of the 31 strips and check that
the source length and tally increase while the excess is retained.
The equality again compares two complete values.
```
.balancedCheck {.a _; .b (a + [0, 1]); .t (tally a);
  .got [b.#, tally b, diaphoric b];
  .want [(a.#) + 2, [(t .0) + 1, (t .1) + 1], diaphoric a];
  got = want};
; (allStrips &| {(balancedCheck _) ? {[]} : {[_]}}).#
# 0
; [[0] = [0, 1, 0], (diaphoric [0]) = (diaphoric [0, 1, 0]), (natural [0]) = (natural [0, 1, 0])]
# [(), <>, ()]
; [(natural [0, 0]) = (natural [0, 1]), (diaphoric [0, 0]) = (diaphoric [0, 1])]
# [<>, ()]
; [[0, 1] = [1, 0], (tally [0, 1]) = (tally [1, 0])]
# [(), <>]

```
## Appendix B. Bridge to the existing Denum receiver

The rank-one Denum contract is an independent comparison, not a
premise of the construction. Only after constructing and tallying
strips do we construct receivers with phase equal to length modulo
two. Structural Size is not raw length for the empty receiver.
The comparison does not identify Xorridor comparison provenance
with the opposed histories of [hotel-opposed-histories.hc](./hotel-opposed-histories.hc).
A receiver comparison tests phase, rank and raw loads; snapshots
exhibit the existing observations. All 225 ordered pairs through
Floor 3 are included.
```
KD <- './hc/denum.hc';
.receiver {.a _; KD.Denum [((a.#) %% 2), 1, (tally a)]};
.snapshot {.x _; [(x.#), (x.rank), (x & {_}), (x.##), (x.####)]};
.bridge {.p _; .a (p .0); .b (p .1);
  .x (receiver a); .y (receiver b);
  ((x + y) = (receiver (a + b))) ? {(x * y) = (receiver (product [a, b]))}};
; snapshot (receiver A)
# [0, 1, [3, 1], 4, [2]]
; snapshot (receiver (product [A, B]))
# [0, 1, [5, 7], 12, [-2]]
; snapshot (receiver [])
# [0, 1, [0, 0], 1, [0]]
; snapshot (receiver (product [[0, 1], B]))
# [0, 1, [3, 3], 6, [0]]
; [bridge [A, B], bridge [[], B], bridge [A, []], bridge [[0, 1], B]]
# [<>, <>, <>, <>]
.small ((Hotel.range 4) &| {strips _});
.bridgeCases (small &|& small);
; [small.#, bridgeCases.#]
# [15, 225]
; (bridgeCases &| {(bridge _) ? {[]} : {[_]}}).#
# 0

```
## Appendix C. Scope, sources and reproduction

This is the finite comparison-strip construction of the Shtuka
integer cut, not a derivation of independent binary Refinement
from CORE alone. No Cable, Twist, Cayley–Dickson sign rule,
arbitrary real-number primitive, or interpreter extension is
required. HC's existing exact finite counting is the metalanguage.

The white paper is self-contained as exposition and executes as
one HC testdoc in the repository; it imports the bundled
hotel-pull.hc XOR/range functions and denum.hc for Appendix B.
Run from the repository root with:

    deno task hc --testdoc hc/hotel-xorridor-arithmetic.hc

The normal deno task test:doc discovers it automatically. The
appendices retain the regression obligations of GitHub #620.

Sources: [Shtuka 006.27a–c](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/f418ea3b11a3714b48a98bcc9de05e5aed0f4baa28e651225e1ba768ce5a87bf/issues/006-fast-path-video-production/),
[Shtuka 006.30b–g and Prod 006.31b–c](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/6a0adfc198e0ee37edd041a157fb1e4aa30ae15a6e5505a253e388dc412b6374/issues/006-fast-path-video-production/).
For the CORE motivation, the slide deck credits George Spencer-Brown,
Simone Weil and André Weil. The Alpöge callback is an attributed
paraphrase, not a verified direct quotation. No claim of a solution
of the Riemann hypothesis or identification with an absolute shtuka
is made here.
```
