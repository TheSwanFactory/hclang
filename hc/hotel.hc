#!/usr/bin/env hc
```
# Shannon's Hotel
## A candidate Absolute Shtuka, from one kind of Contrast

Start with a thing that has two states. Ask only whether two of them are the
same or different. How much of arithmetic and geometry follows? Each step uses
only the steps before it.

1. **Contrast:** same and different do not depend on which state is which.
2. **Rooms and Floors:** each distinct Contrast earns a Floor, and counting
   them defines the whole numbers.
3. **Xorridors:** comparing two Rooms gives a row of bits.
4. **Algebra:** two Xorridors compose to a third, and the rule is XOR. The Fano
   plane comes for free.
5. **Construction:** any two rows build a longer one, in two ways.
6. **Arithmetic:** the two ways are addition and multiplication, and the sign
   rule is composition.
7. **Longer entries:** entries come in opposite pairs, and each pair is an
   axis. Without a turn, a product can then be zero when neither factor is.
8. **The turn:** let it notice when Xorridors differ.
9. **The ladder:** then a square can be negative, and there is a plane, with
   Pythagoras' theorem. Next order matters, then grouping, and then undo ends.
10. **The shadow:** the numbers keep the construction of step 5, and lose the
    algebra of step 4.

Three appendices follow. A asks whether the turn is the only one, and B and C
check the checks. Every name is short for native operators. The Denum is
imported at the end.


## 1. Start with Contrast

A Contrast is a thing with two states, and HC has a name for each:

- `<>`, the total type
- `[]`, the empty list

HC already knows two things about them:

- `.!` answers the opposite state.
- `-` answers the difference between two, which is a bit: `0b0` for the same,
  and `0b1` for different.

We define Contrast as a type that has only those two states.

![One thing, two states. Neither comes first.](hotel/contrast.svg)

> Note: In the pictures a letter names a Contrast. A bar over it marks `[]`.
```

.Contrast <<>, []>;
; [<>.!, [].!]
# [[], <>]
; [<> +^ <>, <> +^ [], [] +^ <>, [] +^ []]
# [0b0, 0b1, 0b1, 0b0]

```
> Note: A line beginning with `;` is a claim, and the line after it is its
> answer. `<a, b>` is a type that allows `a` and `b`.

A claim can name a state as a `Contrast` and not say which. Nothing more is
stated about a state anywhere. What holds of every state follows from the
opposite and the difference.
```

; {s = s.!} ?~ (.s Contrast)
# ()
; {s = s.!.!} ?~ (.s Contrast)
# <>
; {(s +^ s) = 0b0} ?~ (.s Contrast)
# <>
; {(s +^ s.!) = 0b1} ?~ (.s Contrast)
# <>
; {(s +^ t) = (t +^ s)} ?~ (.s Contrast, .t Contrast)
# <>
; {s = t} ?~ (.s Contrast, .t Contrast)
# $!.sometimes { s = t } <> (.s <>, .t <>) () (.s <>, .t [])

```
> Note: `{claim} ?~ (.s T)` asks a claim of every `s` that `T` allows, at once.
>
> - `<>` is always
> - `()` is never
> - `$!.sometimes` shows one for which it is so, and one for which it is not
> - When HC cannot tell, it answers `$!.unsettled`

### 1.1 Contrast precedes orientation

Which state is `<>` was our choice. What does not depend on it is whether two
states differ. Exchange both, and the difference is unchanged.

![Exchange the two states, and same stays same.](hotel/exchange-states.svg)
```

; {(s.! +^ t.!) = (s +^ t)} ?~ (.s Contrast, .t Contrast)
# <>

```
Differences add up. A difference is a bit, and `+^` compares two bits as it
compares two states.
```

; {((s +^ t) +^ (t +^ u)) = (s +^ u)} ?~ (.s Contrast, .t Contrast, .u Contrast)
# <>

```
This is where it matters that there are only two states: with a third, `s`
could differ from `t`, and `t` from `u`, and that would not say whether `s` and
`u` do. `Loose` has three states, and `loosely` is the difference of two.
```

.Loose <1, 2, 3>;
.loosely (.s, .t)^{(s = t) ? 0b0 : 0b1};
; {((loosely [k, l]) +^ (loosely [l, m])) = (loosely [k, m])} ?~ (.k Loose, .l Loose, .m Loose)
# $!.sometimes...
; [loosely [1, 2], loosely [2, 3], loosely [1, 3]]
# [0b1, 0b1, 0b1]

```
> Note: `...` at the end of an answer hides the rest of it.

## 2. Rooms and Floors

A Contrast alone is a light switch. Return to it, and it keeps its state or
changes it. `keeps` lists the states it has had, oldest first. Here it changed,
and changed back.

![Return to one Contrast: it is only ever in two states.](hotel/re-entry.svg)
```

.keeps [<>, [], <>];
; keeps.#
# 3
; [keeps .0, keeps .1, keeps .2]
# [<>, [], <>]
; keeps + [[]]
# [<>, [], <>, []]

```
> Note: Three signs for lists:
>
> - `.#` is the length of one
> - `.0` is its first place, `.1` the next, and so on
> - `+` joins two

The first state and the last are the same. That is Re-Entry: a return to one
Contrast. The list can go on forever, and the Contrast is only ever in two
states. Step 9 comes back to it. It earns no Floor.

### 2.1 A distinct Contrast earns each Floor

Floor 1 has one Contrast, and each Floor above it adds one more, so Floor `k`
has `k`. They are one kind of Contrast: each has the states `<>` and `[]`. They
are distinct, and their place tells them apart. A state of one is never
compared with a state of another.

![Each Floor adds one Contrast of its own.](hotel/floors.svg)

### 2.2 A Room takes one state of each Contrast of its Floor

A Room is held as one list of states, in the order the Floors added them. The
schema gives it no length.

![A Room is the whole column, not its top box.](hotel/room.svg)
```

.Room <[Contrast]>;
; [[<>, [], []] ~ Room, [<>, 7] ~ Room]
# [<>, ()]

```
> Note: `<[T]>` allows a list of `T`s, of any length. `x ~ T` asks whether `T`
> allows `x`.

The Room of Floor 0 takes no state. It is Root, the empty list.
```

.root [];
; root ~ Room
# <>

```
**The count of a list is how we define the whole numbers.** A number is how
many states a Room has. Root has none, and that is 0. Add one distinct
Contrast, and that is the next number. The count does not ask which states they
are, so every Room of Floor `k` counts `k`.
```

; [root, [<>], [<>, []], [<>, [], []]] & {_.#}
# [0, 1, 2, 3]
; [[<>, <>], [<>, []], [[], <>], [[], []]] & {_.#}
# [2, 2, 2, 2]

```
> Note: `xs & {f}` maps: it answers `f` of each member of `xs`.

### 2.3 Every Room has two above it

There is one for each state of the Contrast that the next Floor adds. That is a
States Tree, and its levels are the Floors of the Hotel. **Floor `k` is the
Rooms that take `k` states,** and there are `2^k` of them. Floor 0 is Root
alone. Floor 1 has two Rooms, Floor 2 has four, and each Floor has twice as
many as the one below. All the Rooms of a Floor share its Contrasts.

![Every Floor has twice as many Rooms as the one below.](hotel/room-tower.svg)
```

.above {[_ + [<>], _ + [[]]]};
.rooms0 [root];
.rooms1 (rooms0 &| {above _});
.rooms2 (rooms1 &| {above _});
.rooms3 (rooms2 &| {above _});
; [rooms0, rooms1, rooms2, rooms3] & {_.#}
# [1, 2, 4, 8]
.failing (.test)^{{(test _).!}};
; (rooms0 + rooms1 + rooms2 + rooms3) |& failing{_ ~ Room} .#
# 0
; [[1, 2] |& failing{_ = _} .#, [1, 2] |& failing{_ = 1} .#, [1, 2] |& failing{nosuch _} .#]
# [0, 1, $!.name-missing .nosuch]

```
> Note: Two more signs that take each member of a list in turn:
>
> - `xs &| {f}` joins the answers into one list
> - `xs |& {test}` keeps what passes: `()` and `[]` are both a no
>
> So `failing{test}` keeps what does not, and its count should be 0, for the
> cases in it and no others.

## 3. Compare Rooms via Xorridors

Now, that example cheated by assigning numbers and sequence to Rooms. In
reality, Rooms are defined purely by their Contrasts and states, without any
inherent order or labeling. What a Room is comes solely from which state it
takes for each Contrast, and nothing else.

Counting its states earned the whole numbers. If we want to earn arithmetic, we
need something more concrete.

Two Rooms of one Floor compare side by side, since the two states at one place
belong to one Contrast. The answer is the "Xorridor" (XOR Corridor) between
them: one bit for each Contrast, which says whether they differ there. Because
Contrast is well-defined, we can explicitly label Xorridors by the Contrasts
they correspond to. However, the behavior of the Xorridors is determined
entirely by where the states of the two Rooms differ, and not by any external
labeling or ordering of the Rooms.

> Note: A Xorridor is a row of bits, and HC writes one as `0b` and then the
> bits: `0b01` is the same in the first Contrast and different in the second.
> The empty row is `0b`.

![The Xorridor says where two Rooms differ.](hotel/xorridor.svg)

> Note: A black circle is `0b0`, and a white square on green is `0b1`. A column
> is read upward, oldest Contrast first.
```

.xorridor (.p, .q)^{(p |&| q) & (.a, .b)^{a +^ b} | 0b};
.opposite {_ & {_.!}};
; {(xorridor [p, q]) = (xorridor [q, p])} ?~ (.p Room, .q Room)
# <>

```
> Note: `p |&| q` is a zip: it pairs the members at matching places, here
> Contrast by Contrast. `| 0b` folds a list of bits into a single bitstring.

Root is alone on Floor 0. It has one Xorridor, to itself, where nothing
differs. That is the Identity, and Root's is empty. Floor 1 is the first with
a Xorridor where something actually differs.
```

; [xorridor [root, root], xorridor [[<>], [<>]], xorridor [[<>], [[]]]]
# [0b, 0b0, 0b1]
; [root +^ root, [<>] +^ [<>], [<>] +^ [[]], [<>, [], []] +^ [<>, <>, []]]
# [0b0, 0b0, 0b1, 0b010]

```
> Note: Root is `[]`, which is also a state. For Rooms with a Contrast,
> `p +^ q` is their Xorridor in one step. For Root it compares one state, and
> answers `0b0` where the Xorridor is empty.

### 3.1 `xorridor` does not depend on which state is which

The opposite of a Room has the opposite of every state. Crucially, replace both
Rooms by their opposites, and the Xorridor is unchanged. Each bit compares one
Contrast, so the same is true if we replace the states of only some Contrasts,
as long as we do it in both Rooms.

![Replace both Rooms by their opposites, or only one.](hotel/opposite.svg)
```

; {(xorridor [opposite p, opposite q]) = (xorridor [p, q])} ?~ (.p Room, .q Room)
# <>

```
Replace only one Room by its opposite, and every bit of the Xorridor turns,
whichever of the two Rooms it was.

> Note: `.!` of a row turns every bit.
```

; {(xorridor [opposite p, q]) = (xorridor [p, q]).!} ?~ (.p Room, .q Room)
# <>
; {(xorridor [opposite p, q]) = (xorridor [p, opposite q])} ?~ (.p Room, .q Room)
# <>

```
### 3.2 The Identity

A Xorridor joins every two Rooms that differ just so. One Xorridor of a Floor
is unlike the rest: the Identity, where nothing differs. It is the Xorridor
from every Room to itself. `identity` answers it, as a row of `0b0`.

![The Identity joins every Room to itself.](hotel/identity.svg)
```

.identity {_ & {0b0} | 0b};
; {(xorridor [r, r]) = (identity r)} ?~ (.r Room)
# <>

```
### 3.3 From here on the Hotel is its Xorridors

A Xorridor of Floor `k` has one bit for each Contrast, in the order the Floors
added them, and Floor `k` has every row of `k` bits. A new Floor adds a
Contrast, and two Rooms are the same there or different: that is `next`. Floor
0 has the Identity alone, and its row is the empty one, `0b`.

![Every row of bits, on every Floor.](hotel/xorridor-tower.svg)
```

.next {[_ 0b0, _ 0b1]};
.floor0 [0b];
.floor1 (floor0 &| {next _});
.floor2 (floor1 &| {next _});
.floor3 (floor2 &| {next _});
.floor4 (floor3 &| {next _});
.floors [floor1, floor2, floor3];
; floor2
# [0b00, 0b01, 0b10, 0b11]
; [floor0, floor1, floor2, floor3, floor4] & {_.#}
# [1, 2, 4, 8, 16]

```
> Note: A row written before a bit takes it on at the end, as in `_ 0b0`.

From any one Room, the Xorridors to the Rooms of its Floor are every Xorridor
of the Floor, each once. Here they are from the first Room of each Floor.
From another Room they come in another order.
```

; ([rooms0, rooms1, rooms2, rooms3] & {.rs _; rs & {xorridor [rs .0, _]}}) = [floor0, floor1, floor2, floor3]
# <>
; rooms2 & {xorridor [rooms2 .3, _]}
# [0b11, 0b10, 0b01, 0b00]

```
## 4. Xorridor algebra

A Xorridor says how to go from one Room to another: keep the state where its
bit is `0b0`, and take the opposite state where it is `0b1`. `walk` does that.
From a Room, the Xorridor to another Room leads to that Room.

![A Xorridor leads from a Room to one Room.](hotel/walk.svg)
```

.Bits <0b0.<>>;
.walk (.p, .x)^{(p |&| x) & (.s, .b)^{(b = 0b0) ? {s} : {s.!}}};
; [walk [[<>, [], <>], 0b011], xorridor [[<>, [], <>], walk [[<>, [], <>], 0b011]]]
# [[<>, <>, []], 0b011]
; [rooms1, rooms2, rooms3] & {.rs _; (rs &|& rs) |& failing((.p, .q)^{(walk [p, xorridor [p, q]]) = q}) .#}
# [0, 0, 0]
; {(xorridor [p, q]) ~ Bits} ?~ (.p Room, .q Room)
# <>

```
> Note: `x.<>` is the type of `x`, so `Bits` is the type of a row of bits, of
> any length. Every Xorridor is one.

### 4.1 Composition is defined by Rooms

Let `X` be the Xorridor from Room `A` to Room `B`, and `Y` the one from `B` to
`C`. Their composition is defined as the Xorridor from `A` to `C`.

`from` builds it. Start in any Room `a`, walk `x`, then walk `y`, and compare
the Room where that ends with `a`.
```

.from (.a, .x, .y)^{xorridor [a, walk [walk [a, x], y]]};
; rooms3 & {from [_, 0b011, 0b110]}
# [0b101, 0b101, 0b101, 0b101, 0b101, 0b101, 0b101, 0b101]
; [rooms1, rooms2, rooms3] & {.rs _; ((rs &|& rs) &|& rs) |& failing{.a (_ .0 .0); .b (_ .0 .1); .c (_ .1);
  (from [rs .0, xorridor [a, b], xorridor [b, c]]) = (xorridor [a, c])
} .#}
# [0, 0, 0]

```
The answer is the same from every Room. So the composition belongs to the two
Xorridors, and to no Room.

Go on to a fourth Room, and nothing changes: three Xorridors, one after
another, compose to one. Set out upward and turn left three times. You arrive
where the one Xorridor on your right leads. **Three lefts make a right.**

![Three lefts make a right.](hotel/compose.svg)
```

; rooms3 |& failing{(walk [walk [walk [_, 0b011], 0b110], 0b001]) = (walk [_, 0b100])} .#
# 0

```
### 4.2 The rule is XOR

Nothing above gave a rule for two bits. Now notice the one that is there. At
each Contrast:

- same, then same, is the same
- same, then different, is different
- different, then same, is different
- different, then different, is the same

That is XOR, which HC writes `+^`. It is so from every Room, for every two
Xorridors of Floors 1 to 3. Written as two rows, the four cases are themselves
two Xorridors, and the answers are a third.

![Different, then different, is the same.](hotel/xor-table.svg)
```

; (0b0011 |&| 0b0101) & (.a, .b)^{a +^ b} | 0b
# 0b0110
; [[rooms1, floor1], [rooms2, floor2], [rooms3, floor3]] & (.rs, .fl)^{
  ((rs &|& fl) &|& fl) |& failing{(from [_ .0 .0, _ .0 .1, _ .1]) = ((_ .0 .1) +^ (_ .1))} .#
}
# [0, 0, 0]

```
On every Floor, take any three Rooms. The Xorridor between two of them is the
XOR of their Xorridors from the third, whichever Room the third is.
```

.through (.r, .p, .q)^{((r |&| p) |&| q) & (.pair, .c)^{((pair .0) +^ (pair .1)) +^ ((pair .0) +^ c)}};
.direct (.r, .p, .q)^{((r |&| p) |&| q) & (.pair, .c)^{(pair .1) +^ c}};
; {(through [r, p, q]) = (direct [r, p, q])} ?~ (.r Room, .p Room, .q Room)
# <>

```
From here on, the composition of two Xorridors of one Floor is `x +^ y`.

### 4.3 What composition obeys

- A Xorridor composed with itself is the Identity.
- Composed with the Identity, it is unchanged.
- The order of two does not matter, and neither does the grouping of three.
```

; [{(x +^ x) = (identity x)} ?~ (.x Bits), {(x +^ (identity x)) = x} ?~ (.x Bits)]
# [<>, <>]
; [floor1, floor2, floor3] & {.fl _; ((fl &|& fl) &|& fl) |& failing{.x (_ .0 .0); .y (_ .0 .1); .z (_ .1);
  [x +^ y, (x +^ y) +^ z] = [y +^ x, x +^ (y +^ z)]
} .#}
# [0, 0, 0]

```
### 4A. Interlude: The Fano plane

Floor 3 has eight Xorridors, and seven of them are not the Identity. Those
seven are points. Two distinct points compose to a third, and any two of the
three compose to the other.

![Seven points, seven lines, and one Xorridor left over.](hotel/fano.svg)
```

.points (floor3 |& {0b1 ~ _});
.pairs ((points &|& points) |& (.x, .y)^{0b1 ~ (x +^ y)});
; [points.#, pairs.#]
# [7, 42]
; pairs |& failing((.x, .y)^{((x +^ y) ~ points) ? {(x +^ (x +^ y)) = y}}) .#
# 0

```
> Note: `xs &|& ys` pairs every member of one with every member of the other.
> Of a list or a row, `x ~ xs` asks whether `x` is in it.

A line is its three points, in Floor order. There are seven, with three
through every point, and any two distinct lines share exactly one.
```

.line (.x, .y)^{points |& {_ ~ [x, y, x +^ y]}};
.lines ((pairs |& {.l (line _); [l .0, l .1] = _}) & {line _});
.shared (.l, .m)^{(l |& {_ ~ m}).#};
; [lines.#, lines .0]
# [7, [0b001, 0b010, 0b011]]
; points & {.x _; (lines |& {x ~ _}).#}
# [3, 3, 3, 3, 3, 3, 3]
; (lines &|& lines) |& failing{((_ .0) = (_ .1)) ? {(shared _) = 3} : {(shared _) = 1}} .#
# 0

```
This is the smallest projective plane. It comes back at ranks 3 and 4.

One Xorridor is left over. The Identity, `0b000`, is on no line, and no two
different points compose to it. But compose any point with itself, and there it
is.
```

; 0b000 ~ points
# ()
; points & {_ +^ _}
# [0b000, 0b000, 0b000, 0b000, 0b000, 0b000, 0b000]

```
**Remember the lonely one.** In step 9 a point times itself lands there, and
lands turned about. That is how a square can be negative.

## 5. Xorridor construction

Composition takes two Xorridors of one Floor, and answers one of that Floor.
Two more operations take any two rows, and build a longer one: concatenation
and the cartesian product. The white paper builds both in its section 4.
https://app.quilt.bio/b/protology/packages/math/shtuka/tree/41ddecb49869f13562328c9db4b3a6b0b4ed0df58dbb28a4e0a8fd7e7454af9e/final/shtuka-white-paper.md

Both are determined by Rooms, as composition was. Take two Rooms from one
Hotel, and two from another. Their Contrasts are not the same ones, so no place
of one matches a place of the other. Each pair has a Xorridor.

![Two Rooms from each of two Hotels.](hotel/two-hotels.svg)

There are two ways to build one Room from a Room of each Hotel, and each gives
one of the operations. `together` asks whether the Xorridor between two Rooms
so built is what `join` makes of the two Xorridors, and counts the times it is
not. `quads` has every pair of Rooms of Floor 2 with every pair of Floor 3.
```

.quads ((rooms2 &|& rooms2) &|& (rooms3 &|& rooms3));
.together (.build, .join)^{quads |& failing{.p (_ .0 .0); .p2 (_ .0 .1); .q (_ .1 .0); .q2 (_ .1 .1);
  (xorridor [build [p, q], build [p2, q2]]) = (join [xorridor [p, p2], xorridor [q, q2]])
} .#};
; quads.#
# 1024

```
### 5.1 Concatenation

**Concatenation** puts one row after the other. HC writes it `xs + ys`. Rows of
`k` and `l` bits concatenate to one of `k + l` bits.
```

; 0b01 + 0b110
# 0b01110

```
**A row is built from bits.** Every row is the empty row, one bit, or two rows
concatenated. Nothing else is a row.

So some operations are known on every row as soon as they are known on one bit.
Say that an operation **respects concatenation** when its answer for `xs + ys`
is its answer for `xs` and its answer for `ys`, put together. Rows are put
together by concatenation, and counts by adding. If two such operations agree
on each single bit, then they agree on every row.

HC knows this of every row: the bits of `xs + ys` are the bits of `xs`, and
then those of `ys`. So steps 5 and 6 can ask most of their claims with `?~`, of
rows of any length.
```

; {(xs + ys) ~ Bits} ?~ (.xs Bits, .ys Bits)
# <>

```
Concatenation comes from Rooms. `p + q` is a Room that takes the states of
both. The Xorridor between two such Rooms is the concatenation of the two
Xorridors.

![Join the Rooms, and their Xorridors join.](hotel/concatenate.svg)
```

; xorridor [[<>, []] + [<>, <>, []], [<>, <>] + [[], [], []]]
# 0b01110
; together [(.p, .q)^{p + q}, (.x, .y)^{x + y}]
# 0

```
### 5.2 The cartesian product

**The cartesian product** takes three stages:

1. **Pair:** every bit of one row meets every bit of the other.
2. **Compose:** each pair is answered by the rule of step 4.
3. **Flatten:** the answers are read in order into one row.

Rows of `k` and `l` bits have a cartesian product of `k * l` bits.

![Pair, compose, flatten.](hotel/multiply.svg)
```

.cartesian (.xs, .ys)^{(xs &|& ys) & (.x, .y)^{x +^ y} | 0b};
; 0b1 &|& 0b110
# [[0b1, 0b1], [0b1, 0b1], [0b1, 0b0]]
; cartesian [0b1, 0b110]
# 0b001

```
Every further bit of the first row adds another line to the table. `0b0` meets
`0b110` and gives `0b110`, so `0b01` gives that and then `0b001`.
```

; 0b01 &|& 0b110
# [[0b0, 0b1], [0b0, 0b1], [0b0, 0b0], [0b1, 0b1], [0b1, 0b1], [0b1, 0b0]]
; cartesian [0b01, 0b110]
# 0b110001

```
Two facts say what the product of any two rows is:

- `0b0` gives the second row, and `0b1` gives it turned about.
- The product respects concatenation in its first row.

The first row is built from bits, so nothing else is needed.
```

; {[cartesian [0b0, ys], cartesian [0b1, ys]] = [ys, ys.!]} ?~ (.ys Bits)
# <>
; {(cartesian [xs + ys, zs]) = ((cartesian [xs, zs]) + (cartesian [ys, zs]))} ?~ (.xs Bits, .ys Bits, .zs Bits)
# <>

```
#### 5.2.1 The pairs are a rectangle

`rectangle` answers the encounters with a row for each bit of the first, where
that one bit is composed with the whole of the second. Read in order, it is
the cartesian product. For two Xorridors of one Floor, its diagonal is their
composition.
```

.rectangle (.xs, .ys)^{xs & {.x _; ys & {x +^ _} | 0b}};
.diagonal {(_ && {_}) & (.i, .row)^{row i} | 0b};
; [rectangle [0b011, 0b110], rectangle [0b011, 0b110] | 0b, diagonal (rectangle [0b011, 0b110])]
# [[0b110, 0b001, 0b001], 0b110001001, 0b101]
; {(rectangle [xs, ys] | 0b) = (cartesian [xs, ys])} ?~ (.xs Bits, .ys Bits)
# <>
; [floor1, floor2, floor3] & {(_ &|& _) |& failing{(diagonal (rectangle _)) = ((_ .0) +^ (_ .1))} .#}
# [0, 0, 0]

```
> Note: `xs && {_}` gives each member with the name of its place, as
> `[.0, 0b110]`.

#### 5.2.2 It comes from Rooms

`both [p, q]` is a Room with one state for each pair of their Contrasts: `<>`
where the two states are the same, and `[]` where they differ. Write `p` down
the side of a table and `q` across the top, and each cell is one of its states.
The Xorridor between two such Rooms is the cartesian product of the two
Xorridors.

![Two tables of Rooms, and the table of their Xorridors.](hotel/cartesian.svg)
```

.both (.p, .q)^{(p &|& q) & (.s, .t)^{((s +^ t) = 0b0) ? {<>} : {[]}}};
; both [[<>, []], [<>, <>, []]]
# [<>, <>, [], [], [], <>]
; both [[<>, <>], [[], [], []]]
# [[], [], [], [], [], []]
; xorridor [both [[<>, []], [<>, <>, []]], both [[<>, <>], [[], [], []]]]
# 0b110001
; together [both, cartesian]
# 0

```
`both` compares the states of two Contrasts, and which state is which was a
choice in each. The Xorridor does not depend on it. Replace every state of the
first Hotel by its opposite, and the Xorridor is unchanged.
```

; quads |& failing{.p (_ .0 .0); .p2 (_ .0 .1); .q (_ .1 .0); .q2 (_ .1 .1);
  (xorridor [both [opposite p, q], both [opposite p2, q2]]) = (xorridor [both [p, q], both [p2, q2]])
} .#
# 0

```
#### 5.2.3 Turn one row about

Turn either row about, and the cartesian product is turned about. Turn both,
and it is as it was.

![Turn one row about, and then both.](hotel/turn-both.svg)
```

; {(cartesian [xs, ys]) ~ Bits} ?~ (.xs Bits, .ys Bits)
# <>
; {(cartesian [xs.!, ys]) = (cartesian [xs, ys]).!} ?~ (.xs Bits, .ys Bits)
# <>
; {(cartesian [xs.!, ys.!]) = (cartesian [xs, ys])} ?~ (.xs Bits, .ys Bits)
# <>

```
## 6. Xorridor arithmetic

Read a row that step 5 built as a number.

### 6.1 Addition is concatenation

**The sum of two rows is one after the other,** `xs + ys`. Count every bit, and
the counts add. Nothing added to something ever comes to nothing. These are the
whole numbers of 2.2, now the count of a row of bits, and zero is the empty
row.

![Two bits and three bits make five.](hotel/natural.svg)
```

; {(xs + ys).# = (xs.# + (ys.#))} ?~ (.xs Bits, .ys Bits)
# <>
; {((xs + ys) = 0b) = ([xs, ys] = [0b, 0b])} ?~ (.xs Bits, .ys Bits)
# <>

```
This is the **natural reading** of a row. It does not ask which bit is which.

### 6.2 The Denum

A number is a row with the order of its bits forgotten. What is left is its
Denum: how many bits it has of each kind, `p` of `0b0` and `m` of `0b1`. It is
`p - m`, with the subtraction not carried out, so a Denum is unresolved.

![Sort the bits by kind, and count each.](hotel/denum.svg)
```

.tally (.xs, .x)^{(xs |& {_ = x}).#};
.sides {[(tally [_, 0b0]), (tally [_, 0b1])]};
; [sides 0b001, sides 0b010, sides 0b11]
# [[2, 1], [2, 1], [0, 2]]

```
**The Denum respects concatenation.** One bit counts one of its own kind, and
the counts of a sum add. So whatever is read off a row by adding one amount for
each bit, in any order, depends only on the Denum.
```

; [sides 0b0, sides 0b1]
# [[1, 0], [0, 1]]
; {.a (sides xs); .b (sides ys);
  (sides (xs + ys)) = [(a .0) + (b .0), (a .1) + (b .1)]
} ?~ (.xs Bits, .ys Bits)
# <>

```
#### 6.2.1 Resolving a Denum gives the diaphoric reading

To **resolve** a Denum, let opposites cancel. What is left is the **diaphoric
reading**. Pair off: a bit cancels its opposite, if one is still held, and any
other bit is held. What is left is nested, each bit around the rest. No number
is used.

![Pair off opposites. What is left is the integer.](hotel/resolve.svg)
```

.Hold {[.held []; .apply_ {
  .b _; .h held;
  @held ((h = []) ? {[b, h]} : {((h .0) = b.!) ? {h .1} : {[b, h]}});
}]};
.settle {(_ | (Hold ())).held};
; [settle 0b001, settle 0b11]
# [[0b0, []], [0b1, [0b1, []]]]

```
**The opposite of a number is its row turned about.** The two add to a row that
settles to nothing. That row is not equal to nothing. It comes to zero, and it
happened.

HC does not settle a claim about `settle` for rows of every length, since what
it holds is a list inside a list. So those claims are counted, on rows of up to
3 bits. `lower` is every Xorridor of Floors 0 to 3, and `cases` is every two of
them.
```

.lower (floor0 + floor1 + floor2 + floor3);
.cases (lower &|& lower);
; [lower.#, cases.#]
# [15, 225]
; lower |& failing{(settle (_ + _.!)) = (settle 0b)} .#
# 0
; [(settle 0b01) = (settle 0b), 0b01 = 0b]
# [<>, ()]

```
So rows write the **integers**, and to subtract a number is to add its
opposite. HC's own numbers appear only to check that. `value` is how many bits
are `0b0`, less how many are `0b1`, and `unmatched` counts what `settle`
leaves. They are one number on every row counted. Here `3 - 5` is `-2`.
```

.value {.s (sides _); (s .0) - (s .1)};
.size {.x _; (x = []) ? {0} : {1 + (size (x .1))}};
.unmatched {.v (settle _); (v = []) ? {0} : {((v .0) = 0b0) ? {size v} : {-(size v)}}};
; [value 0b000, value 0b00000, value (0b000 + 0b00000.!)]
# [3, 5, -2]
; lower |& failing{(unmatched _) = (value _)} .#
# 0
; cases |& failing((.xs, .ys)^{((settle xs) = (settle ys)) = ((value xs) = (value ys))}) .#
# 0
; cases |& failing((.xs, .ys)^{(unmatched (xs + ys)) = ((value xs) + (value ys))}) .#
# 0

```
`value` is made of counts, so its claims are asked of every row. A row and its
opposite come to 0, sums add, and to add an opposite is to subtract.
```

; {(value (xs + xs.!)) = 0} ?~ (.xs Bits)
# <>
; {(value (xs + ys)) = ((value xs) + (value ys))} ?~ (.xs Bits, .ys Bits)
# <>
; {(value (xs + ys.!)) = ((value xs) - (value ys))} ?~ (.xs Bits, .ys Bits)
# <>

```
#### 6.2.2 One Denum, two readings

A Denum has two readings:

- The **natural reading** is its total, `p + m`, and forgets which kind each
  bit was.
- The **diaphoric reading** is its difference, `p - m`, which is what resolving
  gives. It forgets how many pairs cancelled.

Together they give `p` and `m` back, and neither does alone. The first two rows
here share a diaphoric reading, and the last two a natural one.

![Natural in grey, and diaphoric in colour.](hotel/two-readings.svg)
```

; [0b00, 0b0001, 0b0111] & {sides _}
# [[2, 0], [3, 1], [1, 3]]
; [0b00, 0b0001, 0b0111] & {_.#}
# [2, 4, 4]
; [0b00, 0b0001, 0b0111] & {value _}
# [2, 2, -2]

```

### 6.3 Multiplication is the cartesian product

**The product of two rows is their cartesian product.** It is repeated
addition. Read the rectangle of 5.2.1 one line at a time. Each bit of the first
row adds one line:

- `0b0` adds the second row
- `0b1` adds its opposite, which is what it means to multiply by a negative

That is a definition. The sign rule then follows from it.

![Each bit adds a copy, or its opposite.](hotel/copies.svg)
```

; [rectangle [0b00, 0b001], rectangle [0b01, 0b001]]
# [[0b001, 0b001], [0b001, 0b110]]

```
The counts multiply, and so do the integers. A product with the empty row is
empty.
```

; {(cartesian [xs, ys]).# = (xs.# * (ys.#))} ?~ (.xs Bits, .ys Bits)
# <>
; {(value (cartesian [xs, ys])) = ((value xs) * (value ys))} ?~ (.xs Bits, .ys Bits)
# <>
; cases |& failing((.xs, .ys)^{(unmatched (cartesian [xs, ys])) = ((value xs) * (value ys))}) .#
# 0
; [0b.#, 0b0.#, cartesian [0b, 0b01], cartesian [0b01, 0b]]
# [0, 1, 0b, 0b]

```
**Four products of single bits fix every product of two numbers.** The Denum of
a product respects concatenation in both of its rows, and both are built from
bits. For the first row that is 5.2. For the second it is 6.5, where the bits
come in another order and the Denum is the same.
```

; (0b01 &|& 0b01) & {sides (cartesian _)}
# [[1, 0], [0, 1], [0, 1], [1, 0]]

```
### 6.4 The sign rule is composition

Nothing is chosen here. It follows in three steps:

1. **`0b0` is 1, and `0b1` is -1.** `0b0` says "the same". `0b0` times a row is
   that row, and `0b1` times a row is its opposite. That was asked in 5.2.
2. **Turn one row about, and the product turns about.** So `-a * b` is
   `-(a * b)`. That was asked in 5.2.3, of rows of any length.
3. **Turn both, and it turns twice,** which is not at all. So `-a * -b` is
   `a * b`. That was asked there too.

![Different times different is the same.](hotel/sign.svg)
```

; (0b01 &|& 0b01) & {cartesian _}
# [0b0, 0b1, 0b1, 0b0]
; [value (cartesian [0b11, 0b111]), value (cartesian [0b00, 0b111])]
# [6, -6]

```
**A negative times a negative is positive, because different, then different,
is the same.** Those four products are the four cases of step 4, which were
noticed of three Rooms.

The whole numbers agree. They are the rows of one kind of bit, and only one
kind will do: rows of `0b0` multiply to a row of `0b0`, and rows of `0b1` do
not multiply to a row of `0b1`.
```

; {(cartesian [identity xs, identity ys]) = (identity (cartesian [xs, ys]))} ?~ (.xs Bits, .ys Bits)
# <>
; {(cartesian [(identity xs).!, (identity ys).!]) = (identity (cartesian [xs, ys]))} ?~ (.xs Bits, .ys Bits)
# <>

```
So the two bits are not alike, as the two states were in step 3. There, states
go in and bits come out, and the states can be exchanged alone. Here bits go
in and bits come out. Turn both rows about, and the product is the same one,
and not that one turned about.
```

; {(cartesian [xs, ys]).! = (cartesian [xs.!, ys.!])} ?~ (.xs Bits, .ys Bits)
# $!.sometimes...

```
#### 6.4.1 No other rule would do

What comes to nothing must still come to nothing when it is multiplied. There
are 16 ways to answer two bits with one. Only two keep `0b01` at nothing when
it meets either bit, from either side: XOR, and its opposite, which only
exchanges the names. A table is its four answers, to `00`, `01`, `10` and `11`.
That is a row of 4 bits, so the tables are Floor 4.
```

.rule-of {.t _; (.x, .y)^{
  (x = 0b0) ? {(y = 0b0) ? {t .0} : {t .1}} : {(y = 0b0) ? {t .2} : {t .3}}
}};
.keeps-nothing {.rule _; (0b01 |& failing{.b _;
  ((settle ((0b01 &|& b) & rule)) = []) ? {(settle ((b &|& 0b01) & rule)) = []}
} .#) = 0};
; [floor4.#, floor4 |& {keeps-nothing (rule-of _)}]
# [16, [0b0110, 0b1001]]

```
Over every pair of rows in `cases`, XOR passes and so does its opposite. As
a control, a rule that ignores the left side fails.
```

.unsettled (.rule)^{cases |& failing((.x, .y)^{
  (settle ((x &|& y) & rule)) = (settle (((x + 0b01) &|& y) & rule))
}) .#};
; [unsettled (.x, .y)^{x +^ y}, unsettled (.x, .y)^{(x +^ y).!}]
# [0, 0]
; unsettled (.x, .y)^{y}
# 180

```
### 6.5 The laws of arithmetic hold of Denums

A product of two rows in the other order is a different row. It has the same
Denum.
```

; [cartesian [0b01, 0b001], cartesian [0b001, 0b01]]
# [0b001110, 0b010110]
; [sides (cartesian [0b01, 0b001]), sides (cartesian [0b001, 0b01])]
# [[3, 3], [3, 3]]

```
So the laws of arithmetic hold of numbers, and not of rows. Each is asked here
of the Denums of any rows. The order of a sum does not matter, nor the order of
a product.
```

; {(sides (xs + ys)) = (sides (ys + xs))} ?~ (.xs Bits, .ys Bits)
# <>
; {(sides (cartesian [xs, ys])) = (sides (cartesian [ys, xs]))} ?~ (.xs Bits, .ys Bits)
# <>

```
Nor does it matter how a product of three is grouped.
```

; {(sides (cartesian [cartesian [xs, ys], zs])) = (sides (cartesian [xs, cartesian [ys, zs]]))} ?~ (.xs Bits, .ys Bits, .zs Bits)
# <>

```
A product distributes over a sum. When the first row is the sum, it does so bit
for bit, as 5.2 says. When the second row is the sum, the bits can come in
another order, and the Denum is still the same.
```

; {(cartesian [xs, ys + zs]) = ((cartesian [xs, ys]) + (cartesian [xs, zs]))} ?~ (.xs Bits, .ys Bits, .zs Bits)
# $!.sometimes...
; {(sides (cartesian [xs, ys + zs])) = (sides ((cartesian [xs, ys]) + (cartesian [xs, zs])))} ?~ (.xs Bits, .ys Bits, .zs Bits)
# <>
; [cartesian [0b00, 0b0 + 0b1], (cartesian [0b00, 0b0]) + (cartesian [0b00, 0b1])]
# [0b0101, 0b0011]

```
The Denum is all that arithmetic needs. The Denums of a sum add. For a product,
say one row has `p` and `m`, and another has `q` and `n`. The encounters of the
two fall into four blocks:

- `pq` and `mn` compose to `0b0`.
- `pn` and `mq` compose to `0b1`.

So the product has these two readings:

- `(p + m)(q + n)` naturally
- `(p - m)(q - n)` diaphorically

The first is the product of the two totals, and the second of the two
differences. `counted` is that bookkeeping, and it needs only the two Denums.

![Four blocks: two land on same, and two on different.](hotel/four-blocks.svg)
```

.counted (.a, .b)^{[(a .0 * (b .0)) + (a .1 * (b .1)), (a .0 * (b .1)) + (a .1 * (b .0))]};
; {(sides (cartesian [xs, ys])) = (counted [sides xs, sides ys])} ?~ (.xs Bits, .ys Bits)
# <>

```
### 6A. Interlude: The inverted pyramid of integers

Put every Denum in its place. Its height is its natural reading, `p + m`, and
how far across it stands is its diaphoric reading, `p - m`. A row of `k` bits
is a Xorridor of Floor `k`, so the heights are the Floors.

![The inverted pyramid of integers.](hotel/pyramid.svg)

Floor `k` has `k + 1` places, one for each number of `0b1` from 0 to `k`. The
places are two apart, because turning one `0b0` into `0b1` takes 1 from `p` and
gives it to `m`. So even Floors have the even integers, and odd Floors the odd
ones.
```

.places {.vs (_ & {value _}); [4, 3, 2, 1, 0, -1, -2, -3, -4] |& {_ ~ vs}};
; [floor0, floor1, floor2, floor3, floor4] & {places _}
# [[0], [1, -1], [2, 0, -2], [3, 1, -1, -3], [4, 2, 0, -2, -4]]

```
Go up a column by adding `0b01`. The natural reading grows by two, and the
integer stays. So every integer has a lowest row, and rows above it without
end.
```

; [0b0, 0b010, 0b01010] & {[_.#, value _]}
# [[1, 1], [3, 1], [5, 1]]
; {[(xs + 0b01).#, value (xs + 0b01)] = [xs.# + 2, value xs]} ?~ (.xs Bits)
# <>

```
To resolve a Denum is to go down its column to the lowest row. There, every
bit is of one kind, and nothing is left to cancel. Those rows are the two
edges of the pyramid.
```

; [(settle 0b01010) = (settle 0b0), (settle 0b0111) = (settle 0b11)]
# [<>, <>]
; [0b000, 0b00, 0b0, 0b, 0b1, 0b11, 0b111] & {value _}
# [3, 2, 1, 0, -1, -2, -3]

```
**The integers are the two edges of the pyramid.** They meet at the point,
Floor 0, where the empty row is zero.

## 7. More than one axis

So far an entry is one bit, and the numbers are of rank 1. Now let an entry be
longer: a Xorridor of Floor `r`, for a number of rank `r`. HC has rows for
that, and they differ in how many bits each entry has:

- `0b` has one
- `0c` has two
- `0o` has three
- `0x` has four
- `0v` has five

A digit is one entry. So `0c0123` is a number of rank 2 with four entries,
which are the four Xorridors of Floor 2.

![The same bits, cut into entries of different ranks.](hotel/entries.svg)
```

; [0c0123.#, 0c0123 & {0b + _}, (0c0123 & {_}) = floor2]
# [4, [0b00, 0b01, 0b10, 0b11], <>]
; [(0c0123 & {_}) = floor2, (0o01234567 & {_}) = floor3, (0x0123456789abcdef & {_}) = floor4]
# [<>, <>, <>]

```
A number can also be a list of its entries, as `[0b01000, 0b00101]` is for
`0v85`. Lists join with `+` and pair with `&|&` as rows do, and `0 xs` is the
empty one of either kind. So everything below serves both. Step 9 uses lists to
count at every rank in one way.

### 7.1 Length and rank

A row of entries writes a number, and it has two sizes:

- Its **length** is how many entries it has, and belongs to the row: `0b0` and
  `0b010` write one integer. The natural reading counts the length.
- Its **rank** is how many bits each entry has, and belongs to the number. The
  rank says what kind of number it is, and multiplying does not change it. The
  entries a number of rank `r` can have are the Xorridors of Floor `r`.

In step 6 an entry is one bit, and the numbers of rank 1 are the integers. At
rank 0 an entry has no bits, so there is only one kind of entry, and nothing to
write but how many there are. That gives the whole numbers. Nothing cancels
there, so the length is the number. **The natural reading is the step down to
rank 0:** it keeps every entry and drops its bits. Step 6 says that it respects
sums and products.

![Length counts entries, and rank the bits in each.](hotel/length-and-rank.svg)

### 7.2 Entries come in opposite pairs

At rank 1, `0b1` is -1. At every rank, -1 is `0b1` and then only `0b0`. Compose
an entry with -1, and you get its **opposite**. Do it again, and the entry is
back. So the entries come in pairs:

- An **axis** is an entry and its opposite, taken together.
- The **orientation** of an entry is which of those two it is.

An entry and its opposite cancel. Entries on different axes do not. So a number
is a sum of terms such as `x + x - y`, with one letter for each axis, and
addition is still concatenation.

Composing with -1 changes the first bit alone. So the first bit writes the
orientation, and the two entries of an axis agree in every other bit. Those
bits are a Xorridor of Floor `r - 1`, and it **labels** the axis. Rank 1 has
one axis, rank 2 has two, and rank `r` has `2^(r - 1)`. The axis of 1 and -1 is
the one that the Identity labels. Call it the Identity's axis.

Four functions follow from that:

- `axis` answers the label of an entry's axis.
- `minus-one` answers -1, of the same rank as the entry it is given.
- `turned` answers the opposite of an entry.
- `about` turns every entry of a number.

![Entries come in opposite pairs, and each pair is an axis.](hotel/entry.svg)
```

.axis {
  .places ((0b + _) && {_});
  .after (places |& {((_ .0) = .0).!});
  after & {_ .1} | 0b
};
.minus-one {(0b1 + (identity (axis _))) (_.<>)};
.turned {_ +^ (minus-one _)};
.about {_ & {turned _} | (0 _)};
; [0b0, 0c0, 0o0, 0v0] & {minus-one _}
# [0b1, 0c2, 0o4, 0vg]
; [0b1, 0c1, 0o5, 0v8] & {[axis _, turned _]}
# [[0b, 0b0], [0b1, 0c3], [0b01, 0o1], [0b1000, 0vo]]
; 0o01234567 & {axis _}
# [0b00, 0b01, 0b10, 0b11, 0b00, 0b01, 0b10, 0b11]
; [floor1, floor2, floor3, floor4] & {_ |& failing{[axis (turned _), turned (turned _)] = [axis _, _]} .#}
# [0, 0, 0, 0]
; [about 0b001, about 0c0123, about 0v8l, about [0b01000, 0b10101]]
# [0b110, 0c2301, 0vo5, [0b11000, 0b00101]]

```
> Note: Three signs used here:
>
> - `0b + _` writes an entry in bits
> - `xs && {_}` gives each member with the name of its place, as `[.0, 0b1]`,
>   so `axis` can leave out the one at `.0`
> - A value before a type is cast to it: `(_.<>)` writes the answer in the
>   digits it was given

### 7.3 Length generates the pyramid

Take one axis, and let the length grow by one entry at a time. At length 0
there is only the empty row, and it writes 0. A row that is one longer is a row
and one more entry, which has one of the two orientations:

- With `0b0` the integer goes up by 1.
- With `0b1` it goes down by 1.

So each place at one length leads to two at the next. That generates the
inverted pyramid of 6A, from the point up.

![Each longer row is one step to either side.](hotel/multiplicity.svg)

More than one row can write the same integer at the same length. How many do is
its **multiplicity**. Every such row came from the place on its left, with a
`0b0`, or from the place on its right, with a `0b1`. So the multiplicity is the
sum of those two. `grow` adds them, for one length to the next. `census` counts
the rows themselves.
```

.grow {((_ + [0]) |&| ([0] + _)) & {(_ .0) + (_ .1)}};
.census {.s (_ & {value _}); ([4, 3, 2, 1, 0, -1, -2, -3, -4] & {tally [s, _]}) |& {_ .> 0}};
; [grow [1], grow [1, 1], grow [1, 2, 1], grow [1, 3, 3, 1]]
# [[1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]]
; [floor0, floor1, floor2, floor3, floor4] & {census _}
# [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]]

```
They agree, and this is **Pascal's triangle**. Length `k` has `2^k` rows, in
`k + 1` places. The rows in one place have the same Denum, with the entries in
another order. So the multiplicity counts the orders, and the integer forgets
them.

Only the orientation was used here, and so it is the same on any axis.

**The Denum is what is left when the order is forgotten.** At rank `r` it has
one count for each of the `2^r` entries. So the rank says how many counts there
are, and the length is their total. The multiplicity is how many rows have that
Denum.

At rank 1 the length and the integer give the Denum back. From rank 2 up they
do not. `0c02` is an entry and its opposite on one axis, and `0c13` is the same
on the other. Both have the length 2, and both cancel to nothing. Their Denums
differ.
```

; [turned 0c0, turned 0c1]
# [0c2, 0c3]
; [0c02, 0c13] & {.xs _; 0c0123 & {tally [xs, _]}}
# [[1, 0, 1, 0], [0, 1, 0, 1]]

```
So the Denum holds more than its two readings do.

### 7.4 One sign rule

To multiply two numbers, pair every entry of one with every entry of the other,
as before. The two entries that meet are composed, as in step 4. The meeting
may also turn, which turns the answer about. Whether it does depends on their
two axes. A law is given the two labels, and answers with one bit. `still`
never turns, and `turning` always does.

![Compose two entries, and the law decides the turn.](hotel/meet.svg)
```

.meet (.law, .p, .q)^{((law [axis p, axis q]) = 0b1) ? {turned (p +^ q)} : {p +^ q}};
.times (.law, .xs, .ys)^{(xs &|& ys) & {meet [law, _ .0, _ .1]} | (0 xs)};
.still (.p, .q)^{0b0};
.turning (.p, .q)^{0b1};
; [meet [still, 0o1, 0o7], times [still, 0o12, 0o3], times [still, 0v85, 0va]]
# [0o6, 0o21, 0v2f]

```
So the orientation of the answer is the composition of three bits: the two
orientations, and the turn. **That is the sign rule, at every rank.**
```

; [still, turning] & {.law _; [floor1, floor2, floor3, floor4] & {(_ &|& _) |& failing((.p, .q)^{
  ((meet [law, p, q]) .0) = (((p .0) +^ (q .0)) +^ (law [axis p, axis q]))
}) .#}}
# [[0, 0, 0, 0], [0, 0, 0, 0]]

```
`level` reads two numbers as the same when, on every axis, the entries of one
orientation cancel those of the other. Nothing is deleted.
```

.level (.xs, .ys)^{
  .all (xs + (about ys));
  (all |& failing{(tally [all, _]) = (tally [all, turned _])} .#) = 0
};
; [level [0b01, 0b], level [0b0, 0b], level [0b001, 0b0], level [0c13, 0c], level [0c12, 0c]]
# [<>, (), <>, <>, ()]
; [times [still, 0b00, 0b111], level [(times [still, 0b00, 0b111]), 0b111111]]
# [0b111111, <>]

```
### 7.5 Rank 1 has one axis

At rank 1 the two entries are one axis, so a law has nothing to tell apart. Two
bits are four pairs, and `still` meets each of them in its composition. So the
sign rule is the one of step 6, and so is the product. That is counted on every
case too. `turning` does not agree, unless one row is empty.
```

; (0b01 &|& 0b01) & {[meet [still, _ .0, _ .1], (_ .0) +^ (_ .1)]}
# [[0b0, 0b0], [0b1, 0b1], [0b1, 0b1], [0b0, 0b0]]
; [still, turning] & {.law _; cases |& failing((.xs, .ys)^{(times [law, xs, ys]) = (cartesian [xs, ys])}) .#}
# [0, 196]

```
`level` is then the diaphoric reading.
```

; cases |& failing((.xs, .ys)^{(level [xs, ys]) = ((settle xs) = (settle ys))}) .#
# 0

```
### 7.6 Without a turn, more axes add nothing new

An entry composed with itself is the Identity, which is 1. So without a turn
the square of every entry is 1, and none is -1.
```

; [floor1, floor2, floor3, floor4] & {_ |& failing{(meet [still, _, _]) = (identity _)} .#}
# [0, 0, 0, 0]

```
Two entries can meet in either order, and three in either grouping. `orders`
and `groups` count the times that makes a difference. With `still` it never
does. They are given the Xorridors of one Floor, as the labels of axes, and
`0b0 + x` is an entry on the axis `x`.
```

.regroup (.law, .x, .y, .z)^{.p (0b0 + x); .q (0b0 + y); .r (0b0 + z);
  (meet [law, (meet [law, p, q]), r]) = (meet [law, p, (meet [law, q, r])])
};
.orders (.law, .fl)^{(fl &|& fl) |& failing((.p, .q)^{(law [p, q]) = (law [q, p])}) .#};
.groups (.law, .fl)^{((fl &|& fl) &|& fl) |& failing{regroup [law, _ .0 .0, _ .0 .1, _ .1]} .#};
; floors & {[orders [still, _], groups [still, _]]}
# [[0, 0], [0, 0], [0, 0]]

```
### 7.7 Without a turn, a product can be zero when neither factor is

Take any entry `x` that is not on the Identity's axis. Its square is 1.
Multiply out `(1 + x)(1 - x)`, and the four terms are 1, `x`, `-x` and -1. They
cancel, so the product is zero, and neither factor is. `one-and` lists every
such entry of a Floor. It is so of all of them, as soon as there is a second
axis.
```

.one-and (.fl)^{fl |& {0b1 ~ (axis _)}};
.vanishing (.law, .fl)^{(one-and fl) |& {.x _; level [(times [law, [identity x, x], [identity x, turned x]]), []]} .#};
; [floor2, floor3, floor4] & {[(one-and _).#, vanishing [still, _]]}
# [[2, 2], [6, 6], [14, 14]]
; [level [0c01, 0c], level [0c03, 0c], level [(times [still, 0c01, 0c03]), 0c]]
# [(), (), <>]

```
So a turn is needed.

## 8. Let the turn notice when Xorridors differ

Step 7 ended with a need: products that are zero when neither factor is. A turn
can prevent that, if it notices when Xorridors differ. The Xorridors of this
step are the labels of axes, and a law is given two of them.

Meeting the Identity changes nothing, so a turn never turns there. Other
Xorridors diverge when none of them is the Identity, and no comparison among
them is. Ask it of the newest step `e`, which differs in the newest Contrast
alone:

- **By itself:** a turn notices `e` when meeting it twice comes back turned.
- **With one Xorridor:** it notices when exchanging the two makes a
  difference.
- **With two Xorridors:** it notices when regrouping the three does, wherever
  `e` stands among them.

![Three ways to notice the newest step.](hotel/noticing.svg)

### 8.1 A turn that follows the Xorridors

Let the turn be a fold over the two Xorridors, oldest Contrasts first. It
carries:

- the answer so far
- the answer with the two exchanged
- one remembered bit for each Xorridor

A new pair of bits, `i` on the left and `j` on the right, continues the older
answer in one step:

    older +^ (i +& (right +^ (j +& mark)))

Here `right` is what is remembered of the right Xorridor. Three settings make a
law:

- `swap` says when the older answer is the one with the two exchanged.
- `gather` says what is remembered.
- `mark` says whether two new bits that are both `0b1` turn once more.

The two Xorridors are on one Floor: the fold reads them zipped, and so only as
far as the shorter.

![Two Xorridors go in, and one turn comes out.](hotel/turn-fold.svg)
```

.step (.swapped, .here, .there, .right, .i, .j, .mark)^{
  ((swapped = 0b1) ? {there} : {here}) +^ (i +& (right +^ (j +& mark)))
};
.Stepper {[.swap (_ .0); .gather (_ .1); .mark (_ .2); .state [0b0, 0b0, 0b0, 0b0]; .apply_ (.i, .j)^{
  .h (state .0); .t (state .1); .l (state .2); .r (state .3);
  @state [
    (step [swap [i, j], h, t, r, i, j, mark]), (step [swap [j, i], t, h, l, j, i, mark]),
    (gather [l, i]), (gather [r, j])
  ];
}]};
.turn (.swap, .gather, .mark, .x, .y)^{((x |&| y) | (Stepper [swap, gather, mark])).state .0};

```
> Note: Three signs used here:
>
> - `x +& y` is `0b1` where both bits are
> - `xs | (F ())` is the fold: it hands the members one at a time to `.apply_`
> - `@` changes what is kept

`cayley` swaps when the right bit is `0b1`, and remembers whether a Xorridor
has left the Identity: whether any of its bits was `0b1`.

As a control, `marked` never swaps, and remembers whether an odd number of
bits were `0b1`. It is Clifford's law.
```

.at-right (.i, .j)^{j};
.any (.x, .y)^{x +| y};
.cayley (.x, .y)^{turn [at-right, any, 0b1, x, y]};
.never (.i, .j)^{0b0};
.odd (.x, .y)^{x +^ y};
.marked (.x, .y)^{turn [never, odd, 0b1, x, y]};
; floor2 & {.x _; floor2 & {cayley [x, _]} | 0b}
# [0b0000, 0b0110, 0b0011, 0b0101]

```
> Note: `x +| y` is `0b1` where either bit is.

`cayley` meets the need of step 7: none of those products is zero under it. No
product is, of factors that are not zero, until rank 5.
```

; [floor2, floor3, floor4] & {vanishing [cayley, _]}
# [0, 0, 0]

```
`cayley` is the sign rule of Cayley-Dickson, which doubles a number system by
taking pairs. Step 9 shows it.

With its settings written in, `cayley` is a shorter fold, `Walk`. The Hotel
tutorial uses that one, and the two agree however long the rows are.
```

.Walk {[
  .turns 0b0; .swapped 0b0; .left-away 0b0; .right-away 0b0;
  .apply_ (.i, .j)^{
    .t turns; .s swapped; .l left-away; .r right-away;
    @turns ((i +& (j +^ r)) +^ ((j = 0b1) ? s : t));
    @swapped ((j +& (i +^ l)) +^ ((i = 0b1) ? t : s));
    @left-away (l +| i);
    @right-away (r +| j)
  }
]};
; {(cayley [xs, ys]) = ((xs |&| ys) | (Walk ())).turns} ?~ (.xs Bits, .ys Bits)
# <>

```
So is `marked`, with its own settings written in.
```

.Clifford {[
  .turns 0b0; .right-odd 0b0;
  .apply_ (.i, .j)^{
    .t turns; .r right-odd;
    @turns ((i +& (j +^ r)) +^ t);
    @right-odd (r +^ j)
  }
]};
; {(marked [xs, ys]) = ((xs |&| ys) | (Clifford ())).turns} ?~ (.xs Bits, .ys Bits)
# <>

```
### 8.2 No state is named

A turn takes two Xorridors. Take both from one Room, `start`, to two others, so
that three Rooms are in it. Exchange the two states in all three, and the turn
is unchanged, however long they are.
```

.turn-from (.law, .start, .p, .q)^{law [xorridor [start, p], xorridor [start, q]]};
; {(turn-from [cayley, opposite r, opposite p, opposite q]) = (turn-from [cayley, r, p, q])} ?~ (.r Room, .p Room, .q Room)
# <>

```
So a turn never needs to know which state is which. It is a law about two
Xorridors, and not about the Rooms they lead to. Here the same two Rooms are
reached from two different ones, for each of the two states.
```

; [<>, []] & {.s _; [turn-from [cayley, [s], [s.!], [s.!]], turn-from [cayley, [s.!], [s.!], [s.!]]]}
# [[0b1, 0b0], [0b1, 0b0]]

```
### 8.3 On every Floor

A claim about a fold is settled by induction: it is always so when it holds of
the empty list, and passes to one more member, whatever that member is. HC runs
the turn once, on bits that stand for any.

A Xorridor of an older Floor is a row of any length. `older` takes it one
Floor up as the same in the new Contrast, and `newer` as different. So `e` is
`newer (identity r)`.
```

.older {(_ & {_}) + [0b0] | 0b};
.newer {(_ & {_}) + [0b1] | 0b};
.with-identity (.law, .r)^{[law [identity r, r], law [r, identity r]] = [0b0, 0b0]};
.alone (.law, .r)^{.e (newer (identity r)); (law [e, e]) = 0b1};
.with-one (.law, .r)^{.e (newer (identity r)); .x (older r);
  ((law [e, x]) = (law [x, e])) = (r = (identity r))
};
; {with-identity [cayley, r]} ?~ (.r Bits)
# <>
; {alone [cayley, r]} ?~ (.r Bits)
# <>
; {with-one [cayley, r]} ?~ (.r Bits)
# <>

```
So `cayley` never turns at the Identity. It notices `e` by itself, and with
one older Xorridor exactly when that one is not the Identity. Two older
Xorridors on one Floor are one list of pairs. With `e`, they do not diverge
when either is the Identity, or when they are the same. Taking the new step
in one of them, or in both, does not change that. So each regrouping is asked
in four `ways`. `apart` compares two rows bit by bit, and leaves the answers
as a list. A law reads what it is given bit by bit, so a list serves it as well
as a row, and HC can settle more about one.
```

.lefts {_ & {_ .0} | 0b};
.rights {_ & {_ .1} | 0b};
.apart (.x, .y)^{(x |&| y) & (.a, .b)^{a +^ b}};
.alike (.law, .x, .y, .z)^{
  ((law [x, y]) +^ (law [apart [x, y], z])) = ((law [y, z]) +^ (law [x, apart [y, z]]))
};
.close {.ps _; .h (identity ps); (((lefts ps) = h) : ((rights ps) = h)) : ((lefts ps) = (rights ps))};
.ways ([older, newer] &|& [older, newer]);
.with-first (.law, .ps)^{(ways & (.f, .g)^{alike [law, newer (identity ps), f (lefts ps), g (rights ps)]}) = (ways & {close ps})};
.with-second (.law, .ps)^{(ways & (.f, .g)^{alike [law, f (lefts ps), newer (identity ps), g (rights ps)]}) = (ways & {close ps})};
.with-third (.law, .ps)^{(ways & (.f, .g)^{alike [law, f (lefts ps), g (rights ps), newer (identity ps)]}) = (ways & {close ps})};
; {with-third [cayley, xs |&| ys]} ?~ (.xs Bits, .ys Bits)
# <>

```
The type below asks the other two.

**So Cayley-Dickson notices exactly when Xorridors diverge, on every Floor.**
No Floor was tried.

And a new Floor leaves the older ones alone. When neither Xorridor differs in
the newest Contrast, the turn is the one they had before it. This is
Heredity. What was noticed stays noticed.
```

.heredity (.law, .ps)^{.p (lefts ps); .q (rights ps);
  (law [older p, older q]) = (law [p, q])
};
; {heredity [cayley, xs |&| ys]} ?~ (.xs Bits, .ys Bits)
# <>

```

By itself, Clifford's turn always notices and `still` never does. Neither
passes the rest. It is so of some Xorridors and not of others, and the answer
shows one of each kind.
```

; [{alone [marked, r]} ?~ (.r Bits), {alone [still, r]} ?~ (.r Bits)]
# [<>, ()]
; {with-one [marked, r]} ?~ (.r Bits)
# $!.sometimes { with-one [marked, r] } <> (.r 0b) () (.r 0b11)
; [0b0, 0b1, 0b01, 0b11] & {with-one [marked, _]}
# [<>, <>, <>, ()]

```
### 8.4 Noticing, as a type

The laws of a type can be the claims themselves. Here are the six, and `asked`
asks one of them on every Floor. It is enough to ask of `e` first and second,
since the third then follows, as shown below.
```

.laws [
  (.law, .ps)^{with-identity [law, lefts ps]},
  (.law, .ps)^{alone [law, lefts ps]},
  (.law, .ps)^{with-one [law, lefts ps]},
  heredity, with-first, with-second
];
.asked (.law, .says)^{{says [law, xs |&| ys]} ?~ (.xs Bits, .ys Bits)};
.Notices <.?+ (laws & {.says _; {.law _; asked [law, says]}});>;
; [still, cayley, marked] & {_ ~ Notices}
# [(), <>, ()]

```
> Note: `<.?+ laws;>` is the type of whatever every one of its laws holds of.


Is `cayley` the only one? Up to a choice of orientation, that is a conjecture,
and it is counted on Floor 2. Appendix A is about it.

## 9. Climb the ladder

With the turn chosen, each rank from 1 up is a rung: its numbers are written
by rows whose entries are the Xorridors of its Floor. Each rung
shows one new thing, and rank 5 takes one away. Below them, rank 0 can only
count. At every rank the shortest row for zero is the empty one.

Whatever the rank, two entries meet on one axis, and its label is the
composition of their two labels. A turn changes the orientation of the entry
they meet in, and never its axis. So the sign rule of step 7 now has a turn in
it.

![Five rungs above counting.](hotel/ladder.svg)
```

; [floor1, floor2, floor3, floor4] & {(_ &|& _) |& failing((.p, .q)^{
  (axis (meet [cayley, p, q])) = ((axis p) +^ (axis q))
}) .#}
# [0, 0, 0, 0]
; [floor1, floor2, floor3, floor4] & {(_ &|& _) |& failing((.p, .q)^{
  ((meet [cayley, p, q]) .0) = (((p .0) +^ (q .0)) +^ (cayley [axis p, axis q]))
}) .#}
# [0, 0, 0, 0]

```
### 9.1 Rank 1: the integers

Rank 1 has one axis, the Identity's. There is nothing to turn on, so the
product is the one of step 6, and two bits meet in their composition. Those are
the four pairs of bits. Which orientation is negative was fixed in step 6, by
the whole numbers.

There are four multiplications. Times 1, an entry stays as it is. Times -1, it
turns about, and doing that twice brings it back. So both entries have the
square 1, and neither has the square -1. That is what rank 2 adds.

![All four multiplications of 1 and -1.](hotel/two-steps.svg)
```

; (0b01 &|& 0b01) & {times [cayley, _ .0, _ .1]}
# [0b0, 0b1, 0b1, 0b0]
; (0b01 &|& 0b01) & {[meet [cayley, _ .0, _ .1], (_ .0) +^ (_ .1)]}
# [[0b0, 0b0], [0b1, 0b1], [0b1, 0b1], [0b0, 0b0]]
; cases |& failing((.xs, .ys)^{(times [cayley, xs, ys]) = (cartesian [xs, ys])}) .#
# 0

```
### 9.2 Rank 2: can a square be negative?

The entries of rank 2 are on two axes, and the step away is on the one that is
not the Identity's. Taken twice, it comes back turned around, because the turn
notices it. The step away is `0c1`, which is `0b01`. Twice, it is `0c2`, which
is `0b10`, and that is -1.

![All sixteen multiplications of 1, -1, i and -i.](hotel/four-steps.svg)
```

; times [cayley, 0c1, 0c1]
# 0c2
; 0c0213 & {.x _; 0c0213 & {times [cayley, x, _]} | 0c}
# [0c0213, 0c2031, 0c1320, 0c3102]

```
So `0c1` is `i`, and these are the complex numbers with integer parts. The last
answer is all sixteen multiplications, with 1, -1, `i` and `-i` in that order
both down and across. The first two rows, as far as their second place, are the
four of rank 1. Times `i` takes 1 to `i`, then to -1, then to `-i`, and the
fourth comes back to 1. That is Re-Entry.

Which way round that goes is our choice. Exchange `i` and `-i`, and it goes the
other way. In both, `i * i` is -1.

#### 9.2.1 The conjugate swaps the names `i` and `-i`

Nothing tells `i` from `-i`. They are the two ends of one axis, and the square
of each is -1. Only the names differ, and we gave them. So swap the two names,
and leave 1 and -1 alone. That is the **conjugate**. What was `a + bi` is now
`a - bi`, and twice is as it was.

It changes no multiplication: the conjugate of a product is the product of the
conjugates. `breaks` counts the times that fails, over the sixteen.

![Swap the names i and -i, and that is the conjugate.](hotel/conjugate.svg)
```

.moves 0c0123;
.conjugate {_ & {.p _; (0b1 ~ (axis p)) ? {turned p} : {p}} | (0 _)};
.breaks (.f, .es)^{(es &|& es) |& failing((.p, .q)^{(f (times [cayley, p, q])) = (times [cayley, f p, f q])}) .#};
; [times [cayley, 0c1, 0c1], times [cayley, 0c3, 0c3]]
# [0c2, 0c2]
; [conjugate moves, (conjugate (conjugate moves)) = moves]
# [0c0321, <>]
; breaks [conjugate, moves]
# 0

```
Swap the names 1 and -1 instead, and all sixteen break. Those two can be told
apart, since times 1 changes nothing.
```

.flip-identity {_ & {.p _; (0b1 ~ (axis p)) ? {p} : {turned p}} | (0 _)};
; breaks [flip-identity, moves]
# 16

```
So which end of the axis is called `i` is an **orientation**. We chose it, and
the **opposite choice** is as good. Both functions ask only whether the label
of an axis has a `0b1`, so they work at every rank. There `conjugate` makes the
opposite choice on every axis but the Identity's.

#### 9.2.2 Two ways to multiply

Now there are two ways to multiply a number by another:

- **Ordinary multiplication** takes them both as they are.
- **Conjugate multiplication** takes the conjugate of the second one first.

![Every entry times itself is 1, once the second is conjugated.](hotel/two-ways.svg)
```

.ordinary (.xs, .ys)^{times [cayley, xs, ys]};
.conjugated (.xs, .ys)^{times [cayley, xs, conjugate ys]};
; 0c0213 & {.x _; 0c0213 & {ordinary [x, _]} | 0c}
# [0c0213, 0c2031, 0c1320, 0c3102]
; 0c0213 & {.x _; 0c0213 & {conjugated [x, _]} | 0c}
# [0c0231, 0c2013, 0c1302, 0c3120]

```
Multiply each entry by itself. The ordinary squares are 1, 1, -1 and -1. The
conjugate ones are all 1.
```

; 0c0213 & {ordinary [_, _]}
# [0c0, 0c0, 0c2, 0c2]
; 0c0213 & {conjugated [_, _]}
# [0c0, 0c0, 0c0, 0c0]

```
So the ordinary square says which axis an entry is on. The conjugate one says
only that there is one entry. That is what a size should say.

#### 9.2.3 The Denum of rank 2

A row of rank 2 is a **walk**, and each entry is one step. It has a count at
each of the four Xorridors of Floor 2, which are the four digits `0c0123`:

- `A` at 1
- `B` at `i`
- `C` at -1
- `D` at `-i`

That is `A + Bi - C - Di` with nothing subtracted, as `p - m` was at rank 1.
`part` reads one of the two integers: the entries of one orientation on the
axis `r`, less those of the other. `point` resolves the Denum to both, `A - C`
and `B - D`. They are `(a, b)`, for `a + bi`. Adding `i` and then `-i` changes
the Denum, and not the point.

![The Denum changes, and the point does not.](hotel/detour.svg)
```

.denum {.xs _; moves & {tally [xs, _]}};
.part (.xs, .r)^{(tally [xs, 0b0 + r]) - (tally [xs, 0b1 + r])};
.point {[part [_, 0b0], part [_, 0b1]]};
.walk 0c0001111;
; [denum walk, denum (walk + 0c13), point (walk + 0c13)]
# [[3, 4, 0, 0], [3, 5, 0, 1], [3, 4]]
; [turned 0c0, turned 0c1, 0c13 = (0c1 + (turned 0c1))]
# [0c2, 0c3, <>]

```
#### 9.2.4 Conjugate multiplication gives the magnitude

Multiply `3 + 4i` by itself in both ways. Then swap the names `i` and `-i`, and
do it again.
```

; [walk, conjugate walk] & {point (ordinary [_, _])}
# [[-7, 24], [-7, -24]]
; [walk, conjugate walk] & {point (conjugated [_, _])}
# [[25, 0], [25, 0]]

```
The ordinary square depends on the names. The conjugate one does not, and it
has no part at `i`. That is so for every number. The swap turns `n` times its
conjugate into the conjugate times `n`, which is the same product, since order
does not matter at rank 2. So its part at `i` is its own opposite, and that is
0. An integer is left, which is the **squared magnitude**. The **magnitude** is
its square root, so that of `3 + 4i` is 5.

The walk has 7 steps: 3 of them are 1, and 4 are `i`. So either product is a
square of 7 by 7 encounters. With the conjugate they fall into four blocks:

- 1 with 1 is 9, and lands at 1.
- `i` with `-i` is 16, and lands at 1.
- The other two are 12 each, and land at `i` and at `-i`. Those cancel.

What is left is 25, which is 9 + 16: **the sum of two squares.**

![The two blocks of 12 cancel, and 9 + 16 is left.](hotel/forty-nine.svg)
```

; [denum (conjugated [walk, walk]), denum (ordinary [walk, walk])]
# [[25, 12, 0, 12], [9, 24, 16, 0]]

```
Without the conjugate the two blocks of 12 both land at `i` and do not cancel,
and the 16 land at -1.

The Denum with the conjugate has two readings:

- The natural reading is 49. It is the square of the number of steps, and
  belongs to the row.
- The diaphoric reading is 25. It is the squared magnitude, and belongs to the
  number.

A longer walk to the same point has another total, and the same 25.
```

.squared {part [conjugated [_, _], 0b0]};
.longer (walk + 0c13);
; [walk, longer] & {[point _, (conjugated [_, _]).#, squared _]}
# [[[3, 4], 49, 25], [[3, 4], 81, 25]]

```
Four things are counted, on every walk of up to two steps, or every two of
them:

- The natural reading is the square of the number of steps.
- The squared magnitude of `a + bi` is `a * a + b * b`, and there is no part at
  `i`.
- It is 0 only for the number 0.
- **Magnitudes multiply:** the squared magnitude of an ordinary product is the
  product of the squared magnitudes. That is because the conjugate of a product
  is the product of the conjugates.
```

.walks ([0c] + (moves & {_}) + ((moves &|& moves) & {(_ .0) + (_ .1)}));
; walks |& failing{(conjugated [_, _]).# = (_.# * (_.#))} .#
# 0
; walks |& failing{.at (point _); (point (conjugated [_, _])) = [(at .0 * (at .0)) + (at .1 * (at .1)), 0]} .#
# 0
; walks |& failing{((squared _) = 0) = ((point _) = [0, 0])} .#
# 0
; [(walks &|& walks).#, (walks &|& walks) |& failing((.xs, .ys)^{(squared (ordinary [xs, ys])) = ((squared xs) * (squared ys))}) .#]
# [441, 0]

```
#### 9.2.5 Conjugate multiplication gives the angle

Now take the conjugate product of two different numbers, `u` with `v`. It can
have a part at `i`. Take `steep`, which is `1 + 3i`, with `shallow`, which is
`2 + i`. The product is `5 + 5i`.

![The angle from 2 + i to 1 + 3i is the angle from 1 to 5 + 5i.](hotel/angle.svg)
```

.steep 0c0111;
.shallow 0c001;
; [point steep, point shallow, point (conjugated [steep, shallow])]
# [[1, 3], [2, 1], [5, 5]]
; [squared steep, squared shallow, squared (conjugated [steep, shallow])]
# [10, 5, 50]

```
Magnitudes multiply, so the magnitude of the product is already known: it is
that of `u` times that of `v`. Divide by it, and what is left is the **angle**
from `v` to `u`. It is two numbers whose squares add to 1:

- The part at 1, divided, is the **cosine**.
- The part at `i`, divided, is the **sine**.

Here both are 5 divided by the square root of 50. They are equal, so the angle
is 45 degrees. This is why the magnitude comes first: without it there is
nothing to divide by. The number 0 has the magnitude 0, and so it has no angle.

Swap the names `i` and `-i`, or take the angle from `u` to `v`. Either keeps
the cosine, and gives the sine the opposite sign. So the size of an angle does
not depend on our choice, and its direction does.
```

; [conjugated [conjugate steep, conjugate shallow], conjugated [shallow, steep]] & {point _}
# [[5, -5], [5, -5]]
; (walks &|& walks) |& failing((.xs, .ys)^{.at (point (conjugated [xs, ys])); ((at .0 * (at .0)) + (at .1 * (at .1))) = ((squared xs) * (squared ys))}) .#
# 0
; (walks &|& walks) |& failing((.xs, .ys)^{(point (conjugated [conjugate xs, conjugate ys])) = (point (conjugated [ys, xs]))}) .#
# 0

```
#### 9.2.6 Times `i` is a quarter turn

Multiply any number `w` by `z`, in the ordinary way. How far has it turned? The
conjugate product of `z * w` with `w` is `z` times the squared magnitude of
`w`. So the angle from `w` to `z * w` is the angle from 1 to `z`, whatever `w`
is.
```

; (walks &|& walks) |& failing((.z, .w)^{.at (point z); .n (squared w); (point (conjugated [ordinary [z, w], w])) = [at .0 * n, at .1 * n]}) .#
# 0
; 0c0213 & {point (conjugated [ordinary [_, walk], walk])}
# [[25, 0], [-25, 0], [0, 25], [0, -25]]

```
**So multiplying by a number turns by its angle, and scales by its magnitude.**
The four entries have the magnitude 1, so they only turn. Times 1 is no turn,
and times -1 is a half turn. Times `i` is a quarter turn, and times `-i` is a
quarter turn back.

Plot a walk step by step, with `point` as where it ends. Nothing was chosen for
the centre, which is the number 0.

![Times i, the walk makes a quarter turn.](hotel/plane.svg)
```

; [point walk, ordinary [0c1, walk], point (ordinary [0c1, walk])]
# [[3, 4], 0c1112222, [-4, 3]]

```
#### 9.2.7 The sign rule at rank 2

To multiply two entries takes two answers:

- The composition of their labels says on which axis the product is.
- A sign rule says at which end, and that is the orientation.

At rank 1 there is one axis and no turn. At rank 2 the composition puts `i * i`
on the axis of 1 and -1, and does not say at which end. Times 1 changes
nothing, so that is the one thing left open:

- `still` says 1. Then `1 + i` times `1 - i` is zero, as in 7.7, and a number
  other than 0 has the magnitude 0.
- `cayley` says -1. That is what step 8 asked: a turn must notice the newest
  step by itself.

So the rule at rank 1 is forced by counting, and this one by noticing.

![The label gives the axis, and the law gives the end.](hotel/sign-rule.svg)
```

; [still, cayley] & {denum (times [_, 0c01, 0c03])}
# [[1, 1, 1, 1], [2, 1, 0, 1]]
; [level [0c01, 0c], level [0c03, 0c]]
# [(), ()]
; [still, cayley] & {level [(times [_, 0c01, 0c03]), 0c]}
# [<>, ()]

```
Given the rule, the Denum of two walks met needs only their two Denums. Nothing
is subtracted, and the order of the steps is not used. `counted` did this at
rank 1, and `around` does it at rank 2. Its first line is where the rule shows:
`i` with `-i` lands at 1. Its third is the other half: `i` with `i` lands at
-1. That is counted, on every two walks of up to two steps.
```

.around (.a, .b)^{[
  (((a .0) * (b .0)) + ((a .2) * (b .2))) + (((a .1) * (b .3)) + ((a .3) * (b .1))),
  (((a .0) * (b .1)) + ((a .1) * (b .0))) + (((a .2) * (b .3)) + ((a .3) * (b .2))),
  (((a .0) * (b .2)) + ((a .2) * (b .0))) + (((a .1) * (b .1)) + ((a .3) * (b .3))),
  (((a .0) * (b .3)) + ((a .3) * (b .0))) + (((a .1) * (b .2)) + ((a .2) * (b .1)))
]};
; [(walks &|& walks).#, (walks &|& walks) |& failing((.xs, .ys)^{(denum (times [cayley, xs, ys])) = (around [denum xs, denum ys])}) .#]
# [441, 0]
; walks |& failing{.n (denum _); (point _) = [(n .0) - (n .2), (n .1) - (n .3)]} .#
# 0

```
### 9A. Interlude: Pythagoras' theorem

`across` is the part at 1 of the conjugate product of two walks. Two walks,
neither level with nothing, are at right angles when it is 0, since then the
cosine is 0. A walk and its quarter turn are. Two things hold:

- A quarter turn of both walks changes nothing.

- The squared magnitude of two walks joined is their two squared magnitudes,
  and twice `across` of them.

So for two walks at right angles, the squared magnitude of the two joined is
the two squared magnitudes, added. **That is Pythagoras' theorem.** Both are
counted, on every two walks of up to two steps.

![A walk, its quarter turn, and the two joined.](hotel/pythagoras.svg)
```

.across (.xs, .ys)^{part [conjugated [xs, ys], 0b0]};
; [across [walk, walk], across [walk, times [cayley, 0c1, walk]]]
# [25, 0]
; (walks &|& walks) |& failing((.xs, .ys)^{(across [times [cayley, 0c1, xs], times [cayley, 0c1, ys]]) = (across [xs, ys])}) .#
# 0
; (walks &|& walks) |& failing((.xs, .ys)^{(squared (xs + ys)) = (((squared xs) + (squared ys)) + (2 * (across [xs, ys])))}) .#
# 0
.quarter (times [cayley, 0c1, walk]);
; [squared walk, squared quarter, squared (walk + quarter), point (walk + quarter)]
# [25, 25, 50, [-1, 7]]

```
This is the plane of whole-number points. The points between them, and turns
other than quarter turns, are not here. The Fixed Theorem says that what is
observed must not depend on what was chosen, and that it filters readings
and does not choose among them. Shtuka 15 has the algebra for every number
of rank 2.
https://app.quilt.bio/b/protology/packages/occurrence/fixed/tree/latest/01-the-fixed-theorem.md
https://app.quilt.bio/b/protology/packages/math/shtuka/tree/41ddecb49869f13562328c9db4b3a6b0b4ed0df58dbb28a4e0a8fd7e7454af9e/15-conjugation-and-objective-magnitude.md

### 9.3 Rank 3: does the order matter?

Two Xorridors on one Floor meet alike in either order exactly when one of them
is the Identity, or they are the same. That is so on every Floor, and Floor 2
is the first with two others. So order first shows among the numbers of rank 3.
The count is of the ordered pairs of Xorridors that show it, on Floors 1, 2 and
3.

![Round the triangle one way, and the other way.](hotel/order.svg)
```

.order (.law, .ps)^{.p (lefts ps); .q (rights ps);
  ((law [p, q]) = (law [q, p])) = (close ps)
};
; {order [cayley, xs |&| ys]} ?~ (.xs Bits, .ys Bits)
# <>
; floors & {orders [cayley, _]}
# [0, 6, 42]

```
These are the quaternions, and they are not commutative.

#### 9.3.1 An orientation on every axis but the Identity's

On the Identity's axis the orientation is fixed. On every other axis, which of
its two entries begins with `0b0` was chosen, as `i` was. Rank 2 has one such
axis, rank 3 has three, and rank 4 has seven.

`away` is the labels of the three at rank 3. `exchanged` takes a turn, and
exchanges the two orientations on one axis. Three more functions test the
choices:

- `opposite-at` makes the opposite choice on the axes it is given.
- `breaks-under` takes a turn, such a change, and a row of entries. It counts
  the pairs that do not meet under that turn, after the change, as they met
  under `cayley` before it.
- `reordered` is `cayley` with its two Xorridors exchanged.

Take the eight entries of rank 3, which make 64 pairs. The opposite choice on
one axis breaks:

- 24 of them under `cayley`
- none under `cayley` exchanged on that axis
- none under `reordered`

So one opposite choice writes another turn that notices, and that turn is
`cayley` in the other order.
```

.away (floor2 |& {0b1 ~ _});
.side (.r, .x)^{(x = r) ? {0b1} : {0b0}};
.exchanged (.law, .r)^{(.x, .y)^{
  (((law [x, y]) +^ (side [r, x])) +^ (side [r, y])) +^ (side [r, x +^ y])
}};
.opposite-at (.rs)^{{_ & {.p _; ((axis p) ~ rs) ? {turned p} : {p}} | (0 _)}};
.breaks-under (.law, .f, .es)^{(es &|& es) |& failing((.p, .q)^{(f (times [cayley, p, q])) = (times [law, f p, f q])}) .#};
.reordered (.x, .y)^{cayley [y, x]};
.es3 0o01234567;
; away & {.r _; [cayley, exchanged [cayley, r], reordered] & {breaks-under [_, opposite-at [r], es3]}}
# [[24, 0, 0], [24, 0, 0], [24, 0, 0]]

```
The conjugate is all the opposite choices at once: three of them here, and the
one of rank 2. It also gives `cayley` in the other order, so the conjugate of
two entries that meet is their conjugates meeting in the other order. At rank 2
the order did not matter, and nothing showed.
```

; [((opposite-at away) es3) = (conjugate es3), ((opposite-at [0b1]) moves) = (conjugate moves)]
# [<>, <>]
; [es3, moves] & {.es _; [cayley, reordered] & {breaks-under [_, conjugate, es]}}
# [[24, 0], [0, 0]]

```
#### 9.3.2 The conjugate reverses the order at every rank

That was counted at ranks 2 and 3, and it is so at every rank. Two entries meet
on one axis in either order, so only the orientation is in question.
`not-identity` is `0b1` for a Xorridor that is not the Identity, which is where
the conjugate turns an entry about. `reverses` compares the orientation of the
conjugate of two entries met with that of their conjugates met in the other
order. `still` does not pass.
```

.Leave {[.left 0b0; .apply_ {@left (left +| _);}]};
.not-identity {((_ & {_}) | (Leave ())).left};
; [not-identity 0b010, not-identity 0b00, not-identity 0b]
# [0b1, 0b0, 0b0]
.reverses (.law, .ps)^{.p (lefts ps); .q (rights ps);
  ((law [p, q]) +^ (not-identity (apart [p, q]))) = (((law [q, p]) +^ (not-identity p)) +^ (not-identity q))
};
; {reverses [cayley, xs |&| ys]} ?~ (.xs Bits, .ys Bits)
# <>
; {reverses [still, xs |&| ys]} ?~ (.xs Bits, .ys Bits)
# $!.sometimes...

```
#### 9.3.3 Which opposite choices leave the turn as written

There are 8 ways to make opposite choices on three axes:

- An even number of them leaves the turn as it is written.
- An odd number writes it in the other order.

On those axes that is all that can happen. `flip-identity` changes the
orientation on the Identity's axis. That is no opposite choice, and it breaks
40 pairs.

![Eight ways to choose are the corners of a cube.](hotel/eight-ways.svg)
```

.Choose {[.made [[]]; .apply_ {.pair _; .old made; @made (old + (old & {_ + [pair]}));}]};
.changes ((away | (Choose ())).made);
.keeping (changes |& {(breaks [opposite-at _, es3]) = 0});
; [changes.#, keeping, changes |& {(breaks-under [reordered, opposite-at _, es3]) = 0}]
# [8, [[], [0b01, 0b10], [0b01, 0b11], [0b10, 0b11]], [[0b01], [0b10], [0b11], [0b01, 0b10, 0b11]]]
; [(flip-identity es3) = ((opposite-at [0b00]) es3), breaks [flip-identity, es3]]
# [<>, 40]

```
Opposite choices leave the turn as written when the orientation they give to
the axis where two meet is the composition of those they give to the two. So
they are settled by the single steps, and rank `r` has `r - 1` of those. At
rank 4 that leaves 8 of the 128, and the seven that change something are the
lines of the Fano plane: make the opposite choice on the four axes whose labels
are the points that are not on the line.
```

; lines & {.l _; breaks [opposite-at (points |& {(_ ~ l).!}), 0x0123456789abcdef]}
# [0, 0, 0, 0, 0, 0, 0]

```
#### 9.3.4 What no choice changes

Let a walk of any rank meet its conjugate. Two facts say what comes out:

- An entry off the Identity's axis meets itself at -1, and so it meets its
  conjugate at 1. That is Presence, asked below of every Floor.
- Two entries on different axes, neither of them the Identity's, meet at one
  end in one order and at the other end in the other. That is the claim about
  order above, asked of every Floor.

So off the Identity's axis everything cancels. What is left is on it: the
squares of the parts, added. An opposite choice turns one part about and
changes no square. So this reading is the same under every choice, at every
rank. So is the part on the Identity's axis of a walk that meets itself. Both
are counted at rank 3, on the 73 walks of up to two steps and all 8 ways.
```

.ws3 ([0o] + (es3 & {_}) + ((es3 &|& es3) & {(_ .0) + (_ .1)}));
.parts {.xs _; floor2 & {part [xs, _]}};
.length2 (.xs, .h)^{part [times [cayley, xs, conjugate xs], h]};
; [ws3.#, ws3 |& failing{.ps (parts _); (parts (times [cayley, _, conjugate _])) = [((ps .0 * (ps .0)) + (ps .1 * (ps .1))) + ((ps .2 * (ps .2)) + (ps .3 * (ps .3))), 0, 0, 0]} .#]
# [73, 0]
; (ws3 &|& changes) |& failing((.xs, .rs)^{.v ((opposite-at rs) xs); (parts (times [cayley, v, conjugate v])) = (parts (times [cayley, xs, conjugate xs]))}) .#
# 0
; (ws3 &|& changes) |& failing((.xs, .rs)^{.v ((opposite-at rs) xs); (part [times [cayley, v, v], 0b00]) = (part [times [cayley, xs, xs], 0b00])}) .#
# 0

```
### 9.4 Rank 4: does the grouping matter?

These count the ordered triples of Xorridors for which grouping matters, on
Floors 1, 2 and 3. They are the 7 * 6 * 4 that diverge on Floor 3, and grouping
holds exactly for the others.

![Grouping matters for three points not on one line.](hotel/grouping.svg)
```

; floors & {groups [cayley, _]}
# [0, 0, 168]

```
These are the octonions, and they are not associative. `timely` asks whether
grouping shows exactly when three Xorridors diverge.
```

.diverge {(_ |& failing{0b1 ~ _} .#) = 0};
.quiet (.same, .xs)^{(same +^ (diverge xs)) = 0b1};
.three (.a, .b, .c)^{[a, b, c, a +^ b, a +^ c, b +^ c, (a +^ b) +^ c]};
.timely (.p, .q, .r)^{quiet [regroup [cayley, p, q, r], three [p, q, r]]};
; ((floor3 &|& floor3) &|& floor3) |& failing{timely [_ .0 .0, _ .0 .1, _ .1]} .#
# 0

```
The turn notices, and does not remember. Grouping shows when three Xorridors
first diverge, and a later Contrast can hide it again. All three triples here
diverge. The last one already did before the newest Contrast, where its
grouping showed.
```

; [regroup [cayley, 0b1000, 0b0100, 0b0010], regroup [cayley, 0b0001, 0b0100, 0b0010], regroup [cayley, 0b1001, 0b0100, 0b0010]]
# [(), (), <>]
; regroup [cayley, 0b100, 0b010, 0b001]
# ()

```
### 9.5 Rank 5: can a product be zero when neither factor is?

The return of an entry is whatever brings it to 1. Undo asks: meet an entry
with a number, then with the number's return. Is that one copy of the entry for
each entry of the number? It is asked from both sides, for numbers whose
entries are all on distinct axes. Through rank 4 the answer is always yes.

These counts go up the ranks, so they write every number as a list of its
entries. Two functions are given a Floor, and answer numbers on the axes it
labels:

- `steps` answers the numbers of one entry.
- `forks` answers the numbers of two.
```

.back (.law, .xs)^{xs & {.p _; .r (axis p); ((law [r, r]) = 0b1) ? {turned p} : {p}} | (0 xs)};
.undone (.law, .xs, .p)^{
  .one ([p] | (0 xs));
  .copies (xs & {p} | (0 xs));
  .bs (back [law, xs]);
  (level [(times [law, bs, (times [law, xs, one])]), copies]) ? {
    level [(times [law, (times [law, one, xs]), bs]), copies]
  }
};
.steps {_ & {[0b0 + _]}};
.at (.xs, .i)^{xs (.0 + i)};
.forks {.fl _; ((fl.# &|& (fl.#)) |& (.i, .j)^{i .< j}) & (.i, .j)^{
  [0b0 + (at [fl, i]), 0b0 + (at [fl, j])]
}};
.failures (.law, .numbers, .fl)^{((numbers fl) &|& fl) |& failing{undone [law, _ .0, 0b0 + (_ .1)]} .#};
; floors & {failures [cayley, forks, _]}
# [0, 0, 0]
; floors & {failures [cayley, steps, _]}
# [0, 0, 0]

```
At rank 5 a single entry can still be undone. But two numbers, neither
one empty, can meet and leave nothing.
```

.first 0v85;
.second 0va7;
; [times [cayley, first, second], level [(times [cayley, first, second]), 0v], undone [cayley, first, second .0]]
# [0vifv2, <>, ()]
; failures [cayley, steps, floor4]
# 0

```
These are the sedenions, and `first` and `second` are zero divisors. Without a
turn that happened at rank 2, in 7.7. The turn puts it off until rank 5.

![Four encounters cancel in pairs. Nothing is left.](hotel/zero-divisors.svg)

The squared magnitude says why this waits for rank 5. It is squares added, so
it is 0 only for a walk level with nothing. Through rank 4 the squared
magnitude of a product is the product of the squared magnitudes, so two walks
that are not level with nothing cannot meet and leave nothing.

At rank 3 that is the four-square identity of Euler, and at rank 4 it is the
eight-square identity of Degen. HC settles both, for every two numbers. Here a
number is its parts: one integer for each axis, and each integer is the `value`
of a row. `product` adds up, for each axis, every meeting that lands on it.
```

.Sum {[.total 0; .apply_ {@total (total + _);}]};
.sum {(_ | (Sum ())).total};
.product (.law, .fl, .us, .vs)^{
  .all ((fl |&| us) &|& (fl |&| vs));
  fl & {.d _; sum (all & (.p, .q)^{
    ((p .0 +^ (q .0)) = d) ? {(p .1 * (q .1)) * (((law [p .0, q .0]) = 0b1) ? {-1} : {1})} : {0}
  })}
};
.magnitude2 {sum (_ & {_ * _})};
.multiply (.law, .fl, .us, .vs)^{
  (magnitude2 (product [law, fl, us, vs])) = ((magnitude2 us) * (magnitude2 vs))
};
; {.us ([as, bs, cs, ds] & {value _}); .vs ([es, fs, gs, hs] & {value _});
  multiply [cayley, floor2, us, vs]
} ?~ (.as Bits, .bs Bits, .cs Bits, .ds Bits, .es Bits, .fs Bits, .gs Bits, .hs Bits)
# <>
; {.us ([as, bs, cs, ds, es, fs, gs, hs] & {value _}); .vs ([is, js, ks, ls, ms, ns, os, ps] & {value _});
  multiply [cayley, floor3, us, vs]
} ?~ (
  .as Bits, .bs Bits, .cs Bits, .ds Bits, .es Bits, .fs Bits, .gs Bits, .hs Bits,
  .is Bits, .js Bits, .ks Bits, .ls Bits, .ms Bits, .ns Bits, .os Bits, .ps Bits
)
# <>

```
Without a turn it is not so.
```

; {.us ([as, bs, cs, ds] & {value _}); .vs ([es, fs, gs, hs] & {value _});
  multiply [still, floor2, us, vs]
} ?~ (.as Bits, .bs Bits, .cs Bits, .ds Bits, .es Bits, .fs Bits, .gs Bits, .hs Bits)
# $!.sometimes...

```
The parts of a product of two rows are the `product` of their parts. That is
counted on a sample at each rank:

- `numbers3` has two entries in each number, the second turned about or not.
- `numbers4` has two, not turned about.
- `threes4` has three, on the axes labelled by the three points of a line.
```

.parts-on (.fl, .xs)^{fl & {part [xs, _]}};
.agree-on (.fl, .xs, .ys)^{
  (parts-on [fl, times [cayley, xs, ys]]) = (product [cayley, fl, parts-on [fl, xs], parts-on [fl, ys]])
};
.numbers3 ((0o0123 &|& 0o01234567) & {(_ .0) + (_ .1)});
.numbers4 ((0x01234567 &|& 0x01234567) & {(_ .0) + (_ .1)});
.threes4 (lines & {(_ & {0b0 + _} | 0b) (0x.<>)});
; [(numbers3 &|& numbers3).#, (numbers3 &|& numbers3) |& failing((.xs, .ys)^{agree-on [floor2, xs, ys]}) .#]
# [1024, 0]
; [(numbers4 &|& threes4).#, (numbers4 &|& threes4) |& failing((.xs, .ys)^{agree-on [floor3, xs, ys]}) .#]
# [448, 0]

```
Hurwitz's theorem, a known result used here and not derived, says that such a
rule exists only for sums of 1, 2, 4 or 8 squares. At rank 5 each of the two
numbers above reads 2, and their meeting reads 0 and not 4.
```

; [first, second, times [cayley, first, second]] & {length2 [_, 0b0000]}
# [2, 2, 0]

```
Undo was the earlier way to choose this law. Of the 4,096 rules that
treat every Floor alike, only this one and its mirror image keep undo
through rank 4. No sign law of any kind keeps it at rank 5. Both results
are in Shtuka 010.12, which names a rank by the Floor below it and so
calls these Floors 3 and 4. The first is a search in HC, and the second was
solved in Python, not HC.
https://app.quilt.bio/b/protology/packages/math/shtuka/tree/05487351d0ae8405801d1d95f2820413a09d1d256f6205f855cb0087979e93ec/issues/010-stress-testing-final-results/010.12-HCL-the-Hotel-in-native-HC.md

### 9.6 What every Floor keeps

Two things are so on every Floor:

- **Presence:** every step away leaves a mark. Only the Identity, met with
  itself, comes back not turned.
- **Heredity**, from step 8.
```

; {((cayley [r, r]) = 0b0) = (r = (identity r))} ?~ (.r Bits)
# <>

```
Figure 017.13a gives Presence, Heredity and the two facts about grouping
as reasons to choose this law. Noticing asks for Heredity, and gets the rest.
https://app.quilt.bio/b/protology/packages/occurrence/figure/tree/210b2794ff8eb49bec62d4e04712c9136e6e43e870ec48d0873f0b4eb4c4de4c/issues/017-symbolic-figure-observations/017.13a-Hilary-why-the-ordered-Twist-is-faithful.md

### 9.7 The ladder is the Cayley-Dickson doubling

Take any two Xorridors `p` and `q` on one Floor, and take each up a Floor, as
the same in the new Contrast or as different. There are four cases. Heredity is
the first. These are the other three, and together they say what the turn is on
the next Floor, whatever the Floor. `not-identity` is from rank 3 above.
```

.second-leaves (.law, .ps)^{.p (lefts ps); .q (rights ps);
  (law [older p, newer q]) = (law [q, p])
};
; {second-leaves [cayley, xs |&| ys]} ?~ (.xs Bits, .ys Bits)
# <>
.first-leaves (.law, .ps)^{.p (lefts ps); .q (rights ps);
  (law [newer p, older q]) = ((law [p, q]) +^ (not-identity q))
};
; {first-leaves [cayley, xs |&| ys]} ?~ (.xs Bits, .ys Bits)
# <>
.both-leave (.law, .ps)^{.p (lefts ps); .q (rights ps);
  (law [newer p, newer q]) = ((law [q, p]) +^ (not-identity q)).!
};
; {both-leave [cayley, xs |&| ys]} ?~ (.xs Bits, .ys Bits)
# <>

```
Clifford's turn never exchanges the two, so it does not have the second.
```

; {second-leaves [marked, xs |&| ys]} ?~ (.xs Bits, .ys Bits)
# $!.sometimes...

```
What is left is to read those cases as the doubling. This part is an argument
in four parts, and HC does not check it. Fix a Floor n, and let its Xorridors
label the axes. Read a row as one integer for each axis: how many of its
entries there have one orientation, less how many have the other.

#### 9.7.1 The two readings agree

`level` says two rows are the same when those integers are the same on every
axis. It adds one row to the other turned about, and asks whether the two sides
balance. Joining rows adds the integers, and every list of integers has a row.

#### 9.7.2 What meeting does

Write w(x, y) for the turn of two Xorridors, 0 or 1. Pairing sends each pair of
entries, on the axes x and y, to the axis x +^ y, with their orientations and
w(x, y) composed. So the integer on the axis d is the sum, over all x and y
with x +^ y = d, of (-1)^w(x, y) times the integer on x times the integer on y.
This depends only on the integers, so `level` survives meeting on either side.

#### 9.7.3 The four cases are the four terms

Split a row at Floor n + 1 into a, its Xorridors that are the same in the
newest Contrast, and b, those that differ in it. Split a second one into c and
d. Let * change the sign on every axis but the Identity's. Then the four cases,
in the order above, give:

1. ac, which is the same in the newest Contrast
2. da, which differs in it
3. bc*, which differs in it
4. -d*b, which is the same in it

So

    (a, b)(c, d) = (ac - d*b, da + bc*).

A Xorridor that differs in the newest Contrast is not the Identity, so
(a, b)* = (a*, -b). These are the Cayley-Dickson product and conjugation.

![The four blocks are the four terms.](hotel/doubling.svg)

#### 9.7.4 All ranks

Floor 0 has one Xorridor, no turn, and * changes nothing, so the rows at it are
the integers of step 6, the numbers of rank 1. Each rank doubles the one below.
Hence the numbers of rank r, read by `level`, are the integers after r - 1
Cayley-Dickson doublings, for every r from 1 up.

The argument uses finite counting and the distributive law. Figure 017.13
proved the same result for the earlier typed Hotel.

#### 9.7.5 An independent check

Here is the doubling again, written on nested pairs of ordinary integers. It
shares nothing with the fold. `n` is the Floor of a Xorridor, which is how many
bits it has, and 0 stands for any pair of zeros.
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
.exceptions (.law, .fl)^{(fl &|& fl) |& failing{agree [law, _ .0, _ .1]} .#};
; [floor1, floor2, floor3, floor4] & {exceptions [cayley, _]}
# [0, 0, 0, 0]

```
## 10. The numbers are a shadow of the Hotel

A Xorridor is itself a row of bits, so it writes an integer too. That is its
shadow: the Contrasts it is the same in, less those it differs in. So a Floor
is all the rows of one length, and the multiplicity of 7.3 is how many
Xorridors share a shadow.

![The Floors stack up as Pascal's triangle.](hotel/shadows.svg)
```

.shadow {value _};
; [floor0, floor1, floor2, floor3, floor4] & {census _}
# [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]]

```
### 10.1 Floor 3 is a cube

On Floor 3, Xorridors one bit apart are the edges of a cube, each counted from
both ends, and each edge changes the shadow by two.

![Each edge of the cube changes the shadow by two.](hotel/cube.svg)
```

.edges ((floor3 &|& floor3) |& (.x, .y)^{(tally [x +^ y, 0b1]) = 1});
.steps-by {.k _; (edges |& (.x, .y)^{((shadow x) - (shadow y)) ~ [k, -k]}).#};
; [edges.#, steps-by 2, steps-by 1]
# [24, 24, 0]

```
### 10.2 The reading respects construction

The number of a concatenation is the sum of the two numbers, and the number of
a cartesian product is their product. Step 6 asked both of every row.

### 10.3 The reading does not respect composition

The shadow forgets which Contrast is which, and on one Floor that is all it
forgets. Exchange two places, and four Xorridors of Floor 3 change, and no
shadow does. So two Xorridors can cast one shadow, and compose with the same
third to cast different ones.

![Two Xorridors with one shadow part when composed.](hotel/forgotten.svg)
```

.swap-places {(_ .1) + (_ .0) + (_ .2)};
; [floor3 |& failing{(swap-places _) = _} .#, floor3 |& failing{(shadow (swap-places _)) = (shadow _)} .#]
# [4, 0]
; [shadow 0b010, shadow 0b100, shadow (0b010 +^ 0b100), shadow (0b100 +^ 0b100)]
# [1, 1, -1, 3]

```
So arithmetic is what steps 5 and 6 keep of the Hotel, and the algebra of step
4 is what they lose. **That is the sense in which the numbers are its shadow.**

### 10.4 Is it a shtuka?

The start was "same or different?", which is not a number. Counting a list gave
the whole numbers, and letting opposites cancel gave the integers. Letting the
turn notice gave the rest of the ladder.

Every integer is the value of some row, and the value does not give the row
back. That is why the Hotel is a candidate for an absolute shtuka: it comes
before the whole numbers, and gives them. Whether it is one is open. A shtuka
comes with a map called Frobenius, and nobody has found one here.

## A. Is it the only turn?

`cayley` notices on every Floor. This appendix asks whether another turn does.

### A.1 What the type must ask

Three things are easy to leave out, and each time another turn gets in. Each of
these passes all the rest, and is not `cayley`, even after exchanges.

`split` turns at the Identity.
```

.Shared {[.turns 0b1; .apply_ (.i, .j)^{@turns (turns +^ (i +& j));}]};
.split (.x, .y)^{(cayley [x, y]) +^ ((x |&| y) | (Shared ())).turns};
; {(heredity [split, xs |&| ys]) ? {with-first [split, xs |&| ys]}} ?~ (.xs Bits, .ys Bits)
# <>
; [{alone [split, r]} ?~ (.r Bits), {with-one [split, r]} ?~ (.r Bits), {with-identity [split, r]} ?~ (.r Bits)]
# [<>, <>, ()]

```
`shifted` forgets what it noticed, so it lacks Heredity.
```

.Shifted {[.left 0b0; .right 0b0; .turns 0b0; .apply_ (.i, .j)^{.p left; .q right;
  @turns (p +& q); @left (p +| i); @right (q +| j);
}]};
.shifted (.x, .y)^{(cayley [x, y]) +^ ((x |&| y) | (Shifted ())).turns};
; [{with-identity [shifted, r]} ?~ (.r Bits), {alone [shifted, r]} ?~ (.r Bits), {with-one [shifted, r]} ?~ (.r Bits)]
# [<>, <>, <>]
; {with-first [shifted, xs |&| ys]} ?~ (.xs Bits, .ys Bits)
# <>
; {heredity [shifted, xs |&| ys]} ?~ (.xs Bits, .ys Bits)
# $!.sometimes { heredity [shifted, xs |&| ys] } <> (.xs 0b, .ys 0b) () (.xs 0b1, .ys 0b1)

```
`crossed` goes wrong only when both Xorridors take the new step at once. With
older Xorridors alone, nothing shows.
```

.Crossed {[.seen 0b0; .turns 0b0; .apply_ (.i, .j)^{.s seen; .t turns; .both (i +& j);
  @turns ((t +& both.!) +^ (both +& s)); @seen (s +| i);
}]};
.crossed (.x, .y)^{(cayley [x, y]) +^ ((x |&| y) | (Crossed ())).turns};
; {heredity [crossed, xs |&| ys]} ?~ (.xs Bits, .ys Bits)
# <>
.older-first (.law, .ps)^{(alike [law, newer (identity ps), older (lefts ps), older (rights ps)]) = (close ps)};
; {older-first [crossed, xs |&| ys]} ?~ (.xs Bits, .ys Bits)
# <>
; {with-first [crossed, xs |&| ys]} ?~ (.xs Bits, .ys Bits)
# $!.sometimes...
; [cayley, split, shifted, crossed] & {.law _; floor2 & {law [_, _]} | 0b}
# [0b0111, 0b1110, 0b0100, 0b0110]
; [split, shifted, crossed] & {_ ~ Notices}
# [(), (), ()]
; [level [(times [split, 0o41, 0o45]), 0o], level [(times [shifted, 0o03, 0o07]), 0o], level [(times [crossed, 0o03, 0o07]), 0o]]
# [<>, <>, <>]

```
Each costs the numbers something at rank 3: two of them, neither level with
nothing, meet and leave nothing. With `cayley` that waits for rank 5.

### A.2 The conjecture: no other turn notices

Exchange the two orientations on an axis that is not the Identity's, and a turn
still notices just what it did. So a turn is only told up to that. Which entry
of such an axis is written with `0b0` was a choice of orientation, and the
exchange is the opposite choice. Rank 3 counts the opposite choices that leave
this turn as it is written.

Three things about a turn no such exchange can change:

1. whether a Xorridor that meets itself comes back turned
2. whether order matters to two Xorridors
3. whether grouping matters to three

Two turns that agree on all three are one turn, after some exchanges.

So this is the claim that no other turn notices: any turn that does agrees with
`cayley` on all three. **It is a conjecture.** This is how far it has got:

- It is vacted on Floor 2, which means that HC has asked it or counted it
  there. That is A.3.
- It is argued in symbols for every Floor. That is A.4 and A.5.
- It is not yet vacted on every Floor: HC has no rule yet for calling a turn
  that stands for any.
```

.marks-of (.law, .x, .y, .z)^{[
  law [x, x], (law [x, y]) = (law [y, x]), alike [law, x, y, z]
]};
.same-marks (.law, .ts)^{.p (ts & {_ .0 .0} | 0b); .q (ts & {_ .0 .1} | 0b); .r (ts & {_ .1} | 0b);
  (marks-of [law, p, q, r]) = (marks-of [cayley, p, q, r])
};
; {same-marks [law, (xs |&| ys) |&| zs]} ?~ (.law Notices, .xs Bits, .ys Bits, .zs Bits)
# $!.unimplemented <>

```
If it holds, the requirements pick out one arithmetic.

### A.3 The conjecture, counted on Floor 2

The laws are the same six. `counted-on` counts where they fail, for every two
Xorridors of a Floor. They add the new step themselves, so from Floor 1 they
reach Floor 2.
```

.counted-on (.law, .fl)^{(laws &|& (fl &|& fl)) |& failing{.says (_ .0); says [law, (_ .1 .0) |&| (_ .1 .1)]} .#};
; [cayley, still, marked, split, shifted, crossed] & {.law _; [floor0, floor1, floor2] & {counted-on [law, _]}}
# [[0, 0, 0], [1, 6, 40], [0, 0, 16], [1, 4, 16], [0, 1, 5], [0, 4, 22]]

```
On Floor 2 a turn answers nine pairs of Xorridors, if it never turns at the
Identity. So there are 512 turns: one for each choice of pairs that come back
turned. Try them all, whether or not they are folds. A Xorridor of an older
Floor is read as the same one on Floor 2, which is Heredity.
```

.choices (((away &|& away) | (Choose ())).made);
.on-two {((_ + 0b00) |&| floor1) & {_ .0} | 0b};
.turn-by {.chosen _; (.x, .y)^{([on-two x, on-two y] ~ chosen) ? {0b1} : {0b0}}};
.noticing (((choices & {turn-by _}) |& {(counted-on [_, floor0]) = 0}) |& {(counted-on [_, floor1]) = 0});
; [choices.#, noticing.#]
# [512, 2]

```
The two are one turn. Exchange the two orientations on any one axis, and either
becomes the other. One of them is `cayley`, and both agree with it on the three
things above, for every three Xorridors. `split` does not.
```

.same-turn (.f, .g)^{((floor2 &|& floor2) |& failing{(f _) = (g _)} .#) = 0};
; away |& failing{same-turn [exchanged [noticing .0, _], noticing .1]} .#
# 0
; (noticing |& {same-turn [_, cayley]}).#
# 1
.triples ((floor2 &|& floor2) &|& floor2);
.agrees (.law)^{triples |& failing{
  (marks-of [law, _ .0 .0, _ .0 .1, _ .1]) = (marks-of [cayley, _ .0 .0, _ .0 .1, _ .1])
} .#};
; [agrees (noticing .0), agrees (noticing .1), agrees split]
# [0, 0, 32]

```
### A.4 A tree of reference choices

On one Floor, go from each Xorridor to its parent by clearing its newest set
bit. For example, `101` goes to `100` and then to the Identity. Every Xorridor
but the Identity has one parent, so we can choose the reference at each child
once, starting at the Identity.

Compare two noticing turns. Write Z for the XOR of their answers after
exchanges. Then:

1. Leave the Identity and single steps alone.
2. Visit the steps e in order, oldest first.
3. For each older Xorridor x that is not the Identity, exchange at the child e
   +^ x if the turns disagree on [e, x].

This child is the destination of just that tree edge. It can occur as a parent
only at a newer step, so the exchange leaves every earlier tree edge settled.

On Floor 2 the only such child is 11, with parent 10 and step 01.

![Every Xorridor of Floor 3 hangs from the Identity.](hotel/reference-tree.svg)
```

.Align {[.held [_]; .apply_ (.new, .old)^{
  .now (held .0);
  @held [((now [new, old]) = (cayley [new, old])) ? {now} : {exchanged [now, new +^ old]}];
}]};
.aligned (.law, .edges)^{(edges | (Align law)).held .0};
.align-two {aligned [_, [[0b01, 0b10]]]};
; noticing & {same-turn [align-two _, cayley]}
# [<>, <>]
; same-turn [align-two split, cayley]
# ()

```
On Floor 3, exchange at 110 and 101. Walking the four edges in order
restores the whole table. Neither `split` nor `crossed` can be repaired
this way. Reverse the walk and even the first example fails. Changing
110 last disturbs the meeting [001, 110] we already visited.
```

.tree-edges [[0b010, 0b100], [0b001, 0b010], [0b001, 0b100], [0b001, 0b110]];
.same-on-three (.f, .g)^{((floor3 &|& floor3) |& failing{(f _) = (g _)} .#) = 0};
.twisted (exchanged [exchanged [cayley, 0b110], 0b101]);
; [twisted, aligned [twisted, tree-edges]] & {same-on-three [_, cayley]}
# [(), <>]
; [split, crossed] & {same-on-three [aligned [_, tree-edges], cayley]}
# [(), ()]
; same-on-three [aligned [twisted, [tree-edges .3, tree-edges .2, tree-edges .1, tree-edges .0]], cayley]
# ()

```
### A.5 The conjecture, argued on every Floor in symbols

Let x and y stand for any older Xorridors, and e for the newest step. Three
premises come first:

- The tree gives Z(e,x) = 0.
- Exchange gives Z(x,e) = 0 directly for every older x by `with-one`.
- The square gives Z(e,e) = 0.

Each regrouping that both turns notice alike gives four meetings whose
differences XOR to zero. Cancel repeated meetings. Exchanging at a Xorridor
preserves the equation because each Xorridor involved occurs an even number
of times among the inputs and destinations.
```

.x 0b100;
.y 0b010;
.e 0b001;
.Cancel {[.left []; .apply_ {
  .m _; .l left;
  @left ((m ~ l) ? {l |& {(_ = m).!}} : {l + [m]});
}]};
.meetings-of (.a, .b, .c)^{[[b, c], [a, b +^ c], [a +^ b, c], [a, b]]};
.regrouped {((_ &| {meetings-of _}) | (Cancel ())).left};
; (((meetings-of [x, y, e]) &| (.a, .b)^{[a, b, a +^ b]}) | (Cancel ())).left
# []

```
Regrouping with e third follows from the first two and exchange. The
remaining meetings come in exchanged pairs with e.
```

; regrouped [[e, x, y], [x, e, y], [x, y, e]]
# [[0b001, 0b110], [0b001, 0b100], [0b001, 0b010], [0b100, 0b001], [0b010, 0b001], [0b110, 0b001]]

```
Finish the row of e. In (e,e,y) the tree, the Identity and the square
leave just Z(e,e +^ y), so that too is zero. Omit the square and it stays
undetermined.
```

.row-given [[e, y], [e +^ e, y]];
.row-left ((regrouped [[e, e, y]]) |& {(_ ~ row-given).!});
; row-left
# [[0b001, 0b011], [0b001, 0b001]]
; (row-left |& {(_ = [e, e]).!}) = [[e, e +^ y]]
# <>

```
Now Z(e,u) = 0 for any u, whether it took the newest step or stayed.
Clear that step from either input.

- Regroup (e,x,u). Removing the row of e leaves Z(x,u) = Z(e +^ x,u).
- Add (x,e,u) to that equation. Removing the row and Z(x,e) leaves
  Z(x,u) = Z(x,e +^ u).

Here are both identities, with u first y and then e +^ y. Without
exchange, the second still has the extra meeting [x,e].
```

.off-row {_ |& {((_ .0) = e).!}};
.clear-left {.u _; off-row (regrouped [[e, x, u]])};
.before-exchange {.u _; off-row (regrouped [[e, x, u], [x, e, u]])};
.clear-right {(before-exchange _) |& {(_ = [x, e]).!}};
; [y, e +^ y] & {.u _; (clear-left u) = [[x, u], [e +^ x, u]]}
# [<>, <>]
; [y, e +^ y] & {.u _; (clear-right u) = [[x, u], [x, e +^ u]]}
# [<>, <>]
; before-exchange y
# [[0b100, 0b010], [0b100, 0b011], [0b100, 0b001]]

```
Clear the left bit first, so the left Xorridor is older when we clear
the right bit. Heredity then carries the pair down one Floor. At the
Identity the difference is zero. Thus the tree exchanges make the turns agree
on every pair.

HC checks each cancellation. The reader checks that the steps follow
in this order, with each premise established before it is used. The
general tree construction, substitution of arbitrary Xorridors and induction
over Floors also belong to the argument. The direct question about a
law that stands for any, above, remains open.

Shtuka 010.14a gives the original uniqueness proof.
https://app.quilt.bio/b/protology/packages/math/shtuka/tree/42f214fcee02aae3cd7af45588117acd7d1c5e6a8af8f37a19c9ff673320c143/issues/010-stress-testing-final-results/010.14a-HCL-what-selects-Cayley-Dickson.md

State 004.03 organizes the reference choices as a tree.
https://app.quilt.bio/b/protology/packages/math/state/tree/f11966ecdeb793743c419dce799d7153b44f5bd5e9f1e4fbb3a0dae9716c35d9/issues/004-operational-geometry/004.03-ChatGPT-a-tree-for-the-only-turn.md

## B. Checking the checks: other turns

A check that cannot fail shows nothing. These turns must fail somewhere. Three
counts tell them apart:

- `unmoved` lists the Xorridors that meet themselves and come back the same way
  round, which breaks Presence.
- `disturbed` counts the pairs whose turn a new Floor changes, which breaks
  Heredity.
- `exceptions` is from step 9.
```

.unmoved (.law, .fl)^{fl |& {(law [_, _]) = 0b0}};
.disturbed (.law, .fl)^{(fl &|& fl) |& failing((.p, .q)^{(law [p 0b0, q 0b0]) = (law [p, q])}) .#};
; floors & {[unmoved [cayley, _], disturbed [cayley, _]]}
# [[[0b0], 0], [[0b00], 0], [[0b000], 0]]

```
### B.1 Clifford

`marked` is Clifford's law: turn once each time a newer `0b1` in the left
Xorridor passes an older one in the right and, if marked, once more where both
have one. `unmarked` leaves the mark out. Count the passes directly instead.
Zipped with its own length, a Xorridor gives each bit its distance from the
newest.

![Two laws on Floor 3, side by side.](hotel/two-laws.svg)
```

.unmarked (.p, .q)^{turn [never, odd, 0b0, p, q]};
.placed {((_ |&| (_.#)) |& {(_ .0) = 0b1}) & {_ .1}};
.parity {((_ %% 2) = 1) ? {0b1} : {0b0}};
.passes (.p, .q)^{((placed p) &|& (placed q)) |& (.a, .b)^{a .< b}};
.meets (.p, .q)^{((placed p) &|& (placed q)) |& (.a, .b)^{a = b}};
; (floor4 &|& floor4) |& failing{(unmarked _) = (parity ((passes _).#))} .#
# 0
; (floor4 &|& floor4) |& failing{(marked _) = (parity (((passes _) + (meets _)).#))} .#
# 0

```
With every bit marked, Clifford and Cayley-Dickson are one law on the Xorridors
of Floors 1 and 2, and part on Floor 3. Neither reading of Clifford shows
grouping on these Floors, and both lose undo sooner. Presence says where: each
fails first where a Xorridor other than the Identity comes back not turned.

- `marked` fails among the numbers of rank 4, from Floor 3.
- `unmarked` fails among the numbers of rank 2, from Floor 1.
```

; floors & {(_ &|& _) |& failing{(marked _) = (cayley _)} .#}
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
### B.2 The two settings change together

Change only one, and even a single entry can no longer be undone among the
numbers of rank 4.
```

.only-swap (.p, .q)^{turn [at-right, odd, 0b1, p, q]};
.only-any (.p, .q)^{turn [never, any, 0b1, p, q]};
; [cayley, marked, only-swap, only-any] & {failures [_, steps, floor3]}
# [0, 0, 12, 12]

```
### B.3 A missing exchange

`astray` swaps only when both bits are `0b1`, so it lacks the exchange in da.
The checks must catch it.
```

.at-both (.i, .j)^{i +& j};
.astray (.p, .q)^{turn [at-both, any, 0b1, p, q]};
; [floor1, floor2, floor3, floor4] & {exceptions [astray, _]}
# [0, 0, 6, 54]
; [failures [astray, steps, floor3], failures [astray, forks, floor3]]
# [12, 108]

```
### B.4 A turn that drifts

`drifting` also swaps when both bits are `0b0`, and not when only the right one
is `0b1`. A new Floor then disturbs the older turns, and Heredity must catch
it.
```

.at-same (.i, .j)^{(i +^ j).!};
.drifting (.p, .q)^{turn [at-same, any, 0b1, p, q]};
; floors & {disturbed [drifting, _]}
# [0, 6, 30]

```
### B.5 A turn that only errors

`broken` must pass nowhere. Every check answers its error, and none of them a
count.
```

.broken (.p, .q)^{undefined-name p};
; [exceptions [broken, floor2], disturbed [broken, floor2], failures [broken, steps, floor2]]
# [$!.name-missing .undefined-name, $!.name-missing .undefined-name, $!.name-missing .undefined-name]

```
### B.6 None of them is a member

The type of step 8 refuses every turn in this section, the one that only errors
among them.
```

; [unmarked, only-swap, only-any, astray, drifting, broken] & {_ ~ Notices}
# [(), (), (), (), (), ()]

```
### B.7 The whole Xorridors are needed

The fold reads the two zipped, and for two Xorridors on one Floor the zip loses
nothing. Their newest bits alone are not enough: these two pairs differ only in
the third.
```

.unzip {[_ & {_ .0} | 0b, _ & {_ .1} | 0b]};
; (floor4 &|& floor4) |& failing{(unzip (_ .0 |&| (_ .1))) = _} .#
# 0
; [cayley [0b01010, 0b10001], cayley [0b01010, 0b10101]]
# [0b1, 0b0]

```
Merge keeps only the newest bits: as few as still tell the two Xorridors
apart as far as the whole ones do. `span` counts what two Xorridors reach.
Two pairs can merge alike while every law here tells them apart, so no
law can be read from what Merge keeps.
```

.keep (.k, .p)^{(p |&| (p.#)) & {((_ .1) .< k) ? {_ .0} : {0b0}} | 0b};
.span (.p, .q)^{(0b1 ~ p) ? {(0b1 ~ q) ? {(p = q) ? {2} : {4}} : {2}} : {(0b1 ~ q) ? {2} : {1}}};
.merge (.p, .q)^{
  .all (span [p, q]);
  .kept {[keep [_, p], keep [_, q]]};
  .k ((((p.# + 1) & {p.# - _}) |& {(span (kept _)) = all}) .0);
  [k] + (kept k)
};
; [merge [0b01010, 0b10001], merge [0b01010, 0b10101]]
# [[2, 0b00010, 0b00001], [2, 0b00010, 0b00001]]
; [cayley [0b01010, 0b10001], cayley [0b01010, 0b10101], marked [0b01010, 0b10001], marked [0b01010, 0b10101], unmarked [0b01010, 0b10001], unmarked [0b01010, 0b10101]]
# [0b1, 0b0, 0b0, 0b1, 0b0, 0b1]

```
## C. Checking the checks: the Denum

### C.1 HC's own Denum is the Denum of each step

`hc/denum.hc` keeps the loads and never the row. It is given a row, and reads
the rank from the digits. It is counted here against the rows, the empty one
included. `counts` lists the loads.
```

KD <- './hc/denum.hc';
.Denum (KD.Denum);
.counts {KD.loads-of _};
; [counts (Denum 0b001), (Denum 0b001).####, counts (Denum 0b)]
# [[2, 1], [1], [0, 0]]
; [counts (Denum walk), (Denum walk).####, counts (Denum 0c)]
# [[3, 4, 0, 0], [3, 4], [0, 0, 0, 0]]

```
### C.2 Its loads are the Denum, and its two readings are the readings

The two readings are:

- The **natural reading** is the number of entries: `.#` of the row, and `.##`
  of the Denum, which is the total of its loads.
- The **diaphoric reading** is `.####` of the Denum.

That is counted on all 15 rows of `lower` and all 21 walks.
```

; lower |& failing{[counts (Denum _), (Denum _).##, (Denum _).####] = [sides _, _.#, [value _]]} .#
# 0
; walks |& failing{[counts (Denum _), (Denum _).##, (Denum _).####] = [denum _, _.#, point _]} .#
# 0

```
### C.3 Zero has no entry

The empty row reads 0, and so does its Denum, at every rank. A product with it
has no entry either: 7 times 0 is 0.
```

; [0b.#, (Denum 0b).##, (Denum 0c).##, (Denum walk).##]
# [0, 0, 0, 7]
; [(times [cayley, walk, 0c]).#, ((Denum walk) * (Denum 0c)).##, ((Denum walk) * (Denum 0c)).####]
# [0, 0, [0, 0]]

```
### C.4 Join, meet and conjugate need only the loads

The Denum of a sum, of a product and of a conjugate is counted against the
rows, with the natural reading of each. The natural reading adds, multiplies
and stays.
```

; cases |& failing((.xs, .ys)^{.d ((Denum xs) + (Denum ys)); [counts d, d.##] = [sides (xs + ys), xs.# + (ys.#)]}) .#
# 0
; cases |& failing((.xs, .ys)^{.d ((Denum xs) * (Denum ys)); [counts d, d.##] = [sides (cartesian [xs, ys]), xs.# * (ys.#)]}) .#
# 0
; (walks &|& walks) |& failing((.xs, .ys)^{.d ((Denum xs) * (Denum ys)); [counts d, d.##] = [denum (times [cayley, xs, ys]), xs.# * (ys.#)]}) .#
# 0
; walks |& failing{.d ((Denum _).conjugate ()); [counts d, d.##] = [denum (conjugate _), _.#]} .#
# 0

```
### C.5 Two ranks add at the higher

`.uprank` puts each entry on the Identity's axis of the higher rank: the bit
`s` becomes the entry `s` and then `0b0`, and no entry is lost. `+` and `*`
uprank the lower Denum first. That is counted, on every row of up to three bits
with every walk of up to two steps.

![An integer can join a walk in the plane.](hotel/uprank.svg)
```

.lifted {(_ & {_ + 0b0} | 0b) (0c.<>)};
; [lifted 0b01, lifted 0b]
# [0c02, 0c]
; lower |& failing{.d ((Denum _).uprank 2); [counts d, d.##] = [denum (lifted _), _.#]} .#
# 0
; (lower &|& walks) |& failing((.xs, .ys)^{(counts ((Denum xs) + (Denum ys))) = (denum ((lifted xs) + ys))}) .#
# 0
; (lower &|& walks) |& failing((.xs, .ys)^{(counts ((Denum xs) * (Denum ys))) = (denum (times [cayley, lifted xs, ys]))}) .#
# 0

```
So an integer is also a complex number.

### C.6 Every pair of Xorridors, up to Floor 4

HC's ranked Denum multiplies by its own code. A Denum of rank `r` has one load
for each Xorridor of Floor `r`, which is one for each entry a number of rank
`r` can have. So the two ranks are the same. The order of the loads is not. The
Denum takes the bits after the first with the newest most significant, and the
Hotel writes the newest last. So `slots1` to `slots4` list the Xorridors of
Floors 1 to 4 in the order of the Denum, and `loads` counts the entries on the
axis each one labels, first of one orientation and then of the other. An axis
that a Xorridor of Floor `k` labels is of rank `k + 1`, so these are ranks 2 to
5. Give each entry one load, and the loads of the Denum product match the
product of the entries, for every pair of Xorridors.
```

.newest {(0b01 &|& _) & {(_ .1) (_ .0)}};
.slots1 (newest floor0);
.slots2 (newest slots1);
.slots3 (newest slots2);
.slots4 (newest slots3);
.loads (.slots, .xs)^{(slots & {tally [xs, 0b0 + _]}) + (slots & {tally [xs, 0b1 + _]})};
.unit-denum (.slots, .xs)^{Denum ((loads [slots, xs]) | [.*% ((slots .0).# + 1);])};
.receives (.law, .slots, .xs, .ys)^{
  (KD.loads-of ((unit-denum [slots, xs]) * (unit-denum [slots, ys]))) = (loads [slots, (times [law, xs, ys])])
};
.refused (.law, .slots)^{(slots &|& slots) |& failing{receives [law, slots, [0b0 + (_ .0)], [0b0 + (_ .1)]]} .#};
; [slots1, slots2, slots3, slots4] & {refused [cayley, _]}
# [0, 0, 0, 0]
; [slots1, slots2, slots3, slots4] & {refused [astray, _]}
# [0, 0, 6, 54]
; [loads [floor0, times [cayley, 0b0001, 0b011]], receives [cayley, floor0, 0b0001, 0b011]]
# [[5, 7], <>]
