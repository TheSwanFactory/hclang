#!/usr/bin/env hc
```
# The Hotel in native HC

Rooms, the Fano plane, the integers, and the Cayley-Dickson ladder up to
the sedenions. Nothing is imported: every name below is short for native
operators. Finite claims are observations, not proofs.

## Rooms

A bit is a choice of two sides, and neither side is nil. A Room is the
bits chosen so far, oldest first, held as one value. Every Room on a
Floor is asked the same next question, so `&|&` makes the next Floor.
```
.Bit <0b0, 0b1>;
.join (.x, .y)^{x y};
.next {(_ &|& Bit) & join};
.floor0 [\0\];
.floor1 (next floor0);
.floor2 (next floor1);
.floor3 (next floor2);
.floor4 (next floor3);
; floor2
# [0b00, 0b01, 0b10, 0b11]
; [floor0, floor1, floor2, floor3, floor4] & {_.#}
# [1, 2, 4, 8, 16]
```
## Words for bits

`0b0` stands for "same". Which bit does is a naming choice: exchanging
the two gives the same structure. `pack` makes a list of bits one value.
```
.differ (.x, .y)^{(x = y) ? {0b0} : {0b1}};
.other {(_ = 0b0) ? {0b1} : {0b0}};
.either (.x, .y)^{(x = 0b1) ? {0b1} : {y}};
.pack {_ | \0\};
.compare (.x, .y)^{pack ((x |&| y) & differ)};
; compare [0b0011, 0b0101]
# 0b0110
```
## The Fano plane

Comparing two Rooms gives the direction between them. The seven that
leave home are points. Two distinct points compare to a third, and any
two of the three compare to the other.
```
.tally (.xs, .x)^{(xs &| {(_ = x) ? {[1]}}).#};
.points (floor3 &| {(_ = 0b000) ? {[]} : {[_]}});
.pairs ((points &|& points) &| {.p _; ((p .0) = (p .1)) ? {[]} : {[p]}});
; [points.#, pairs.#]
# [7, 42]
; (pairs &| {.p _; .third (compare p); ((tally [points, third]) = 1) ? {((compare [p .0, third]) = (p .1)) ? {[1]}}}).#
# 42
```
## Histories and strips

A history is a Room and a bit saying which way round it arrives. A strip
is a list of histories. Strips join with `+`, and meet by pairing every
history of one with every history of the other.

When two histories meet, their Rooms are compared and so are their bits,
with one more bit, the turn. The turn is a fold over the two Rooms. It
carries the answer so far, the answer with the Rooms exchanged, and
whether each Room has left home.

`doubling` says how each new pair of bits continues the older answer. Its
four cases read ac, da, bc* and -d*b, the terms of
(a, b)(c, d) = (ac - d*b, da + bc*).
```
.doubling (.here, .there, .left, .right, .i, .j)^{
  (i = 0b0) ? {(j = 0b0) ? {here} : {there}} : {
    (j = 0b0) ? {differ [here, right]} : {other (differ [there, right])}
  }
};
.Walk {[.rule _; .state [0b0, 0b0, 0b0, 0b0]; .apply_ {
  .i (_ .0); .j (_ .1); .h (state .0); .t (state .1); .l (state .2); .r (state .3);
  @state [(rule [h, t, l, r, i, j]), (rule [t, h, r, l, j, i]), (either [l, i]), (either [r, j])];
}]};
.turn (.rule, .x, .y)^{((x |&| y) | (Walk rule)).state .0};
.meet (.rule, .h, .k)^{
  [compare [h .0, k .0], (differ [(turn [rule, h .0, k .0]), (differ [h .1, k .1])])]
};
.times (.rule, .xs, .ys)^{(xs &|& ys) & {meet [rule, _ .0, _ .1]}};
; floor2 & {.x _; pack (floor2 & {turn [doubling, x, _]})}
# [0b0000, 0b0110, 0b0011, 0b0101]
```
## The integers

On Floor 0 there is one Room, so a history is just its bit. `level` reads
two strips as the same when, at every Room, the histories one way round
cancel those the other way round. Nothing is deleted.
```
.about {_ & {[_ .0, other (_ .1)]}};
.level (.xs, .ys)^{
  .all (xs + (about ys));
  (all &| {.h _; ((tally [all, h]) = (tally [all, [h .0, other (h .1)]])) ? {[]} : {[1]}}).# = 0
};
.one [\0\, 0b0];
.minus [\0\, 0b1];
; [level [[one, minus], []], level [[one], []], times [doubling, [minus], [minus]] = [one]]
# [<>, (), <>]
.strip (.p, .m)^{(p & {one}) + (m & {minus})};
; [(strip [2, 1]).#, level [(strip [2, 1]), [one]], level [(times [doubling, (strip [2, 0]), (strip [0, 3])]), (strip [0, 6])]]
# [3, <>, <>]
```
## Undo

The return of a history is whatever brings it home. Undo asks: meet a
history with a strip, then with the strip's return. Is that one copy of
the history for each member of the strip? It is asked from both sides.
```
.stay {[_, 0b0]};
.back (.rule, .xs)^{xs & {[_ .0, (differ [_ .1, (turn [rule, _ .0, _ .0])])]}};
.undone (.rule, .xs, .y)^{
  .copies (xs & {y});
  .bs (back [rule, xs]);
  (level [(times [rule, bs, (times [rule, xs, [y]])]), copies]) ? {
    level [(times [rule, (times [rule, [y], xs]), bs]), copies]
  }
};
.steps {_ & {[stay _]}};
.at (.xs, .i)^{xs (.0 + i)};
.forks {.fl _; (fl.# &|& (fl.#)) &| {.p _;
  ((p .0) .< (p .1)) ? {[[stay (at [fl, p .0]), stay (at [fl, p .1])]]}}};
.failures (.rule, .strips, .fl)^{((strips &|& fl) &| {(undone [rule, _ .0, stay (_ .1)]) ? {[]} : {[1]}}).#};
; [failures [doubling, forks floor1, floor1], failures [doubling, forks floor2, floor2], failures [doubling, forks floor3, floor3]]
# [0, 0, 0]
; [failures [doubling, steps floor1, floor1], failures [doubling, steps floor2, floor2], failures [doubling, steps floor3, floor3]]
# [0, 0, 0]
```
Of the 4,096 rules that treat every Floor alike, only `doubling` and its
mirror image keep undo through Floor 3, and no sign law keeps it on
Floor 4. That search is in Shtuka 010.12.
https://app.quilt.bio/b/protology/packages/math/shtuka/tree/05487351d0ae8405801d1d95f2820413a09d1d256f6205f855cb0087979e93ec/issues/010-stress-testing-final-results/010.12-HCL-the-Hotel-in-native-HC.md

## What each Floor loses

Floor 1: a step away, taken twice, comes home turned around.
```
; times [doubling, [stay 0b1], [stay 0b1]]
# [[0b0, 0b1]]
```
Floor 2: order. These count the ordered pairs that show it.
```
.orders {.fl _; ((fl &|& fl) &| {((turn [doubling, _ .0, _ .1]) = (turn [doubling, _ .1, _ .0])) ? {[]} : {[1]}}).#};
; [orders floor1, orders floor2, orders floor3]
# [0, 6, 42]
```
Floor 3: grouping. These count the ordered triples that show it.
```
.groups {.fl _; (((fl &|& fl) &|& fl) &| {.t _;
  .x (stay (t .0 .0)); .y (stay (t .0 .1)); .z (stay (t .1));
  ((meet [doubling, (meet [doubling, x, y]), z]) = (meet [doubling, x, (meet [doubling, y, z])])) ? {[]} : {[1]}
}).#};
; [groups floor1, groups floor2, groups floor3]
# [0, 0, 168]
```
Floor 4: undo. A single history can still be undone, but two strips,
neither one empty, can meet and leave nothing.
```
.first [stay 0b1000, stay 0b0101];
.second [stay 0b1010, stay 0b0111];
; [level [(times [doubling, first, second]), []], undone [doubling, first, second .0]]
# [<>, ()]
; failures [doubling, steps floor4, floor4]
# 0
```
## An independent check

The doubling again, written on nested pairs of ordinary integers. It
shares nothing with the fold. `n` is the Floor, and 0 stands for any
pair of zeros.
```
.pair (.p, .q)^{(p = 0) ? {(q = 0) ? {0} : {[p, q]}} : {[p, q]}};
.neg (.n, .p)^{(p = 0) ? {0} : {(n = 0) ? {0 - p} : {[(neg [n - 1, p .0]), (neg [n - 1, p .1])]}}};
.star (.n, .p)^{(p = 0) ? {0} : {(n = 0) ? {p} : {pair [(star [n - 1, p .0]), (neg [n - 1, p .1])]}}};
.plus (.n, .p, .q)^{(p = 0) ? {q} : {(q = 0) ? {p} : {(n = 0) ? {p + q} : {
  pair [(plus [n - 1, p .0, q .0]), (plus [n - 1, p .1, q .1])]}}}};
.mul (.n, .p, .q)^{(p = 0) ? {0} : {(q = 0) ? {0} : {(n = 0) ? {p * q} : {
  .a (p .0); .b (p .1); .c (q .0); .d (q .1); .m (n - 1);
  pair [(plus [m, (mul [m, a, c]), (neg [m, (mul [m, (star [m, d]), b])])]),
    (plus [m, (mul [m, d, a]), (mul [m, b, (star [m, c])])])]}}}};
.Place {[.v 1; .apply_ {@v ((_ = 0b0) ? {[v, 0]} : {[0, v]});}]};
.place {(_ | (Place ())).v};
; [place 0b01, mul [2, (place 0b10), (place 0b11)], mul [2, (place 0b11), (place 0b10)]]
# [[0, [1, 0]], [0, [-1, 0]], [0, [1, 0]]]
.agree (.rule, .n, .x, .y)^{
  .e (place (compare [x, y]));
  .signed (((turn [rule, x, y]) = 0b0) ? {e} : {neg [n, e]});
  (mul [n, (place x), (place y)]) = signed
};
.agreements (.rule, .n, .fl)^{((fl &|& fl) &| {(agree [rule, n, _ .0, _ .1]) ? {[1]}}).#};
; [agreements [doubling, 1, floor1], agreements [doubling, 2, floor2], agreements [doubling, 3, floor3], agreements [doubling, 4, floor4]]
# [4, 16, 64, 256]
```
## Controls

An error counts as true in HC, so a broken check could pass. `careless`
is `doubling` without the exchange in da. The checks must catch it.
```
.careless (.here, .there, .left, .right, .i, .j)^{
  (i = 0b0) ? {here} : {
    (j = 0b0) ? {differ [here, right]} : {other (differ [there, right])}
  }
};
; [agreements [careless, 1, floor1], agreements [careless, 2, floor2], agreements [careless, 3, floor3], agreements [careless, 4, floor4]]
# [4, 16, 58, 202]
; failures [careless, steps floor3, floor3]
# 12
