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
## Working with bits

`+^` compares two Rooms bit by bit: `0b0` where they are the same, `0b1`
where they differ. Which bit says "same" is a naming choice, and
exchanging the two gives the same structure. A single bit applies to all
of the other side, so `+^ 0b1` turns every bit over. `pack` makes a list
of bits one value.
```
.pack {_ | \0\};
; [0b0011 +^ 0b0101, 0b0011 +^ 0b1, pack [0b0, 0b1, 0b1]]
# [0b0110, 0b1100, 0b011]
```
Most checks here count what fails, and so should answer 0. A broken check
answers an error, and `&|` keeps an error as an element. It is therefore
counted as a failure, and cannot pass.
```
.fails (.xs, .test)^{(xs &| {(test _) ? {[]} : {[1]}}).#};
; [fails [floor2, {_ = _}], fails [floor2, {_ = 0b00}], fails [floor2, {nosuch _}]]
# [0, 3, 4]
```
## The Fano plane

Comparing two Rooms gives the direction between them. The seven that
leave home are points. Two distinct points compare to a third, and any
two of the three compare to the other.
```
.points (floor3 &| {(0b1 ~ _) ? {[_]}});
.pairs ((points &|& points) &| {((_ .0) = (_ .1)) ? {[]} : {[_]}});
; [points.#, pairs.#]
# [7, 42]
; fails [pairs, {.third ((_ .0) +^ (_ .1)); (third ~ points) ? {(((_ .0) +^ third) = (_ .1)) ? {<>}}}]
# 0
```
A line is its three points, in Floor order. There are seven, with three
through every point, and any two distinct lines share exactly one.
```
.line (.x, .y)^{points &| {(_ ~ [x, y, x +^ y]) ? {[_]}}};
.lines (pairs &| {.p _; .l (line p); ((l .0) = (p .0)) ? {((l .1) = (p .1)) ? {[l]}}});
.shared (.l, .m)^{(l &| {(_ ~ m) ? {[_]}}).#};
; [lines.#, lines .0]
# [7, [0b001, 0b010, 0b011]]
; points & {.x _; (lines &| {(x ~ _) ? {[_]}}).#}
# [3, 3, 3, 3, 3, 3, 3]
; fails [(lines &|& lines), {((_ .0) = (_ .1)) ? {(shared _) = 3} : {(shared _) = 1}}]
# 0
```
## Re-Entry

A window is the last two choices, and they are the same or different.
Return and choose again. Recurrence keeps that comparison, and Recursion
reverses it. Recursion takes four steps to come back; Recurrence, two.
```
.recur (.x, .y)^{[y, y +^ (x +^ y)]};
.reverse (.x, .y)^{[y, (y +^ (x +^ y)) +^ 0b1]};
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
with one more bit, the turn. The turn is a fold over the two Rooms, oldest
bits first. It carries the answer so far, the answer with the Rooms
exchanged, and one remembered bit for each Room.

A new pair of bits, `i` on the left and `j` on the right, continues the
older answer in one step:

    older +^ (i +& (right +^ (j +& mark)))

Here `right` is what is remembered of the right Room. Three settings make
a law. `swap` says when the older answer is the one with the Rooms
exchanged. `gather` says what is remembered. `mark` says whether two new
bits that are both `0b1` turn once more.
```
.step (.swapped, .here, .there, .right, .i, .j, .mark)^{
  ((swapped = 0b1) ? {there} : {here}) +^ (i +& (right +^ (j +& mark)))
};
.Walk {[.swap (_ .0); .gather (_ .1); .mark (_ .2); .state [0b0, 0b0, 0b0, 0b0]; .apply_ {
  .i (_ .0); .j (_ .1); .h (state .0); .t (state .1); .l (state .2); .r (state .3);
  @state [
    (step [swap [i, j], h, t, r, i, j, mark]), (step [swap [j, i], t, h, l, j, i, mark]),
    (gather [l, i]), (gather [r, j])
  ];
}]};
.turn (.swap, .gather, .mark, .x, .y)^{((x |&| y) | (Walk [swap, gather, mark])).state .0};
```
A law answers the turn for two Rooms. `cayley` swaps when the right bit is
`0b1`, and remembers whether a Room has left home: whether any of its bits
was `0b1`.
```
.at-right (.i, .j)^{j};
.any (.x, .y)^{x +| y};
.cayley (.x, .y)^{turn [at-right, any, 0b1, x, y]};
.meet (.law, .h, .k)^{[(h .0) +^ (k .0), (law [h .0, k .0]) +^ ((h .1) +^ (k .1))]};
.times (.law, .xs, .ys)^{(xs &|& ys) & {meet [law, _ .0, _ .1]}};
; floor2 & {.x _; pack (floor2 & {cayley [x, _]})}
# [0b0000, 0b0110, 0b0011, 0b0101]
```
For `cayley` the step has four cases. They read ac, da, bc* and -d*b, the
terms of (a, b)(c, d) = (ac - d*b, da + bc*):

- i = 0, j = 0: `here`
- i = 0, j = 1: `there`
- i = 1, j = 0: `here +^ right`
- i = 1, j = 1: `there +^ right +^ 0b1`

The fold reads the zipped Rooms, and the zip loses nothing. Its newest
bits alone are not enough: these two pairs differ only in the third.
```
.unzip {[pack (_ & {_ .0}), pack (_ & {_ .1})]};
; fails [(floor4 &|& floor4), {(unzip (_ .0 |&| (_ .1))) = _}]
# 0
; [cayley [0b01010, 0b10001], cayley [0b01010, 0b10101]]
# [0b1, 0b0]
```
## The integers

On Floor 0 there is one Room, so a history is just its bit. `level` reads
two strips as the same when, at every Room, the histories one way round
cancel those the other way round. Nothing is deleted.
```
.tally (.xs, .x)^{(xs &| {(_ = x) ? {[1]}}).#};
.about {_ & {[_ .0, (_ .1) +^ 0b1]}};
.level (.xs, .ys)^{
  .all (xs + (about ys));
  (fails [all, {(tally [all, _]) = (tally [all, [_ .0, (_ .1) +^ 0b1]])}]) = 0
};
.one [\0\, 0b0];
.minus [\0\, 0b1];
; [level [[one, minus], []], level [[one], []], times [cayley, [minus], [minus]] = [one]]
# [<>, (), <>]
.strip (.p, .m)^{(p & {one}) + (m & {minus})};
; [(strip [2, 1]).#, level [(strip [2, 1]), [one]], level [(times [cayley, (strip [2, 0]), (strip [0, 3])]), (strip [0, 6])]]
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
; fails [cases, {(level _) = ((excess (_ .0)) = (excess (_ .1)))}]
# 0
.product (.a, .b)^{[(a .0 * (b .0)) + (a .1 * (b .1)), (a .0 * (b .1)) + (a .1 * (b .0))]};
; fails [cases, {(sides (times [cayley, _ .0, _ .1])) = (product [sides (_ .0), sides (_ .1)])}]
# 0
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
.edges ((floor3 &|& floor3) &| {((tally [(_ .0) +^ (_ .1), 0b1]) = 1) ? {[_]}});
.steps-by {.k _; (edges &| {.d ((shadow (_ .0)) - (shadow (_ .1))); ((d * d) = (k * k)) ? {[1]}}).#};
; [edges.#, steps-by 2, steps-by 1]
# [24, 24, 0]
```
The shadow forgets the geometry. Two Rooms can cast the same one, and
cast different ones once each is compared with the same third Room.
```
; [shadow 0b010, shadow 0b100, shadow (0b010 +^ 0b100), shadow (0b100 +^ 0b100)]
# [1, 1, -1, 3]
```
## Undo

The return of a history is whatever brings it home. Undo asks: meet a
history with a strip, then with the strip's return. Is that one copy of
the history for each member of the strip? It is asked from both sides,
for strips whose Rooms are all distinct.
```
.stay {[_, 0b0]};
.back (.law, .xs)^{xs & {[_ .0, (_ .1) +^ (law [_ .0, _ .0])]}};
.undone (.law, .xs, .y)^{
  .copies (xs & {y});
  .bs (back [law, xs]);
  (level [(times [law, bs, (times [law, xs, [y]])]), copies]) ? {
    level [(times [law, (times [law, [y], xs]), bs]), copies]
  }
};
.steps {_ & {[stay _]}};
.at (.xs, .i)^{xs (.0 + i)};
.forks {.fl _; (fl.# &|& (fl.#)) &| {.p _;
  ((p .0) .< (p .1)) ? {[[stay (at [fl, p .0]), stay (at [fl, p .1])]]}}};
.failures (.law, .strips, .fl)^{fails [(strips &|& fl), {undone [law, _ .0, stay (_ .1)]}]};
; [floor1, floor2, floor3] & {failures [cayley, forks _, _]}
# [0, 0, 0]
; [floor1, floor2, floor3] & {failures [cayley, steps _, _]}
# [0, 0, 0]
```
Of the 4,096 rules that treat every Floor alike, only this one and its
mirror image keep undo through Floor 3. No sign law of any kind keeps it
on Floor 4. Both results are in Shtuka 010.12: the first is a search in
HC, and the second was solved in Python, not HC.
https://app.quilt.bio/b/protology/packages/math/shtuka/tree/05487351d0ae8405801d1d95f2820413a09d1d256f6205f855cb0087979e93ec/issues/010-stress-testing-final-results/010.12-HCL-the-Hotel-in-native-HC.md

## What each Floor loses

Floor 1: a step away, taken twice, comes home turned around.
```
; times [cayley, [stay 0b1], [stay 0b1]]
# [[0b0, 0b1]]
```
That step is Re-Entry. Read a window as a history, with whether its two
choices differ as the Room and the older choice as the side. Recursion is
then meeting with one step away, and its four steps are the same four.
```
; (four [reverse, [0b0, 0b0]]) & {[(_ .0) +^ (_ .1), _ .0]}
# [[0b0, 0b0], [0b1, 0b0], [0b0, 0b1], [0b1, 0b1], [0b0, 0b0]]
; four [{meet [cayley, _, stay 0b1]}, stay 0b0]
# [[0b0, 0b0], [0b1, 0b0], [0b0, 0b1], [0b1, 0b1], [0b0, 0b0]]
```
Floor 2: order. These count the ordered pairs that show it.
```
.orders {fails [(_ &|& _), {(cayley _) = (cayley [_ .1, _ .0])}]};
; [floor1, floor2, floor3] & {orders _}
# [0, 6, 42]
```
Floor 3: grouping. These count the ordered triples that show it.
```
.regroup (.law, .x, .y, .z)^{
  (meet [law, (meet [law, stay x, stay y]), stay z]) = (meet [law, stay x, (meet [law, stay y, stay z])])
};
.groups (.law, .fl)^{fails [((fl &|& fl) &|& fl), {regroup [law, _ .0 .0, _ .0 .1, _ .1]}]};
; [floor1, floor2, floor3] & {groups [cayley, _]}
# [0, 0, 168]
```
Grouping shows when three Rooms first become independent, and a later
bit can hide it again. All three triples here are independent. The last
one already was before the newest bit, where its grouping showed.
```
; [regroup [cayley, 0b1000, 0b0100, 0b0010], regroup [cayley, 0b0001, 0b0100, 0b0010], regroup [cayley, 0b1001, 0b0100, 0b0010]]
# [(), (), <>]
; regroup [cayley, 0b100, 0b010, 0b001]
# ()
```
Floor 4: undo. A single history can still be undone, but two strips,
neither one empty, can meet and leave nothing.
```
.first [stay 0b1000, stay 0b0101];
.second [stay 0b1010, stay 0b0111];
; [level [(times [cayley, first, second]), []], undone [cayley, first, second .0]]
# [<>, ()]
; failures [cayley, steps floor4, floor4]
# 0
```
## What each Floor keeps

Presence: every step away leaves a mark. Only home, met with itself,
comes back the same way round. These list the Rooms that do.
```
.unmoved (.law, .fl)^{fl &| {((law [_, _]) = 0b0) ? {[_]}}};
; [floor1, floor2, floor3, floor4] & {unmoved [cayley, _]}
# [[0b0], [0b00], [0b000], [0b0000]]
```
Heredity: a new Floor leaves the older ones alone. When neither Room uses
the newest bit, the turn is the one they had before it: with `i` and `j`
both `0b0`, the step answers `older`. These count the ordered pairs whose
turn changes.
```
.disturbed (.law, .fl)^{fails [(fl &|& fl), {(law [(_ .0) 0b0, (_ .1) 0b0]) = (law _)}]};
; [floor1, floor2, floor3] & {disturbed [cayley, _]}
# [0, 0, 0]
```
Figure 017.13a says why these observations are reasons to choose this
law, with two about grouping: it shows when independence first appears,
and never without it. On Floor 3 the 168 triples that show it are the
7 * 6 * 4 independent ones, and grouping holds exactly for the others.
https://app.quilt.bio/b/protology/packages/occurrence/figure/tree/210b2794ff8eb49bec62d4e04712c9136e6e43e870ec48d0873f0b4eb4c4de4c/issues/017-symbolic-figure-observations/017.13a-Hilary-why-the-ordered-Twist-is-faithful.md
```
.dependent (.x, .y, .z)^{0b000 ~ [x, y, z, x +^ y, x +^ z, y +^ z, (x +^ y) +^ z]};
.timely (.x, .y, .z)^{(regroup [cayley, x, y, z]) = (dependent [x, y, z])};
; fails [((floor3 &|& floor3) &|& floor3), {timely [_ .0 .0, _ .0 .1, _ .1]}]
# 0
```

## Another law on the same Rooms: Clifford

The same step, with other settings, is another law. `marked` never swaps,
and remembers whether an odd number of bits were `0b1`, where `cayley`
remembers whether any was. `unmarked` leaves the mark out as well.
```
.never (.i, .j)^{0b0};
.odd (.x, .y)^{x +^ y};
.marked (.x, .y)^{turn [never, odd, 0b1, x, y]};
.unmarked (.x, .y)^{turn [never, odd, 0b0, x, y]};
```
This is Clifford's law: turn once each time a newer bit of the left Room
passes an older bit of the right one and, if marked, once more where both
have one. Count those directly instead. Zipped with its own length, a Room
gives each bit its distance from the newest.
```
.placed {(_ |&| (_.#)) &| {((_ .0) = 0b1) ? {[_ .1]}}};
.parity {((_ %% 2) = 1) ? {0b1} : {0b0}};
.passes {((placed (_ .0)) &|& (placed (_ .1))) &| {((_ .0) .< (_ .1)) ? {[1]}}};
.meets {((placed (_ .0)) &|& (placed (_ .1))) &| {((_ .0) = (_ .1)) ? {[1]}}};
; fails [(floor4 &|& floor4), {(unmarked _) = (parity ((passes _).#))}]
# 0
; fails [(floor4 &|& floor4), {(marked _) = (parity (((passes _) + (meets _)).#))}]
# 0
```
With every bit marked, Clifford and Cayley-Dickson are one law through
Floor 2 and part on Floor 3. Neither reading of Clifford shows grouping
on these Floors, and both lose undo sooner: `marked` on Floor 3 and
`unmarked` on Floor 1. Presence says where. Each fails first on the Floor
where a Room other than home comes back the same way round.
```
; [floor1, floor2, floor3] & {fails [(_ &|& _), {(marked _) = (cayley _)}]}
# [0, 0, 16]
; [floor1, floor2, floor3] & {[groups [marked, _], groups [unmarked, _]]}
# [[0, 0], [0, 0], [0, 0]]
; [floor1, floor2, floor3] & {failures [marked, forks _, _]}
# [0, 0, 32]
; [unmoved [marked, floor2], unmoved [marked, floor3]]
# [[0b00], [0b000, 0b111]]
; [failures [unmarked, forks floor1, floor1], unmoved [unmarked, floor1]]
# [2, [0b0, 0b1]]
```
The two changes go together. Make only one, and even a single history can
no longer be undone on Floor 3.
```
.only-swap (.x, .y)^{turn [at-right, odd, 0b1, x, y]};
.only-any (.x, .y)^{turn [never, any, 0b1, x, y]};
; [cayley, marked, only-swap, only-any] & {failures [_, steps floor3, floor3]}
# [0, 0, 12, 12]
```
## Merge

Merge keeps only the newest bits: as few as still tell the two Rooms
apart as far as the whole Rooms do. `span` counts what two Rooms reach.
```
.keep (.k, .x)^{pack ((x |&| (x.#)) & {((_ .1) .< k) ? {_ .0} : {0b0}})};
.span (.x, .y)^{(0b1 ~ x) ? {(0b1 ~ y) ? {(x = y) ? {2} : {4}} : {2}} : {(0b1 ~ y) ? {2} : {1}}};
.merge (.x, .y)^{
  .all (span [x, y]);
  ((x.# + 1) & {x.# - _}) &| {.k _; ((span [keep [k, x], keep [k, y]]) = all) ? {[[k, keep [k, x], keep [k, y]]]}} .0
};
```
Two pairs can merge alike while both laws tell them apart, so neither
law can be read from what Merge keeps.
```
; [merge [0b01010, 0b10001], merge [0b01010, 0b10101]]
# [[2, 0b00010, 0b00001], [2, 0b00010, 0b00001]]
; [cayley [0b01010, 0b10001], cayley [0b01010, 0b10101], marked [0b01010, 0b10001], marked [0b01010, 0b10101], unmarked [0b01010, 0b10001], unmarked [0b01010, 0b10101]]
# [0b1, 0b0, 0b0, 0b1, 0b0, 0b1]
```
## Why it holds on every Floor

Exhaustive claims stop at Floor 4. This argument does not. Fix a Floor n,
and read a strip as one integer for each Room: how many histories arrive
there one way round, less how many arrive the other.

**The two readings agree.** `level` says two strips are the same when
those integers are the same at every Room. It adds one strip to the
other turned about, and asks whether the two sides balance. Joining
strips adds the integers, and every list of integers has a strip.

**What meeting does.** Write w(x, y) for the turn of two Rooms, 0 or 1.
Pairing sends each pair of histories, at x and at y, to the Room
x +^ y, with their sides and w(x, y) combined. So the integer at
Room d is the sum, over all x and y with x +^ y = d, of
(-1)^w(x, y) times the integer at x times the integer at y. This depends
only on the integers, so `level` survives meeting on either side.

**The state of the fold.** For `cayley`, after any number of bits it holds w(x, y),
w(y, x), and whether x and y have left home. This is true at the start,
where all four are 0. Each step computes the second entry as it does the
first, with the Rooms exchanged, and a Room has left home once any of
its bits is `0b1`. So it stays true.

**One more bit.** Write v(y) for 1 when y has left home, and 0 when not.
Add a newest bit i to x and j to y. The step says the new turn is

- i = 0, j = 0: w(x, y)
- i = 0, j = 1: w(y, x)
- i = 1, j = 0: w(x, y) + v(y)
- i = 1, j = 1: w(y, x) + v(y) + 1

all modulo 2. Split a strip on Floor n + 1 into a, its Rooms ending in
0, and b, its Rooms ending in 1. Split a second one into c and d. Let *
change the sign at every Room that has left home. Since v(y) is that
change, the four cases contribute ac, da, bc* and -d*b. The first and
last have newest bit 0, and the middle two have 1, so

    (a, b)(c, d) = (ac - d*b, da + bc*).

A Room ending in 1 has left home, so (a, b)* = (a*, -b). These are the
Cayley-Dickson product and conjugation.

**All Floors.** Floor 0 has one Room, no turn, and * changes nothing, so
its strips are the integers. Each Floor doubles the one below. Hence
strips on Floor n, read by `level`, are the n-fold Cayley-Dickson
doubling of the integers, for every n.

The argument uses finite counting and the distributive law. It shows
what the chosen rule gives, and not that the rule must be chosen.
Figure 017.13 proved the same result for the earlier typed Hotel.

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
.agree (.law, .n, .x, .y)^{
  .e (place (x +^ y));
  .signed (((law [x, y]) = 0b0) ? {e} : {neg [n, e]});
  (mul [n, (place x), (place y)]) = signed
};
.exceptions (.law, .n, .fl)^{fails [(fl &|& fl), {agree [law, n, _ .0, _ .1]}]};
; [exceptions [cayley, 1, floor1], exceptions [cayley, 2, floor2], exceptions [cayley, 3, floor3], exceptions [cayley, 4, floor4]]
# [0, 0, 0, 0]
```
## Controls

A check that cannot fail shows nothing. `astray` swaps only when both bits
are `0b1`, so it lacks the exchange in da. The checks must catch it.
```
.at-both (.i, .j)^{i +& j};
.astray (.x, .y)^{turn [at-both, any, 0b1, x, y]};
; [exceptions [astray, 1, floor1], exceptions [astray, 2, floor2], exceptions [astray, 3, floor3], exceptions [astray, 4, floor4]]
# [0, 0, 6, 54]
; [failures [astray, steps floor3, floor3], failures [astray, forks floor3, floor3]]
# [12, 108]
```
`drifting` also swaps when both bits are `0b0`, and not when only the right
one is `0b1`. A new Floor then disturbs the older turns, and Heredity must
catch it.
```
.at-same (.i, .j)^{(i +^ j) +^ 0b1};
.drifting (.x, .y)^{turn [at-same, any, 0b1, x, y]};
; [floor1, floor2, floor3] & {disturbed [drifting, _]}
# [0, 6, 30]
```
`broken` only errors, and must fail everywhere.
```
.broken (.x, .y)^{undefined-name x};
; [exceptions [broken, 2, floor2], disturbed [broken, floor2], failures [broken, steps floor2, floor2]]
# [16, 16, 16]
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
.receives (.law, .rank, .slots, .xs, .ys)^{
  (KD.loads-of ((denum [rank, slots, xs]) * (denum [rank, slots, ys]))) = (loads [slots, (times [law, xs, ys])])
};
.refused (.law, .rank, .slots)^{fails [(slots &|& slots), {receives [law, rank, slots, [stay (_ .0)], [stay (_ .1)]]}]};
; [refused [cayley, 2, slots1], refused [cayley, 3, slots2], refused [cayley, 4, slots3], refused [cayley, 5, slots4]]
# [0, 0, 0, 0]
; [refused [astray, 2, slots1], refused [astray, 3, slots2], refused [astray, 4, slots3], refused [astray, 5, slots4]]
# [0, 0, 6, 54]
; [loads [floor0, times [cayley, (strip [3, 1]), (strip [1, 2])]], receives [cayley, 1, floor0, (strip [3, 1]), (strip [1, 2])]]
# [[5, 7], <>]
