#!/usr/bin/env hc
```
# Shannon's Hotel: Count opposed histories (Explore 024.38)

https://app.quilt.bio/b/protology/packages/occurrence/explore/tree/22a062fbf430167cf9238d82c22ea84550eeb987604af3f5d360a43b8e5d53e0/issues/024-denum-elevator/024.38-KD-Arithmetic-by-Counting-Opposed-Histories.md

This test bridges Hotel Pull and the locked Shtuka 002.11 fixed-rank
Denum contract. Construct ordered, bracketed Xorridor histories first.
Read their destination and accumulated Twist with the existing Hotel
Pull/CD reader, independently of ranked multiplication. Then count
the actual occurrences at the corresponding antipodal addresses.

A leaf is [direction]; a binary join is [leftHistory, rightHistory].
The leaf convention is the fixed BSP reference. The numbers encode
Xorridor comparisons, not Rooms or signed coefficients.
```
Hotel <- './hc/hotel-pull.hc';
KD <- './hc/denum.hc';
.observeHistory {.h _;
  (h.# = 1) ? {[(h .0), 0]} : {
    .l (observeHistory (h .0)); .r (observeHistory (h .1));
    .a (l .0); .b (r .0);
    [Hotel.bitxor [a, b], (((l .1) + (r .1) + (Hotel.cd (Hotel.pull [a, b]))) %% 2)]
  }};
.stay [0];
.ret [[1], [1]];
.opposed {.h _; [ret, h]};
.address {.p _; .h (p .0); .d (p .1); .r (observeHistory h);
  (r .0) + (d * (r .1))};
.historyDenum {.p _; .rank (p .0); .hs (p .1);
  .n (2 ** rank); .d ((n / 2).#);
  .addresses (hs & {.h _; address [h, d]});
  .loads ((Hotel.range n) & {.i _;
    (addresses &| {.j _; (i = j) ? {[1]} : {[]}}).#});
  KD.Denum [((hs.#) %% n), rank, loads]};
.snapshot {.x _; [(x.#), (x.rank), (x & {_}), (x.##), (x.####)]};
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
; ((Hotel.range 16) &| {.a _;
  ((observeHistory (opposed [a])) = [a, 1]) ? {[]} : {[a]}}).#
# 0
```
The scalar subcarrier uses only the two histories of Zero, realized on
Floor 1. Its compressed rank-one receiver is not the full Floor-1
receiver (which has rank two). Each history occurrence deposits one
numerical unit at its observed address. Count is the number of such
encounters modulo width; it is not the number of leaves of the history.
The constructor receives the independently computed addressed tallies,
not sequential public Apply, which follows a different address rule.

Addition concatenates the already addressed histories; multiplication
constructs every ordered pair as a new history via immediate Cart.
Compare all raw loads, phase, rank, represented Size and signed
observation, not merely the final gap.
```
.checkArithmetic {.p _; .rank (p .0); .a (p .1); .b (p .2);
  .x (historyDenum [rank, a]); .y (historyDenum [rank, b]);
  .s (historyDenum [rank, (a + b)]);
  .t (historyDenum [rank, (a &|& b)]);
  [(((snapshot (x + y)) = (snapshot s)) ? {1} : {0}),
    (((snapshot (x * y)) = (snapshot t)) ? {1} : {0})]};
.A [stay, stay, stay, ret];
.B [stay, ret, ret];
; snapshot (historyDenum [1, A])
# [0, 1, [3, 1], 4, [2]]
; snapshot (historyDenum [1, (A &|& B)])
# [0, 1, [5, 7], 12, [-2]]
; checkArithmetic [1, A, B]
# [1, 1]
; checkArithmetic [1, [], B]
# [1, 1]
; snapshot (historyDenum [1, []])
# [0, 1, [0, 0], 1, [0]]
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
; ((Hotel.range 32) &| {.i _; (((zp & {_}) (.0 + i)) = 0) ? {[]} : {[i]}})
# [5, 14, 21, 30]
; [zp.#, zp.##, zp.####]
# [4, 4, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]]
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
```
