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
On higher Floors there are too many turns to try. The proof that there is
still only one is in Shtuka 010.14a.
```
