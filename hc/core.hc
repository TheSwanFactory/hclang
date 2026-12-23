#!/usr/bin/env hc
```
# From Core to the Hotel and the integers

Core is a Contrast, an Orientation, and returning to that Contrast. This
builds the Hotel's Rooms from it, and reads the integers. HC supplies the
lists, equality and repetition. The Hotel itself is imported only to
compare. Every name is short for native operators, and finite claims are
observations, not proofs.

## States come back

The Contrast is one bit, and its two values are the orientations. A return
keeps the orientation or changes it. A light switch does this forever and
is only ever in two states.
```
.Bit <0b0, 0b1>;
.same {_};
.changed {_ +^ 0b1};
.returns {[same _, changed _]};
; Bit & {returns _}
# [[0b0, 0b1], [0b1, 0b0]]
; [changed 0b0, changed (changed 0b0)]
# [0b1, 0b0]
```
## Occurrences do not

Keep every orientation, in order. A history then returns to the same
Contrast both ways, so each Floor doubles. There is no second Contrast.
```
.Latest {[.seen _; .apply_ {@seen _;}]};
.last {(_ | (Latest ())).seen};
.next {.h _; (returns (last h)) & {h _}};
.floor1 (Bit & {_});
.floor2 (floor1 &| {next _});
.floor3 (floor2 &| {next _});
; floor2
# [0b00, 0b01, 0b11, 0b10]
; [floor1, floor2, floor3] & {_.#}
# [2, 4, 8]
```
These are the Hotel's Rooms, in another order. The Hotel asks each Floor a
next question. Here it is one question, asked again.
```
.fails (.xs, .test)^{(xs &| {(test _) ? {[]} : {[1]}}).#};
Hotel <- './hc/hotel.hc';
; [Hotel.floor3.#, fails [Hotel.floor3, {_ ~ floor3}], fails [floor3, {_ ~ (Hotel.floor3)}]]
# [8, 0, 0]
```
Since every return was to the same Contrast, two histories compare return
by return. Any two of the seven that leave home give another of the seven,
which is the Fano plane.
```
.points (floor3 &| {(0b1 ~ _) ? {[_]}});
.pairs ((points &|& points) &| (.x, .y)^{(0b1 ~ (x +^ y)) ? {[[x, y]]}});
; [points.#, pairs.#, fails [pairs, (.x, .y)^{(x +^ y) ~ points}]]
# [7, 42, 0]
```
## The integers, read without counting

A strip is a list of returns. Read it by pairing off: a return one way
cancels one the other way that is still held, and any other is held. What
is left is nested, each return around the rest. No number is used.
```
.Hold {[.held []; .apply_ {
  .b _; .h held;
  @held ((h = []) ? {[b, h]} : {((h .0) = b) ? {[b, h]} : {h .1}});
}]};
.settle {(_ | (Hold ())).held};
; [settle [0b0, 0b0, 0b1], settle [0b1, 0b1]]
# [[0b0, []], [0b1, [0b1, []]]]
```
Going out and back settles to nothing, and is not equal to nothing. It
comes to zero, and it happened.
```
; [(settle [0b0, 0b1]) = [], [0b0, 0b1] = []]
# [<>, ()]
```
Strips add by joining, and multiply by comparing every return in one with
every return in the other. HC's own numbers appear only here, to check the
reading, over all strips of up to three returns.
```
.times (.xs, .ys)^{(xs &|& ys) & (.x, .y)^{x +^ y}};
.size {.x _; (x = []) ? {0} : {1 + (size (x .1))}};
.value {.v (settle _); (v = []) ? {0} : {((v .0) = 0b0) ? {size v} : {0 - (size v)}}};
.tally (.xs, .x)^{(xs &| {(_ = x) ? {[1]}}).#};
.excess {(tally [_, 0b0]) - (tally [_, 0b1])};
.strips ([[]] + ((floor1 + floor2 + floor3) & {_ & {_}}));
.cases (strips &|& strips);
; [strips.#, cases.#, fails [strips, {(value _) = (excess _)}]]
# [15, 225, 0]
; fails [cases, (.x, .y)^{((settle x) = (settle y)) = ((excess x) = (excess y))}]
# 0
; fails [cases, (.x, .y)^{(value (x + y)) = ((excess x) + (excess y))}]
# 0
; fails [cases, (.x, .y)^{(value (times [x, y])) = ((excess x) * (excess y))}]
# 0
```
Going out and back must not matter to a product. Comparing passes, and so
does its opposite, which only exchanges the names. As a control, a rule
that ignores the left side fails.
```
.disturbed (.rule)^{fails [cases, (.x, .y)^{
  (settle ((x &|& y) & rule)) = (settle (((x + [0b0, 0b1]) &|& y) & rule))
}]};
; [disturbed (.x, .y)^{x +^ y}, disturbed (.x, .y)^{(x +^ y) +^ 0b1}]
# [0, 0]
; disturbed (.x, .y)^{y}
# 180
```
## What Core leaves open

The same strips can be read by holding everything. They are then a tally,
where nothing joined to something ever comes to nothing. So the integers
are one reading, and not the only one.
```
; fails [cases, (.x, .y)^{((x + y) = []) = ([x, y] = [[], []])}]
# 0
```
Nor does Core choose a turn. The Hotel runs two laws on these same Rooms,
Cayley-Dickson and Clifford. They agree on Floors 1 and 2, and part on
Floor 3.
```
; [floor1, floor2, floor3] & {fails [(_ &|& _), {(Hotel.cayley _) = (Hotel.marked _)}]}
# [0, 0, 16]
```
## Cayley-Dickson is the only turn that notices exactly when Rooms diverge

Rooms diverge when none of them is home, and no comparison among them is.
Ask it of the newest step `e`, which is `0b1` in the last place alone:

- **By itself:** a turn notices `e` when meeting it twice comes back turned.
- **With one Room:** it notices when exchanging the two makes a difference.
- **With two Rooms:** it notices when regrouping the three does, wherever
  `e` stands among them.

`missed` counts the times a turn stays quiet at a divergence, or speaks
without one.
```
.diverge {(fails [_, {0b1 ~ _}]) = 0};
.quiet (.same, .rooms)^{same = ((diverge rooms) = ())};
.alone (.law, .e)^{fails [[e], {(law [_, _]) = 0b1}]};
.with-one (.law, .e, .fl)^{fails [fl, {.a _;
  quiet [(law [e, a]) = (law [a, e]), [e, a, e +^ a]]
}]};
.three (.a, .b, .c)^{[a, b, c, a +^ b, a +^ c, b +^ c, (a +^ b) +^ c]};
.places (.e, .a, .b)^{[[e, a, b], [a, e, b], [a, b, e]]};
.with-two (.law, .e, .fl)^{fails [((fl &|& fl) &| (.a, .b)^{places [e, a, b]}), (.a, .b, .c)^{
  quiet [Hotel.regroup [law, a, b, c], three [a, b, c]]
}]};
.missed (.law, .e, .fl)^{(alone [law, e]) + (with-one [law, e, fl]) + (with-two [law, e, fl])};
.cayley {Hotel.cayley _};
.marked {Hotel.marked _};
; [[0b1, floor1], [0b01, floor2], [0b001, floor3], [0b0001, (floor3 &| {next _})]] & (.e, .fl)^{missed [cayley, e, fl]}
# [0, 0, 0, 0]
; [[0b1, floor1], [0b01, floor2], [0b001, floor3]] & (.e, .fl)^{missed [marked, e, fl]}
# [0, 0, 74]
```
**The only one.** On Floor 2 a turn answers nine pairs of Rooms that are not
home, so there are 512 turns: one for each choice of pairs that come back
turned. Try them all. Each Floor has its own newest step.
```
.away (floor2 &| {(0b1 ~ _) ? {[_]}});
.Choose {[.made [[]]; .apply_ {.pair _; .old made; @made (old + (old & {_ + [pair]}));}]};
.choices (((away &|& away) | (Choose ())).made);
.turn-by {.turned _; {(_ ~ turned) ? {0b1} : {0b0}}};
.notices {.law _;
  ((missed [law, 0b10, [0b00, 0b10]]) = 0) ? {(missed [law, 0b01, floor2]) = 0}
};
.noticing (choices &| {.law (turn-by _); (notices law) ? {[law]}});
; [choices.#, noticing.#]
# [512, 2]
```
The two are one turn. Exchange the two sides of any one Room, and either
becomes the other. One of them is Cayley-Dickson.
```
.agree (.f, .g)^{(fails [(floor2 &|& floor2), {(f _) = (g _)}]) = 0};
.side (.r, .x)^{(x = r) ? {0b1} : {0b0}};
.exchanged (.law, .r)^{(.x, .y)^{
  (((law [x, y]) +^ (side [r, x])) +^ (side [r, y])) +^ (side [r, x +^ y])
}};
; fails [away, {agree [exchanged [noticing .0, _], noticing .1]}]
# 0
; (noticing &| {(agree [_, cayley]) ? {[1]}}).#
# 1
```
## Every Floor, by symbols

Trying every turn stops at Floor 2, but the reason does not. It never asks
which Rooms it has, only for the new step and some older Rooms. So write
Rooms in symbols: `0b110` is `x` with `y`, and `0b001` is `e`, the new
step. What holds for the symbols holds for any older Rooms put in their
place, on any Floor.

**Cayley-Dickson notices on every Floor.** Two older Rooms differ, are
equal, or one or both are home. There are no other cases. Of the Floor
below, use only what noticing gives: home never turns, a Room met twice
does, and exchange shows when two Rooms differ. The turn for `x` and `y`
themselves is not known, so `symbol-cases` tries both answers. Any other
question about the Floor below answers an error. `grown` adds the new bits
with the Hotel's own `step`.
```
.x 0b100;
.y 0b010;
.e 0b001;
.below (.p, .q, .v)^{(.a, .b)^{
  (a = 0b00) ? {0b0} : {(b = 0b00) ? {0b0} : {(a = b) ? {0b1} : {
    ([a, b] = [p, q]) ? {v} : {([a, b] = [q, p]) ? {v +^ 0b1} : {not-known}}
  }}}
}};
.older {(_ .0) (_ .1)};
.grown (.lower, .mark)^{(.a, .b)^{
  .p (older a); .q (older b);
  Hotel.step [b .2, (lower [p, q]), (lower [q, p]), ((0b1 ~ q) ? {0b1} : {0b0}), a .2, b .2, mark]
}};
; fails [(floor3 &|& floor3), {((grown [Hotel.cayley, 0b1]) _) = (Hotel.cayley _)}]
# 0
```
`misses` asks the three questions again. The first two are asked of every
Room and pair, since the next Floor will use the answers. So is whether
home still never turns. Regrouping compares four meetings, `meetings-of`,
and one that does not answer a bit is a miss too, so no error passes.
```
.meetings-of (.a, .b, .c)^{[[b, c], [a, b +^ c], [a +^ b, c], [a, b]]};
.symbol-cases ([[0b10, 0b01], [0b10, 0b10], [0b10, 0b00], [0b00, 0b10], [0b00, 0b00]] &|& Bit);
.misses (.mark, .rooms, .v)^{
  .p (rooms .0); .q (rooms .1);
  .law (grown [below [p, q, v], mark]);
  .both ([p 0b0, p 0b1] &|& [q 0b0, q 0b1]);
  .squares (fails [[p 0b0, p 0b1], {((law [_, _]) = 0b1) = (0b1 ~ _)}]);
  .exchanges (fails [both, (.a, .b)^{quiet [(law [a, b]) = (law [b, a]), [a, b, a +^ b]]}]);
  .homes (fails [[p 0b0, p 0b1, q 0b0, q 0b1], {[law [_, 0b000], law [0b000, _]] = [0b0, 0b0]}]);
  .triples (both &| (.a, .b)^{places [e, a, b]});
  .regroupings (fails [triples, (.a, .b, .c)^{
    quiet [Hotel.regroup [law, a, b, c], three [a, b, c]]
  }]);
  .unanswered (fails [(triples &| {meetings-of _}), {(law _) ~ Bit}]);
  squares + exchanges + homes + regroupings + unanswered
};
; symbol-cases & (.rooms, .v)^{misses [0b1, rooms, v]}
# [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
```
Floor 0 is only home, where nothing diverges. Each Floor passes to the
next, so none is left out. As a control, take away the mark.
```
; fails [symbol-cases, (.rooms, .v)^{(misses [0b0, rooms, v]) = 0}]
# 10
```
**And it is the only one.** Take two turns that notice, and ask where they
can differ. Noticing fixes how each regrouping with `e` comes out, so over
its four meetings the differences cancel. If three of them are known not
to differ, neither does the fourth. A meeting is named by the kinds of its
two Rooms.
```
.kind {.r _; (0b1 ~ (r +& 0b110)) ? {(0b1 ~ (r +& e)) ? {“both”} : {“old”}} : {
  (0b1 ~ r) ? {“new”} : {“home”}
}};
; [0b000, e, x, x +^ e] & {kind _}
# [“home”, “new”, “old”, “both”]
.Cancel {[.left []; .apply_ {
  .m _; .l left;
  @left ((m ~ l) ? {l &| {(_ = m) ? {[]} : {[_]}}} : {l + [m]});
}]};
.regrouped {((_ &| {meetings-of _}) | (Cancel ())).left};
; regrouped [[e, x, y]]
# [[0b100, 0b010], [0b001, 0b110], [0b101, 0b010], [0b001, 0b100]]
```
Exchanging the sides of a Room changes nothing here: every side it touches
is touched twice. So the two turns may first be made to agree on each
meeting of `e` with an older Room.
```
; (((meetings-of [x, y, e]) &| (.a, .b)^{[a, b, a +^ b]}) | (Cancel ())).left
# []
```
Now the proof. Each move gives some meetings, any that are already settled
by other means, and the kind it settles. `Prove` takes a move only when
that kind is all that is left unknown, and otherwise refuses it.

The second move is the recursion. An older Room is a last step `y` on a
Room `x` with fewer steps. Exchange settles `y` with `e`, because `e` with
`y` is known, and `x` with `e` was settled one step sooner.
```
.unknown (.known, .meets, .given)^{(meets &| {.m _;
  (“home” ~ (m & {kind _})) ? {[]} : {(m ~ given) ? {[]} : {[m & {kind _}]}}
}) &| {(_ ~ known) ? {[]} : {[_]}}};
.Prove {[.known _; .refused []; .apply_ (.meets, .given, .goal)^{
  .k known; .r refused;
  ((unknown [k, meets, given]) = [goal]) ? {@known (k + [goal])} : {@refused (r + [goal])};
}]};
.start [[“old”, “old”], [“new”, “old”]];
.first-move (.x, .y)^{[[regrouped [[e, x, y]], [], [“both”, “old”]]]};
.recursion [[regrouped [[x, e, y], [x, y, e]], [[x, e], [y, e]], [“old”, “new”]]];
.square [[[[e, e]], [], [“new”, “new”]]];
.moves (.x, .y)^{[
  [regrouped [[x, e, y]], [], [“old”, “both”]],
  [regrouped [[x, e, e]], [], [“both”, “new”]],
  [regrouped [[e, x, e]], [], [“new”, “both”]],
  [regrouped [[e, x, e +^ y]], [], [“both”, “both”]]
]};
.proof (((first-move [x, y]) + recursion + square + (moves [x, y])) | (Prove start));
; [proof.known.#, proof.refused]
# [9, []]
; unknown [start, [[e, y], [y, e]], []]
# [[“old”, “new”]]
```
Two Rooms away from home meet in nine kinds of ways, and all nine are
settled. So the two turns are one, on every Floor. The moves also hold
when `x` and `y` are the same Room, once the recursion is done.
```
; (((first-move [x, x]) + square + (moves [x, x])) | (Prove (start + [[“old”, “new”]]))).refused
# []
```
Each condition is needed. Leave out the square, or the recursion that
exchange allows, and the proof stops.
```
; (((first-move [x, y]) + recursion + (moves [x, y])) | (Prove start)).refused
# [[“both”, “new”], [“new”, “both”], [“both”, “both”]]
; (((first-move [x, y]) + square + (moves [x, y])) | (Prove start)).refused
# [[“old”, “both”], [“both”, “new”], [“new”, “both”], [“both”, “both”]]
```
What is not checked by HC is the reading: that symbols stand for any
Rooms, and that what passes from each Floor to the next holds on them all.
Shtuka 010.14a has the same proof in prose.
https://app.quilt.bio/b/protology/packages/math/shtuka/tree/42f214fcee02aae3cd7af45588117acd7d1c5e6a8af8f37a19c9ff673320c143/issues/010-stress-testing-final-results/010.14a-HCL-what-selects-Cayley-Dickson.md
```
