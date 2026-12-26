#!/usr/bin/env hc
```
# Shannon's Hotel, from one state

Eight steps lead from one state to the integral Cayley-Dickson ladder:

1. Begin with a state.
2. Let Core occur: return, and keep every return.
3. Compare two Rooms.
4. Collect states into strips.
5. Read a strip in two ways.
6. Give each state its Room.
7. Let the turn notice when Rooms diverge.
8. Climb the ladder.

Each section below is one step, and uses only the steps before it. Two
last sections check the checks. Every name is short for native operators.
The Denum is imported at the end. Finite claims are observations, not
proofs.

## How to read the checks

A line that begins with `;` is a claim, and the line after it is its
answer. Most claims count what fails, and so should answer 0. Minus in
front of an answer is its opposite, so `fails` keeps a 1 for each test
that does not hold. A broken test answers an error. Minus leaves an error
as it is, and `&|` keeps it as an element, so it is counted as a failure.
An empty list has nothing to fail, so sizes are claimed too.

Counting is part of how we check, from the first step. Step 5 is where
what has been built is itself read as a number.
```
.fails (.xs, .test)^{(xs &| {(-(test _)) ? {[1]}}).#};
; [fails [[0b0, 0b1], {_ = _}], fails [[0b0, 0b1], {_ = 0b0}], fails [[0b0, 0b1], {nosuch _}]]
# [0, 1, 2]
```
## 1. Begin with a state

A state is a name. Here it is declared a Contrast, and nothing has
occurred. `?:` is the comparator, and `<?:>` is the type of a Contrast.
```
; .a <?:>;
```
A type can carry Invariants, which hold whichever value occurs. So they can
be read from the name before it has one. `.?+` is always so: the opposite's
opposite is the thing itself. `.?-` is never so: the opposite is the thing
itself.
```
; [a.<^>.?+, a.<^>.?-]
# [{ _ = -(- _) }, { _ = -_ }]
```
What follows from them can be asked. A claim is a closure, and `?:` asks it:
`<>` when it is always so, and `()` when it is never so.
```
; [{a = -(-a)} ?:, {a = -(-(-a))} ?:]
# [<>, ()]
```
The rest of the Hotel is built on one model of a Contrast: a bit, whose
opposite is `+^ 0b1`. Neither side is nil. The model lists its two members,
and is a child of `<?:>`, so it has the same Invariants.
```
.Bit <.^ <?:>; 0b0, 0b1>;
.begin 0b0;
```
A model has members, so what is always or never so can also be seen by
listing them. A side is itself, is never its opposite, and is its opposite's
opposite.
```
; “” [Bit & {_ = _}, Bit & {_ = (_ +^ 0b1)}, Bit & {_ = ((_ +^ 0b1) +^ 0b1)}]
# “[[<>, <>], [(), ()], [<>, <>]]”
```
The two ways agree because the Invariants are also what admits a member.
Minus in front of a bit answers its complement, so both bits pass. A list
that is not a Contrast cannot say it is one, because it refuses the member
that breaks the claim. Here that is 0, which is its own opposite.
```
; “” (Bit & {[_ ~ Bit, _ ~ <?:>]})
# “[[<>, <>], [<>, <>]]”
; .Wrong <.^ <?:>; 0, 1>; [0 ~ Wrong, 1 ~ Wrong]
# [(), <>]
```
So `begin` can be an occurrence of `a`. Before that, `a` has no value to
answer.
```
; “” (Bit & {-_ = (_ +^ 0b1)})
# “[<>, <>]”
; a
# $!.name-unset .a
; .a begin; [a, -a]
# [0b0, 0b1]
```
`+^` is what lets two states be compared. It answers `0b0` when they are
the same and `0b1` when they differ. Every side differs from its
opposite. From here on, the opposite is written with minus.
```
; [begin +^ begin, begin +^ -begin, Bit & {_ +^ -_}]
# [0b0, 0b1, [0b1, 0b1]]
```
## 2. Let Core occur: return, and keep every return

A return to the Contrast keeps the side or changes it. Hold only the
present state, and this is a light switch. It can return forever, and is
only ever in two states. States come back.
```
.same {_};
.changed {-_};
.returns {[same _, changed _]};
; Bit & {returns _}
# [[0b0, 0b1], [0b1, 0b0]]
; [changed begin, changed (changed begin)]
# [0b1, 0b0]
```
The name `a` is such a switch. A name keeps only its latest value. Let it
occur twice more, and it is where it began.
```
; .a (-a); a
# 0b1
; .a (-a); a
# 0b0
```
Occurrences do not come back. So Core alone is not enough: it must occur,
and each return be kept. Keep every state, in order, and what is kept
only grows. A Room is what has been kept so far, oldest state first,
held as one value. Before any return it is `\0\`: home, with nothing kept.

Every Room returns both ways, so it has two Rooms above it. That is a
States Tree, and its levels are the Floors of the Hotel. There is no
second Contrast: each return is to the same one.
```
.Latest {[.seen begin; .apply_ {@seen _;}]};
.last {(_ | (Latest ())).seen};
.next {.h _; (returns (last h)) & {h _}};
.floor0 [\0\];
.floor1 (floor0 &| {next _});
.floor2 (floor1 &| {next _});
.floor3 (floor2 &| {next _});
.floor4 (floor3 &| {next _});
.floors [floor1, floor2, floor3];
; floor1 & {next _}
# [[0b00, 0b01], [0b11, 0b10]]
; floor2
# [0b00, 0b01, 0b11, 0b10]
; [floor0, floor1, floor2, floor3, floor4] & {_.#}
# [1, 2, 4, 8, 16]
```
Asking every Room on a Floor one new question gives the same Rooms, in
another order. Here it is one question, asked again.
```
.join (.x, .y)^{x y};
.asked {(_ &|& Bit) & join};
.asked3 (asked (asked (asked floor0)));
; [asked3.#, fails [asked3, {_ ~ floor3}], fails [floor3, {_ ~ asked3}]]
# [8, 0, 0]
```
## 3. Compare two Rooms

Two Rooms compare state by state, since every state in them is a return
to the same Contrast. The answer is the Xorridor between them. A single
bit applies to all of the other side. `pack` makes a list of bits one
value.
```
.pack {_ | \0\};
; [0b0011 +^ 0b0101, 0b0011 +^ 0b1, pack [0b0, 0b1, 0b1]]
# [0b0110, 0b1100, 0b011]
```
What differs does not depend on which side is called "same". Exchange
the two names at any returns you like, in both Rooms, and the Xorridor
between them is unchanged. `m` marks the returns that are renamed.
```
.renamed (.p, .q, .m)^{((p +^ m) +^ (q +^ m)) = (p +^ q)};
; fails [((floor3 &|& floor3) &|& floor3), {renamed [_ .0 .0, _ .0 .1, _ .1]}]
# 0
```
Exchange them at every return, and each Room becomes its opposite. So two
Rooms and their two opposites have the same Xorridor between them.
```
; fails [(floor3 &|& floor3), (.p, .q)^{(-p +^ -q) = (p +^ q)}]
# 0
```
**The Fano plane.** The seven Xorridors that leave home are points. Two
distinct points compare to a third, and any two of the three compare to
the other.
```
.points (floor3 &| {(0b1 ~ _) ? {[_]}});
.pairs ((points &|& points) &| (.x, .y)^{(0b1 ~ (x +^ y)) ? {[[x, y]]}});
; [points.#, pairs.#]
# [7, 42]
; fails [pairs, (.x, .y)^{((x +^ y) ~ points) ? {(x +^ (x +^ y)) = y}}]
# 0
```
A line is its three points, in Floor order. There are seven, with three
through every point, and any two distinct lines share exactly one.
```
.line (.x, .y)^{points &| {(_ ~ [x, y, x +^ y]) ? {[_]}}};
.lines (pairs &| {.p _; .l (line p); ((l .0) = (p .0)) ? {((l .1) = (p .1)) ? {[l]}}});
.shared (.l, .m)^{(l &| {(_ ~ m) ? {[_]}}).#};
; [lines.#, lines .0]
# [7, [0b001, 0b011, 0b010]]
; points & {.x _; (lines &| {(x ~ _) ? {[_]}}).#}
# [3, 3, 3, 3, 3, 3, 3]
; fails [(lines &|& lines), {((_ .0) = (_ .1)) ? {(shared _) = 3} : {(shared _) = 1}}]
# 0
```
## 4. Collect states into strips

A strip is a list of one-bit states. Add two strips by joining them, with
`+`. Multiply them by comparing every state in one with every state in the
other. `strips` is every strip of up to three states.
```
.multiply (.xs, .ys)^{(xs &|& ys) & (.x, .y)^{x +^ y}};
; [[0b0, 0b1] + [0b1], multiply [[0b0, 0b1], [0b1, 0b1, 0b0]]]
# [[0b0, 0b1, 0b1], [0b1, 0b1, 0b0, 0b0, 0b0, 0b1]]
.strips ([[]] + ((floor1 + floor2 + floor3) & {_ & {_}}));
.cases (strips &|& strips);
; [strips.#, cases.#]
# [15, 225]
```
Either way the answer is again a strip of one-bit states, and each is still
a Contrast, since `Bit` checks its Invariants. So arithmetic closes.
```
; fails [cases, (.xs, .ys)^{(fails [(xs + ys) + (multiply [xs, ys]), {_ ~ Bit}]) = 0}]
# 0
```
## 5. Read a strip in two ways

**Naturally,** count every state. Sums add the counts and products
multiply them, and nothing added to something ever comes to nothing.
These are the whole numbers.
```
; fails [cases, (.xs, .ys)^{[(xs + ys).#, (multiply [xs, ys]).#] = [xs.# + (ys.#), xs.# * (ys.#)]}]
# 0
; fails [cases, (.xs, .ys)^{((xs + ys) = []) = ([xs, ys] = [[], []])}]
# 0
```
**Diaphorically,** let opposites cancel. Pair off: a state cancels its
opposite, if one is still held, and any other state is held. What is
left is nested, each state around the rest. No number is used.
```
.Hold {[.held []; .apply_ {
  .b _; .h held;
  @held ((h = []) ? {[b, h]} : {((h .0) = -b) ? {h .1} : {[b, h]}});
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
These are the integers. HC's own numbers appear only to check the reading.
```
.size {.x _; (x = []) ? {0} : {1 + (size (x .1))}};
.value {.v (settle _); (v = []) ? {0} : {((v .0) = 0b0) ? {size v} : {-(size v)}}};
.tally (.xs, .x)^{(xs &| {(_ = x) ? {[1]}}).#};
.sides {[(tally [_, 0b0]), (tally [_, 0b1])]};
.excess {.s (sides _); (s .0) - (s .1)};
; fails [strips, {(value _) = (excess _)}]
# 0
; fails [cases, (.xs, .ys)^{((settle xs) = (settle ys)) = ((excess xs) = (excess ys))}]
# 0
; fails [cases, (.xs, .ys)^{(value (xs + ys)) = ((excess xs) + (excess ys))}]
# 0
; fails [cases, (.xs, .ys)^{(value (multiply [xs, ys])) = ((excess xs) * (excess ys))}]
# 0
```
**One pair, two readings.** Both come from how many states are on each
side. The natural reading is the total, and the diaphoric one is the
difference. A product has the pair that the four kinds of meeting give.
```
.counted (.a, .b)^{[(a .0 * (b .0)) + (a .1 * (b .1)), (a .0 * (b .1)) + (a .1 * (b .0))]};
; fails [cases, (.xs, .ys)^{(sides (multiply [xs, ys])) = (counted [sides xs, sides ys])}]
# 0
```
**Why multiply by comparing.** Going out and back must not matter to a
product. There are 16 ways to answer two states with one. Only two keep
`[0b0, 0b1]` at nothing when it meets either state, from either side:
comparing, and its opposite, which only exchanges the names.
```
.tables (((Bit &|& Bit) &|& Bit) &|& Bit);
.rule-of {.t _; (.x, .y)^{
  (x = 0b0) ? {(y = 0b0) ? {t .0 .0 .0} : {t .0 .0 .1}} : {(y = 0b0) ? {t .0 .1} : {t .1}}
}};
.keeps-nothing {.rule _; (fails [Bit, {.b _;
  ((settle (([0b0, 0b1] &|& [b]) & rule)) = []) ? {(settle (([b] &|& [0b0, 0b1]) & rule)) = []}
}]) = 0};
; [tables.#, tables &| {(keeps-nothing (rule-of _)) ? {[_]}}]
# [16, [[[[0b0, 0b1], 0b1], 0b0], [[[0b1, 0b0], 0b0], 0b1]]]
```
Over every pair of strips, comparing passes and so does its opposite. As
a control, a rule that ignores the left side fails.
```
.unsettled (.rule)^{fails [cases, (.x, .y)^{
  (settle ((x &|& y) & rule)) = (settle (((x + [0b0, 0b1]) &|& y) & rule))
}]};
; [unsettled (.x, .y)^{x +^ y}, unsettled (.x, .y)^{-(x +^ y)}]
# [0, 0]
; unsettled (.x, .y)^{y}
# 180
```
**Shadows.** Read a Room's own states as a strip, and its shadow is an
integer. Each Floor casts a row of Pascal's triangle. On Floor 3, Rooms
one state apart are the edges of a cube, each counted from both ends, and
each edge changes the shadow by two.
```
.shadow {excess (_ & {_})};
.census {.s (_ & {shadow _}); [4, 3, 2, 1, 0, -1, -2, -3, -4] &| {.c (tally [s, _]); (c ?:) ? {[c]}}};
; [floor0, floor1, floor2, floor3, floor4] & {census _}
# [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]]
.edges ((floor3 &|& floor3) &| (.x, .y)^{((tally [x +^ y, 0b1]) = 1) ? {[[x, y]]}});
.steps-by {.k _; (edges &| (.x, .y)^{(((shadow x) - (shadow y)) ~ [k, -k]) ? {[1]}}).#};
; [edges.#, steps-by 2, steps-by 1]
# [24, 24, 0]
```
The shadow forgets the geometry. Two Rooms can cast the same one, and
cast different ones once each is compared with the same third Room.
```
; [shadow 0b010, shadow 0b100, shadow (0b010 +^ 0b100), shadow (0b100 +^ 0b100)]
# [1, 1, -1, 3]
```
## 6. Give each state its Room

So far a strip holds bare states. Now let each state come with the Room
it was kept in. A history is a Room and a state: where it is, and which
way round it arrives. A strip is a list of histories. Strips still join
with `+`, and still meet by pairing every history of one with every
history of the other.

When two histories meet, their Rooms compare and so do their sides. The
meeting may also turn: one more bit, which depends on the two Rooms. A
law answers that bit. `still` is the law that never turns.
```
.stay {[_, 0b0]};
.meet (.law, .h, .k)^{[(h .0) +^ (k .0), (law [h .0, k .0]) +^ ((h .1) +^ (k .1))]};
.times (.law, .xs, .ys)^{(xs &|& ys) & {meet [law, _ .0, _ .1]}};
.still (.p, .q)^{0b0};
; [meet [still, [0b01, 0b0], [0b11, 0b1]], times [still, [stay 0b01, stay 0b10], [stay 0b11]]]
# [[0b10, 0b1], [[0b10, 0b0], [0b01, 0b0]]]
```
`level` reads two strips as the same when, at every Room, the histories
one way round cancel those the other way round. Nothing is deleted.
```
.turned (.room, .side)^{[room, -side]};
.about {_ & {turned _}};
.level (.xs, .ys)^{
  .all (xs + (about ys));
  (fails [all, {(tally [all, _]) = (tally [all, turned _])}]) = 0
};
.one [\0\, 0b0];
.minus [\0\, 0b1];
; [level [[one, minus], []], level [[one], []], times [still, [minus], [minus]] = [one]]
# [<>, (), <>]
.strip (.p, .m)^{(p & {one}) + (m & {minus})};
; [(strip [2, 1]).#, level [(strip [2, 1]), [one]], level [(times [still, (strip [2, 0]), (strip [0, 3])]), (strip [0, 6])]]
# [3, <>, <>]
```
**With nothing kept, this is step 4.** Put each bare state at home.
Meeting is then multiplying, and `level` is the diaphoric reading.
```
.at-home {_ & {[\0\, _]}};
```
That is so of every strip, however long, and needs no count. `State` is a bit
with two laws of `+^`, and a `Strip` is any list of them. The claim is asked
of two strips that have no value.
```
.State <.?+ [{(0b0 +^ _) = _}, (.a, .b)^{(a +^ b) ~ State}]; 0b0, 0b1>;
.Strip <.?+ {(_ & {_ ~ State}) = (_ & {<>})};>;
; ((.xs Strip, .ys Strip)^{(times [still, at-home xs, at-home ys]) = (at-home (multiply [xs, ys]))}) ?:
# <>
; fails [strips, {_ ~ Strip}]
# 0
```
That `level` is then the diaphoric reading is still counted.
```
; fails [cases, (.xs, .ys)^{(level [at-home xs, at-home ys]) = ((settle xs) = (settle ys))}]
# 0
```
**Without a turn, the Rooms add nothing new.** Two histories can meet in
either order, and three in either grouping. `orders` and `groups` count
the times that makes a difference. With `still` it never does.
```
.regroup (.law, .x, .y, .z)^{
  (meet [law, (meet [law, stay x, stay y]), stay z]) = (meet [law, stay x, (meet [law, stay y, stay z])])
};
.orders (.law, .fl)^{fails [(fl &|& fl), (.p, .q)^{(law [p, q]) = (law [q, p])}]};
.groups (.law, .fl)^{fails [((fl &|& fl) &|& fl), {regroup [law, _ .0 .0, _ .0 .1, _ .1]}]};
; floors & {[orders [still, _], groups [still, _]]}
# [[0, 0], [0, 0], [0, 0]]
```
## 7. Let the turn notice when Rooms diverge

Rooms diverge when none of them is home, and no comparison among them is.
Ask it of the newest step `e`, which is `0b1` in the last place alone:

- **By itself:** a turn notices `e` when meeting it twice comes back turned.
- **With one Room:** it notices when exchanging the two makes a difference.
- **With two Rooms:** it notices when regrouping the three does, wherever
  `e` stands among them.

`missed` counts the times a turn stays quiet at a divergence, or speaks
without one. `still` misses every divergence there is.
```
.diverge {(fails [_, {0b1 ~ _}]) = 0};
.quiet (.same, .rooms)^{same = -(diverge rooms)};
.alone (.law, .e)^{fails [[e], {(law [_, _]) = 0b1}]};
.with-one (.law, .e, .fl)^{fails [fl, {.a _;
  quiet [(law [e, a]) = (law [a, e]), [e, a, e +^ a]]
}]};
.three (.a, .b, .c)^{[a, b, c, a +^ b, a +^ c, b +^ c, (a +^ b) +^ c]};
.places (.e, .a, .b)^{[[e, a, b], [a, e, b], [a, b, e]]};
.with-two (.law, .e, .fl)^{fails [((fl &|& fl) &| (.a, .b)^{places [e, a, b]}), (.a, .b, .c)^{
  quiet [regroup [law, a, b, c], three [a, b, c]]
}]};
.missed (.law, .e, .fl)^{(alone [law, e]) + (with-one [law, e, fl]) + (with-two [law, e, fl])};
.newest-steps [[0b1, floor1], [0b01, floor2], [0b001, floor3]];
; newest-steps & (.e, .fl)^{missed [still, e, fl]}
# [1, 3, 79]
```
**A turn that follows the Rooms.** Let the turn be a fold over the two
Rooms, oldest states first. It carries the answer so far, the answer with
the Rooms exchanged, and one remembered bit for each Room. A new pair of
states, `i` on the left and `j` on the right, continues the older answer
in one step:

    older +^ (i +& (right +^ (j +& mark)))

Here `right` is what is remembered of the right Room. Three settings make
a law. `swap` says when the older answer is the one with the Rooms
exchanged. `gather` says what is remembered. `mark` says whether two new
states that are both `0b1` turn once more.
```
.step (.swapped, .here, .there, .right, .i, .j, .mark)^{
  ((swapped ?:) ? {there} : {here}) +^ (i +& (right +^ (j +& mark)))
};
.Walk {[.swap (_ .0); .gather (_ .1); .mark (_ .2); .state [0b0, 0b0, 0b0, 0b0]; .apply_ (.i, .j)^{
  .h (state .0); .t (state .1); .l (state .2); .r (state .3);
  @state [
    (step [swap [i, j], h, t, r, i, j, mark]), (step [swap [j, i], t, h, l, j, i, mark]),
    (gather [l, i]), (gather [r, j])
  ];
}]};
.turn (.swap, .gather, .mark, .x, .y)^{((x |&| y) | (Walk [swap, gather, mark])).state .0};
```
`cayley` swaps when the right state is `0b1`, and remembers whether a
Room has left home: whether any of its states was `0b1`. It misses
nothing, on any Floor tried.
```
.at-right (.i, .j)^{j};
.any (.x, .y)^{x +| y};
.cayley (.x, .y)^{turn [at-right, any, 0b1, x, y]};
; floor2 & {.x _; pack (floor2 & {cayley [x, _]})}
# [0b0000, 0b0101, 0b0110, 0b0011]
; (newest-steps + [[0b0001, floor4]]) & (.e, .fl)^{missed [cayley, e, fl]}
# [0, 0, 0, 0]
```
As a control, take other settings. `marked` never swaps, and remembers
whether an odd number of states were `0b1`. It is Clifford's law, and it
misses on Floor 3. So `missed` can tell the two apart.
```
.never (.i, .j)^{0b0};
.odd (.x, .y)^{x +^ y};
.marked (.x, .y)^{turn [never, odd, 0b1, x, y]};
; newest-steps & (.e, .fl)^{missed [marked, e, fl]}
# [0, 0, 74]
```
**Noticing, as a type.** A type can carry what is never so of whatever it
admits. Here that is a miss, on each of the first three Floors. A turn is
then a member or it is not, and nothing about the turn is written into
the type.
```
.Notices <.?- (newest-steps & (.e, .fl)^{{(missed [_, e, fl]) ?:}});>;
; “” ([still, cayley, marked] & {_ ~ Notices})
# “[(), <>, ()]”
```
**On every Floor.** The turn is a fold, so however long two Rooms are,
all it keeps of them is the four bits of its `state`. Every Room in a
question about `e` is home, `a`, `b` or `a +^ b` with one last state. So
the `look` of two older Rooms, what is kept of every pair among those
four, settles every question one Floor up, and also their next look.
```
.kept (.swap, .gather)^{(.x, .y)^{((x |&| y) | (Walk [swap, gather, 0b1])).state}};
.kept-by-cayley (kept [at-right, any]);
.kept-by-marked (kept [never, odd]);
; fails [(floor3 &|& floor3), {((kept-by-cayley _) .0) = (cayley _)}]
# 0
.look (.keep, .a, .b)^{.all [a +^ a, a, b, a +^ b]; (all &|& all) & {keep _}};
.looks (.keep, .fl)^{(fl &|& fl) & (.a, .b)^{look [keep, a, b]}};
.new-looks (.keep, .fl, .under)^{.old (looks [keep, under]); fails [(looks [keep, fl]), {_ ~ old}]};
; [[floor2, floor1], [floor3, floor2]] & (.fl, .under)^{new-looks [kept-by-cayley, fl, under]}
# [6, 0]
```
Floor 2 has six pairs with a new look, and Floor 3 has none. A look settles
the next, so no later Floor has a new one either. Every question above
Floor 3 was therefore already asked on Floor 3, where nothing was missed.
As a control, Clifford's looks are still growing there.
```
; [[floor2, floor1], [floor3, floor2]] & (.fl, .under)^{new-looks [kept-by-marked, fl, under]}
# [9, 27]
```
**The only one.** On Floor 2 a turn answers nine pairs of Rooms that are not
home, so there are 512 turns: one for each choice of pairs that come back
turned. Try them all, whether or not they are folds. Each Floor has its
own newest step.
```
.away (floor2 &| {(0b1 ~ _) ? {[_]}});
.Choose {[.made [[]]; .apply_ {.pair _; .old made; @made (old + (old & {_ + [pair]}));}]};
.choices (((away &|& away) | (Choose ())).made);
.turn-by {.chosen _; {(_ ~ chosen) ? {0b1} : {0b0}}};
.notices {.law _;
  ((missed [law, 0b10, [0b00, 0b10]]) = 0) ? {(missed [law, 0b01, floor2]) = 0}
};
.noticing (choices &| {.law (turn-by _); (notices law) ? {[law]}});
; [choices.#, noticing.#]
# [512, 2]
```
The two are one turn. Exchange the two sides of any one Room, and either
becomes the other. One of them is `cayley`.
```
.same-turn (.f, .g)^{(fails [(floor2 &|& floor2), {(f _) = (g _)}]) = 0};
.side (.r, .x)^{(x = r) ? {0b1} : {0b0}};
.exchanged (.law, .r)^{(.x, .y)^{
  (((law [x, y]) +^ (side [r, x])) +^ (side [r, y])) +^ (side [r, x +^ y])
}};
; fails [away, {same-turn [exchanged [noticing .0, _], noticing .1]}]
# 0
; (noticing &| {(same-turn [_, cayley]) ? {[1]}}).#
# 1
```
**The only one on every Floor, by symbols.** Trying every turn stops at
Floor 2, and a turn that is not known has no looks to list. But the reason
does not stop. It never asks which Rooms it has, only for the new step and
some older Rooms. So write Rooms in symbols: `0b110` is `x` with `y`, and
`0b001` is `e`, the new step. What holds for the symbols holds for any
older Rooms put in their place, on any Floor.

Take two turns that notice, and ask where they can differ. Noticing fixes
how each regrouping with `e` comes out, so over the four meetings it
compares, `meetings-of`, the differences cancel. If three of them are known
not to differ, neither does the fourth. A meeting is named by the kinds of
its two Rooms.
```
.x 0b100;
.y 0b010;
.e 0b001;
.kind {.r _; (0b1 ~ (r +& 0b110)) ? {(0b1 ~ (r +& e)) ? {“both”} : {“old”}} : {
  (0b1 ~ r) ? {“new”} : {“home”}
}};
; [0b000, e, x, x +^ e] & {kind _}
# [“home”, “new”, “old”, “both”]
.Cancel {[.left []; .apply_ {
  .m _; .l left;
  @left ((m ~ l) ? {l &| {(-(_ = m)) ? {[_]}}} : {l + [m]});
}]};
.meetings-of (.a, .b, .c)^{[[b, c], [a, b +^ c], [a +^ b, c], [a, b]]};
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
  (-(“home” ~ (m & {kind _}))) ? {(-(m ~ given)) ? {[m & {kind _}]}}
}) &| {(-(_ ~ known)) ? {[_]}}};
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
What is not checked by HC is the reading. That the turn notices on every
Floor rests on `Walk` going on only from its state, which is how it is
written. That it is the only one rests on symbols standing for any Rooms,
and on what passes from each Floor to the next holding on them all.
Shtuka 010.14a has the second proof in prose.
https://app.quilt.bio/b/protology/packages/math/shtuka/tree/42f214fcee02aae3cd7af45588117acd7d1c5e6a8af8f37a19c9ff673320c143/issues/010-stress-testing-final-results/010.14a-HCL-what-selects-Cayley-Dickson.md

## 8. Climb the ladder

With the turn chosen, each Floor is a rung. Each shows one new thing, and
the fourth takes one away.

**Floor 0: the integers.** There is one Room, and nothing to turn on, so
meeting is the multiplying of step 4.
```
; fails [cases, (.xs, .ys)^{(times [cayley, at-home xs, at-home ys]) = (at-home (multiply [xs, ys]))}]
# 0
```
**Floor 1: a step away, taken twice, comes home turned around.**
```
; times [cayley, [stay 0b1], [stay 0b1]]
# [[0b0, 0b1]]
```
That step is Re-Entry. A window is the last two states, and they are the
same or different. Return and choose again. Recurrence keeps that
comparison, and Recursion reverses it. Recursion takes four steps to come
back; Recurrence, two.
```
.recur (.p, .q)^{[q, q +^ (p +^ q)]};
.reverse (.p, .q)^{[q, -(q +^ (p +^ q))]};
.four (.f, .w)^{[w, f w, f (f w), f (f (f w)), f (f (f (f w)))]};
; four [reverse, [0b0, 0b0]]
# [[0b0, 0b0], [0b0, 0b1], [0b1, 0b1], [0b1, 0b0], [0b0, 0b0]]
; four [recur, [0b0, 0b1]]
# [[0b0, 0b1], [0b1, 0b0], [0b0, 0b1], [0b1, 0b0], [0b0, 0b1]]
```
Read a window as a history, with whether its two states differ as the
Room and the older state as the side. Recursion is then meeting with one
step away, and its four steps are the same four.
```
; (four [reverse, [0b0, 0b0]]) & {[(_ .0) +^ (_ .1), _ .0]}
# [[0b0, 0b0], [0b1, 0b0], [0b0, 0b1], [0b1, 0b1], [0b0, 0b0]]
; four [{meet [cayley, _, stay 0b1]}, stay 0b0]
# [[0b0, 0b0], [0b1, 0b0], [0b0, 0b1], [0b1, 0b1], [0b0, 0b0]]
```
**Floor 2: order.** These count the ordered pairs that show it.
```
; floors & {orders [cayley, _]}
# [0, 6, 42]
```
**Floor 3: grouping.** These count the ordered triples that show it. They
are the 7 * 6 * 4 that diverge, and grouping holds exactly for the others.
```
; floors & {groups [cayley, _]}
# [0, 0, 168]
.timely (.p, .q, .r)^{quiet [regroup [cayley, p, q, r], three [p, q, r]]};
; fails [((floor3 &|& floor3) &|& floor3), {timely [_ .0 .0, _ .0 .1, _ .1]}]
# 0
```
The turn notices, and does not remember. Grouping shows when three Rooms
first diverge, and a later state can hide it again. All three triples
here diverge. The last one already did before the newest state, where its
grouping showed.
```
; [regroup [cayley, 0b1000, 0b0100, 0b0010], regroup [cayley, 0b0001, 0b0100, 0b0010], regroup [cayley, 0b1001, 0b0100, 0b0010]]
# [(), (), <>]
; regroup [cayley, 0b100, 0b010, 0b001]
# ()
```
**Floor 4: undo ends.** The return of a history is whatever brings it
home. Undo asks: meet a history with a strip, then with the strip's
return. Is that one copy of the history for each member of the strip? It
is asked from both sides, for strips whose Rooms are all distinct. Through
Floor 3 the answer is always yes.
```
.back (.law, .xs)^{xs & {[_ .0, (_ .1) +^ (law [_ .0, _ .0])]}};
.undone (.law, .xs, .h)^{
  .copies (xs & {h});
  .bs (back [law, xs]);
  (level [(times [law, bs, (times [law, xs, [h]])]), copies]) ? {
    level [(times [law, (times [law, [h], xs]), bs]), copies]
  }
};
.steps {_ & {[stay _]}};
.at (.xs, .i)^{xs (.0 + i)};
.forks {.fl _; (fl.# &|& (fl.#)) &| {.p _;
  ((p .0) .< (p .1)) ? {[[stay (at [fl, p .0]), stay (at [fl, p .1])]]}}};
.failures (.law, .strips, .fl)^{fails [((strips fl) &|& fl), {undone [law, _ .0, stay (_ .1)]}]};
; floors & {failures [cayley, forks, _]}
# [0, 0, 0]
; floors & {failures [cayley, steps, _]}
# [0, 0, 0]
```
On Floor 4 a single history can still be undone. But two strips, neither
one empty, can meet and leave nothing.
```
.first [stay 0b1000, stay 0b0101];
.second [stay 0b1010, stay 0b0111];
; [level [(times [cayley, first, second]), []], undone [cayley, first, second .0]]
# [<>, ()]
; failures [cayley, steps, floor4]
# 0
```
Undo was the earlier way to choose this law. Of the 4,096 rules that
treat every Floor alike, only this one and its mirror image keep undo
through Floor 3. No sign law of any kind keeps it on Floor 4. Both results
are in Shtuka 010.12: the first is a search in HC, and the second was
solved in Python, not HC.
https://app.quilt.bio/b/protology/packages/math/shtuka/tree/05487351d0ae8405801d1d95f2820413a09d1d256f6205f855cb0087979e93ec/issues/010-stress-testing-final-results/010.12-HCL-the-Hotel-in-native-HC.md

**What every Floor keeps.** Presence: every step away leaves a mark. Only
home, met with itself, comes back the same way round. These list the Rooms
that do.
```
.unmoved (.law, .fl)^{fl &| {((law [_, _]) = 0b0) ? {[_]}}};
; [floor1, floor2, floor3, floor4] & {unmoved [cayley, _]}
# [[0b0], [0b00], [0b000], [0b0000]]
```
Heredity: a new Floor leaves the older ones alone. When neither Room uses
the newest state, the turn is the one they had before it. These count the
ordered pairs whose turn changes.
```
.disturbed (.law, .fl)^{fails [(fl &|& fl), (.p, .q)^{(law [p 0b0, q 0b0]) = (law [p, q])}]};
; floors & {disturbed [cayley, _]}
# [0, 0, 0]
```
Figure 017.13a gives Presence, Heredity and the two facts about grouping
as reasons to choose this law. Noticing asks less, and gets them.
https://app.quilt.bio/b/protology/packages/occurrence/figure/tree/210b2794ff8eb49bec62d4e04712c9136e6e43e870ec48d0873f0b4eb4c4de4c/issues/017-symbolic-figure-observations/017.13a-Hilary-why-the-ordered-Twist-is-faithful.md

**The ladder is the Cayley-Dickson doubling.** For `cayley` the step has
four cases. They read ac, da, bc* and -d*b, the terms of
(a, b)(c, d) = (ac - d*b, da + bc*):

- i = 0, j = 0: `here`
- i = 0, j = 1: `there`
- i = 1, j = 0: `here +^ right`
- i = 1, j = 1: `-(there +^ right)`

Exhaustive claims stop at Floor 4. This argument does not. Fix a Floor n,
and read a strip as one integer for each Room: how many histories arrive
there one way round, less how many arrive the other.

*The two readings agree.* `level` says two strips are the same when
those integers are the same at every Room. It adds one strip to the
other turned about, and asks whether the two sides balance. Joining
strips adds the integers, and every list of integers has a strip.

*What meeting does.* Write w(x, y) for the turn of two Rooms, 0 or 1.
Pairing sends each pair of histories, at x and at y, to the Room
x +^ y, with their sides and w(x, y) combined. So the integer at
Room d is the sum, over all x and y with x +^ y = d, of
(-1)^w(x, y) times the integer at x times the integer at y. This depends
only on the integers, so `level` survives meeting on either side.

*The state of the fold.* For `cayley`, after any number of states it
holds w(x, y), w(y, x), and whether x and y have left home. This is true
at the start, where all four are 0. Each step computes the second entry
as it does the first, with the Rooms exchanged, and a Room has left home
once any of its states is `0b1`. So it stays true.

*One more state.* Write v(y) for 1 when y has left home, and 0 when
not. Add a newest state i to x and j to y. The step says the new turn is

- i = 0, j = 0: w(x, y)
- i = 0, j = 1: w(y, x)
- i = 1, j = 0: w(x, y) + v(y)
- i = 1, j = 1: w(y, x) + v(y) + 1

all modulo 2. Split a strip on Floor n + 1 into a, its Rooms ending in
0, and b, its Rooms ending in 1. Split a second one into c and d. Let *
change the sign at every Room that has left home. Since v(y) is that
change, the four cases contribute ac, da, bc* and -d*b. The first and
last have newest state 0, and the middle two have 1, so

    (a, b)(c, d) = (ac - d*b, da + bc*).

A Room ending in 1 has left home, so (a, b)* = (a*, -b). These are the
Cayley-Dickson product and conjugation.

*All Floors.* Floor 0 has one Room, no turn, and * changes nothing, so
its strips are the integers of step 5. Each Floor doubles the one below.
Hence strips on Floor n, read by `level`, are the n-fold Cayley-Dickson
doubling of the integers, for every n.

The argument uses finite counting and the distributive law. Figure 017.13
proved the same result for the earlier typed Hotel.

As an independent check, here is the doubling again, written on nested
pairs of ordinary integers. It shares nothing with the fold. `n` is the
Floor, which is how many states a Room has, and 0 stands for any pair of
zeros.
```
.pair (.p, .q)^{(p = 0) ? {(q = 0) ? {0} : {[p, q]}} : {[p, q]}};
.neg (.n, .p)^{(p = 0) ? {0} : {(n = 0) ? {-p} : {[(neg [n - 1, p .0]), (neg [n - 1, p .1])]}}};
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
.agree (.law, .p, .q)^{
  .n (p.#);
  .unit (place (p +^ q));
  .signed (((law [p, q]) = 0b0) ? {unit} : {neg [n, unit]});
  (mul [n, (place p), (place q)]) = signed
};
.exceptions (.law, .fl)^{fails [(fl &|& fl), {agree [law, _ .0, _ .1]}]};
; [floor1, floor2, floor3, floor4] & {exceptions [cayley, _]}
# [0, 0, 0, 0]
```
## Checking the checks: other turns

A check that cannot fail shows nothing. These turns must fail somewhere.

**Clifford.** `marked` is Clifford's law: turn once each time a newer
state of the left Room passes an older state of the right one and, if
marked, once more where both have one. `unmarked` leaves the mark out.
Count the passes directly instead. Zipped with its own length, a Room
gives each state its distance from the newest.
```
.unmarked (.p, .q)^{turn [never, odd, 0b0, p, q]};
.placed {(_ |&| (_.#)) &| {((_ .0) ?:) ? {[_ .1]}}};
.parity {((_ %% 2) = 1) ? {0b1} : {0b0}};
.passes (.p, .q)^{((placed p) &|& (placed q)) &| (.a, .b)^{(a .< b) ? {[1]}}};
.meets (.p, .q)^{((placed p) &|& (placed q)) &| (.a, .b)^{(a = b) ? {[1]}}};
; fails [(floor4 &|& floor4), {(unmarked _) = (parity ((passes _).#))}]
# 0
; fails [(floor4 &|& floor4), {(marked _) = (parity (((passes _) + (meets _)).#))}]
# 0
```
With every state marked, Clifford and Cayley-Dickson are one law through
Floor 2 and part on Floor 3. Neither reading of Clifford shows grouping
on these Floors, and both lose undo sooner: `marked` on Floor 3 and
`unmarked` on Floor 1. Presence says where. Each fails first on the Floor
where a Room other than home comes back the same way round.
```
; floors & {fails [(_ &|& _), {(marked _) = (cayley _)}]}
# [0, 0, 16]
; floors & {[groups [marked, _], groups [unmarked, _]]}
# [[0, 0], [0, 0], [0, 0]]
; floors & {failures [marked, forks, _]}
# [0, 0, 32]
; [unmoved [marked, floor2], unmoved [marked, floor3]]
# [[0b00], [0b000, 0b111]]
; [failures [unmarked, forks, floor1], unmoved [unmarked, floor1]]
# [2, [0b0, 0b1]]
```
**The two settings change together.** Change only one, and even a single
history can no longer be undone on Floor 3.
```
.only-swap (.p, .q)^{turn [at-right, odd, 0b1, p, q]};
.only-any (.p, .q)^{turn [never, any, 0b1, p, q]};
; [cayley, marked, only-swap, only-any] & {failures [_, steps, floor3]}
# [0, 0, 12, 12]
```
**A missing exchange.** `astray` swaps only when both states are `0b1`,
so it lacks the exchange in da. The checks must catch it.
```
.at-both (.i, .j)^{i +& j};
.astray (.p, .q)^{turn [at-both, any, 0b1, p, q]};
; [floor1, floor2, floor3, floor4] & {exceptions [astray, _]}
# [0, 0, 6, 54]
; [failures [astray, steps, floor3], failures [astray, forks, floor3]]
# [12, 108]
```
**A turn that drifts.** `drifting` also swaps when both states are `0b0`,
and not when only the right one is `0b1`. A new Floor then disturbs the
older turns, and Heredity must catch it.
```
.at-same (.i, .j)^{-(i +^ j)};
.drifting (.p, .q)^{turn [at-same, any, 0b1, p, q]};
; floors & {disturbed [drifting, _]}
# [0, 6, 30]
```
**A turn that only errors.** `broken` must fail everywhere.
```
.broken (.p, .q)^{undefined-name p};
; [exceptions [broken, floor2], disturbed [broken, floor2], failures [broken, steps, floor2]]
# [16, 16, 16]
```
**None of them is a member.** The type of step 7 refuses every turn in this
section, the one that only errors among them.
```
; “” ([unmarked, only-swap, only-any, astray, drifting, broken] & {_ ~ Notices})
# “[(), (), (), (), (), ()]”
```
**The whole Rooms are needed.** The fold reads the zipped Rooms, and the
zip loses nothing. Their newest states alone are not enough: these two
pairs differ only in the third.
```
.unzip {[pack (_ & {_ .0}), pack (_ & {_ .1})]};
; fails [(floor4 &|& floor4), {(unzip (_ .0 |&| (_ .1))) = _}]
# 0
; [cayley [0b01010, 0b10001], cayley [0b01010, 0b10101]]
# [0b1, 0b0]
```
Merge keeps only the newest states: as few as still tell the two Rooms
apart as far as the whole Rooms do. `span` counts what two Rooms reach.
Two pairs can merge alike while every law here tells them apart, so no
law can be read from what Merge keeps.
```
.keep (.k, .p)^{pack ((p |&| (p.#)) & {((_ .1) .< k) ? {_ .0} : {0b0}})};
.span (.p, .q)^{(0b1 ~ p) ? {(0b1 ~ q) ? {(p = q) ? {2} : {4}} : {2}} : {(0b1 ~ q) ? {2} : {1}}};
.merge (.p, .q)^{
  .all (span [p, q]);
  ((p.# + 1) & {p.# - _}) &| {.k _; ((span [keep [k, p], keep [k, q]]) = all) ? {[[k, keep [k, p], keep [k, q]]]}} .0
};
; [merge [0b01010, 0b10001], merge [0b01010, 0b10101]]
# [[2, 0b00010, 0b00001], [2, 0b00010, 0b00001]]
; [cayley [0b01010, 0b10001], cayley [0b01010, 0b10101], marked [0b01010, 0b10001], marked [0b01010, 0b10101], unmarked [0b01010, 0b10001], unmarked [0b01010, 0b10101]]
# [0b1, 0b0, 0b0, 0b1, 0b0, 0b1]
```
## Checking the checks: the Denum

HC's ranked Denum multiplies by its own code. Give each history one unit
at its Room and side, newest state most significant, and the raw loads of
the Denum product match the strip product for every pair of Rooms. The
rank is one more than the Floor, for the side.
```
KD <- './hc/denum.hc';
.newest {(Bit &|& _) & {(_ .1) (_ .0)}};
.slots1 (newest floor0);
.slots2 (newest slots1);
.slots3 (newest slots2);
.slots4 (newest slots3);
.loads (.slots, .xs)^{(slots & {tally [xs, [_, 0b0]]}) + (slots & {tally [xs, [_, 0b1]]})};
.denum (.slots, .xs)^{KD.Denum ((loads [slots, xs]) | [.*% ((slots .0).# + 1);])};
.receives (.law, .slots, .xs, .ys)^{
  (KD.loads-of ((denum [slots, xs]) * (denum [slots, ys]))) = (loads [slots, (times [law, xs, ys])])
};
.refused (.law, .slots)^{fails [(slots &|& slots), {receives [law, slots, [stay (_ .0)], [stay (_ .1)]]}]};
; [slots1, slots2, slots3, slots4] & {refused [cayley, _]}
# [0, 0, 0, 0]
; [slots1, slots2, slots3, slots4] & {refused [astray, _]}
# [0, 0, 6, 54]
; [loads [floor0, times [cayley, (strip [3, 1]), (strip [1, 2])]], receives [cayley, floor0, (strip [3, 1]), (strip [1, 2])]]
# [[5, 7], <>]
