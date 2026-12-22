#!/usr/bin/env hc
```
# Shannon's Hotel: Count opposed histories (Explore 024.38)

https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/22a062fbf430167cf9238d82c22ea84550eeb987604af3f5d360a43b8e5d53e0/issues/024-denum-elevator/024.38-KD-Arithmetic-by-Counting-Opposed-Histories.md

This test bridges Hotel Pull and the locked Shtuka 002.11 fixed-rank
Denum contract. Construct ordered, bracketed Xorridor histories first.
Read their destination and accumulated Twist with the shared typed Hotel
constructor, independently of ranked multiplication and the preserved
encoded Pull/CD oracle. Count occurrences at antipodal addresses only
at the receiver boundary.

Legacy fixtures spell a leaf [direction index] and a join [left, right].
Decode them at the boundary into actual ordered typed Cells; the join
itself sees neither indices nor signs. The fixed BSP reference is the
explicit ordered selector. The numbers encode directions, not Rooms.
```
Hotel <- './hc/hotel-constructors.hc';
Oracle <- './hc/hotel-pull.hc';
KD <- './hc/denum.hc';
.observeEncoded {.h _;
  (h.# = 1) ? {[(h .0), 0]} : {
    .l (observeEncoded (h .0)); .r (observeEncoded (h .1));
    .a (l .0); .b (r .0);
    [Oracle.bitxor [a, b], (((l .1) + (r .1) + (Oracle.cd (Oracle.pull [a, b]))) %% 2)]
  }};
.a <“affirmed”, “opposed”>;
.b <“affirmed”, “opposed”>;
.c <“affirmed”, “opposed”>;
.d <“affirmed”, “opposed”>;
.bases [{a}, {b}, {c}, {d}];
.reverse {.xs _; (Hotel.range xs.#) & {.i _; Hotel.at [xs, (((xs.# - 1) - i).#)]}};
.catalog {.floor _; (Hotel.directionRows (reverse (Hotel.prefix [bases, floor]))) & {reverse _}};
.catalog4 (catalog 4);
.readTree (.h, .dirs)^{
  (h.# = 1) ? {Hotel.historyLeaf (Hotel.at [dirs, h .0])} : {
    Hotel.historyJoin [(readTree [h .0, dirs]), (readTree [h .1, dirs])]
  }
};
.readAll (.hs, .dirs)^{hs & {readTree [_, dirs]}};
.reading (.h, .dirs)^{[(Hotel.addressFor [dirs, h.destination]), (Hotel.bitForKind (h.action .1))]};
.observeHistory {.h _; reading [(readTree [h, catalog4]), catalog4]};
.stay [0];
.ret [[1], [1]];
.opposed {.h _; [ret, h]};
.floorCatalog {.rank _; catalog ((rank = 1) ? {1} : {((rank - 1).#)})};
.address (.h, .dirs, .d)^{
  .r (reading [h, dirs]);
  (r .0) + (d * (r .1))
};
.typedHistoryDenum (.rank, .dirs, .hs)^{
  .n (2 ** rank); .d ((n / 2).#);
  .addresses (hs & {address [_, dirs, d]});
  .loads ((Hotel.range n) & {.i _;
    (addresses &| {.j _; (i = j) ? {[1]} : {[]}}).#});
  KD.Denum (loads | [.~ rank;])
};
.historyDenum (.rank, .hs)^{
  .dirs (floorCatalog rank);
  typedHistoryDenum [rank, dirs, (readAll [hs, dirs])]
};
.snapshot {.x _; [(x .~), (KD.loads-of x), (x.##), (x.####)]};
```
The two histories of Zero are distinct constructions. Return reverses
an accumulated reading without changing its destination. It does not
introduce a new direction or a new Hotel Refinement.
```
; observeHistory stay
# [0, 0]
; observeHistory ret
# [0, 1]
; observeHistory (opposed [3])
# [3, 1]
; observeHistory (opposed (opposed [3]))
# [3, 0]
; ((Hotel.range 16) &| {.a _; ((observeHistory (opposed [a])) = [a, 1]) ? {[]} : {[a]}}).#
# 0
```
The scalar subcarrier uses only the two histories of Zero, realized on
Floor 1. Its compressed rank-one receiver is not the full Floor-1
receiver (which has rank two). Each history occurrence deposits one
numerical unit at its observed address, so the number of encounters is the
load total; it is not the number of leaves of the history. The constructor
receives the independently computed addressed tallies, one load per address,
not sequential public Apply, which follows a different address rule.

Addition concatenates the already addressed histories; multiplication
constructs every ordered pair as a new history via immediate Cart.
Compare rank, all raw loads, represented Size and signed observation, not
merely the final gap.
```
.checkArithmetic (.rank, .a, .b)^{
  .dirs (floorCatalog rank);
  .left (readAll [a, dirs]); .right (readAll [b, dirs]);
  .x (typedHistoryDenum [rank, dirs, left]); .y (typedHistoryDenum [rank, dirs, right]);
  .s (typedHistoryDenum [rank, dirs, (left + right)]);
  .t (typedHistoryDenum [rank, dirs, (Hotel.historyCart [left, right])]);
  [(((snapshot (x + y)) = (snapshot s)) ? {1} : {0}),
    (((snapshot (x * y)) = (snapshot t)) ? {1} : {0})]
};
.A [stay, stay, stay, ret];
.B [stay, ret, ret];
; snapshot (historyDenum [1, A])
# [1, [3, 1], 4, [2]]
; snapshot (historyDenum [1, (A &|& B)])
# [1, [5, 7], 12, [-2]]
; checkArithmetic [1, A, B]
# [1, 1]
; checkArithmetic [1, [], B]
# [1, 1]
; snapshot (historyDenum [1, []])
# [1, [0, 0], 1, [0]]
```
The exact twenty-encounter example. A has three Stay and two Return
histories; B has one Stay and three Return histories. Stay deposits on
the positive slot and Return on the negative slot of the rank-one
receiver, so the counted tallies are A = [3, 2] and B = [1, 3]: Natural
totals 5 and 4. Concatenation counts 9 occurrences with loads [4, 5]
and signed excess -1. The occurrence count is the load total, the Size.
```
.A5 [stay, stay, stay, ret, ret];
.B4 [stay, ret, ret, ret];
.x5 (historyDenum [1, A5]);
.y4 (historyDenum [1, B4]);
; [A5.#, B4.#, (A5 + B4).#, (A5 &|& B4).#]
# [5, 4, 9, 20]
; snapshot x5
# [1, [3, 2], 5, [1]]
; snapshot y4
# [1, [1, 3], 4, [-2]]
; snapshot (historyDenum [1, (A5 + B4)])
# [1, [4, 5], 9, [-1]]
```
Cart builds 20 actual ordered encounters. Classified by their two
factors (Stay-Stay, Stay-Return, Return-Stay, Return-Return) they form
blocks 3, 9, 2, 6. Matching readings route to the positive slot (3+6)
and opposed readings to the negative slot (9+2), giving loads [9, 11]
and signed excess -2. Ranked `+` and `*` reproduce every field. The
occurrence counts add under `+` and multiply under `*` because the load
totals do, so their parities, 1+0 = 1 and 1*0 = 0 modulo 2, need no field
of their own.
```
.block {.h _; (2 * ((observeHistory (h .0)) .1)) + ((observeHistory (h .1)) .1)};
.blocks {.hs _; (Hotel.range 4) & {.k _; (hs &| {.h _; ((block h) = k) ? {[1]} : {[]}}).#}};
; blocks (A5 &|& B4)
# [3, 9, 2, 6]
; snapshot (historyDenum [1, (A5 &|& B4)])
# [1, [9, 11], 20, [-2]]
; [(x5.##) %% 2, (y4.##) %% 2, ((x5 + y4).##) %% 2, ((x5 * y4).##) %% 2, KD.loads-of (x5 * y4), (x5 * y4).####]
# [1, 0, 1, 0, [9, 11], [-2]]
; checkArithmetic [1, A5, B4]
# [1, 1]
```
With an empty factor Cart has no encounters: the tally is zero
occurrences and zero loads, although the receiver's structural Size
(`.##`) is still 1.
```
; [([] &|& B4).#, snapshot (historyDenum [1, ([] &|& B4)])]
# [0, [1, [0, 0], 1, [0]]]
```
Continuing from the source and from the summary. A ranked Denum is a
summary of addressed histories, and ranked `+` and `*` continue it: one
more Cart over the source histories counts the same receiver as one
more ranked product of the summary, 80 encounters with loads [38, 42].
The summary is enough for this arithmetic, but it forgets the source:
A5r reorders A5, has the same summary and continues the same way, yet
its encounters are different histories.
```
.A5r [ret, stay, stay, ret, stay];
.zA (historyDenum [1, A]);
; [snapshot (historyDenum [1, ((A5 &|& B4) &|& A)]), snapshot ((x5 * y4) * zA)]
# [[1, [38, 42], 80, [-4]], [1, [38, 42], 80, [-4]]]
; [snapshot (historyDenum [1, ((A5 + B4) &|& B)]), snapshot ((x5 + y4) * (historyDenum [1, B]))]
# [[1, [14, 13], 27, [1]], [1, [14, 13], 27, [1]]]
; [A5 = A5r, (snapshot x5) = (snapshot (historyDenum [1, A5r]))]
# [(), <>]
; [(snapshot (historyDenum [1, (A5r &|& B4)])) = (snapshot (historyDenum [1, (A5 &|& B4)])), ((A5r &|& B4) &| {[_ .0]}) = ((A5 &|& B4) &| {[_ .0]})]
# [<>, ()]
```
Native Star records are observations, not operands (Shtuka 002.11):
`A5 * B4` answers 20 joint encounter records, and Star refuses to take
them back in. Continue from the source instead: Cart keeps the
histories as plain pairs, so a further Star counts all 80 encounters.
The supported Star domain is ordinary finite arrays of Counts and
nested arrays; records, scalars and declared Counts refuse. Provenance
of an edited record is deferred: a record is ordinary data, and only
its re-entry into Star is refused.
```
; [(A5 * B4).#, (A5 * B4) * A, ((A5 &|& B4) * A).#]
# [20, $!.joint-product-domain, 80]
```
Full Floor-2 and Floor-3 examples. Non-scalar directions are the
Xorridor destinations; the extra slot distinction records history.
In the fixed BSP reference, grouping 1,2,4 gives opposite readings.
```
; observeHistory [[[1], [2]], [4]]
# [7, 0]
; observeHistory [[1], [[2], [4]]]
# [7, 1]
; checkArithmetic [3, [[0], [1], (opposed [2])], [[2], [3], (opposed [0])]]
# [1, 1]
; checkArithmetic [4, [[1], [2], (opposed [4])], [[4], [7], (opposed [3])]]
# [1, 1]
```
A nonempty product with balanced observation (the existing KD
zero-divisor witness). Four actual joined histories survive and
their opposed gaps vanish. This is not an empty Frame or zero raw load.
```
.za [[1], [10]];
.zb [[4], (opposed [15])];
.zp (historyDenum [5, (za &|& zb)]);
; ((Hotel.range 32) &| {.i _; (((KD.loads-of zp) (.0 + i)) = 0) ? {[]} : {[i]}})
# [5, 14, 21, 30]
; [zp.##, zp.####]
# [4, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]]
; checkArithmetic [5, za, zb]
# [1, 1]
```
Conjugate at the history level, not through ranked Denum conjugate
(which remains outside the locked contract). Equal nonzero directions
give a positive scalar after this reversal. The test checks a distributed
inner reading on integer coordinates (2,1) and (1,-1).
```
.conjugateHistory {.h _; (((observeHistory h) .0) = 0) ? {h} : {opposed h}};
.ia [[0], [0], [1]];
.ib [[0], (opposed [1])];
.ic (ib & {conjugateHistory _});
; ((historyDenum [2, (ia &|& ic)]).####) .0
# 1
; ((historyDenum [2, (ia &|& (ia & {conjugateHistory _}))]).####) .0
# 5
; checkArithmetic [2, ia, ic]
# [1, 1]
```
Scope: explicit finite trees, unit occurrences, fixed BSP reading and
ranked receivers within the 32-slot bound. This is an executable bridge
to the existing abstraction, not a new runtime history primitive,
rank conversion, generic native Star semantics, or a ranked conjugation
contract. The ordinary Frame Size of a comparison label or a tree is
not the numerical tally of history occurrences.

The encoded reader is now an oracle. Compare it with the typed join, not
with another implementation of the same address recursion. Compare
actual source occurrences and destination-local cancellation.
```
.oracleSamples [stay, ret, (opposed [3]), (opposed (opposed [3])), [[[1], [2]], [4]], [[1], [[2], [4]]], [[10], (opposed [15])]];
; oracleSamples & {.h _; (observeHistory h) = (observeEncoded h)}
# [<>, <>, <>, <>, <>, <>, <>]
.dirs1 (catalog 1);
.leftTyped (readAll [A5, dirs1]);
.rightTyped (readAll [B4, dirs1]);
.joined (Hotel.historyCart [leftTyped, rightTyped]);
.first (joined .0);
; [joined.#, (first.left === (leftTyped .0)), (first.right === (rightTyped .0))]
# [20, <>, <>]
; snapshot (typedHistoryDenum [1, dirs1, joined])
# [1, [9, 11], 20, [-2]]
; Hotel.destinationBalance [(dirs1 .0), joined]
# [con, con]
.zeroProduct (Hotel.historyCart [(readAll [za, catalog4]), (readAll [zb, catalog4])]);
; [zeroProduct.#, (Hotel.destinationKinds [(catalog4 .5), zeroProduct]).#, (Hotel.destinationKinds [(catalog4 .14), zeroProduct]).#, Hotel.destinationBalance [(catalog4 .5), zeroProduct], Hotel.destinationBalance [(catalog4 .14), zeroProduct]]
# [4, 2, 2, [], []]
.noncancel (readAll [[stay, (opposed [1])], dirs1]);
; [Hotel.destinationBalance [(dirs1 .0), noncancel], Hotel.destinationBalance [(dirs1 .1), noncancel]]
# [[id], [con]]
; Hotel.historyLeaf []
# $!!.empty-history-floor
```
## 1. The correspondence theorem for the shared HC constructors

Fix n ≥ 1 ordered, independently variable binary Refinements, each with
its own lexical binding. Use the same bindings and order throughout.
Take finite lists of finite trees built by historyLeaf and historyJoin.
Addition concatenates lists. Multiplication uses historyCart. Identify
lists when destinationBalance gives equal kind sequences at every
direction. Equality here concerns the observed kinds and multiplicities.
Distinct source occurrences and bracketings remain in the raw records.

**Theorem.** With the ordered selector of faithfulTwist, this quotient
is the n-fold Cayley–Dickson doubling over ℤ in the convention of §4.
Its scalar part is initial among associative unital rings with unital
maps. The theorem concerns the mathematical operations defined by the
HC closures, assuming sufficient evaluation resources. The finite
receiver, arbitrary fabricated records and machine verification of the
interpreter are outside its scope.

## 2. What the closures compute

Write E for id and C for con. Write ⊕ for comparing two action kinds,
so equal kinds give E and unequal kinds give C. This is addition modulo
two under E ↦ 0, C ↦ 1. Use it componentwise on directions. The empty
catalog gives one empty row. Each directionRows step prepends both
choices to every shorter row, hence lists every direction exactly once.
sameDirection checks ordered bindings and kinds. Thus destinationKinds
partitions occurrences without identifying equal-looking bindings.

For a co-bound pair, compareOrientations implements ⊕ on kinds.
transportCell compares an origin with both witnessOptions. Exactly one
candidate has the requested action, so transport preserves the kind.
composeEncounter therefore combines actions by ⊕. For positive Floors,
historyLeaf gives (x,E) and historyJoin applies composeEncounter twice,
first to the inherited actions and then to the observed Twist. Induction
on the ordered tree gives the reading of every join as

    (x,α) joined to (y,β) ↦ (x ⊕ y, α ⊕ β ⊕ wₙ(x,y)).

Here twistColumn gives the destination Cells and wₙ is the terminal
windowLabel. Each join retains its children. No associativity of the
join has been used.

## 3. Reading the selector on every Floor

Write L, R, D for the stationary left, right and destination roles.
An inactive column EE has all three stationary. The active columns
EC, CE, CC have respectively L, R, D. activeTwistColumns preserves
their order. A prefix has all three directions nonzero exactly when two
different roles have appeared. This is equivalent to independence of
the input pair over the binary field.

twistRead starts with two equal readings. In advanceWindow the retained
middle and the two possible fresh endpoints produce one window of each
kind. Recurrence preserves the old kind and Recursion exchanges it,
each uniquely. Thus the initial choice of witness reading is immaterial.

By induction on the unconsumed active list, birthSteps skips repetitions
of the first role. If no change occurs it advances once by Recursion
only for D. An empty list stays E. At the first change successorRole
uses L → R → D → L for Recursion and the reverse turn for Recurrence.
tailSteps then exchanges once per remaining active column. In particular
a zero operand gives E, an equal nonzero pair gives C, and exchange of
independent operands reverses the birth turn while preserving tail length.
These facts also explain why a prefix Return must be reconsidered when
the prefix acquires an independent continuation.

Let x,y be the lower directions and append the newest column. Write
w = wₙ(x,y), v = wₙ(y,x), and ν(y) = E for zero, C otherwise. Then

- EE gives w.
- EC gives v.
- CE gives w ⊕ ν(y).
- CC gives v ⊕ ν(y) ⊕ C.

To verify the recurrence, EE disappears. For independent x,y, v = w ⊕ C
and ν(y) = C. Each active append is one tail exchange, giving precisely
the three displayed values. For dependent prefixes the active answers
in EC, CE, CC order follow directly from the cycle and Return rule.

- x = y = 0 has no prior role and gives E, E, C.
- x = 0 ≠ y has first role L and gives E, C, E.
- y = 0 ≠ x has first role R and gives E, E, C.
- x = y ≠ 0 has first role D and gives C, E, C.

Substitution of the zero and equal-pair readings into the recurrence
gives these same four triples. This exhausts the cases, including the
first doubling from the stipulated empty-strip reading w₀ = E.

## 4. Destination balance and doubling

For a list A let pₓ and mₓ count E and C histories at x. kindParts
separates the two lists. cancelKinds zips them and drops the paired
prefix from each, removing min(pₓ,mₓ) of each kind. Thus normalizeKinds
leaves a unique sequence determined by zₓ = pₓ − mₓ and conversely.
This difference is a mathematical observation. The constructor only
needs finite lists. Two tallies (p,m), (q,r) agree exactly when
p+r = q+m, the sameBalance test.

Choose any nonzero e. Return, the join of two leaves at e, reads (0,C).
Joining it to a leaf at x gives (x,C), whereas the leaf gives (x,E).
Consequently all integer coordinate vectors have representatives by
finite repetition and concatenation, including the empty list for zero.

For a second list B write its counts at y as qᵧ,rᵧ. The Cartesian pairs
from x,y all arrive at x ⊕ y. Before the local Twist the two counts are
pₓqᵧ + mₓrᵧ and pₓrᵧ + mₓqᵧ. A C Twist interchanges them. Thus with
σ(E) = 1 and σ(C) = −1, the observed product at d is

    z_d(AB) = Σ_{x ⊕ y = d} σ(wₙ(x,y)) zₓ(A) zᵧ(B).

Concatenation adds the vectors. The formula proves congruence in both
arguments, even inside a larger bracketed tree, and bilinearity.
The coordinate map is injective on the quotient by normalization and
surjective by Return. A single leaf at zero is the multiplicative unit.

Write uₓ for the basis vector at x. Define conjugation linearly by
uₓ* = σ(ν(x))uₓ. Split the newest column into E and C halves. For a
left pair (a,b) and right pair (c,d), the four cases of §3 give ac,
da, bc* and −d*b respectively, where the star on d means conjugation.
Indeed EC reverses factor order, CE conjugates the lower right basis
factor, and CC reverses order and negates that conjugated product.
By bilinearity the resulting pair is

    (a,b)(c,d) = (ac − (d*)b, da + b(c*)).

Conjugation on the enlarged basis is (a,b)* = (a*,−b), since every
upper direction is nonzero. These are exactly the Cayley–Dickson
doubling and involution in this convention. The projected zero-direction
basis at the start has unit product and trivial conjugation. Induction
now identifies every finite Floor, including the compatible embedding
a ↦ (a,0) by EE. No finite sweep supplies the induction step.

## 5. The scalar universal property

Restrict to histories ending at zero on any positive Floor. The two
generators are Stay and Return. The join formula has wₙ(0,0) = E.
Hence the scalar quotient has componentwise addition and product
(p,m)(q,r) = (pq+mr,pr+mq) before cancellation. The same formulas
hold for arbitrary finite action strips by actionProduct on valid
Cells with a common left target and explicit transport. Every strip
can be represented by replacing each kind by Stay or Return. Empty
is additive zero, one Stay is multiplicative unit, and one Return is
its additive inverse. The cross-sum criterion identifies the quotient
bijectively with ℤ via (p,m) ↦ p−m. The two formulas preserve both
operations, giving the unital ring laws.

For any associative unital ring S send (p,m) to p copies of 1_S plus
m copies of −1_S. Cross-sum equality makes this well defined. It
preserves addition by concatenation, multiplication by distribution
over the four encounter blocks, and the unit by construction. Every
unital map must send Stay to 1_S and Return to its additive inverse.
Finite sums exhaust the quotient, so the map is unique. This proves
initiality, including the empty and balanced cases. Floor zero itself
has no nonzero e. Its scalar opposition is inherited from a positive
Floor, as in the rank-one compression above.

The result depends on the independent binary choices and the specified
ordered continuation. CORE permits other continuations. Changing the
active tail to Recurrence breaks §3 while preserving the destination.

## 6. Why select the ordered Twist?

[Figure 017.13a](https://app.quilt.bio/b/protology/packages/occurrence/figure/tree/210b2794ff8eb49bec62d4e04712c9136e6e43e870ec48d0873f0b4eb4c4de4c/issues/017-symbolic-figure-observations/017.13a-Hilary-why-the-ordered-Twist-is-faithful.md)
connects this construction with the selection results in math/shtuka.

A walk from Start to Middle to Terminal gives the operands a, b and
the direct comparison d = a ⊕ b. At each active Refinement exactly
one of the three Rooms differs from the other two. Start differing
means b is stationary, Middle differing means d is stationary, and
Terminal differing means a is stationary. This is the role record of
§3, read through Rooms. Math/shtuka 012.08 keeps the orientation
on its cycle Start → Terminal → Middle → Start, which reads
R → L → D → R. That is the reverse turn, which §3 assigns to
Recurrence, so the two selectors agree. A nontrivial Return and
staying home have the same destination, but the middle occurrence
distinguishes them.

A signed XOR product cannot replay its two input histories. Every
normalized binary Twist on the same finite directions gives each
output the same number of preimages, so no such law retains more
output bits than another. What the faithful product preserves is a
specific distinction: the first emergence of independence among
direction histories.

With access to successive zero-extended prefixes of the same table,
observe a square for one direction, operand exchange for two and
regrouping for three. Score the first disagreement against the first
XOR-independent prefix, including the case where none exists.
[Math/shtuka 012.09](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/9c8242b3f9bcffcb9b4b3fd3769e50a6a649861550e7e88d60a0e329fbba879b/issues/012-complex-geometry/012.09-Hilary-what-does-multiplication-retain.md)
proves that, among normalized signed XOR Twists of direction rank
n ≥ 3, the perfect-scoring laws are CD/BSP up to reference choice.
The ordered prefix matters: a later Refinement can change a
regrouping signal after independence has already emerged.

The typed join shows each signal on the four-Cell catalog. Address
bits 1, 2, 4, 8 run from the oldest Cell to the newest, as in
012.09. Only Zero squares to Identity. The triple (1, 2, 4) becomes
independent at the third Refinement and (8, 2, 4) at the fourth;
their groupings disagree. (9, 2, 4) also became independent at the
third, yet at the fourth its groupings agree, so a final comparison
alone misses its birth. Reading directions below 8 on the
three-Cell catalog gives the same answers, which is Heredity.
```
; (Hotel.range 16) &| {.a _; ((observeHistory [[a], [a]]) = [0, 1]) ? {[]} : {[a]}}
# [0]
; [[1, 2, 4], [8, 2, 4], [9, 2, 4]] & {.t _; [(observeHistory [[[t .0], [t .1]], [t .2]]), (observeHistory [[t .0], [[t .1], [t .2]]])]}
# [[[7, 0], [7, 1]], [[14, 0], [14, 1]], [[15, 0], [15, 0]]]
.catalog3 (catalog 3);
.lower [[[1], [2]], [[2], [1]], [[3], [5]], [[7], [7]], [[[1], [2]], [4]], [[1], [[2], [4]]]];
; lower & {.h _; (reading [(readTree [h, catalog3]), catalog3]) = (observeHistory h)}
# [<>, <>, <>, <>, <>, <>]
```
[012.13](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/9c8242b3f9bcffcb9b4b3fd3769e50a6a649861550e7e88d60a0e329fbba879b/issues/012-complex-geometry/012.13-Hilary-when-each-rung-becomes-forced.md)
imposes the four requirements in a fixed order and finds the first
direction rank at which each removes the freedom the earlier ones
leave, modulo reference choices. The thresholds depend on that
order. The signed Step Ladder rank is one greater than the direction
rank n; it is the rank argument of historyDenum and checkArithmetic
above, whose catalogs read n = rank − 1 direction Cells above rank
one.

- D₂ (n = 1), complex: Presence. Every nonzero direction squares
  to Opposition. One free bit is removed.
- D₃ (n = 2), quaternion: No false Contrast. Dependent triples
  associate. All triples here are dependent. Presence leaves five
  free bits, and this removes them.
- D₄ (n = 3), octonion: Witness newly independent triples. Grouping
  disagrees at the first independent prefix. Three free bits are
  removed.
- D₅ (n = 4), sedenion: Heredity. Preserve the already selected
  table on older directions. Three free bits are removed.

The same four requirements determine every subsequent doubling.
Heredity is meaningful earlier and becomes independently decisive
at D₅ after the other three requirements. The first-signal score
alone leaves freedom at quaternion rank because it has no eligible
three-direction prefix there. Requiring associativity at that rank
together with Presence is sufficient to select the quaternion table.

These results explain which observation the chosen Re-Entry
continuation realizes. The construction in §§1–5 and the prior
selection theorem address complementary questions: how to realize
the law with typed histories and why to choose that law if first
independence is the information we want to preserve. The choice of
objective, independent binary Refinements and normalized signed XOR
Routing remain explicit premises. CORE enables alternative
continuations, as the active-tail control demonstrates.
```
