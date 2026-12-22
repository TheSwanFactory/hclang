#!/usr/bin/env hc
```
# The Hotel in native HC

Rooms, the Fano plane, the integers, and the Cayley-Dickson ladder up to
the sedenions. Every name below is short for native operators. Nothing is
imported until the last check, which compares the result with the Denum.
Finite claims are observations, not proofs.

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
A line is its three points, in Floor order. There are seven, with three
through every point, and any two distinct lines share exactly one.
```
.line (.x, .y)^{.z (compare [x, y]);
  points &| {(_ = x) ? {[_]} : {(_ = y) ? {[_]} : {(_ = z) ? {[_]}}}}};
.lines (pairs &| {.p _; .l (line p); ((l .0) = (p .0)) ? {((l .1) = (p .1)) ? {[l]}}});
.shared (.l, .m)^{(l &| {((tally [m, _]) = 1) ? {[1]}}).#};
; [lines.#, lines .0]
# [7, [0b001, 0b010, 0b011]]
; points & {.x _; (lines &| {((tally [_, x]) = 1) ? {[1]}}).#}
# [3, 3, 3, 3, 3, 3, 3]
; ((lines &|& lines) &| {((_ .0) = (_ .1)) ? {[]} : {((shared _) = 1) ? {[1]}}}).#
# 42
```
## Re-Entry

A window is the last two choices, and they are the same or different.
Return and choose again. Recurrence keeps that comparison, and Recursion
reverses it. Recursion takes four steps to come back; Recurrence, two.
```
.recur (.x, .y)^{[y, differ [y, differ [x, y]]]};
.reverse (.x, .y)^{[y, other (differ [y, differ [x, y]])]};
.four (.f, .w)^{[w, f w, f (f w), f (f (f w)), f (f (f (f w)))]};
; four [reverse, [0b0, 0b0]]
# [[0b0, 0b0], [0b0, 0b1], [0b1, 0b1], [0b1, 0b0], [0b0, 0b0]]
; four [recur, [0b0, 0b1]]
# [[0b0, 0b1], [0b1, 0b0], [0b0, 0b1], [0b1, 0b0], [0b0, 0b1]]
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
The fold reads the zipped Rooms, and the zip loses nothing. Its newest
bits alone are not enough: these two pairs differ only in the third.
```
.unzip {[pack (_ & {_ .0}), pack (_ & {_ .1})]};
; ((floor4 &|& floor4) &| {((unzip (_ .0 |&| (_ .1))) = _) ? {[1]}}).#
# 256
; [turn [doubling, 0b01010, 0b10001], turn [doubling, 0b01010, 0b10101]]
# [0b1, 0b0]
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
Over all strips up to length three, `level` agrees with signed excess,
and meeting multiplies the counts of the two sides as signed numbers do.
```
.sides {[(tally [_, one]), (tally [_, minus])]};
.excess {.s (sides _); (s .0) - (s .1)};
.strips ((floor0 + floor1 + floor2 + floor3) & {.r _; r & {[\0\, _]}});
.cases (strips &|& strips);
; [strips.#, cases.#]
# [15, 225]
; (cases &| {((level _) = ((excess (_ .0)) = (excess (_ .1)))) ? {[1]}}).#
# 225
.product (.a, .b)^{[(a .0 * (b .0)) + (a .1 * (b .1)), (a .0 * (b .1)) + (a .1 * (b .0))]};
; (cases &| {((sides (times [doubling, _ .0, _ .1])) = (product [sides (_ .0), sides (_ .1)])) ? {[1]}}).#
# 225
```
## Shadows

Read a Room's own bits as a strip, and its shadow is an integer. Each
Floor casts a row of Pascal's triangle. On Floor 3, Rooms one bit apart
are the edges of a cube, each counted from both ends, and each edge
changes the shadow by two.
```
.shadow {.r _; (tally [r, 0b0]) - (tally [r, 0b1])};
.census {.s (_ & {shadow _}); [4, 3, 2, 1, 0, -1, -2, -3, -4] &| {.c (tally [s, _]); (c = 0) ? {[]} : {[c]}}};
; [floor0, floor1, floor2, floor3, floor4] & {census _}
# [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]]
.edges ((floor3 &|& floor3) &| {((tally [(compare _), 0b1]) = 1) ? {[_]}});
.steps-by {.k _; (edges &| {.d ((shadow (_ .0)) - (shadow (_ .1))); ((d * d) = (k * k)) ? {[1]}}).#};
; [edges.#, steps-by 2, steps-by 1]
# [24, 24, 0]
```
The shadow forgets the geometry. Two Rooms can cast the same one, and
cast different ones once each is compared with the same third Room.
```
; [shadow 0b010, shadow 0b100, shadow (compare [0b010, 0b100]), shadow (compare [0b100, 0b100])]
# [1, 1, -1, 3]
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
```
## The Denum

HC's ranked Denum multiplies by its own code. Give each history one unit
at its Room and side, newest bit most significant, and the raw loads of
the Denum product match the strip product for every pair of Rooms.
```
KD <- './hc/denum.hc';
.newest {(Bit &|& _) & {(_ .1) (_ .0)}};
.slots1 (newest floor0);
.slots2 (newest slots1);
.slots3 (newest slots2);
.slots4 (newest slots3);
.loads (.slots, .xs)^{(slots & {tally [xs, [_, 0b0]]}) + (slots & {tally [xs, [_, 0b1]]})};
.denum (.rank, .slots, .xs)^{KD.Denum ((loads [slots, xs]) | [.~ rank;])};
.receives (.rule, .rank, .slots, .xs, .ys)^{
  (KD.loads-of ((denum [rank, slots, xs]) * (denum [rank, slots, ys]))) = (loads [slots, (times [rule, xs, ys])])
};
.received (.rule, .rank, .slots)^{((slots &|& slots) &| {(receives [rule, rank, slots, [stay (_ .0)], [stay (_ .1)]]) ? {[1]}}).#};
; [received [doubling, 2, slots1], received [doubling, 3, slots2], received [doubling, 4, slots3], received [doubling, 5, slots4]]
# [4, 16, 64, 256]
; [received [careless, 2, slots1], received [careless, 3, slots2], received [careless, 4, slots3], received [careless, 5, slots4]]
# [4, 16, 58, 202]
; [loads [floor0, times [doubling, (strip [3, 1]), (strip [1, 2])]], receives [doubling, 1, floor0, (strip [3, 1]), (strip [1, 2])]]
# [[5, 7], <>]
