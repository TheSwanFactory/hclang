#!/usr/bin/env hc
```
# The ladder of claims about names with no value

A count shows that something holds of each case tried. A claim about a name
with no value holds of every case at once. This file is a ladder of such
claims, each harder than the last. It is the test of how HC settles them
(spec a31/08), and nothing in it is imported.

A claim is a closure, and it is asked with `?:`, "as a contrast". It answers
`<>` when it is always so, and `()` when it is never so. When the types of
the names in it do not say, it answers an error. HC does not guess.

A rung marked `$!.unimplemented` is not reached yet.

## Rung 1: one Contrast

Declare a Contrast. It has gone neither way, so it has no value to answer.
```
; .a <?:>;
; a
# $!.name-unset .a
```
Its opposite's opposite is itself, and one more turn never is.
```
; [{a = -(-a)} ?:, {a = -(-(-a))} ?:]
# [<>, ()]
```
Of two Contrasts, nothing says whether they are the same.
```
; .b <?:>; {a = b} ?:
# $!.unsettled { a = b }
; {(-a = -b) = (a = b)} ?:
# <>
```
## Rung 2: every Room

**Contrast precedes orientation.** Before an orientation, nothing says which
side is which, so a side has no bit. The difference between two sides does:
it is `0b0` when they are the same and `0b1` when they differ.
```
; [<> - <>, <> - (), () - <>, () - ()]
# [0b0, 0b1, 0b1, 0b0]
```
That sentence is a law about two sides, so it is an Invariant with two names.
`Side` is a Contrast with that law, and with one about its own opposite: the
opposite of a side is a side.
```
.Side <.^ <?:>; .?+ [?:.?+, {-_ ~ Side}, (.a, .b)^{(a - b) = ((a = b) ? 0b0 : 0b1)}];>;
; [<>, (), 0b0, 0b1, 0b01, 1, -1, 0] & {_ ~ Side}
# [<>, <>, <>, <>, (), (), (), ()]
```
It refuses numbers, because minus between two numbers is subtraction: `1 - 1`
is `0`, which is not `0b0`.

A value is checked against the law with itself. Between two values the law is
trusted, so here it is seen on every pair of one kind.
```
.keeps (.a, .b)^{(a - b) = ((a = b) ? 0b0 : 0b1)};
; [([<>, ()] &|& [<>, ()]) & keeps, ([0b0, 0b1] &|& [0b0, 0b1]) & keeps]
# [[<>, <>, <>, <>], [<>, <>, <>, <>]]
```
Now ask about two sides that have no value. The third claim is not written
in any law. It follows from them.
```
; .s Side; .t Side;
; [{(s - s) = 0b0} ?:, {(s - -s) = 0b1} ?:, {(-s - -t) = (s - t)} ?:]
# [<>, <>, <>]
; {(s - -s) = 0b0} ?:
# ()
```
Whether `s` and `t` are the same is still open, and so is their difference.
```
; {(s - t) = 0b0} ?:
# $!.unsettled...
```
A Room is a list of sides. The type says so of its elements, and gives no
length. Nothing else is defined on a Room.
```
.Room <.?+ {(_ & {_ ~ Side}) = (_ & {<>})};>;
; [[<>, (), ()], [], [0b0, 0b1], [<>, 1], [1, -1]] & {_ ~ Room}
# [<>, <>, <>, (), ()]
```
The Xorridor between two Rooms pairs their sides, takes each difference, and
folds the bits into one value. Two sides differ below, so it has two bits
set.
```
.xorridor (.p, .q)^{((p |&| q) & (.a, .b)^{a - b}) | \0\};
.opposite {_ & {-_}};
; xorridor [[<>, <>, ()], [<>, (), <>]]
# 0b011
```
**Two Rooms and their two opposites have the same Xorridor.** Neither Room
has a value, or a length.
```
; .p Room; .q Room;
; {(xorridor [opposite p, opposite q]) = (xorridor [p, q])} ?:
# <>
; {(xorridor [p, q]) = (xorridor [q, p])} ?:
# <>
; {(xorridor [opposite p, q]) = (xorridor [p, opposite q])} ?:
# <>
```
As a control, turn only one of them. That is false of any two Rooms with a
side in them, and true of two empty ones, so it is not settled.
```
; {(xorridor [opposite p, q]) = (xorridor [p, q])} ?:
# $!.unsettled...
; [[[], []], [[<>], [()]]] & (.p, .q)^{(xorridor [opposite p, q]) = (xorridor [p, q])}
# [<>, ()]
```
**Numbers are Contrasts too, and this is not so of them.** Turning both
numbers turns their difference.
```
; [1 - -1, -1 - 1]
# [2, -2]
```
Asked as a contrast, a difference only says whether two values differ. Of
that, the claim holds for numbers as well.
```
.Any <.^ <?:>; .?+ [?:.?+, {-_ ~ Any}, (.a, .b)^{((a - b) ?:) = -(a = b)}];>;
; [1, -1, 2.5, <>, 0b1, 0] & {_ ~ Any}
# [<>, <>, <>, <>, <>, ()]
; .m Any; .n Any;
; {((-m - -n) ?:) = ((m - n) ?:)} ?:
# <>
; {(-m - -n) = (m - n)} ?:
# $!.unsettled...
```
## Rung 3: operations the Hotel defines

`hc/hotel.hc` renames the two sides at any returns you like, and counts 512
cases to see that the Xorridor does not change. Here `k` says whether a
return is renamed. It is a side too, and so has no bit.
```
.renamed (.s, .k)^{((k ?:) ? {[-s]} : {[s]}) .0};
.marks Room;
; {((((p |&| q) |&| marks) & (.r, .k)^{(renamed [r .0, k]) - (renamed [r .1, k])}) | \0\) = ((((p |&| q) |&| marks) & (.r, .k)^{(r .0) - (r .1)}) | \0\)} ?:
# <>
```
Rename the sides of one Room only, and it is not settled.
```
; {((((p |&| q) |&| marks) & (.r, .k)^{(renamed [r .0, k]) - (r .1)}) | \0\) = ((((p |&| q) |&| marks) & (.r, .k)^{(r .0) - (r .1)}) | \0\)} ?:
# $!.unsettled...
```
Step 6 of the Hotel puts each state of a strip at home, and says that
meeting there is multiplying. These are its own definitions. They are
written on bits, so this claim is about strips of bits.
```
.State <.?+ [{(0b0 +^ _) = _}, (.a, .b)^{(a +^ b) ~ State}]; 0b0, 0b1>;
.Strip <.?+ {(_ & {_ ~ State}) = (_ & {<>})};>;
.multiply (.xs, .ys)^{(xs &|& ys) & (.x, .y)^{x +^ y}};
.meet (.law, .h, .k)^{[(h .0) +^ (k .0), (law [h .0, k .0]) +^ ((h .1) +^ (k .1))]};
.times (.law, .xs, .ys)^{(xs &|& ys) & {meet [law, _ .0, _ .1]}};
.still (.p, .q)^{0b0};
.at-home {_ & {[\0\, _]}};
; ((.xs Strip, .ys Strip)^{(times [still, at-home xs, at-home ys]) = (at-home (multiply [xs, ys]))}) ?:
# <>
```
With a law that always turns, it is not so.
```
.turning (.p, .q)^{0b1};
; ((.xs Strip, .ys Strip)^{(times [turning, at-home xs, at-home ys]) = (at-home (multiply [xs, ys]))}) ?:
# $!.unsettled...
```
## Rung 4: every Floor

Step 7 of the Hotel asks whether a turn notices the newest step. Its answer
for every Floor is a proof by symbols, and that the symbols stand for any
Rooms is read and not run.

Here is what it would be to run it. `turn` is the Hotel's `cayley`. An older
Room `r` is a strip with no value and no length. `up` takes it one Floor up,
and `newest` is the new step on that Floor.
```
.Cayley {[.state [0b0, 0b0, 0b0, 0b0]; .apply_ (.i, .j)^{
  .h (state .0); .t (state .1); .l (state .2); .r (state .3);
  @state [((j ?:) ? {t} : {h}) +^ (i +& (r +^ j)), ((i ?:) ? {h} : {t}) +^ (j +& (l +^ i)), l +| i, r +| j];
}]};
.turn (.x, .y)^{((x |&| y) | (Cayley ())).state .0};
.home {_ & {0b0}};
.up {_ + [0b0]};
.newest {(home _) + [0b1]};
```
By itself, the newest step always turns. With an older Room, exchanging the
two makes a difference unless that Room is home. On the Rooms of Floor 2 both
can be seen.
```
.alone {(turn [newest _, newest _]) = 0b1};
.with-one {((turn [newest _, up _]) = (turn [up _, newest _])) = (_ = (home _))};
.rooms [[0b0, 0b0], [0b0, 0b1], [0b1, 0b1], [0b1, 0b0]];
; [rooms & alone, rooms & with-one]
# [[<>, <>, <>, <>], [<>, <>, <>, <>]]
```
Of every Room, neither is settled.
```
; ((.r Strip)^{alone r}) ?:
# $!.unimplemented <>
; ((.r Strip)^{with-one r}) ?:
# $!.unimplemented <>
```
The turn is a fold, so what it answers for a longer Room rests on what it
kept of a shorter one. HC has no rule yet for a fold of a list whose length
is not known.
```
