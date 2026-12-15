#!/usr/bin/env hc
```
# Shannon's Hotel: Natural and Diaphoric arithmetic

Shtuka 006.27a–c, 006.30c–g; GitHub #620.
https://app.quilt.bio/b/protology/packages/math/shtuka/tree/f418ea3b11a3714b48a98bcc9de05e5aed0f4baa28e651225e1ba768ce5a87bf/issues/006-fast-path-video-production/
https://app.quilt.bio/b/protology/packages/math/shtuka/tree/f9068c3855b9e82d2abaa75b4373663fd06f3e73c6825e596f0ad7e6a6c90797/issues/006-fast-path-video-production/

A Xorridor is represented by an ordered finite strip of comparisons:
0 is Identity and 1 is Contrast. Unlike a packed integer label, a strip
retains its Floor (length), including leading Identities. Floor 0 is
the empty strip. This is not a collection of Xorridors or a collection
of opposed histories.

Construct once, observe twice. The integer is a quotient of Diaphoric
Pairs, not an input to the construction.

## 1. Pair, compose, flatten

The three stages remain independently inspectable. Cart constructs
every occurrence pair, including equal-valued pairs. Hotel XOR composes
each pair into one comparison. Row-major flattening concatenates the
rows. Addition is ordinary strip concatenation. Flattened, the pair
rows are the native Cart `&|&` of the two strips (cart-zip.hc).
```
Hotel <- './hc/hotel-pull.hc';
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
```
## 2. Four Cartesian blocks and two shadows

For arbitrary finite strips with tallies [p,m] and [q,n], the four
pair classes contain pq, pn, mq, mn encounters. Equal comparisons
compose to Identity; unequal comparisons compose to Contrast.
The resulting tally is [pq+mn,pn+mq]. Its total is (p+m)(q+n);
its signed excess is (p-m)(q-n). Concatenation adds each count.

This is the analytical proof for arbitrary finite strips. The following
claims count the actual encounters, rather than compute the answer
from the pair formula. Natural Count is type-blind; the constructor
does not need to change when we ask the Diaphoric question.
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
The balanced product is nonempty. Cancellation is an observation,
not deletion of encounters. Reversing operand order can change the
strip but not its two counts. Compare the same rectangle traversed
by columns instead of rows (Cart of B and A, using symmetric XOR).
```
; [(product [A, B]) = (product [B, A]), (tally (product [A, B])) = (tally (product [B, A]))]
# [(), <>]
; [(A + B) = (B + A), (tally (A + B)) = (tally (B + A))]
# [(), <>]
; [diaphoric (product [[1], A]), diaphoric (product [[1], (product [[1], A])])]
# [-2, 2]
```
## 3. Exhaustive finite witnesses

Generate strips without treating their labels as integer values.
For lengths 0 through 4 this generates 31 strips and 961 ordered
operand pairs, including mixed Floors and both empty-factor orders.
Native Cart pairs the operands, so the cases do not depend on pairRows.
The comparison below uses independently tallied factors and the
closed formulas only as the oracle, never to build a product.
```
.strips {.n _; (n = 0) ? {[[]]} : {
  (strips ((n - 1).#)) &| {.s _; [s + [0], s + [1]]}
}};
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
## 4. The reverse pyramid: integers are quotients of Diaphoric Pairs

The pair algebra retains both counts. The Natural quotient forgets
which kind, and the Integer quotient forgets balance. The equivalence
of pairs [p,m] and [q,n] for the latter is p+n=q+m, even without signed
arithmetic. Both relations are compatible with pair addition and
multiplication by the four-block proof.

For any strip, appending [0,1] adds one to each tally and raises its
Floor by two without changing its integer shadow. All integers are
represented (by homogeneous strips, or empty for zero) and each
has arbitrarily high representatives. Floor parity and integer
parity coincide. The two alternating families of Floors project
to the interleaved odd and even integer values.

Check the actual image and binomial multiplicities of each Floor
through 5, including zero and odd negative values.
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
Holding a third strip fixed, sums and Cartesian products each retain
both Natural and Integer equivalence. The analytical proof
above handles the unbounded case. Small witnesses below pin the
two distinct relations.
```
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
## 5. Cube versus Fano incidence

Floor k is a k-cube. Each edge flips one comparison; the signed
excess is k-2w where w counts Contrasts. This is the rescaled projection
along the body diagonal. For k=3 the eight vertices lie in four
shadow levels with multiplicities 1,3,3,1. The seven nonzero labels
also form the Fano plane (hotel-fano.hc), but its XOR incidence is
not the cube's adjacency.

Pointwise XOR at fixed width is NOT the Cartesian arithmetic product.
It need not respect integer equivalence. Preserve the positions of
the bits; use the corresponding-position construction from Cart/Zip.
```
.pointwise {.p _; .a (p .0); .b (p .1);
  a && {Hotel.bitxor [_.1, b (_.0)]}};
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
; [diaphoric [0, 1, 0], diaphoric [1, 0, 0]]
# [1, 1]
; [pointwise [[0, 1, 0], [1, 0, 0]], pointwise [[1, 0, 0], [1, 0, 0]]]
# [[1, 1, 0], [0, 0, 0]]
; [diaphoric (pointwise [[0, 1, 0], [1, 0, 0]]), diaphoric (pointwise [[1, 0, 0], [1, 0, 0]])]
# [-1, 3]
```
## 6. Independent rank-one Denum bridge

Only after constructing and tallying strips, compare their arithmetic
with the rank-one Denum receiver. Its phase is Count modulo two;
its structural Size is not the length of an empty strip. This
does not identify comparison provenance with opposed-history
provenance (hotel-opposed-histories.hc), or change either contract.

Two Denums are equal when phase, rank and loads agree, so the bridge
compares receivers directly, over every ordered pair of strips
through Floor 3. `snapshot` only exhibits the conventions.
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
Scope: finite bit strips with supplied binary comparison positions.
The constructions do not require Cable, Twist, a signed multiplication
primitive, or a Denum receiver. Testdoc witnesses are finite; the
analytical derivation is the general proof. No new language operator.
```
