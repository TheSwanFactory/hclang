#!/usr/bin/env hc

```
# Shannon's Hotel
## Recovering arithmetic from Counting and Contrast

A literate, executable white paper in Homoiconic C (HC).

### Abstract

Can arithmetic and geometry be observations of one underlying
construction? We start with Contrast, Orientation and Re-Entry,
admit independent binary Refinement as a kind of Re-Entry, and
construct the comparative directions of Shannon's Hotel. Their
same-Floor composition yields the Fano plane. Two further
operations, concatenation and Cartesian XOR, each take one finite
Xorridor from each of two different Hotels and flatten the result
back into the first. They support two numerical observations:
Natural Count and the integer shadow. Counting the four kinds of
Cartesian encounter proves that both observations preserve addition
and multiplication. The integers are the quotient of the resulting
Diaphoric Pair arithmetic by equality of integer shadow. The inverted
pyramid of Floors, Fano plane and diagonal cube make visible what that
quotient forgets.

This is the HC counterpart of the Shannon's Hotel v31 presentation.
The deck is not publicly shared; the paper is readable without it.
The source notes and geometric figures are linked below.
Each executable passage constructs something or observes what has
already been constructed. The general arguments are mathematical;
finite HC claims are reproducible witnesses, not proofs by testing.

### 1. First things: what do we notice before we count?

The motivation is the search for a deeper geometry behind arithmetic.
The presentation takes inspiration from André Weil's mathematical
analogies and Simone Weil's discipline of attention: notice what is
there before imposing a concept. The contemporary discussion of
absolute shtuki is an analogy and an invitation, not a result of
this paper. See Levent Alpöge's [November remark](https://alpo.ge/remark.pdf)
and [December 7 announcement](https://x.com/__alpoge__/status/2130080183470411888)
for the motivating discussion. We establish
neither an absolute shtuka nor arithmetic geometry in its technical
scheme-theoretic sense.

[CORE Protology](https://radicalcentrism.org/2026/03/16/narrative-self-cafe-v17-protology-the-core-of-generative-systems/)
is named for its three premises: **C**ontrast, **O**rientation and
**Re**-Entry, drawing on George Spencer-Brown's distinction and
Re-Entry. Contrast is difference
before either side is privileged; Orientation is the choice of foreground
and background; Re-Entry is returning to that Contrast.

An orientation history records successive choices. Refinement is a
kind of Re-Entry: return to the Contrast and extend each earlier
history by a new Contrast whose two orientations are both available
independently of previous choices. Arguably it is both kinds of
Re-Entry at once. After the first Floor a Room has a previous choice,
and its two successors either repeat that choice (the same:
Recurrence) or reverse it (the opposite: Recursion). The independence
and finite enumeration are explicit construction assumptions; the HC
program is not a derivation of them from bare CORE. The host's finite
arrays, equality and counts are used as a constructive metalanguage,
not claimed to have been derived from no arithmetic at all.

### 2. Build the Hotel: Rooms, Tubes and Xorridors

A Room is a finite orientation history, including Root, the Room
before any Refinement. Floor k consists of all Rooms with k choices;
the Hotel is all its Floors together. Floor 0 has exactly one Room:
Root. Each independent Refinement supplies one
[bit](https://en.wikipedia.org/wiki/Bit) of orientation information.
Hence Shannon's Hotel, after [Claude Shannon](https://en.wikipedia.org/wiki/Claude_Shannon):
an analogy to [Hilbert's Hotel](https://en.wikipedia.org/wiki/Hilbert%27s_paradox_of_the_Grand_Hotel),
which makes infinity tangible as the Hotel makes the bit tangible.

Represent Root by the empty history. Append either orientation to
extend a Room into its two successors. Labels 0 and 1 are conventional
encodings, not numerical magnitudes of Rooms.

**Reading HC.** A line beginning with a semicolon followed by a line
beginning with a hash is a checked claim and expected answer. True is
`<>`; false is `()`. Braces enclose closures; `_` is the argument.
`.name value;` binds a name. `=` compares two values; `?` and `:`
select alternatives. Arrays use brackets; `.0` selects the first
position. On an array, `.#` counts immediate elements: this is the
Natural Count used throughout the paper. On a numeric result it
converts to Count. `+` concatenates arrays, `&` maps, `&|` flat-maps,
`&&` maps address/value pairs, and `&|&` forms ordered Cartesian
pairs. `.<` compares order; `%%` is remainder. The import
`Hotel <- './hc/hotel-pull.hc'` names a bundled module; `Hotel.bitxor`
accesses its XOR function.

The generator produces Room histories at every depth, including
Root at zero. Later the same enumeration represents comparison strips.
The arrays encode local histories and comparisons; distinct Hotel
instances are supplied by the construction's interpretation, not by
separate HC types or by object-identity tests on these arrays.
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

A Tube connects two Rooms on the same Floor, including a Room with
itself. A Xorridor is the equivalence class of Tubes having the same
ordered comparison strip. It is not a Room or a path of successive
Refinements. Root compared with itself gives the unique Tube on
Floor 0 and the unique Xorridor there: the Identity Xorridor, the
empty strip. Floor 0 has one Room and one Xorridor, not zero of either.
Each positive Floor also has one Identity Xorridor, represented by
a nonempty all-Identity strip. A starting Room and a same-Floor
Xorridor determine a unique destination; applying that direction
twice returns to the start.

We implement equal-width comparison by Zip and the existing Hotel
XOR kernel. It works equally for Room orientations and comparison
strips: the interpretation of the inputs is different. Equal width
is a precondition, not an implicit truncation or padding policy.
Within that domain no comparison position is dropped, including
leading zeroes. This is the familiar
finite affine torsor of binary directions, presented by comparison
rather than by assigning an absolute Room origin.
```
.pointwise {.p _; .a (p .0); .b (p .1);
  a && {Hotel.bitxor [_.1, b (_.0)]}};
; pointwise [[], []]
# []
```
Root compared with itself realizes its Identity Xorridor. The next
three claims show that reversing the order or choosing another Tube
can realize the very same Xorridor.
```
; pointwise [[0, 0, 0], [0, 0, 1]]
# [0, 0, 1]
; pointwise [[0, 0, 1], [0, 0, 0]]
# [0, 0, 1]
; pointwise [[1, 1, 0], [1, 1, 1]]
# [0, 0, 1]
```
Self-comparison on Floor 3 gives its all-Identity Xorridor.
```
; pointwise [[1, 1, 0], [1, 1, 0]]
# [0, 0, 0]
```
Applying direction 001 to Room 110 leads to 111; applying it again
returns to 110.
```
; pointwise [[1, 1, 0], [0, 0, 1]]
# [1, 1, 1]
; pointwise [[1, 1, 1], [0, 0, 1]]
# [1, 1, 0]

```
### 3. Discover geometry: the Fano plane

Follow two Xorridors on the same Floor. Their comparative directions
compose positionwise: two reversals restore Identity. Two distinct
non-Identity directions a and b give the third direction a XOR b,
nonzero and distinct from either. The three constitute an unordered
Triad.

On Floor 3, eight comparison strips arise. The seven nonzero ones
are points; the XOR Triads are lines. Each pair of distinct points
lies on exactly one line, since XOR gives its uniquely determined
third point. Each line contains three points. There are 21 point
pairs, three per line, hence seven lines. Distinct lines meet in
exactly one point: their two-dimensional binary subspaces of a
three-dimensional space intersect in a one-dimensional subspace.
These are the incidences of the Fano plane.

To exhibit the incidence compactly, enumerate the comparison strips
in the order generated above. Their indices 0 through 7 are their
binary addresses, not counts of comparisons. The following enumerates
each Triad once: keep a < b < c with c = a XOR b;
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
.vertices (strips 3);
.at {.p _; (p .0) (.0 + (p .1))};
; (triads &| {.t _; ((pointwise [at [vertices, t .0], at [vertices, t .1]]) = (at [vertices, t .2])) ? {[]} : {[t]}}).#
# 0
; triads & {.t _; t & {at [vertices, _]}}
# [[[0, 0, 1], [0, 1, 0], [0, 1, 1]], [[0, 0, 1], [1, 0, 0], [1, 0, 1]], [[0, 0, 1], [1, 1, 0], [1, 1, 1]], [[0, 1, 0], [1, 0, 0], [1, 1, 0]], [[0, 1, 0], [1, 0, 1], [1, 1, 1]], [[0, 1, 1], [1, 0, 0], [1, 1, 1]], [[0, 1, 1], [1, 0, 1], [1, 1, 0]]]

```
Geometry has appeared before assigning numerical magnitude to a Room.
The incidence theorem is also exercised independently in
[hotel-fano.hc](./hotel-fano.hc). Its points exclude the all-Identity
direction, which acts as the composition identity. We will return to
these same points after constructing arithmetic.

### 4. Natural arithmetic: count without looking at type

A binary address enumerates a Xorridor within a Floor. Natural Count
instead counts positions, so 101 has length three, not magnitude five.
Natural Count does not distinguish Identity from Contrast.

Section 3 composed two Xorridors of one Hotel, position by position.
Arithmetic instead takes one Xorridor from each of two different
Hotels, never two from the same Hotel, and returns one Xorridor to
the first Hotel. The operands may be on different Floors and may be
equal as strips; they are still one from each Hotel. Each operation
first builds a structure that spans both Hotels, then flattens it
into a single strip of the first.

Addition pairs the two strips and flattens the pair: concatenation.
Floors k and l produce Floor k+l of the first Hotel.
It preserves every position in operand order.

Multiplication forms a rectangle of ordered encounters: every position
of the first strip meets every position of the second. Each encounter
yields one comparison via the existing Hotel XOR function: two
reversals restore Identity, just as in Section 3. The pairing has
changed from Zip to Cart. Flatten in row-major order, the first
Hotel's positions outermost, to return to the first Hotel with a
Xorridor on Floor k·l.
These are three separately inspectable stages; Natural Count
needs only the fact that every encounter yields one occurrence.
There is no second, type-blind product constructor.

The following definitions use the existing Hotel XOR for composition.
The chosen row-major traversal is a convention, not a claim that
ordered multiplication is literally commutative.
```
.pairRows {.p _; .a (p .0); .b (p .1);
  a & {.x _; b & {[x, _]}}};
.composeRows {.rows _; rows & {.row _; row & {Hotel.bitxor _}}};
.flatten {.rows _; rows &| {_}};
.product {flatten (composeRows (pairRows _))};
.natural {_.#};
.A [0, 0, 0, 1];
.B [0, 1, 1];
; [natural [0, 1], natural [1, 0, 1]]
# [2, 3]
; [0, 1] + [1, 0, 1]
# [0, 1, 1, 0, 1]
; natural ([0, 1] + [1, 0, 1])
# 5
; pairRows [[0, 1], [1, 0, 1]]
# [[[0, 1], [0, 0], [0, 1]], [[1, 1], [1, 0], [1, 1]]]
; composeRows (pairRows [[0, 1], [1, 0, 1]])
# [[1, 0, 1], [0, 1, 0]]
; product [[0, 1], [1, 0, 1]]
# [1, 0, 1, 0, 1, 0]
; natural (product [[0, 1], [1, 0, 1]])
# 6

```
The smaller rectangle makes all six encounters visible before we
count them. The Count of a concatenation is the sum of the Counts;
the Count of a Cartesian product is their product. Natural arithmetic
is arithmetic of Floors.

The four-by-three rectangle will be the running example for the
integer shadow. These claims expose the pair rows, their composed
rows, and the flattened strip, show that flattening the pair of
operands is their concatenation, and independently compare against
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
; (flatten [A, B]) = (A + B)
# <>
; [(flatten (pairRows [A, B])) = (A &|& B), (product [A, B]) = ((A &|& B) & {Hotel.bitxor _})]
# [<>, <>]

```
### 5. Diaphoric arithmetic: attend to the comparison

[Diaphoric](https://2transform.us/2025/05/07/diaphoris-the-ecstatic-agony-of-divine-glory/)
is a neologism from the Greek roots *dia* (through/apart) and
*phorēin* (to bear): roughly, bearing through difference.

Natural Count treats both kinds alike. But the comparisons do opposite
things: Identity preserves, Contrast reverses. Two reversals restore
Identity. Assign each strip an integer, its integer shadow, and
require the assignment to be additive, multiplicative and unital.
If it distinguishes these two comparisons, Identity reads +1 and
Contrast must square to +1; its distinct shadow is therefore -1.
This is a conditional argument using ordinary integers as the target
of the shadow, not a stipulation of signed multiplication inside the
constructor. Since concatenation is addition, additivity requires
the integer shadow of a whole strip to be the sum of the shadows of
its positions.

| Label | Comparison | Glyph | Integer shadow |
| --- | --- | --- | --- |
| 0 | Identity | ○ | +1 |
| 1 | Contrast | □ | −1 |

The singleton Identity reads +1; Root's empty Identity Xorridor
reads zero. The all-Identity Xorridor on a positive Floor is its
pointwise composition identity, not generally the Cartesian unit.

For a whole strip match one Identity with one Contrast until one
kind is exhausted. The excess is positive if Identities remain and
negative if Contrasts remain. No matching step erases a comparison
from the constructed strip. We can retain the two nonnegative counts
as a Diaphoric Pair (p,m), written [p,m] in HC: p for plus (Identity),
m for minus (Contrast).
Natural Count is N=p+m; the integer shadow is the Diaphoric excess D=p−m.
The two observations read the same pair.
```
.countEqual {.p _; .xs (p .0); .y (p .1);
  (xs &| {.x _; (x = y) ? {[1]} : {[]}}).#};
.tally {.a _; [countEqual [a, 0], countEqual [a, 1]]};
.diaphoric {.t (tally _); (t .0) - (t .1)};
```

The empty Xorridor and a nonempty balanced Xorridor have the same
integer shadow but different Counts. Multiplying by the singleton
Contrast complements each position. Complementing every position
reverses the integer shadow; concatenating a strip with its
complement balances it. An all-Identity strip, in contrast, preserves
every orientation when used as a direction, but has a positive
integer shadow if nonempty.
```
; [[].#, diaphoric [], [0, 1].#, diaphoric [0, 1]]
# [0, 0, 2, 0]
; [diaphoric [0, 0, 0], diaphoric [1, 1, 1]]
# [3, -3]
; [diaphoric A, diaphoric (product [A, [1]]), diaphoric (A + (product [A, [1]]))]
# [2, -2, 0]

```
Consider the same two operands A and B, with four and three
comparisons. A has three Identities and one Contrast; B has one
Identity and two Contrasts. Their concatenation has seven positions
and integer shadow +1. The same twelve encounters constructed earlier
have five Identities and seven Contrasts, hence integer shadow -2.
Nothing in the product was altered to obtain these observations.
```
; [tally A, tally B, tally (A + B), tally (product [A, B])]
# [[3, 1], [1, 2], [4, 3], [5, 7]]
; [natural (A + B), diaphoric (A + B), natural (product [A, B]), diaphoric (product [A, B])]
# [7, 1, 12, -2]
; [tally (product [[0, 1], [0, 1, 1]]), natural (product [[0, 1], [0, 1, 1]]), diaphoric (product [[0, 1], [0, 1, 1]])]
# [[3, 3], 6, 0]

```
The balanced product in the last claim is not empty. Every
encounter remains present even when the integer shadow is zero.
Cartesian multiplication with a singleton Contrast from another
Hotel complements a strip. Repeating the construction with another
operand Hotel restores the original strip, not merely its integer
shadow. The empty strip annihilates under Cartesian product; the
singleton Identity is its unit. These distinctions matter because
the raw strip algebra contains information that its numerical
observations lose.
```
; [pairRows [[], B], pairRows [A, []]]
# [[], [[], [], [], []]]
; [product [[], A], product [A, []], product [[0], A], product [A, [0]]]
# [[], [], [0, 0, 0, 1], [0, 0, 0, 1]]
; product [A, [1]]
# [1, 1, 1, 0]
; (product [(product [A, [1]]), [1]]) = A
# <>
; product [[1, 1], [1, 1]]
# [0, 0, 0, 0]
; [tally (product [[1, 1], [1, 1]]), diaphoric (product [[1, 1], [1, 1]])]
# [[4, 0], 4]
```
This is why a negative times a negative becomes positive: all four
encounters are Contrast with Contrast and restore Identity.
The next claims distinguish empty and all-Identity strips, then show
that ordered strips need not commute although their tallies do.
The last claim also witnesses the integer shadows of the first and
second complements.
```

; [tally [], tally [0], tally [0, 0]]
# [[0, 0], [1, 0], [2, 0]]
; [(product [A, B]) = (product [B, A]), (tally (product [A, B])) = (tally (product [B, A]))]
# [(), <>]
; [(A + B) = (B + A), (tally (A + B)) = (tally (B + A))]
# [(), <>]
; [diaphoric (product [A, [1]]), diaphoric (product [(product [A, [1]]), [1]])]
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

For A and B, p=3, m=1, q=1, n=2. The four actual blocks
are [3,6,1,2], giving (3+2,6+1)=(5,7).
```
.blocks {.ps _;
  [[0, 0], [0, 1], [1, 0], [1, 1]] & {.k _; countEqual [ps, k]}};
; blocks (flatten (pairRows [A, B]))
# [3, 6, 1, 2]
```

Ordinary finite counting and distributivity in the proof
metalanguage justify these factorizations; we have not secretly
used signed multiplication to construct the output. The pair
operations are closed before either numerical observation. Commutativity
and distributivity hold at the pair level, inherited from finite
counts and the partition of encounters; they need not hold as
literal equalities of ordered strips.

**The quotient.** Mathematicians have long constructed the integers
from pairs of naturals. In this construction those pairs have
provenance: they count actual Xorridor comparisons. Two pairs
(p,m) and (q,n) represent the same integer precisely when p+n=q+m.
Their equivalence classes form the usual integers, with the
operations just established. For each positive k, the integer +k
has the Identity Xorridor of Floor k as its shortest representative;
−k has that Floor's all-Contrast Xorridor. At zero the two coincide:
Root's Identity Xorridor. Thus the integer line is already present
in the two outer edges of the inverted pyramid (Section 7), meeting
at Root. Every other Xorridor represents the same integer as one
of those shortest representatives. The Natural quotient is different:
it identifies equal totals, p+m=q+n. Both relations are congruences
for the pair operations, since the corresponding observations
preserve those operations. Neither observation determines the other.
Together they determine the pair: p=(N+D)/2 and m=(N−D)/2.
Thus pairs are exactly the points
(D,N) with |D| ≤ N and N ≡ D mod 2. Count and integer shadow are
the two projections of the inverted pyramid of Section 7. Each row
is the corresponding hypercube of Section 9 viewed along its
diagonal, with multiplicities retained by the census.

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
forget how much was balanced away, min(p,m) opposing pairs.
This last quotient is not a new construction of the
integers but a different way of seeing what the classical
construction leaves behind.

For example (2,0), (3,1) and (4,2) remain three distinct pairs
while all represent +2.
```
; [[tally [0, 0], natural [0, 0], diaphoric [0, 0]], [tally [0, 0, 0, 1], natural [0, 0, 0, 1], diaphoric [0, 0, 0, 1]], [tally [0, 0, 0, 0, 1, 1], natural [0, 0, 0, 0, 1, 1], diaphoric [0, 0, 0, 0, 1, 1]]]
# [[[2, 0], 2, 2], [[3, 1], 4, 2], [[4, 2], 6, 2]]
.sameNatural {.p _; (natural (p .0)) = (natural (p .1))};
.sameInteger {.p _; .u (tally (p .0)); .w (tally (p .1));
  ((u .0) + (w .1)) = ((w .0) + (u .1))};
.signedEqual {.p _; (diaphoric (p .0)) = (diaphoric (p .1))};
.small ((Hotel.range 4) &| {strips _});
; ((small &|& small) &| {((sameInteger _) = (signedEqual _)) ? {[]} : {[_]}}).#
# 0
```
The quotient relation itself uses only nonnegative counts. The
225-case comparison uses signed subtraction solely as an independent
check. The next claims distinguish the two equivalences, then
witness congruence by replacing one operand with an equivalent one.
```
; [[0] = [0, 1, 0], (diaphoric [0]) = (diaphoric [0, 1, 0]), (natural [0]) = (natural [0, 1, 0])]
# [(), <>, ()]
; [(natural [0, 0]) = (natural [0, 1]), (diaphoric [0, 0]) = (diaphoric [0, 1])]
# [<>, ()]
; [[0, 1] = [1, 0], (tally [0, 1]) = (tally [1, 0])]
# [(), <>]
; [sameNatural [[0, 0], [0, 1]], sameInteger [[0, 0], [0, 1]]]
# [<>, ()]
; [sameNatural [[0], [0, 1, 0]], sameInteger [[0], [0, 1, 0]]]
# [(), <>]
; [sameInteger [([0] + B), ([0, 1, 0] + B)], sameInteger [(product [[0], B]), (product [[0, 1, 0], B])]]
# [<>, <>]
; [sameNatural [([0, 0] + B), ([0, 1] + B)], sameNatural [(product [[0, 0], B]), (product [[0, 1], B])]]
# [<>, <>]

```
### 7. Integer shadows across Floors: the inverted pyramid

Adding one Identity and one Contrast moves a Xorridor two Floors
higher without changing its integer shadow. If this pair encounters
any comparison, the two outputs still contain one of each kind;
so such an extension preserves the product's integer shadow on
either side.
Every integer class has arbitrarily high representatives.
```
; [diaphoric (product [(A + [0, 1]), B]), diaphoric (product [A, B]), diaphoric (product [A, (B + [1, 0])])]
# [-2, -2, -2]
```

On Floor k, there are k+1 possible counts of Contrasts, w=0 through
k. The exact integer shadow is k-2w. The shadow has the parity of
k: odd Floors produce odd integers, even Floors produce even
integers. All Floors together produce the full integer line.
The number of strips at each level is the number of ways of
choosing w positions, the binomial coefficient C(k,w).

[Inverted pyramid figure](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/6a0adfc198e0ee37edd041a157fb1e4aa30ae15a6e5505a253e388dc412b6374/issues/006-fast-path-video-production/006.30d-Shtuka-integer-shadows-across-floors.svg):
Floor 0 is the apex at the bottom, and successive Floors widen
above it, hence an inverted (upside-down) pyramid. Align one
representative of every pair on Floors 0–5 with its integer shadow.
The vertical position records Natural Count; the horizontal axis
records the integer shadow. The line forgets the vertical coordinate.
The following executable census retains multiplicity. Its claims
list Floor 0 first; the figure draws Floor 0 at the bottom.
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

Return to the third Floor and read its seven non-Identity strips as
integers. The single-Contrast points read +1, the double-Contrast
points read -1 and the triple-Contrast point reads -3. The
all-Identity direction reads +3, outside the plane. An integer shadow
does not tell us which point we had, or how it participates in XOR
incidence.

[Integer shadows of the Fano plane](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/6a0adfc198e0ee37edd041a157fb1e4aa30ae15a6e5505a253e388dc412b6374/issues/006-fast-path-video-production/006.30e-Shtuka-integer-shadows-of-the-fano-plane.svg).

Unlike Cartesian XOR arithmetic, pointwise XOR on one Floor is
not compatible with integer equivalence. Here two distinct points
have equal integer shadows. Compose both with the same direction,
and their integer shadows become different. This is a precise witness
to the loss of relational information.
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
the integer shadow is the sum of the coordinates. In the
ordinary Euclidean picture the signed coordinate along the unit
body diagonal is that sum divided by the square root of k;
rescaling recovers the integer exactly. The integer shadow
itself needs no real coordinates, square root or Euclidean metric.
Floor 0 contains Root, its self-comparison Tube and its unique
Identity Xorridor, a zero-dimensional cube with one vertex and
integer shadow zero.

We began with Contrast, not numerical magnitude. We constructed
Xorridors, observed two kinds of arithmetic, and recovered integers
as a quotient. In his [December 7 announcement](https://x.com/__alpoge__/status/2130080183470411888)
of a plausible candidate notion of absolute shtuki, Levent Alpöge wrote:

> personally it feels like finally being able to meet the integers for the first time.

The wording is reproduced in the [Advance Intelligence digest of December 7](https://www.advanceintelligence.ai/2026-12-07).
That is the inspiration for our closing image, not a claim that his
object is Shannon's Hotel.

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
compares named values on one line: a newline acts as a comma in HC,
so an infix equality at the end of a line may leave a partially
applied operator which a conditional takes as true.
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
the source length and tally increase while the integer shadow is
retained.
The equality again compares two complete values.
```
.balancedCheck {.a _; .b (a + [0, 1]); .t (tally a);
  .got [b.#, tally b, diaphoric b];
  .want [(a.#) + 2, [(t .0) + 1, (t .1) + 1], diaphoric a];
  got = want};
; (allStrips &| {(balancedCheck _) ? {[]} : {[_]}}).#
# 0

```
## Appendix B. Bridge to the existing Denum receiver

The rank-one Denum contract is an independent comparison, not a
premise of the construction. Only after constructing and tallying
strips do we construct rank-one receivers, one load per address. Each strip
deposits one unit, so the strip count is the load total. Structural Size is
not raw length for the empty receiver.
The comparison does not identify Xorridor comparison provenance
with the opposed histories of [hotel-opposed-histories.hc](./hotel-opposed-histories.hc).
A receiver comparison tests rank and raw loads; snapshots
exhibit the existing observations. All 225 ordered pairs through
Floor 3 are included.
```
KD <- './hc/denum.hc';
.receiver {.a _; KD.Denum ((tally a) | [.~ 1;])};
.snapshot {.x _; [(x .~), (KD.loads-of x), (x.##), (x.####)]};
.bridge {.p _; .a (p .0); .b (p .1);
  .x (receiver a); .y (receiver b);
  ((x + y) = (receiver (a + b))) ? {(x * y) = (receiver (product [a, b]))}};
; snapshot (receiver A)
# [1, [3, 1], 4, [2]]
; snapshot (receiver (product [A, B]))
# [1, [5, 7], 12, [-2]]
; snapshot (receiver [])
# [1, [0, 0], 1, [0]]
; snapshot (receiver (product [[0, 1], B]))
# [1, [3, 3], 6, [0]]
; [bridge [A, B], bridge [[], B], bridge [A, []], bridge [[0, 1], B]]
# [<>, <>, <>, <>]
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
Simone Weil and André Weil. The motivating Alpöge sources are linked
in Section 1, and the concluding quotation is attributed with a link
to its reproduction in Section 9. No claim of a solution
of the Riemann hypothesis or identification with an absolute shtuka
is made here.
```
