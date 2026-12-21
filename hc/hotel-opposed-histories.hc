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
