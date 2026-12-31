# Shannon's Hotel

## Is all of mathematics a shadow of constructive states?

Start with something that has two states. Don't ask which state is which. Ask
only whether two states are the same or different, and keep track of the answer.
Then ask again, over and over.

**This could be where mathematics begins.**

Everything else, from the whole numbers and the integers to a square root of -1
and even Euclidean geometry, might simply be the shadow of states constructed
from oriented Contrasts.

The idea that numbers might be the shadow of something else gained traction in
December 2026 under the name
**[absolute shtuka](https://www.mindstudio.ai/blog/anthropic-shtuka-math-discovery)**,
building on the work of [André Weil](https://en.wikipedia.org/wiki/André_Weil)
and
[Peter Scholze](https://mathoverflow.net/questions/508398/how-far-is-scholzes-vision-for-shtuka-over-operatornamespec-mathbbz-f).

In this tutorial you will build something called **Shannon's Hotel**, and show
how it generates arithmetic and geometry simply by collecting and comparing
three things: Contrast, Orientation and Re-Entry ("CORE"). They are defined as
they are needed: Contrast in step 1, Re-Entry in step 2, and Orientation in
step 7.

Instead of
[17 million lines of Lean](https://leanprover-community.github.io/blog/posts/riemann-hypothesis/),
all of this is written in a tiny language called
[Homoiconic C](https://github.com/TheSwanFactory/hclang) (HC), which you can
[run in your browser](https://theswanfactory.github.io/hclang/). You don't need
to be a programmer, though it helps to know a little high school algebra and
geometry.

Does this count as an absolute shtuka?
[When you have built it](#is-it-an-absolute-shtuka), judge for yourself.

## 1. Start with Contrast

A **Contrast** is a thing with two states. A state can answer two questions:
what the other state is, and whether another state is the same as it. We write
the two states `<>` and `[]`.

![One thing, two states. Neither comes first.](../hc/hotel/contrast.svg)

> In the pictures a letter names a Contrast, and a bar over it marks `[]`.

```hc
.Contrast <<>, []>;
; [<>.!, [].!]
# [[], <>]
; [<> +^ [], <>.! +^ [].!]
# [0b1, 0b1]
```

In a box, a line that begins with `;` asks something, and the line after it,
which begins with `#`, is what HC answered.
[Appendix A](#appendix-a-the-signs-in-one-place) lists every sign.

- **The name.** A dot gives a name to something, so the first line names
  `Contrast`. The outer angle brackets list what is allowed: `<>` or `[]`.
- **The opposite** of a state is `.!`. Square brackets make a list, so the first
  question asks for two opposites at once. Each state is the opposite of the
  other.
- **The difference** of two states is `+^`. It is `0b0` if they are the same,
  and `0b1` if they are different. Those are the two **bits**.

The last question asks for the difference of the two states, and then for the
difference of their opposites. The two differences are equal. **Exchange the two
states everywhere, and no difference changes.** The whole construction rests on
that fact.

That was about one pair. The next box asks about every pair at once.

```hc
; {(s.! +^ t.!) = (s +^ t)} ?~ (.s Contrast, .t Contrast)
# <>
```

In braces is a claim about two states, `s` and `t`. After `?~`, we say only that
each is a state of a `Contrast`, and not which one it is. As the answer to a
claim, `<>` is HC's word for yes. It means **always**, whichever states they
are. A claim that never holds is answered `()`.

So `<>` has two jobs, and so does `[]`. As answers, `<>` is a yes, and `()` and
`[]` are both a no. As states of a Contrast they are neither: all we say of them
is that they differ.

A claim can also hold for some values and fail for others.

```hc
; {s = t} ?~ (.s Contrast, .t Contrast)
# $!.sometimes { s = t } <> (.s <>, .t <>) () (.s <>, .t [])
```

Two states are sometimes the same. HC shows a pair for which the claim holds,
`<>` and `<>`, and a pair for which it fails, `<>` and `[]`.

**Three at once.** Take three states `r`, `s` and `t`. Suppose you know the
difference of `r` and `s`, and the difference of `r` and `t`. What is the
difference of `s` and `t`? Work it out before reading on.

If both are the same as `r`, they are the same as each other. If both differ
from `r`, they are also the same, because there is only one other state. If just
one differs from `r`, they differ. So `s` and `t` differ exactly when the two
known differences are unequal.

A difference is a bit, and `+^` compares two bits in the same way: it is `0b0`
when they are equal and `0b1` when they are not. Its usual name is **XOR**. It
is also addition of bits that keeps only whether the sum is odd.

```hc
; {((r +^ s) +^ (r +^ t)) = (s +^ t)} ?~ (.r Contrast, .s Contrast, .t Contrast)
# <>
```

For a thing with three states this fails: two states that both differ from `r`
need not be the same as each other. Everything that follows uses the fact that
there are exactly two states.

![Exchange the two states, and same stays same.](../hc/hotel/exchange-states.svg)

## 2. Rooms and Floors

Return to a Contrast, and it keeps its state or changes it. `keeps` lists the
states it has had, oldest first. Here it changed, and changed back.

```hc
.keeps [<>, [], <>];
; keeps.#
# 3
; [keeps .0, keeps .1, keeps .2]
# [<>, [], <>]
; keeps + [[]]
# [<>, [], <>, []]
```

`keeps.#` is how many members the list has. `keeps .0` is the first member, and
`keeps .1` the next. `+` joins one list to the end of another.

After two changes the Contrast is in its first state again. Returning to one
Contrast is called **Re-Entry**. It can go on for as long as we like, and the
list grows. But the Contrast is only ever in one of its two states, so Re-Entry
alone builds nothing larger.

![Return to one Contrast: it is only ever in two states.](../hc/hotel/re-entry.svg)

**Each Floor adds one distinct Contrast.** Floor 1 has one Contrast. Floor 2 has
that one and a second. Floor `k` has `k` of them. They are all of one kind: each
has the states `<>` and `[]`. They are **distinct**: the first is not the
second, and a state of one is never compared with a state of another.

![Each Floor adds one Contrast of its own.](../hc/hotel/floors.svg)

**A Room on Floor `k` is a list of `k` states,** one for each Contrast of the
Floor. The place in the list says which Contrast a state belongs to.

```hc
.Room <[Contrast]>;
; [[<>, [], []] ~ Room, [<>, 7] ~ Room]
# [<>, ()]
```

`x ~ T` asks whether `x` is a `T`. The first list is a Room on Floor 3. A list
with a 7 in it is not a Room, because 7 is not a state of a Contrast.

![A Room is the whole column, not its top box.](../hc/hotel/room.svg)

Floor 0 has no Contrast, so its one Room is the empty list. It is called
**Root**.

```hc
.root [];
; root ~ Room
# <>
```

**The count of a list is how we define the whole numbers.** A number is how many
states a Room has. Root has none, and that is 0. Add one distinct Contrast, and
that is the next number. The count does not ask which states they are, so every
Room on Floor `k` counts `k`.

```hc
; [root, [<>], [<>, []], [<>, [], []]] & {_.#}
# [0, 1, 2, 3]
; [[<>, <>], [<>, []], [[], <>], [[], []]] & {_.#}
# [2, 2, 2, 2]
```

`xs & {f}` answers `f` of each member of the list `xs`, and `_` stands for the
member.

Each Contrast has two states. So every Room has two Rooms on the next Floor that
begin with it, one for each state of the Contrast which that Floor adds. Floor 1
has two Rooms, Floor 2 has four, and Floor `k` has `2^k`. All the Rooms of a
Floor share its Contrasts.

![Every Floor has twice as many Rooms as the one below.](../hc/hotel/room-tower.svg)

The Rooms on all the Floors together are the Hotel. It is named after Claude
Shannon, who showed that information can be measured in bits.

## 3. Compare Rooms via Xorridors

Two Rooms on one Floor each have a state of the same Contrasts. The **Xorridor**
between them is the row of their differences, one bit for each Contrast. The
name comes from XOR.

```hc
.xorridor (.p, .q)^{(p |&| q) & (.s, .t)^{s +^ t} | 0b};
; xorridor [[<>, [], []], [<>, <>, []]]
# 0b010
```

HC writes a row of bits as `0b` and then the bits. These two Rooms differ in the
second Contrast only. The definition uses three new signs. `p |&| q` pairs the
first members of two lists, then the second members, and so on. Programmers call
that a **zip**. `&` then applies a function to each pair, which they call a
**map**. The function is in the braces, and `(.s, .t)^` names the two states it
is given. Last, `| 0b` gathers the bits into one row. It starts with `0b`, which
is the row of no bits, and puts one bit on at a time. Programmers call that a
**fold**.

![The Xorridor says where two Rooms differ.](../hc/hotel/xorridor.svg)

> A black circle is `0b0`, and a white square on green is `0b1`. A column is
> read upward, oldest Contrast first.

Now replace every state in both Rooms by its opposite. In `opposite`, the
underscore stands for whatever the function is given: first the Room, and then,
in the inner braces, each state in it.

```hc
.opposite {_ & {_.!}};
; {(xorridor [opposite p, opposite q]) = (xorridor [p, q])} ?~ (.p Room, .q Room)
# <>
```

The Xorridor does not change. That is so of every two Rooms, on any Floor. It is
the fact of step 1, used once for each Contrast. Both Rooms must be replaced.
Replace only one, and every bit changes. The Contrasts are distinct, so the
states of each can be replaced separately, and the Xorridor is still the same.

![Replace both Rooms by their opposites, or only one.](../hc/hotel/opposite.svg)

So a Room cannot be written down until we say which state is `<>`, for each of
its Contrasts. A Xorridor can. **The Hotel is built from its Xorridors.**

**A Xorridor has a label.** Here are three Rooms of Floor 3, and two of the
Xorridors between them.

```hc
.room1 [<>, <>, <>];
.room2 [<>, [], <>];
.room3 [<>, [], []];
; [xorridor [room1, room2], xorridor [room1, room3]]
# [0b010, 0b011]
```

The row `0b010` says: the same in the first Contrast, different in the second,
the same in the third. It does not belong to one pair of Rooms. It joins every
two Rooms of Floor 3 that differ in the second Contrast and in no other.

```hc
; [[room1, room2], [room3, [<>, <>, []]], [[[], [], <>], [[], <>, <>]]] & {xorridor _}
# [0b010, 0b010, 0b010]
```

**The Identity.** The Xorridor from a Room to itself is `0b0` at every place. It
is the same Xorridor for every Room of the Floor, and it is called the
**Identity**. So one Xorridor of a Floor is unlike the others, and no Room is:
the Rooms have no names, and none of them comes first.

![The Identity joins every Room to itself.](../hc/hotel/identity.svg)

From here on we work with Xorridors. A Xorridor of Floor `k` has `k` bits, one
for each Contrast, and every row of `k` bits is one. So a Floor has as many
Xorridors as Rooms. To go up a Floor, add a bit at the end: two Rooms are the
same in the new Contrast, or different. Floor 0 has no Contrast and one
Xorridor, from Root to itself. It is the empty row `0b`.

```hc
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

`next` answers the two Xorridors above a Xorridor: give a row a bit, and the bit
goes on the end. `&|` does that for every Xorridor on a Floor, and joins the
answers into one list.

![Every row of bits, on every Floor.](../hc/hotel/xorridor-tower.svg)

## 4. Xorridor algebra

A Xorridor says how to go from one Room to another. Where its bit is `0b0`, keep
the state. Where it is `0b1`, take the opposite state. `walk` does that.

```hc
.walk (.p, .x)^{(p |&| x) & (.s, .b)^{(b = 0b0) ? {s} : {s.!}}};
; [walk [room1, 0b010], (walk [room1, 0b010]) = room2]
# [[<>, [], <>], <>]
```

Read `test ? this : that` as "if the test is so, this, and otherwise that".

![A Xorridor leads from a Room to one Room.](../hc/hotel/walk.svg)

**Xorridors compose.** Go from Room `A` to Room `B`, and from `B` on to `C`. The
Xorridor from `A` to `C` is the **composition** of the other two. `from` builds
it: start at a Room, walk `x`, walk `y`, and compare the Room where that ends
with the first one. Here it starts from three different Rooms.

```hc
.from (.a, .x, .y)^{xorridor [a, walk [walk [a, x], y]]};
; [room1, room2, room3] & {from [_, 0b010, 0b011]}
# [0b001, 0b001, 0b001]
```

The answer does not depend on the Room. So what composes is the two Xorridors.

Three Xorridors, one after another, compose to one as well. In the picture, set
out upward and turn left three times. You arrive where the one Xorridor on your
right leads. **Three lefts make a right.**

![Three lefts make a right.](../hc/hotel/compose.svg)

```hc
; [room1, room2, room3] & {(walk [walk [walk [_, 0b011], 0b110], 0b001]) = (walk [_, 0b100])}
# [<>, <>, <>]
```

**What is the rule?** Look at one Contrast at a time.

| `A` to `B` | `B` to `C` | `A` to `C` |
| ---------- | ---------- | ---------- |
| same       | same       | same       |
| same       | different  | different  |
| different  | same       | different  |
| different  | different  | same       |

![Different, then different, is the same.](../hc/hotel/xor-table.svg)

The last line holds because there are only two states: leave a state twice, and
you are back in it. The table is XOR. It is the fact about three states in step
1, once for each Contrast, so it holds on every Floor.

```hc
; 0b010 +^ 0b011
# 0b001
```

The composition of the Identity and a Xorridor is that Xorridor. The composition
of a Xorridor and itself is the Identity. The order of two does not matter, and
neither does the grouping of three.

### 4A. Interlude: The Fano plane

Leave the Identity out, and Floor 3 has seven Xorridors. Call them points. Two
different points compose to a third. Call those three points a line.

```hc
.points (floor3 |& {0b1 ~ _});
.pairs ((points &|& points) |& (.x, .y)^{0b1 ~ (x +^ y)});
.line (.x, .y)^{points |& {_ ~ [x, y, x +^ y]}};
.lines ((pairs |& {.l (line _); [l .0, l .1] = _}) & {line _});
; [points.#, lines.#]
# [7, 7]
; lines .0
# [0b001, 0b010, 0b011]
; points & {.x _; (lines |& {x ~ _}).#}
# [3, 3, 3, 3, 3, 3, 3]
```

`~` also looks inside a row: `0b1 ~ x` asks whether the row `x` has a `0b1` in
it. So a point is a Xorridor that is not the Identity.

There are seven points and seven lines. Every line has three points, and every
point is on three lines. This is the **Fano plane**, the smallest projective
plane. It was not put in. It comes from composing Xorridors, and it needs no
Room to be chosen. It comes back at rank 4.

![Seven points, seven lines, and one Xorridor left over.](../hc/hotel/fano.svg)

**One Xorridor is left over.** The Identity, `0b000`, is on no line, and no two
different points compose to it. But compose any point with itself, and there it
is.

```hc
; 0b000 ~ points
# ()
; points & {_ +^ _}
# [0b000, 0b000, 0b000, 0b000, 0b000, 0b000, 0b000]
```

Remember the lonely one. In step 9 a point times itself lands there, and lands
turned about. That is how a square can be negative.

## 5. Xorridor construction

Composing two Xorridors of one Floor gives another of that Floor. There are also
two ways to make a longer row from any two rows, and both come from Rooms. Take
two Rooms from one Hotel, and two from another. The Contrasts of the two Hotels
are different ones.

![Two Rooms from each of two Hotels.](../hc/hotel/two-hotels.svg)

### 5.1 Concatenation

**Concatenation** puts one row after the other. The lengths add.

```hc
; 0b01 + 0b110
# 0b01110
```

**A row is built from bits.** Every row is the empty row, one bit, or two rows
concatenated. Nothing else is a row.

Say that an operation **respects concatenation** when its answer for `xs + ys`
is its answer for `xs` and its answer for `ys`, put together. Rows are put
together by concatenation, and counts by adding. Then its answers for single
bits fix its answer for every row. So one fact about bits can settle rows of
every length.

```hc
.Bits <0b0.<>>;
; {(xs + ys) ~ Bits} ?~ (.xs Bits, .ys Bits)
# <>
```

`0b0.<>` is the type of `0b0`, which is the type of every row of bits. So `Bits`
allows a row of any length, as `Room` allowed a Room of any Floor.

**Concatenation comes from Rooms.** Make a Room that has the states of a Room of
each Hotel, one after the other. The Xorridor between two such Rooms is the
concatenation of the two Xorridors.

![Join the Rooms, and their Xorridors join.](../hc/hotel/concatenate.svg)

### 5.2 The cartesian product

**The cartesian product** takes three stages.

- **Pair.** Let every bit of the first row meet every bit of the second. `&|&`
  makes those pairs. Each is an **encounter**: one bit from each row.
- **Compose.** Answer each encounter by the rule of step 4, which is XOR.
- **Flatten.** Gather the answers, in order, into one row.

```hc
.cartesian (.xs, .ys)^{(xs &|& ys) & (.x, .y)^{x +^ y} | 0b};
; 0b1 &|& 0b110
# [[0b1, 0b1], [0b1, 0b1], [0b1, 0b0]]
; cartesian [0b1, 0b110]
# 0b001
```

![Pair, compose, flatten.](../hc/hotel/multiply.svg)

Every further bit of the first row adds another line to the table. `0b0` meets
`0b110` and gives `0b110`, so `0b01` gives that and then `0b001`.

```hc
; 0b01 &|& 0b110
# [[0b0, 0b1], [0b0, 0b1], [0b0, 0b0], [0b1, 0b1], [0b1, 0b1], [0b1, 0b0]]
; cartesian [0b01, 0b110]
# 0b110001
```

Two facts say what the cartesian product of any two rows is.

- `0b0` gives the second row, and `0b1` gives it with every bit turned.
- It respects concatenation in its first row. Each bit adds its own line.

The first row is built from bits, so nothing else is needed.

```hc
; {[cartesian [0b0, ys], cartesian [0b1, ys]] = [ys, ys.!]} ?~ (.ys Bits)
# <>
; {(cartesian [xs + ys, zs]) = ((cartesian [xs, zs]) + (cartesian [ys, zs]))} ?~ (.xs Bits, .ys Bits, .zs Bits)
# <>
```

**The encounters are a rectangle.** Write a line for each bit of `0b01`, and a
column for each bit of `0b110`. That is 2 lines and 3 columns, so there are 6
encounters. The lengths multiply.

```hc
.rectangle (.xs, .ys)^{xs & {.x _; ys & {x +^ _} | 0b}};
; rectangle [0b01, 0b110]
# [0b110, 0b001]
```

**It comes from Rooms too.** Make a Room that has one state for each pair of
their Contrasts: `<>` where the two states are the same, and `[]` where they
differ. Write one Room down the side of a table and the other across the top,
and each cell is one of those states. The Xorridor between two such Rooms is the
cartesian product of the two Xorridors.

![Two tables of Rooms, and the table of their Xorridors.](../hc/hotel/cartesian.svg)

`hc/hotel.hc` builds the Rooms of 5.1 and 5.2. It checks both facts for every
pair of Rooms of Floor 2 with every pair of Floor 3.

**Replace every bit of one row by its opposite,** and every bit of the cartesian
product is replaced by its opposite. Do it to both rows, and the product is as
it was. `.!` of a row turns each of its bits.

```hc
; {(cartesian [xs.!, ys]) = (cartesian [xs, ys]).!} ?~ (.xs Bits, .ys Bits)
# <>
; {(cartesian [xs.!, ys.!]) = (cartesian [xs, ys])} ?~ (.xs Bits, .ys Bits)
# <>
```

The next step uses both answers.

![Turn one row about, and then both.](../hc/hotel/turn-both.svg)

## 6. Xorridor arithmetic

Read a row as a number, and the two constructions of step 5 are addition and
multiplication.

### 6.1 Addition is concatenation

Count the bits of a row. That is a whole number, as in step 2, and the empty row
is zero. **Adding is putting one row after the other.** A row of 2 and a row of
3 make a row of 5.

```hc
; [0b01.#, 0b110.#, (0b01 + 0b110).#]
# [2, 3, 5]
; {(xs + ys).# = (xs.# + (ys.#))} ?~ (.xs Bits, .ys Bits)
# <>
```

This is the **natural reading** of a row. It counts the bits, and does not ask
which is which.

![Two bits and three bits make five.](../hc/hotel/natural.svg)

### 6.2 The Denum, and the opposite of a number

Now look at the bits. Say a row has `p` bits `0b0` and `m` bits `0b1`. That pair
of counts is the **Denum** of the row. It forgets the order of the bits, and
that is what a number is: a row with the order forgotten.

```hc
.tally (.xs, .x)^{(xs |& {_ = x}).#};
.sides {[(tally [_, 0b0]), (tally [_, 0b1])]};
; [sides 0b001, sides 0b010]
# [[2, 1], [2, 1]]
```

`|&` is a **filter**: it keeps the bits of a row, or the members of a list, that
pass a test. So `tally` counts how often something appears, and `sides` is the
Denum.

![Sort the bits by kind, and count each.](../hc/hotel/denum.svg)

**The Denum respects concatenation.** One bit counts one of its own kind, and
the counts of a sum add. So whatever is read off a row by adding one amount for
each bit, in any order, depends only on the Denum.

**Let opposites cancel.** Match each `0b0` with a `0b1`, until one kind runs
out. Say `0b0` counts +1 and `0b1` counts -1. Section 6.4 says why it must be
that way round. Then the Denum is `p - m`, with the subtraction not carried out.
It is **unresolved**. **Resolving a Denum gives the diaphoric reading:** carry
the subtraction out, and the answer is the **value** of the row. Nothing is
taken out of the row. The matched bits are still in it, and only this reading
leaves them out.

```hc
.value {.s (sides _); (s .0) - (s .1)};
; [value 0b000, value 0b11111, value 0b001]
# [3, -5, 1]
```

**The opposite of a number is its row with every bit turned.** Put a row and its
opposite together, and every bit has a partner, so the value is 0. So the rows
write the **integers**, and to subtract a number is to add its opposite. Here is
`3 - 5`.

```hc
; [0b01011 + 0b01011.!, value (0b01011 + 0b01011.!)]
# [0b0101110100, 0]
; value (0b000 + 0b00000.!)
# -2
```

A row can have the value 0 without being the empty row.

```hc
; [value 0b01, 0b01 = 0b]
# [0, ()]
```

So a row holds more than its value. Two different rows can have the same value,
and the Hotel keeps them apart.

![Pair off opposites. What is left is the integer.](../hc/hotel/resolve.svg)

Here are the Denum of `0b010` and its two readings, and what each one forgets.

|                              | Answer   | What it forgets          |
| ---------------------------- | -------- | ------------------------ |
| Denum                        | `[2, 1]` | the order of the bits    |
| natural reading, the count   | 3        | which kind each bit was  |
| diaphoric reading, the value | 1        | how many pairs cancelled |

Together the two readings give the Denum back, and neither gives it alone.

![The natural reading in grey, and the diaphoric in colour.](../hc/hotel/two-readings.svg)

```hc
; [0b00, 0b0001, 0b0111] & {sides _}
# [[2, 0], [3, 1], [1, 3]]
; [0b00, 0b0001, 0b0111] & {_.#}
# [2, 4, 4]
; [0b00, 0b0001, 0b0111] & {value _}
# [2, 2, -2]
```

The first two rows share a diaphoric reading, and the last two a natural one.

```hc
; [sides 0b010, 0b010.#, value 0b010]
# [[2, 1], 3, 1]
```

### 6.3 Multiplication is the cartesian product

`3 * 4` is three copies of 4, added. **Multiplying is repeated addition.** Read
the rectangle of step 5 one line at a time. Each bit of the first row adds one
line:

- `0b0` adds the second row
- `0b1` adds the opposite of the second row, which is what it means to multiply
  by a negative

That is the definition of the product of two numbers, and it is the cartesian
product. Here 2 times 1 is two copies of `0b001`. Then `1 - 1` times 1 is one
copy and one opposite.

![Each bit adds a copy, or its opposite.](../hc/hotel/copies.svg)

```hc
; [rectangle [0b00, 0b001], value (cartesian [0b00, 0b001])]
# [[0b001, 0b001], 2]
; [rectangle [0b01, 0b001], value (cartesian [0b01, 0b001])]
# [[0b001, 0b110], 0]
```

The values of a sum add, and those of a product multiply. So do the counts of a
product.

```hc
; {(value (xs + ys)) = ((value xs) + (value ys))} ?~ (.xs Bits, .ys Bits)
# <>
; {(value (cartesian [xs, ys])) = ((value xs) * (value ys))} ?~ (.xs Bits, .ys Bits)
# <>
; {(cartesian [xs, ys]).# = (xs.# * (ys.#))} ?~ (.xs Bits, .ys Bits)
# <>
```

Those answers are about every two rows at once. The reason is that a row is
built from bits. The Denum of a product respects concatenation in both rows, as
6.5 shows. So the four products of single bits fix them all.
[Appendix B](#appendix-b-how-hc-knows) says how HC can know that.

### 6.4 The sign rule is composition

**Why is a negative times a negative positive?**

1. **`0b0` is 1, and `0b1` is -1.** One copy of a row is that row, so `0b0` is
   what multiplies as 1 does. One opposite is the opposite row, so `0b1` is -1.
   We did not choose that.
2. **Turn one row, and the product turns.** So `-a * b` is `-(a * b)`.
3. **Turn both, and it turns twice,** so it is as it was. So `-a * -b` is
   `a * b`.

Step 5 asked the second and third of rows of any length.

```hc
; [cartesian [0b0, 0b001], cartesian [0b1, 0b001]]
# [0b001, 0b110]
; [value (cartesian [0b11, 0b111]), value (cartesian [0b00, 0b111])]
# [6, -6]
```

For single bits, the rule of signs is the table of step 4. **A negative times a
negative is positive, because different, then different, is the same.**

![Different times different is the same.](../hc/hotel/sign.svg)

### 6.5 The laws of arithmetic hold of Denums

Multiply two rows in the other order, and the bits come in another order. The
Denum is the same.

```hc
; [cartesian [0b01, 0b001], cartesian [0b001, 0b01]]
# [0b001110, 0b010110]
; [sides (cartesian [0b01, 0b001]), sides (cartesian [0b001, 0b01])]
# [[3, 3], [3, 3]]
```

So `a * b = b * a` is true of numbers, and not of rows. The other laws you know
are true of numbers too. Here are three of them, asked of the Denums of any
rows: `a * b = b * a`, `(a * b) * c = a * (b * c)`, and
`a * (b + c) = a * b + a * c`.

```hc
; {(sides (cartesian [xs, ys])) = (sides (cartesian [ys, xs]))} ?~ (.xs Bits, .ys Bits)
# <>
; {(sides (cartesian [cartesian [xs, ys], zs])) = (sides (cartesian [xs, cartesian [ys, zs]]))} ?~ (.xs Bits, .ys Bits, .zs Bits)
# <>
; {(sides (cartesian [xs, ys + zs])) = (sides ((cartesian [xs, ys]) + (cartesian [xs, zs])))} ?~ (.xs Bits, .ys Bits, .zs Bits)
# <>
```

**The Denum is all that arithmetic needs.** For a sum, the counts of each kind
add. For a product, suppose the Denum of the first row is `[p, m]`, and of the
second `[q, n]`. The rectangle of step 5 falls into four blocks.

|                | `q` bits `0b0`   | `n` bits `0b1`   |
| -------------- | ---------------- | ---------------- |
| `p` bits `0b0` | `pq`, each `0b0` | `pn`, each `0b1` |
| `m` bits `0b1` | `mq`, each `0b1` | `mn`, each `0b0` |

- **Count them all.** That is `pq + pn + mq + mn`, which is `(p + m)(q + n)`:
  the product of the two counts.
- **Let opposites cancel.** That is `(pq + mn) - (pn + mq)`, which is
  `(p - m)(q - n)`: the product of the two values.

So each reading of a product is the product of the readings. The Denum of the
product is `[pq + mn, pn + mq]`, and it needs only the two Denums, and not the
order of the bits. That is algebra, and it holds of every two rows. Here
`p = 2`, `m = 1`, `q = 1` and `n = 2`.

![Four blocks: two land on same, and two on different.](../hc/hotel/four-blocks.svg)

```hc
; sides (cartesian [0b001, 0b011])
# [4, 5]
```

### 6A. Interlude: The inverted pyramid of integers

A Denum has two readings, so give it a place on a chart. Its height is the
natural reading, `p + m`. How far across it stands is the diaphoric reading,
`p - m`.

![The inverted pyramid of integers.](../hc/hotel/pyramid.svg)

A row of `k` bits is a Xorridor of Floor `k`, so the heights are the Floors.
`places` lists the integers on one Floor.

```hc
.places {.vs (_ & {value _}); [4, 3, 2, 1, 0, -1, -2, -3, -4] |& {_ ~ vs}};
; [floor0, floor1, floor2, floor3, floor4] & {places _}
# [[0], [1, -1], [2, 0, -2], [3, 1, -1, -3], [4, 2, 0, -2, -4]]
```

**Floor `k` has `k + 1` places, two apart.** Turn one `0b0` into `0b1`, and `p`
loses 1 while `m` gains 1, so `p - m` drops by 2. Even Floors have the even
integers, and odd Floors the odd ones.

**Adding `0b01` goes straight up.** The count grows by 2 and the integer stays.
Here is the column above 1, with the count of each row and then its value.

```hc
; [0b0, 0b010, 0b01010] & {[_.#, value _]}
# [[1, 1], [3, 1], [5, 1]]
```

**Resolving goes straight down.** It stops when every bit is of one kind, for
then nothing is left to cancel. Those rows are the two edges of the pyramid.

```hc
; [0b000, 0b00, 0b0, 0b, 0b1, 0b11, 0b111] & {value _}
# [3, 2, 1, 0, -1, -2, -3]
```

So each integer has exactly one row on an edge. **The integers are the two edges
of the pyramid,** and they meet at the point, where the empty row is zero.

## 7. More than one axis

In step 6 an entry was one bit, and that bit was a sign: +1 or -1. An entry can
be longer: a Xorridor of Floor 2 or above. HC has rows for those too. In `0b`
each digit is an entry of one bit, in `0c` two bits, in `0o` three, in `0x` four
and in `0v` five.

```hc
; 0c0123 & {0b + _}
# [0b00, 0b01, 0b10, 0b11]
; [0c0123.#, 0b00011011.#, 0c0123 = 0b00011011]
# [4, 8, <>]
```

`0c0123` has four entries, and the first line writes each of them in bits. The
bits are the same as those of `0b00011011`, which has eight entries of one bit.

![The same bits, cut into entries of different ranks.](../hc/hotel/entries.svg)

**Length and rank.** A row of **entries** writes a number, and it has two sizes.

- Its **length** is how many entries it has. The length belongs to the row and
  not to the number: `0b0` and `0b010` both write the integer 1.
- Its **rank** is how many bits each entry has. The rank says what kind of
  number the row writes, and multiplying does not change it.

At rank 1 an entry is one bit. There are two, and the numbers are the integers.
In general the entries a number of rank `r` can have are the Xorridors of Floor
`r`. At rank 0 an entry has no bits, so there is only one kind of entry, and
nothing to write but how many there are. Nothing cancels there, so the length is
the number. Those are the whole numbers.

![Length is how many entries, and rank how many bits in each.](../hc/hotel/length-and-rank.svg)

**Entries come in opposite pairs.** At rank 1, `0b1` is -1. At every rank, -1 is
`0b1` and then only `0b0`. Compose an entry with -1, and you get its
**opposite**. Do it again, and the entry is back.

- An **axis** is an entry and its opposite, taken together.
- The **orientation** of an entry is which of those two it is.

![Entries come in opposite pairs, and each pair is an axis.](../hc/hotel/entry.svg)

Rank 1 has one axis, which is 1 and -1. Rank 2 has four entries, so it has two
axes, and rank 3 has four.

Composing with -1 changes the first bit alone. So the first bit writes the
orientation, and the two entries of an axis agree in every other bit. Those bits
are a Xorridor of the Floor below, and it **labels** the axis. The axis of 1 and
-1 is labelled by the Identity, so call it the Identity's axis.

`axis` answers the label of an entry's axis. `minus-one` answers -1, and
`turned` composes an entry with it.

```hc
.identity {_ & {0b0} | 0b};
.axis {
  .places ((0b + _) && {_});
  .after (places |& {((_ .0) = .0).!});
  after & {_ .1} | 0b
};
.minus-one {(0b1 + (identity (axis _))) (_.<>)};
.turned {_ +^ (minus-one _)};
; [minus-one 0b0, minus-one 0c0, minus-one 0o0]
# [0b1, 0c2, 0o4]
; [turned 0b1, turned 0c1, turned 0b101]
# [0b0, 0c3, 0b001]
; [axis 0b1, axis 0c1, axis 0b101]
# [0b, 0b1, 0b01]
; 0o01234567 & {axis _}
# [0b00, 0b01, 0b10, 0b11, 0b00, 0b01, 0b10, 0b11]
```

The last line lists the labels of all eight entries of rank 3. There are four,
and each comes twice. `identity` answers the Identity of a row's Floor. In
`axis`, `0b + _` writes the entry in bits, `&& {_}` gives each bit with the name
of its place, and the filter leaves out the one at `.0`. At the end of
`minus-one`, `(_.<>)` writes the answer in digits of the same size as it was
given.

So a number of rank `r` is like an expression such as `x + x - y`: a sum of
terms, with one letter for each axis. Adding two numbers is still putting one
row after the other. At rank 1 there is one axis, so there is one letter.

**Length generates the pyramid.** Take one axis, and let the length grow by one
entry at a time. At length 0 there is only the empty row, and it writes 0. A row
that is one longer is a row and one more entry. If that entry is `0b0`, the
integer goes up by 1. If it is `0b1`, the integer goes down by 1. So each place
at one length leads to two at the next, and that generates the inverted pyramid
of 6A from the point up.

![Each longer row is one step to either side.](../hc/hotel/multiplicity.svg)

At one length, more than one row can write the same integer. How many do is its
**multiplicity**. At length 2, `0b01` and `0b10` both write 0, so 0 has the
multiplicity 2. Every row in a place came from the place on its left, with a
`0b0`, or from the place on its right, with a `0b1`. So the multiplicity is the
sum of those two. `grow` adds them, for one length to the next. `census` counts
the rows themselves.

```hc
.grow {((_ + [0]) |&| ([0] + _)) & {(_ .0) + (_ .1)}};
.census {.s (_ & {value _}); ([4, 3, 2, 1, 0, -1, -2, -3, -4] & {tally [s, _]}) |& {_ .> 0}};
; [grow [1], grow [1, 1], grow [1, 2, 1], grow [1, 3, 3, 1]]
# [[1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]]
; [floor0, floor1, floor2, floor3, floor4] & {census _}
# [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]]
```

The two answers agree. **This is Pascal's triangle.** Length `k` has `2^k` rows,
in `k + 1` places. The rows in one place have the same Denum, with the entries
in another order. So the multiplicity is the number of ways to choose which
entries are `0b1`, which is called a binomial coefficient. Only the orientation
was used, so all of this is the same on any axis.

**The Denum is what is left when the order is forgotten.** At rank `r` it has
one count for each of the `2^r` entries. So the rank says how many counts there
are, and the length is their total. The multiplicity is how many rows have that
Denum.

At rank 1 the length and the integer give the Denum back. From rank 2 up they do
not. `0c02` is an entry and its opposite on one axis, and `0c13` is the same on
the other. Both have the length 2, and both cancel to nothing. Their Denums
differ.

```hc
; [0c02, 0c13] & {.xs _; 0c0123 & {tally [xs, _]}}
# [[1, 0, 1, 0], [0, 1, 0, 1]]
```

So the Denum holds more than its two readings do.

**One sign rule.** To multiply two entries, compose them. That composes the
labels of their axes, and it composes their orientations, which is the sign rule
of step 6. If that were all, an entry times itself would always be the Identity,
so its square would be +1. And the product could never depend on the order of
the two, because XOR does not.

A square can be -1 if we allow one thing more. A product may **turn**: it is
composed with -1 once more, depending on the two axes. A **law** is a rule that
takes the labels of two axes and gives a bit, with `0b1` for a turn. So the
orientation of a product is three bits composed: the two orientations, and the
turn. That is the sign rule at every rank. The simplest law, `still`, never
turns.

```hc
.meet (.law, .p, .q)^{((law [axis p, axis q]) = 0b1) ? {turned (p +^ q)} : {p +^ q}};
.times (.law, .xs, .ys)^{(xs &|& ys) & {meet [law, _ .0, _ .1]} | (0 xs)};
.still (.p, .q)^{0b0};
; meet [still, 0o1, 0o7]
# 0o6
; times [still, 0o12, 0o3]
# 0o21
```

`meet` multiplies two entries under a law. In the first line `0o1` is `0b001`
and `0o7` is `0b111`. Their XOR is `0b110`, which is `0o6`, and `still` does not
turn it. `times` multiplies two numbers as `cartesian` did two rows of bits:
every entry in one meets every entry in the other, and the answers are gathered
into a row. `0 xs` is the empty row with digits like those of `xs`.

![Compose two entries, and the law decides the turn.](../hc/hotel/meet.svg)

Opposites still cancel, but only on the same axis, as `x` cancels `-x` and not
`-y`. Two rows are `level` when they resolve to the same thing on every axis.

```hc
.about {_ & {turned _} | (0 _)};
.failing (.test)^{{(test _).!}};
.level (.xs, .ys)^{
  .all (xs + (about ys));
  (all |& failing{(tally [all, _]) = (tally [all, turned _])} .#) = 0
};
; [about 0c13, level [0c13, 0c], level [0c12, 0c]]
# [0c31, <>, ()]
```

`failing` reverses a test, so `|&` keeps the cases that go wrong. Counting them
should give 0. `about` turns every entry in a row. `level` joins one row to the
other turned about, and checks that every entry in the result appears as often
as its opposite. `0c1` and `0c3` are opposites, so they cancel. `0c1` and `0c2`
are on different axes, so they do not.

With `still`, more axes add nothing new. The Xorridors of Floors 1, 2 and 3
label the axes of ranks 2, 3 and 4. Here is the number of pairs of them for
which the law gives different bits in the two orders.

```hc
.orders (.law, .fl)^{(fl &|& fl) |& failing((.p, .q)^{(law [p, q]) = (law [q, p])}) .#};
; floors & {orders [still, _]}
# [0, 0, 0]
```

There are none, and no entry has a negative square.

**Worse, a product can be zero when neither factor is.** Take any entry `x` that
is not on the Identity's axis. Its square is 1. Multiply out `(1 + x)(1 - x)`,
and the four terms are 1, `x`, `-x` and -1. They cancel, so the product is 0.
Here it is at rank 2.

```hc
; [level [0c01, 0c], level [0c03, 0c], level [(times [still, 0c01, 0c03]), 0c]]
# [(), (), <>]
```

So a turn is needed.

## 8. Let the turn notice when Xorridors differ

We want a law under which such a product is not zero. It must turn, and its
turns must tell the axes apart. An axis is given by its label, so in this step a
Xorridor stands for the axis it labels. Suppose a Floor has just been added. Let
`e` be the Xorridor that differs in the new Contrast only. These are the
requirements.

- **The Identity never turns.** A product with the Identity on either side has
  no turn, so the Identity acts as the number 1.
- **`e` times `e` turns.** So the square of `e` is -1.
- **With `e` and one other Xorridor, the order matters.** The products of `e`
  and a Xorridor `r` in the two orders differ by a turn, unless `r` is the
  Identity.
- **With `e` and two other Xorridors, the grouping matters.** Which two are
  multiplied first changes the product, unless one of the three is the Identity,
  or two of them are the same, or one is the XOR of the other two.
- **The older Floors are left alone.** Adding a Floor does not change the turns
  between Xorridors that were already there.

The first requirement is called **Identity** and the last **Heredity**. The
second and third are what **Conjugation** asks of `e`, and the fourth is what
**Independence** asks of it. [Appendix C](#appendix-c-more-about-the-law) asks
them of the law.

![Three ways to notice the newest step.](../hc/hotel/noticing.svg)

There is such a law. It is defined by working back from the last bits. Write the
left Xorridor above the right one. Let `i` be the last bit of the upper row and
`j` the last bit of the lower row, and remove those bits from both rows. A row
is **the Identity** if every bit left in it is `0b0`, or if it has no bits left.
Then do one of four things.

- `i` and `j` are both `0b0`: do nothing.
- Only `j` is `0b1`: swap the two rows.
- Only `i` is `0b1`: turn, if the lower row is not the Identity.
- Both are `0b1`: turn, if the lower row is the Identity, and then swap the
  rows.

Repeat with the rows that are left, until no bits remain. A swap changes only
which row is the upper one in the steps that follow. The law answers `0b1` if
the number of turns was odd.

Try `0b10` with `0b01`. The last bits are `0b0` and `0b1`, so swap. That leaves
`0b0` above `0b1`, so swap again. There are no turns.

Now try the other order, `0b01` with `0b10`. The last bits are `0b1` and `0b0`,
and the lower row is left as `0b1`, which is not the Identity, so turn. That
leaves `0b0` above `0b1`, which is only a swap. There is one turn.

**The two orders give different answers.** Before this step, the value of a
product never depended on the order.

Here is the same law in HC. It is named after Arthur Cayley, for a reason given
at the end of step 9.

```hc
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
.cayley (.x, .y)^{((x |&| y) | (Walk ())).turns};
; [cayley [0b10, 0b01], cayley [0b01, 0b10]]
# [0b0, 0b1]
```

You need not follow every line. It is a fold, like `| 0b`, that goes along both
rows at once and answers `0b1` for a turn. `.apply_` says what to do with each
pair of bits that the fold feeds in, and `@` changes what is kept from one pair
to the next. It gives the two answers found above.
[Appendix C](#appendix-c-more-about-the-law) reads it line by line.

Does `e` times `e` turn on every Floor? Take any Xorridor `r`. Replace every bit
by `0b0`, which gives the Identity of its Floor, and put a `0b1` on the end.
That is `e`, one Floor up.

```hc
.newer {(_ & {_}) + [0b1] | 0b};
.alone (.law, .r)^{.e (newer (identity r)); (law [e, e]) = 0b1};
; {alone [cayley, r]} ?~ (.r Bits)
# <>
; {alone [still, r]} ?~ (.r Bits)
# ()
```

With `cayley` it always does, on every Floor. With `still` it never does. In
`newer`, `_ & {_}` lists the bits of a row, so that HC sees one more bit go on
the end of a list, and `| 0b` gathers them again.

## 9. Climb the ladder

A number of rank `r` is a row of entries. Each entry is on an axis, and the
Xorridors of Floor `r - 1` label the axes. Rank 0 only counts. From rank 1 up,
each rank answers one question about multiplication. Try to answer each before
you read on.

![Five rungs above counting.](../hc/hotel/ladder.svg)

### 9.1 Rank 1: what can be built with the Identity alone?

There is one axis, the Identity's. Each entry is +1 or -1, and the Identity
never turns. These are the integers of step 6, where the whole numbers fixed
which is which.

There are two entries, so there are four multiplications. Here they are in the
order `1 * 1`, `1 * -1`, `-1 * 1` and `-1 * -1`.

```hc
; (0b01 &|& 0b01) & {times [cayley, _ .0, _ .1]}
# [0b0, 0b1, 0b1, 0b0]
```

![All four multiplications of 1 and -1.](../hc/hotel/two-steps.svg)

Times 1, an entry stays. Times -1, it turns about, and doing that twice brings
it back. So 1 and -1 both have the square 1, and nothing at rank 1 has the
square -1.

### 9.2 Rank 2: can a square be negative?

There are two axes, labelled `0b0` and `0b1`. Apply the law to `0b1` with `0b1`.
Both last bits are `0b1`, and the lower row has no bits left, so it is the
Identity. Turn.

```hc
; times [cayley, 0c1, 0c1]
# 0c2
```

`0c1` is on the axis labelled `0b1`. Times itself, it is `0c2`, which is -1.

An entry of rank 2 is one of the four Xorridors of Floor 2, so it is one of the
four digits. `moves` is all four. Its first two are one from each axis, and the
last two are their opposites.

```hc
.moves 0c0123;
; moves = (0c0 + 0c1 + (turned 0c0) + (turned 0c1))
# <>
```

Write 1 for `0c0`. It is the Identity, and multiplying by it changes nothing.
Then `0c2` is -1, as at rank 1. Write `i` for `0c1`. The box before this one
says `i * i = -1`, and no integer has that square. `0c3` is -1 times `i`, so it
is `-i`. The digits 0, 1, 2 and 3 are the powers of `i`.

There are four entries, so there are sixteen multiplications. Take the entries
in the order 1, -1, `i`, `-i`. Here is a row for each one on the left, times all
four in that order.

```hc
; 0c0213 & {.x _; 0c0213 & {times [cayley, x, _]} | 0c}
# [0c0213, 0c2031, 0c1320, 0c3102]
```

![All sixteen multiplications of 1, -1, i and -i.](../hc/hotel/four-steps.svg)

The first two rows begin `02` and `20`. Those are the four multiplications of
rank 1. Everything else is new. Times `i` takes 1 to `i`, then to -1, then to
`-i`, and then back to 1. Times `-i` goes round the other way. Times `i` twice
is times -1.

**Which way round `i` goes is our choice.** Exchange `i` and `-i`, and it goes
the other way. In both, `i * i` is -1.

**A count at each entry.** Say a row of rank 2 has `A` entries at 1, `B` at `i`,
`C` at -1 and `D` at `-i`. Those four counts are its **Denum**, as `[p, m]` was
at rank 1. It is `A + Bi - C - Di`, with no subtraction carried out. Its
diaphoric reading is `(A - C) + (B - D)i`. So a number of rank 2 can be written
`a + bi` with integers `a` and `b`. Those are the **complex numbers** with
integer parts, also called the Gaussian integers.

```hc
.denum {.xs _; moves & {tally [xs, _]}};
.walk 0c0001111;
; [denum walk, denum (walk + 0c13)]
# [[3, 4, 0, 0], [3, 5, 0, 1]]
```

`walk` has three entries at 1 and four at `i`. Join `i` and `-i` to it, and the
Denum is another one. Both have the diaphoric reading `3 + 4i`.

![The Denum changes, and the point does not.](../hc/hotel/detour.svg)

**Why must it be -1?** The label `0b1` composed with itself is the Identity, so
`i * i` is on the axis of 1 and -1. Multiplying by 1 changes nothing, so this is
the only product that the sign rule leaves open, and the turn decides it. Under
`still` it is 1. Step 8 asked the law to notice `e` by itself, so `cayley`
turns, and it is -1. Here is `(1 + i)(1 - i)` under each.

```hc
; [still, cayley] & {denum (times [_, 0c01, 0c03])}
# [[1, 1, 1, 1], [2, 1, 0, 1]]
```

Under `still` the product resolves to 0, and neither factor does. Under `cayley`
it resolves to 2.

![The label gives the axis, and the law gives the end.](../hc/hotel/sign-rule.svg)

### 9.3 The conjugate swaps the names `i` and `-i`

`i` is a number whose square is -1. But so is `-i`.

```hc
; [times [cayley, 0c1, 0c1], times [cayley, 0c3, 0c3]]
# [0c2, 0c2]
```

Nothing tells the two apart but their names, and we gave them those. So swap the
two names, and leave 1 and -1 alone. What was `a + bi` is now `a - bi`, which is
called the **conjugate** of `a + bi`.

![Swap the names i and -i, and that is the conjugate.](../hc/hotel/conjugate.svg)

Does it change any multiplication? `breaks` takes a change and a row of entries.
It counts the products of two of those entries that come out differently after
the change. There are 16 products to try.

```hc
.conjugate {_ & {.p _; (0b1 ~ (axis p)) ? {turned p} : {p}} | (0 _)};
.breaks (.f, .es)^{(es &|& es) |& failing((.p, .q)^{(f (times [cayley, p, q])) = (times [cayley, f p, f q])}) .#};
; conjugate moves
# 0c0321
; breaks [conjugate, moves]
# 0
```

It changes none: **the conjugate of a product is the product of the
conjugates.** `0b1 ~ (axis p)` asks whether the label of `p`'s axis has a `0b1`
in it, which is so exactly when it is not the Identity. So `conjugate` turns
every entry that is not on the axis of 1 and -1, and it works at every rank.

Now swap the names 1 and -1 instead. Those two can be told apart, since
multiplying by 1 changes nothing. All 16 products break.

```hc
.flip-identity {_ & {.p _; (0b1 ~ (axis p)) ? {p} : {turned p}} | (0 _)};
; breaks [flip-identity, moves]
# 16
```

So on the axis of 1 and -1 the orientation is fixed. On the axis of `i` it is
**our choice**. We wrote `i` for the entry with the first bit `0b0`, and the
**opposite choice** is as good. With the choice made, the first bit of an entry
is its **sign bit**.

### 9.4 Two ways to multiply

Now there are two ways to multiply a number by another.

- **Ordinary multiplication** takes them both as they are.
- **Conjugate multiplication** takes the conjugate of the second one first.

```hc
.ordinary (.xs, .ys)^{times [cayley, xs, ys]};
.conjugated (.xs, .ys)^{times [cayley, xs, conjugate ys]};
; 0c0213 & {.x _; 0c0213 & {ordinary [x, _]} | 0c}
# [0c0213, 0c2031, 0c1320, 0c3102]
; 0c0213 & {.x _; 0c0213 & {conjugated [x, _]} | 0c}
# [0c0231, 0c2013, 0c1302, 0c3120]
```

![Every entry times itself is 1, once the second is conjugated.](../hc/hotel/two-ways.svg)

Look down the diagonal, where each entry is multiplied by itself. The ordinary
squares are 1, 1, -1 and -1. The conjugate ones are all 1.

A size should not care which entry it is the size of. Ordinary multiplication
does care, since it tells `i` from 1. Conjugate multiplication does not.

### 9.5 Conjugate multiplication gives the magnitude

First, a way to read a number off its row. `part` reads the integer on one axis:
of the entries on the axis `r`, how many have the first bit `0b0`, less how many
have `0b1`. `point` reads both, so it is `[a, b]` for `a + bi`.

```hc
.part (.xs, .r)^{(tally [xs, 0b0 + r]) - (tally [xs, 0b1 + r])};
.point {[part [_, 0b0], part [_, 0b1]]};
; point walk
# [3, 4]
```

Multiply `3 + 4i` by itself in both ways. Then swap the names `i` and `-i`, and
do it again.

```hc
; [walk, conjugate walk] & {point (ordinary [_, _])}
# [[-7, 24], [-7, -24]]
; [walk, conjugate walk] & {point (conjugated [_, _])}
# [[25, 0], [25, 0]]
```

The ordinary square depends on the names. The conjugate one does not, and it has
no part at `i`. That is so for every number:

- The swap turns a number into its conjugate, and its conjugate into the number.
  So it leaves their product as it was, since order does not matter at rank 2.
- The swap also turns the part at `i` into its opposite.
- A part that is its own opposite is 0. **So the product has no part at `i`, and
  is an integer.**

Here is where the 25 comes from. `3 + 4i` has 7 entries, so the product is a
square of 7 by 7 encounters, as in step 5. Its Denum counts them by where they
land: at 1, `i`, -1 and `-i`.

```hc
; denum (conjugated [walk, walk])
# [25, 12, 0, 12]
```

| Block         | Encounters   | Where they land |
| ------------- | ------------ | --------------- |
| 1 with 1      | `3 * 3 = 9`  | 1               |
| `i` with `-i` | `4 * 4 = 16` | 1               |
| `i` with 1    | `4 * 3 = 12` | `i`             |
| 1 with `-i`   | `3 * 4 = 12` | `-i`            |

The two blocks of 12 have opposite signs, so they cancel. What is left is
9 + 16. In symbols, `(a + bi)(a - bi)` is `a * a + b * b`.

![The two blocks of 12 cancel, and 9 + 16 is left.](../hc/hotel/forty-nine.svg)

**That sum of two squares is the squared magnitude of `a + bi`.** Its square
root is the **magnitude**. The squared magnitude of `3 + 4i` is 25, and its
magnitude is 5. A sum of two squares is never negative, and it is 0 only when
both parts are 0. So only the number 0 has the magnitude 0.

The magnitude belongs to the number, and not to the row that writes it. The
total of 49 encounters belongs to the row. Write `3 + 4i` with a longer row, and
the total is another one.

```hc
.squared {part [conjugated [_, _], 0b0]};
.longer (walk + 0c13);
; [walk, longer] & {[point _, (conjugated [_, _]).#, squared _]}
# [[[3, 4], 49, 25], [[3, 4], 81, 25]]
```

**Magnitudes multiply.** The squared magnitude of `x * y` is `x * y` times its
conjugate. The conjugate of a product is the product of the conjugates. So that
is `x` times its conjugate, times `y` times its conjugate, which is the product
of the two squared magnitudes. `walks` holds 21 rows of rank 2 to try this on:
the empty row, the four entries, and every row of two entries. It holds for all
441 pairs of them.

```hc
.walks ([0c] + (moves & {_}) + ((moves &|& moves) & {(_ .0) + (_ .1)}));
; (walks &|& walks).#
# 441
; (walks &|& walks) |& failing((.xs, .ys)^{(squared (ordinary [xs, ys])) = ((squared xs) * (squared ys))}) .#
# 0
```

### 9.6 Conjugate multiplication gives the angle

A number with itself gave the magnitude. Now take the conjugate product of two
different numbers, `u` with `v`. It can have a part at `i`. Take `steep`, which
is `1 + 3i`, with `shallow`, which is `2 + i`.

```hc
.steep 0c0111;
.shallow 0c001;
; point (conjugated [steep, shallow])
# [5, 5]
; [squared steep, squared shallow, squared (conjugated [steep, shallow])]
# [10, 5, 50]
```

By hand, `(1 + 3i)(2 - i)` is `2 - i + 6i + 3`, which is `5 + 5i`.

![The angle from 2 + i to 1 + 3i is the angle from 1 to 5 + 5i.](../hc/hotel/angle.svg)

Magnitudes multiply, so we already know the magnitude of the product. It is the
magnitude of `u` times the magnitude of `v`. Divide the product by it. What is
left is the **angle** from `v` to `u`. It is two numbers whose squares add to 1.

- The part at 1, divided, is the **cosine** of the angle.
- The part at `i`, divided, is the **sine** of the angle.

Here both are 5 divided by the square root of 50. The cosine and the sine are
equal and positive, so the angle is 45 degrees.

**This is why the magnitude comes first.** Without it there is nothing to divide
by. The number 0 has the magnitude 0, so it has no angle.

Now swap the names `i` and `-i`, or take the angle from `u` to `v` instead.

```hc
; [conjugated [conjugate steep, conjugate shallow], conjugated [shallow, steep]] & {point _}
# [[5, -5], [5, -5]]
```

Either one keeps the cosine and changes the sign of the sine. So the size of an
angle does not depend on our choice of `i`, and its direction does.

The squares of the cosine and the sine add to 1 when the squares of the two
parts add to the product of the squared magnitudes. That holds for all 441
pairs.

```hc
; (walks &|& walks) |& failing((.xs, .ys)^{.at (point (conjugated [xs, ys])); ((at .0 * (at .0)) + (at .1 * (at .1))) = ((squared xs) * (squared ys))}) .#
# 0
```

### 9.7 Times `i` is a quarter turn

Multiply a number `w` by `z`, in the ordinary way. What is the angle from `w` to
`z * w`? Take the conjugate product of `z * w` with `w`. It is `z`, times `w`
times its conjugate, and that is `z` times the squared magnitude of `w`. So the
angle is the one from 1 to `z`, whatever `w` is.

**Multiplying by a number turns by its angle, and scales by its magnitude.**

The four entries have the magnitude 1, so they only turn. Here is each of them
times `3 + 4i`, compared with `3 + 4i`, in the order 1, -1, `i`, `-i`.

```hc
; 0c0213 & {point (conjugated [ordinary [_, walk], walk])}
# [[25, 0], [-25, 0], [0, 25], [0, -25]]
```

Divide each by 25, for the cosine and the sine. Times 1 is no turn, and times -1
is a half turn. Times `i` has the cosine 0 and the sine 1. **That is a quarter
turn, or 90 degrees.** Times `-i` is a quarter turn back. Two quarter turns are
a half turn, and that is `i * i = -1`.

Plot `a + bi` at the point `(a, b)`, and join it to `(0, 0)`.

```hc
; point (ordinary [0c1, walk])
# [-4, 3]
```

![Times i, the walk makes a quarter turn.](../hc/hotel/plane.svg)

### 9A. Interlude: Pythagoras' theorem

The magnitude of `3 + 4i` is 5, so `(3, 4)` is at distance 5 from `(0, 0)`.

Take the conjugate product of two numbers, and keep the part that is at 1. Call
that `across`. For `a + bi` and `c + di` it is `a * c + b * d`, which is called
the dot product. Take two numbers, neither of them 0. **They are at right angles
when `across` of them is 0,** since then the cosine is 0.

```hc
.across (.xs, .ys)^{part [conjugated [xs, ys], 0b0]};
; [across [walk, walk], across [walk, times [cayley, 0c1, walk]]]
# [25, 0]
```

`3 + 4i` with itself gives 25. With its quarter turn, `-4 + 3i`, it gives 0. So
a number and its quarter turn are at right angles.

Now add two numbers `u` and `v`. Adding joins the two rows. The squared
magnitude of `u + v` is `u + v` times its conjugate, and that is four products.
Two of them are `u` with its own conjugate and `v` with its own. The other two
are mixed, and they have the same part at 1, which is `across`. So:

> the squared magnitude of `u + v` is the squared magnitude of `u`, plus the
> squared length of `v`, plus twice `across` of `u` and `v`.

When `u` and `v` are at right angles, the last term is 0. **Then the squared
magnitude of the sum is the sum of the squared magnitudes. That is Pythagoras'
theorem,** for the triangle with the sides `u`, `v` and `u + v`.

```hc
.quarter (times [cayley, 0c1, walk]);
; [squared walk, squared quarter, squared (walk + quarter), point (walk + quarter)]
# [25, 25, 50, [-1, 7]]
```

The triangle has its corners at `(0, 0)`, `(3, 4)` and `(-1, 7)`. Two sides have
the squared magnitude 25, and they are at right angles. The third has 50.

![A walk, its quarter turn, and the two joined.](../hc/hotel/pythagoras.svg)

**Counted.** Two things hold in all 441 pairs of `walks`.

- A quarter turn of both numbers leaves `across` as it was. So rotating changes
  no length and no right angle.

- The squared magnitude of a sum is the two squared magnitudes, plus twice
  `across`.

```hc
; (walks &|& walks) |& failing((.xs, .ys)^{(across [times [cayley, 0c1, xs], times [cayley, 0c1, ys]]) = (across [xs, ys])}) .#
# 0
; (walks &|& walks) |& failing((.xs, .ys)^{(squared (xs + ys)) = (((squared xs) + (squared ys)) + (2 * (across [xs, ys])))}) .#
# 0
```

Compare this plane with the Rooms of a Floor. No Room comes first, and none is a
centre. This plane has a centre, and it was not chosen: the number 0. It has
lengths and right angles, and multiplying by a number rotates and scales it. So
far it holds only the points with integer coordinates.

### 9.8 Rank 3: does the order of the factors matter?

There are four axes, labelled by the Xorridors of Floor 2, and three of them are
not the Identity's. From each of those take the entry that begins with `0b0`.
Write `i` for the one on the axis `0b10`, `j` on `0b01` and `k` on `0b11`. The
`i` of rank 2 was on the axis `0b1`. That label gains a `0b0` at the end, since
it does not differ in the new Contrast. The new axis is the one of `j`, and its
label is the `e` of step 8. On each of the three, which entry has the sign bit
`0b0` is a choice of orientation, as it was for `i`. So rank 3 has three
choices.

An entry of three bits is a digit after `0o`. The sign bit is worth 4.

| Digit | `0o0` | `0o1` | `0o2` | `0o3` | `0o4` | `0o5` | `0o6` | `0o7` |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| Entry | 1     | `j`   | `i`   | `k`   | -1    | `-j`  | `-i`  | `-k`  |

```hc
; [times [cayley, 0o2, 0o1], times [cayley, 0o1, 0o2]]
# [0o3, 0o7]
```

These are the two products worked out in step 8. `i * j` is `k`, and `j * i` is
`-k`. A multiplication in which the order never matters is called
**commutative**, and this one is not. These numbers are the **quaternions**,
which William Rowan Hamilton found in 1843. They are used to compute rotations
in three dimensions.

![Round the triangle one way, and the other way.](../hc/hotel/order.svg)

At rank 2 the opposite choice changed no product. Here one opposite choice does.
Write `j` for the other entry on its axis, which is `0o5`, and keep `i` and `k`.

```hc
; [turned 0o1, times [cayley, 0o2, turned 0o1]]
# [0o5, 0o7]
```

Now `i * j` is `-k`. That is what `j * i` was. It is the same multiplication,
with the factors in the other order.

`conjugate` makes all three opposite choices at once. It sends `i`, `j` and `k`
to `-i`, `-j` and `-k`. Take the conjugate of `i * j`, and compare it with the
product of the conjugates in each order.

```hc
; conjugate (times [cayley, 0o2, 0o1])
# 0o7
; [times [cayley, conjugate 0o2, conjugate 0o1], times [cayley, conjugate 0o1, conjugate 0o2]]
# [0o3, 0o7]
```

The conjugate of `i * j` is `-k`. The conjugates in the same order give `k`, and
in the other order they give `-k`. At rank 2 the order did not matter, so this
did not show. From rank 3 up, the conjugate of a product is the product of the
conjugates in the other order.

Count again the pairs of Xorridors for which the order matters, on Floors 1, 2
and 3. They label the axes of ranks 2, 3 and 4.

```hc
; floors & {orders [cayley, _]}
# [0, 6, 42]
```

The order matters exactly when the two Xorridors are different and neither is
the Identity. Floor 2 has three Xorridors that are not the Identity. Each can be
paired with two others, and `3 * 2` is 6. Floor 3 has seven, and `7 * 6` is 42.

### 9.9 Rank 4: does the grouping matter?

For the numbers you know, `(2 * 3) * 4` and `2 * (3 * 4)` are equal, so the
brackets can be left out. A multiplication like that is called **associative**.
The multiplication of rank 4 is not. It has eight axes, labelled by the
Xorridors of Floor 3. An entry of four bits is a digit after `0x`. The digits
after 9 are `a` to `f`, and `0xf` is `0b1111`.

```hc
; times [cayley, (times [cayley, 0x4, 0x2]), 0x1]
# 0x7
; times [cayley, 0x4, (times [cayley, 0x2, 0x1])]
# 0xf
```

These are on the axes `0b100`, `0b010` and `0b001`. In the same order, they land
on the axis `0b111` with one sign or the other, depending on which two are
multiplied first. Apply the law to the last product of the second line, `0b100`
with `0b011`. The last bits say swap, and that leaves `0b01` above `0b10`. That
is `j * i`, which turns. These numbers are the **octonions**. `groups` counts
the ordered triples of Xorridors for which the grouping matters.

```hc
.regroup (.law, .x, .y, .z)^{.p (0b0 + x); .q (0b0 + y); .r (0b0 + z);
  (meet [law, (meet [law, p, q]), r]) = (meet [law, p, (meet [law, q, r])])
};
.groups (.law, .fl)^{((fl &|& fl) &|& fl) |& failing{regroup [law, _ .0 .0, _ .0 .1, _ .1]} .#};
; [groups [cayley, floor2], groups [cayley, floor3]]
# [0, 168]
```

There are none among the Xorridors of Floor 2, so the numbers of rank 3 are
associative. There are 168 among the Xorridors of Floor 3, for the numbers of
rank 4.

**Where does 168 come from?** It is on the Fano plane of step 4. Choose a first
point, in 7 ways. Choose a different second point, in 6 ways. Choose a third
that is not on the line through those two, in 4 ways. `7 * 6 * 4` is 168. The
grouping matters exactly when the three points do not lie on one line.

![Grouping matters for three points not on one line.](../hc/hotel/grouping.svg)

### 9.10 Rank 5: can a product be zero when neither factor is?

Through rank 4 it cannot. That is what lets you cancel a factor from both sides
of an equation. The reason has two parts.

**First part: a sum of squares.** Multiply a number of any rank by its
conjugate. Two facts about Xorridors decide what comes out.

- An entry that is not on the Identity's axis has the square -1. `squares`
  counts the labels on a Floor for which that fails.
- Two entries on different axes, neither of them the Identity's, give opposite
  signs in the two orders. `orders` counted the pairs for which the order
  matters. On a Floor of `n` Xorridors there are `(n - 1) * (n - 2)` pairs of
  different Xorridors that are not the Identity, so the box subtracts that.

Both come to 0 on Floors 1 to 4, which is a count. `hc/hotel.hc` asks both facts
of every Floor, and HC answers `<>`.

```hc
.squares {_ |& failing{(cayley [_, _]) = ((0b1 ~ _) ? 0b1 : 0b0)} .#};
; [floor1, floor2, floor3, floor4] & {[squares _, (orders [cayley, _]) - ((_.# - 1) * (_.# - 2))]}
# [[0, 0], [0, 0], [0, 0], [0, 0]]
```

So in the product with the conjugate, every part off the Identity's axis
cancels. What is left is on that axis, and it is the sum of the squares of the
parts. For `1 + 2i + 3j + k` it is `1 + 4 + 9 + 1`.

```hc
.sample 0o0221113;
; floor2 & {part [times [cayley, sample, conjugate sample], _]}
# [15, 0, 0, 0]
```

Call that sum the squared magnitude, as at rank 2. A sum of squares is 0 only
when every part is 0. So only the number 0 has the squared magnitude 0. This
part holds at every rank, and it is the same under every opposite choice, since
an opposite choice changes the sign of a part and not its square.

**Second part: the squared magnitude of a product.** Through rank 4, the squared
magnitude of a product is the product of the squared magnitudes. For rank 2 it
was counted above. For ranks 3 and 4 it is the four-square identity of Euler and
the eight-square identity of Degen. `hc/hotel.hc` asks both of every two
numbers, and HC answers `<>`. **Hurwitz's theorem** says that such a rule exists
only for sums of 1, 2, 4 or 8 squares, which are ranks 1 to 4.

Put the two parts together. If neither factor is 0, neither squared magnitude
is 0. Then the squared magnitude of the product is not 0, so the product is
not 0.

At rank 5 the first part still holds, and the second fails. An entry of five
bits is a digit after `0v`. The digits after 9 are `a` to `v`, and `0vv` is
`0b11111`.

```hc
.first 0v85;
.second 0va7;
; times [cayley, first, second]
# 0vifv2
; times [cayley, first, second] & {axis _}
# [0b0010, 0b1111, 0b1111, 0b0010]
; level [(times [cayley, first, second]), 0v]
# <>
; [first, second, times [cayley, first, second]] & {part [times [cayley, _, conjugate _], 0b0000]}
# [2, 2, 0]
```

Each of the two numbers has two entries on two different axes, so nothing in it
cancels, and it is not zero. But their product has two entries on the axis
`0b0010` and two on `0b1111`, with opposite signs, so each pair cancels and the
product is zero. Each factor has the squared magnitude 2, and the product has 0
and not 4. Such numbers are called **zero divisors**. So among the numbers of
rank 5, the **sedenions**, you cannot solve an equation by factoring.

![Four encounters cancel in pairs, and nothing is left.](../hc/hotel/zero-divisors.svg)

### 9.11 The ranks together

| Rank | Possible entries | Usual name                         | What is new               |
| ---- | ---------------- | ---------------------------------- | ------------------------- |
| 0    | 1                | whole numbers                      | counting                  |
| 1    | 2                | integers                           | opposites cancel          |
| 2    | 4                | complex numbers with integer parts | `i * i = -1`, and a plane |
| 3    | 8                | quaternions                        | not commutative           |
| 4    | 16               | octonions                          | not associative           |
| 5    | 32               | sedenions                          | zero divisors             |

The possible entries at rank `r` are the Xorridors of Floor `r`. The shortest
row for zero is the empty one, at every rank.

**Numbers of different ranks add.** An integer is also a complex number. To read
a row of rank 1 at rank 2, put a `0b0` on the end of each entry. That keeps it
on the Identity's axis. Then `0b0` becomes `0c0`, which is 1, and `0b1` becomes
`0c2`, which is -1. No entry is lost, and no entry lands at `i` or `-i`. This is
called **uprank**.

```hc
.lifted {(_ & {_ + 0b0} | 0b) (0c.<>)};
; [lifted 0b001, denum (lifted 0b001)]
# [0c002, [2, 0, 1, 0]]
; [point ((lifted 0b001) + walk), point (times [cayley, lifted 0b001, walk])]
# [[4, 4], [3, 4]]
```

`0b001` is the integer 1, and `(0c.<>)` writes a row in digits of two bits.
`walk` is `3 + 4i`. Their sum is `4 + 4i` and their product is `3 + 4i`.

![An integer can join a walk in the plane.](../hc/hotel/uprank.svg)

**The Denum is the number.** A sum, a product, a conjugate and an uprank each
need only the Denums of the rows they are made from, and not the order of the
entries. So a number can be kept as its Denum alone.

**HC keeps numbers this way.** It comes with a `Denum` that holds the counts and
never the row. It counts the entries of the row it is given, and reads the rank
from the digits.

```hc
KD <- './hc/denum.hc';
.Denum (KD.Denum);
.z (Denum walk);
; [z & {_}, z.##, z.####]
# [[3, 4, 0, 0], 7, [3, 4]]
; [(z * (z.conjugate ())) & {_}, (z * (z.conjugate ())).##, (z * (z.conjugate ())).####]
# [[25, 12, 0, 12], 49, [25, 0]]
; [((Denum 0b001) + z) & {_}, ((Denum 0b001) * z).####, (z * (Denum 0c)).##]
# [[5, 4, 1, 0], [3, 4], 0]
```

The first line brings in a file that comes with HC, and the second takes the
name `Denum` from it. `& {_}` lists the counts a Denum holds. `.##` is its
natural reading and `.####` is its diaphoric reading. `+` joins, `*` multiplies
under `cayley`, and both uprank first when the ranks differ. `0c` is the row of
no entries, which is zero, and 7 times 0 has no entries. These are the numbers
this page found on rows.

This sequence is known. It is the **Cayley-Dickson construction**, named after
Arthur Cayley and Leonard Dickson. There, a number of one rank is a pair of
numbers of the rank below, and from rank 2 up one formula says how pairs
multiply:

```text
(a, b)(c, d) = (ac - d*b, da + bc*)
```

The star is the conjugate: it flips the sign of every part that is not on the
Identity's axis. The four terms of the formula are the four cases of the law in
step 8. So the Hotel reaches the same numbers, starting from "same or
different?".

## 10. The numbers are a shadow of the Hotel

A Xorridor is a row of bits, so it has a value, as in step 6. Call that value
its **shadow**. A Floor is all the rows of one length, so `census` from step 7
counts how many of its Xorridors have each shadow.

```hc
.shadow {value _};
; floor3 & {shadow _}
# [3, 1, 1, -1, 1, -1, -1, -3]
; [floor0, floor1, floor2, floor3, floor4] & {census _}
# [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]]
```

That is Pascal's triangle again, one row for each Floor.

![The Floors stack up as Pascal's triangle.](../hc/hotel/shadows.svg)

So the shadow keeps how many Contrasts differ, and forgets which ones. **Forget
which Contrast is which, and the shadow is all that is left of a Xorridor.**

**The reading respects construction.** The value of a concatenation is the sum
of the values, and the value of a cartesian product is the product. That was
step 6.

**It does not respect composition.** Here are two Xorridors with the same
shadow. One differs in the second Contrast only, and the other in the first
only. Compose each with `0b100`, and the shadows differ.

```hc
; [shadow 0b010, shadow 0b100]
# [1, 1]
; [shadow (0b010 +^ 0b100), shadow (0b100 +^ 0b100)]
# [-1, 3]
```

So the shadow of a composition cannot be worked out from the two shadows. The
integer 1 does not tell those two Xorridors apart, and the Hotel does.

![Two Xorridors with one shadow part when composed.](../hc/hotel/forgotten.svg)

Arithmetic is what steps 5 and 6 keep of the Hotel, and the algebra of step 4 is
what they lose. Every integer is the value of some row, and the integers do not
give back the Hotel. **The numbers are a shadow of the Hotel.**

### Is it an absolute shtuka?

We started with "same or different?", which is not a number. Counting a list
gave the whole numbers, and letting opposites cancel gave the integers. Letting
the turn notice gave the rest. That is why we think this is an absolute shtuka:
a structure that comes before the whole numbers and gives them. It is our best
guess, and this page does not settle it.

Mathematicians will ask for more. The word comes from Vladimir Drinfeld, who in
the 1970s defined shtukas for number systems that behave much like the whole
numbers, such as polynomials with coefficients in a finite field. An absolute
shtuka would do the same for the whole numbers themselves. Drinfeld's shtukas
come with a map called **Frobenius**, which belongs to a prime number. A shtuka
is nearly the same as its own image under that map, and differs from it only at
a few chosen places. Nobody has yet found that map in the Hotel, or matched the
Hotel to it for every prime.

If you know how, or know why it cannot be done, please tell us.

## Where to go next

The
[white paper](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/41ddecb49869f13562328c9db4b3a6b0b4ed0df58dbb28a4e0a8fd7e7454af9e/final/shtuka-white-paper.md)
takes the shadows further, and says where the question came from.

This page follows [`hc/hotel.hc`](../hc/hotel.hc), which builds the same things
tersely, in the same ten steps and with the same names. It also has several
things this page only mentions:

- the Rooms of two Hotels, and what their Xorridors are, in step 5,
- a way to cancel opposites one at a time that uses no number, in step 6,
- a trial of all 16 possible rules for two bits, which picks out XOR, in step 6,
- the Cayley-Dickson formula written out on pairs of integers, in step 9,
- the case that `cayley` is the only law that meets the requirements, in its
  appendix A,
- more wrong laws, and what catches each, in its appendix B.

Run it yourself with `deno task hc hc/hotel.hc -t`. It takes a few minutes. It
prints a line for each claim and a summary at the end, and it should report no
failures. One claim is marked unimplemented: that `cayley` is the only law that
meets the requirements, on every Floor. That is a **conjecture**. HC has tried
every law on Floor 2, and the file argues the rest in symbols, but HC cannot
settle the claim itself yet. The other claims should pass.

The appendices below are for looking things up. The steps above do not need
them.

## Appendix A: the signs in one place

| Sign                           | What it means                                                   |
| ------------------------------ | --------------------------------------------------------------- |
| `.x 5;`                        | give the name `x` to 5                                          |
| `@x 6`                         | inside a function, change what an outer `x` holds               |
| `<>`, and `()` or `[]`         | yes, and no; `<>` and `[]` are also the two states              |
| `0b0`, `0b1`                   | the two bits; `0b011` is a row of three, `0b` of none           |
| `0c13`, `0o7`, `0xf`, `0vv`    | rows whose digits are entries of two, three, four and five bits |
| `xs (0c.<>)`                   | the bits of `xs`, written in digits of two                      |
| `Denum 0c13`, `d.##`, `d.####` | HC's Denum of a row of two-bit entries, and its two readings    |
| `[1, 2]`, `[]`                 | a list, and an empty list                                       |
| `xs .0`, `xs.#`                | the first member of `xs`, and how many it has                   |
| `{_ * 2}`                      | a function; `_` is whatever it is given                         |
| `.a^{a * 2}`                   | the same function, with its input named                         |
| `(.a, .b)^{a - b}`             | a function of two inputs                                        |
| `test ? this : that`           | `this` if the test is yes, and otherwise `that`                 |
| `x = y`                        | are they the same?                                              |
| `x.!`                          | the opposite of `x`, and for a row, of each of its bits         |
| `x - y`                        | the difference between two numbers                              |
| `x +^ y`                       | XOR: `0b1` if two states or bits differ, place by place in rows |
| `x +& y`                       | `0b1` where both are                                            |
| `x + y`                        | add two numbers, or join two lists or two rows                  |
| `<0b0, 0b1>`                   | a **schema**, which lists what is allowed                       |
| `<[T]>`                        | the schema of a list of `T`s, of any length                     |
| `x ~ T`                        | is `x` allowed by the schema `T`, or a member of a list         |
| `{claim} ?~ (.x T)`            | does the claim hold of every `x` that `T` allows?               |

`x +| y` is `0b1` where either bit is. `x .< y` and `x .> y` ask whether `x` is
less or more than `y`, and `p : q` is "p or q". A branch in braces runs only if
it is chosen.

Six signs work on whole lists, and on rows. Each line here ends with the name
programmers use.

```hc
; [1, 2, 3] & {_ * 2} # map
# [2, 4, 6]
; [1, 2, 3] |& {_ .< 3} # filter
# [1, 2]
; [1, 2] &|& [3, 4] # cartesian product
# [[1, 3], [1, 4], [2, 3], [2, 4]]
; [1, 2] |&| [3, 4] # zip
# [[1, 3], [2, 4]]
; [1, 2] &| {[_, _ * 10]} # flat map
# [1, 10, 2, 20]
; [0b0, 0b1, 0b1] | 0b # fold
# 0b011
```

## Appendix B: how HC knows

Every check on this page builds something, looks at it, and writes down what it
saw. HC's word for that is to **vact**. A fact that has been vacted is Verified
As Constructively True. The fact is as wide as what was built, and that gives
two ways to vact.

**Counted.** Build a list of cases, run a test on each, and count the ones that
fail.

```hc
; [1, 2, 3, 4] |& failing{_ .< 3}
# [3, 4]
; [1, 2, 3, 4] |& failing{_ .< 3} .#
# 2
```

A count of 0 is a fact about the cases in the list, and says nothing about any
other case. A test that says neither yes nor no has no opposite, so the answer
is an error and not a count.

**Asked.** Write a claim in braces, then `?~`, then the names it is about, each
with its schema. HC answers `<>` when the claim always holds, and `()` when it
never does. When it holds of some values and not of others, HC answers
`$!.sometimes`, and shows one of each. When HC cannot tell, it says so, with
`$!.unsettled`. It never guesses.

HC does not try the values one after another. It works as you do in algebra. You
know that `x + x` is `2x` without trying a single number, because you know what
`+` means. HC reads the claim, and the definitions it uses. Four kinds of thing
are read on this page.

**A sign of HC's own.** The two states and the two bits are part of HC, and so
are `.!` and `+^`. HC knows that the opposite of a state is the other one, and
the schema says there is no third.

**A list of any length.** A Xorridor is made one place at a time, by a zip and a
map. So HC looks at one place and lets it stand for any place, as a letter in
algebra stands for any number. At that place, the claim about `opposite` in step
3 is the claim about two states in step 1.

**A count.** Nobody knows how many bits `xs` has. So HC writes a letter for how
often `0b0` occurs in it, and another for `0b1`, as 6.5 does with `p` and `m`. A
sum of rows adds the letters, and a product multiplies them. Two counts are
equal for all rows when the algebra makes them one expression.

**A fold.** The law of step 8 does the same thing at every bit, so a claim about
it can be settled by **induction** on the length of the rows. Show it for empty
rows. Show that if it holds for a row, it holds for that row with one more bit.
Then it holds for every row, however long.

## Appendix C: more about the law

**Reading `cayley`.** The rule in step 8 starts at the last bit and works back.
HC starts at the first bit and works forward. It has not seen the later bits, so
it does not know which row will be the upper one. So `Walk` keeps two answers as
it goes: `turns`, for the rows as they are, and `swapped`, for the rows the
other way round. It also keeps whether each row has differed from the Identity
yet.

The zip hands over one bit from each row, `i` from the upper and `j` from the
lower. The line for `turns` is all four cases. There is a turn only when `i` is
`0b1`, and then only if the lower row is not the Identity, or the other way
about when `j` is `0b1` too. After that `j` says whether the rows before it were
swapped, and so which of the two earlier answers to go on from. The line for
`swapped` is the same, with the two rows exchanged.

Here is the whole law on Floor 2. Each row is a left Xorridor, and each column a
right one, in the order `0b00`, `0b01`, `0b10`, `0b11`. The first row and the
first column are the Identity, and they never turn.

![Two Xorridors go in, and one turn comes out.](../hc/hotel/turn-fold.svg)

```hc
; floor2 & {.x _; floor2 & {cayley [x, _]}}
# [[0b0, 0b0, 0b0, 0b0], [0b0, 0b1, 0b1, 0b0], [0b0, 0b0, 0b1, 0b1], [0b0, 0b1, 0b0, 0b1]]
```

**Asked of every Floor.** Step 8 asked whether `e` times `e` turns.
`hc/hotel.hc` asks every other requirement in the same way, and `cayley` meets
them all.

**Is it the only one?** Appendix A of `hc/hotel.hc` is about this question, and
it is the hardest part of the file. In outline, it does three things.

1. It writes three other laws. Each one is allowed when a requirement is left
   out or made weaker. So the list cannot be shortened.
2. It tries every one of the 512 laws on Floor 2 for which the Identity never
   turns. Two pass. They are one law written two ways: exchange the two orders
   at any one Xorridor, and either becomes the other.
3. It argues, with symbols in place of Xorridors, that the same holds on every
   Floor. HC checks the bookkeeping of that argument. It does not check the
   reasoning that ties the steps together. So on every Floor this is still a
   conjecture, and the file says so.

**Is it the Cayley-Dickson construction?** The four cases of the law are asked,
of every Floor. The comparison with the Cayley-Dickson formula is counted, on
every pair of Xorridors through Floor 4. The step from the four cases to the
formula, on every Floor, is an argument written out in the file, and HC does not
check it.

## Appendix D: checking the checks

A test that cannot fail tells you nothing. So `hc/hotel.hc` ends with
**controls**. Each is a law that is wrong in a known way, and each must be
caught by a check.

You have seen one already. `still` never turns, and `alone` answered `()` for
it. Here is another. `marked` is Clifford's law, which belongs to a different
family of number systems. It never swaps the rows. And it does not ask whether
the lower row has any `0b1`, but whether it has an odd number of them.

![Two laws on Floor 3, side by side.](../hc/hotel/two-laws.svg)

```hc
.Clifford {[
  .turns 0b0; .right-odd 0b0;
  .apply_ (.i, .j)^{
    .t turns; .r right-odd;
    @turns ((i +& (j +^ r)) +^ t);
    @right-odd (r +^ j)
  }
]};
.marked (.x, .y)^{((x |&| y) | (Clifford ())).turns};
; floors & {(_ &|& _) |& failing{(marked _) = (cayley _)} .#}
# [0, 0, 16]
; [groups [marked, floor3], groups [cayley, floor3]]
# [0, 168]
```

The two laws are the same on Floors 1 and 2, and they differ on Floor 3. Under
Clifford's law the grouping never matters there. A set of checks that could not
tell these two laws apart would settle nothing.
