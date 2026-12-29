# Shannon's Hotel

## Is all of mathematics a shadow of constructive states?

Start with something that has two states. Never ask which state it is in. Ask
only whether two of them are in the same state or in different states.

**That question, asked again and again, is enough to build the whole numbers.**
It then gives the integers, with the reason that a negative times a negative is
positive. It gives a square root of -1, and with it a plane that has right
angles and Pythagoras' theorem. Above that come number systems where `ab` and
`ba` can differ, then where `(ab)c` and `a(bc)` can differ, and then where two
numbers that are not zero can multiply to zero. No number is assumed at the
start, and no length.

So numbers may not be where mathematics begins. They may be a **shadow**: what
is left of a larger structure when part of it is forgotten. Mathematicians call
a structure that would lie beneath the whole numbers in this way an **absolute
shtuka**. _Shtuka_ is Russian for "thing".

**We think the structure on this page is one. You are about to build it.** It is
called Shannon's Hotel. Its parts are called Rooms, Floors and Xorridors, and
each is defined where it first appears.

The whole construction rests on one fact. Change the state of both things, and
the answer to "same or different?" does not change. So the answer does not
depend on which state is which.

Everything in the boxes on this page has been run. That the Hotel is an absolute
shtuka is our claim, and there is no agreed definition to settle it by.
[When you have built it](#so-is-it-a-shtuka), judge for yourself.

You need school algebra and no programming. The boxes hold a language called HC,
which does the building. In a box, a line that begins with `;` asks something,
and the line after it, which begins with `#`, is what HC answered. Each new sign
is explained where it first appears. If you forget one, look in
[Appendix A](#appendix-a-the-signs-in-one-place).

## 1. A Contrast has two states

A **Contrast** is a thing with two states. It can answer two questions: what its
other state is, and whether it is in the same state as another Contrast. A coin
is an example, so the two Contrasts are named `heads` and `tails`.

The first box below defines them, and the second uses them. Look at the second
first.

```hc
.Contrast (.mark <<>, []>)^{[
  .^ Contrast;
  .! {Contrast ((mark = <>) ? [] : <>)};
  .- .t^{(mark = (t .0)) ? 0b0 : 0b1};
  mark
]};
.heads (Contrast <>); .tails (Contrast []);
```

```hc
; [heads - tails, heads.! - tails.!]
# [0b1, 0b1]
```

Square brackets make a list, so the second box asks two things at once.
`heads - tails` is the difference of the two Contrasts. It is `0b1`, because
they are in different states. `heads.!` is the opposite of `heads`, so the
second answer is the difference of the two opposites. The two differences are
equal. That is the fact the construction rests on, for one pair.

Now the definition. A dot gives a name to something, so the first box makes
three names. `Contrast` makes Contrasts: give it a mark, and it answers a
Contrast with that mark. Here is what it says, line by line.

- **The mark is one of two things.** The outer angle brackets list what is
  allowed: `<>` or `[]`. Any two marks would do, and these are the plainest HC
  has.
- **Who made it.** `.^` records that this Contrast came from `Contrast`.
- **Its opposite,** `.!`, is a Contrast with the other mark. Braces hold work to
  be done when it is asked for. Read `test ? this : that` as "if the test is so,
  this, and otherwise that".
- **Its difference** from another Contrast `t` is `.-`. It is `0b0` if the two
  marks are the same, and `0b1` if they are not. Those are the two **bits**.
- **The mark itself** is kept inside, where `t .0` can find it.

The second box was about one pair. The next box asks about every pair at once.

```hc
; {(s.! - t.!) = (s - t)} ?~ (.s <^Contrast>, .t <^Contrast>)
# <>
```

In braces is a claim about two Contrasts, `s` and `t`. After `?~`, we say only
that each is something `Contrast` made, and not which state it is in. The answer
`<>` is HC's word for yes. It means **always**, whichever Contrasts they are.
The word for no is `()`. (`<>` is also the mark we gave to `heads`. The two uses
are separate.)

A claim can also hold for some values and fail for others.

```hc
; {s = t} ?~ (.s <^Contrast>, .t <^Contrast>)
# $!.sometimes { s = t } <> (.s (Contrast <>), .t (Contrast <>)) () (.s (Contrast <>), .t (Contrast []))
```

Two Contrasts are sometimes the same. HC shows a pair for which the claim holds,
`heads` and `heads`, and a pair for which it fails, `heads` and `tails`.

**Three Contrasts.** Take any three, `h`, `s` and `t`. Suppose you know the
difference of `h` and `s`, and the difference of `h` and `t`. What is the
difference of `s` and `t`? Work it out before reading on.

If both are the same as `h`, they are the same as each other. If both differ
from `h`, they are also the same, because there is only one other state. If just
one differs from `h`, they differ. So `s` and `t` differ exactly when the two
known differences are unequal.

`+^` compares two bits in the same way: it is `0b0` when they are equal and
`0b1` when they are not. Its usual name is **XOR**. It is also addition of bits
that keeps only whether the sum is odd.

```hc
; {((h - s) +^ (h - t)) = (s - t)} ?~ (.h <^Contrast>, .s <^Contrast>, .t <^Contrast>)
# <>
```

With three states this fails: two things that both differ from `h` need not be
the same as each other. Everything that follows uses the fact that there are
exactly two states.

## 2. Rooms and Floors

A Contrast holds one state and no record of earlier ones. Here `a` starts as
`heads` and is replaced by its opposite twice. Each state is added to a list
called `kept`.

```hc
.a heads; .kept [a];
.a (a.!); .kept (kept + [a]);
.a (a.!); .kept (kept + [a]);
; [a = (kept .0), kept.#]
# [<>, 3]
```

Giving a name a second time replaces what it had. `+` joins one list to the end
of another, `kept .0` is the first member of the list, and `kept.#` is how many
members it has.

After two changes `a` is in its first state again, and nothing about `a` shows
that it changed. The list does show it: `kept` has three entries, and a list
that is only added to never loses one.

**A Room is a list of Contrasts.** Read it as the record of one Contrast: its
state when it first occurs, and then its state at each later time. A Room may be
any length.

```hc
.Room <[^Contrast]>;
; [kept ~ Room, [heads, 7] ~ Room]
# [<>, ()]
```

`x ~ T` asks whether `x` is a `T`. The list `kept` is a Room. A list with a 7 in
it is not, because `Contrast` never made a 7.

The empty list is a Room too, with nothing recorded yet. It is called **Root**.

```hc
.root [];
; [root ~ Room, root.#]
# [<>, 0]
```

**Floor `k` is the set of Rooms with `k` entries.** Floor 0 holds Root alone.
Each entry can be either state, so every Room has two Rooms on the next Floor
that begin with it. Floor 1 has two Rooms, Floor 2 has four, and Floor `k` has
`2^k`.

The Rooms on all the Floors together are the Hotel. It is named after Claude
Shannon, who showed that information can be measured in bits.

## 3. Compare Rooms

The **Xorridor** between two Rooms of the same length is the list of their
differences, place by place. The name comes from XOR.

```hc
.xorridor (.p, .q)^{(p |&| q) & (.s, .t)^{s - t}};
; xorridor [[heads, tails, tails], [heads, heads, tails]]
# [0b0, 0b1, 0b0]
```

These two Rooms differ in the second place only. The definition uses two new
signs. `p |&| q` pairs the first members of two lists, then the second members,
and so on. Programmers call that a **zip**. `&` then applies a function to each
pair, which they call a **map**. The function is in the braces, and `(.s, .t)^`
names the two Contrasts it is given.

Now replace every entry of both Rooms by its opposite. In `opposite`, the
underscore stands for whatever the function is given: first the Room, and then,
in the inner braces, each Contrast in it.

```hc
.opposite {_ & {_.!}};
; {(xorridor [opposite p, opposite q]) = (xorridor [p, q])} ?~ (.p Room, .q Room)
# <>
```

The Xorridor does not change. That is so of every two Rooms, of any length. It
is the fact of step 1, used once at each place. Both Rooms must be changed.
Change one of them only, and the Xorridor changes at every place.

```hc
; xorridor [[heads, tails, heads], opposite [heads, tails, heads]]
# [0b1, 0b1, 0b1]
```

So a Room depends on which state we called `heads`, and a Xorridor does not.
**The Hotel is built from its Xorridors.**

**Addresses.** Choose one Room on a Floor and call it **home**. The Xorridor
from home to a Room is that Room's **address**. Here home is `hhh`.

```hc
.hhh [heads, heads, heads];
.hth [heads, tails, heads];
.htt [heads, tails, tails];
.pack {_ | \0\};
; [xorridor [hhh, hth], pack (xorridor [hhh, hth]), pack (xorridor [hhh, htt])]
# [[0b0, 0b1, 0b0], 0b010, 0b011]
```

A Room on Floor `k` has an address of `k` bits. `pack` only makes the answer
shorter to write. It takes a list of bits and writes them as one row. `\0\` is
an empty row, and `|` feeds the list into it one bit at a time. Programmers call
that a **fold**.

Addresses can be compared with XOR. The XOR of the addresses of two Rooms is the
Xorridor between them, which is the address of one as seen from the other.

```hc
; [0b010 +^ 0b011, pack (xorridor [hth, htt])]
# [0b001, 0b001]
```

At each place, that is the three Contrasts of step 1, with home as `h`. It
follows that a different choice of home changes every address and leaves the XOR
of any two addresses as it was.

From here on, **a Room is written as its address,** a row of bits. Home is all
`0b0`, since it does not differ from itself. To go up a Floor, add a bit at the
end. A Room on Floor 2 has two bits. Root has none. Its address is the empty row
`\0\`, and it is the only Room on Floor 0.

```hc
.next {[_ 0b0, _ 0b1]};
.floor0 [\0\];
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

`next` answers the two Rooms above a Room: give a row a bit, and the bit goes on
the end. `&|` does that for every Room on a Floor, and joins the answers into
one list.

## 4. Collect bits into strips

A **strip** is a list. A strip of bits is a Xorridor, and its length is its
Floor: the Xorridors of Floor `k` are the strips of `k` bits. Two strips can be
combined in three ways.

```hc
.Bit <0b0, 0b1>;
.Strip <[Bit]>;
; [0b0, 0b1] + [0b1, 0b1, 0b0] # join
# [0b0, 0b1, 0b1, 0b1, 0b0]
; ([0b0, 0b1] |&| [0b1, 0b1]) & (.x, .y)^{x +^ y} # matching places
# [0b1, 0b0]
```

A `Bit` is one of two things, and a `Strip` is a list of them, as a Room was a
list of Contrasts.

- **Join** them end to end. The lengths add, so Floors 2 and 3 give Floor 5.
- **XOR matching places.** This is how two addresses were compared in step 3.
  The Floor stays the same.
- **Multiply** them. This takes three stages.

**Pair.** Let every bit of the first strip meet every bit of the second. Write
one row for each bit of the first strip.

```hc
.rows (.xs, .ys)^{xs & {.x _; ys & {[x, _]}}};
; rows [[0b0, 0b1], [0b1, 0b1, 0b0]]
# [[[0b0, 0b1], [0b0, 0b1], [0b0, 0b0]], [[0b1, 0b1], [0b1, 0b1], [0b1, 0b0]]]
```

That is a rectangle of 2 rows and 3 columns. Each of its 6 members is an
**encounter**: one bit from each strip. In `rows`, the outer braces take each
bit `x` of the first strip, and the inner braces pair it with each bit of the
second.

**Compose.** Take the XOR of each encounter.

```hc
.compose {_ & {_ & (.x, .y)^{x +^ y}}};
; compose (rows [[0b0, 0b1], [0b1, 0b1, 0b0]])
# [[0b1, 0b1, 0b0], [0b0, 0b0, 0b1]]
```

**Flatten.** Read the rows in order, as one strip.

```hc
.flatten {_ &| {_}};
; flatten (compose (rows [[0b0, 0b1], [0b1, 0b1, 0b0]]))
# [0b1, 0b1, 0b0, 0b0, 0b0, 0b1]
```

`multiply` does the three stages at once. `&|&` makes every pair that has one
bit from each strip, in the order of the rows.

```hc
.multiply (.xs, .ys)^{(xs &|& ys) & (.x, .y)^{x +^ y}};
; multiply [[0b0, 0b1], [0b1, 0b1, 0b0]]
# [0b1, 0b1, 0b0, 0b0, 0b0, 0b1]
```

**The product of two Xorridors is a Xorridor.** The rectangle has as many
encounters as the two lengths multiplied. So Floors 2 and 3 give Floor 6, and
Floors `k` and `l` give Floor `k * l`.

```hc
; {(multiply [xs, ys]) ~ Strip} ?~ (.xs Strip, .ys Strip)
# <>
```

Replace every bit in both strips by its opposite, and the product is the same.

```hc
; {(multiply [xs & {_.!}, ys & {_.!}]) = (multiply [xs, ys])} ?~ (.xs Strip, .ys Strip)
# <>
```

The product is the same. It is not replaced by its opposite. So the two bits are
not alike here, as the two states were in step 3. There, states went in and bits
came out. Here bits go in and bits come out. Step 5 uses that.

## 5. Read a strip as a number

One strip can be read as a number in two ways.

**Count the bits.** A strip of 2 joined to a strip of 3 has 5 bits, and their
product has 6, which is the rectangle of step 4. So the lengths of strips are
the whole numbers, and joining and `multiply` are their addition and
multiplication. All it takes is that every encounter is counted once.

This reading does not look at the bits. `bare` removes them: it puts the empty
row `\0\` in place of each bit. What is left has a length and nothing more.

```hc
.bare {_ & {\0\}};
; [bare [0b0, 0b1], multiply [bare [0b0, 0b1], bare [0b1, 0b1, 0b0]]]
# [[\0\, \0\], [\0\, \0\, \0\, \0\, \0\, \0\]]
```

**Which bit is positive?** Put the bits back. A whole number should be a strip
of one kind of bit, and the product says which kind.

```hc
; [multiply [[0b0, 0b0], [0b0, 0b0, 0b0]], multiply [[0b1, 0b1], [0b1, 0b1, 0b1]]]
# [[0b0, 0b0, 0b0, 0b0, 0b0, 0b0], [0b0, 0b0, 0b0, 0b0, 0b0, 0b0]]
```

Two strips of `0b0` have a product of `0b0`s. Two strips of `0b1` do not have a
product of `0b1`s. So the strips of `0b0` multiply as the whole numbers do, and
the strips of `0b1` cannot. Read `0b0` as +1. Then `0b1` is -1. We did not
choose that. The whole numbers fixed it.

**Let opposites cancel.** Match each `0b0` in a strip with a `0b1`, until one
kind runs out. What is left unmatched is the **value** of the strip: the number
of `0b0`s minus the number of `0b1`s. Nothing is taken out of the strip. The
matched bits are still in it, and only this reading leaves them out.

```hc
.tally (.xs, .x)^{(xs |& {_ = x}).#};
.sides {[(tally [_, 0b0]), (tally [_, 0b1])]};
.value {.s (sides _); (s .0) - (s .1)};
; [sides [0b0, 0b0, 0b1], value [0b0, 0b0, 0b1], value [0b1, 0b1]]
# [[2, 1], 1, -2]
; value ([0b0, 0b0, 0b0] + [0b1, 0b1, 0b1, 0b1, 0b1])
# -2
```

`|&` is a **filter**: it keeps the members of a list that pass a test. So
`tally` counts how often something appears in a list, `sides` counts the bits of
each kind, and `value` is their difference. The last line joins the strips for 3
and -5, and the value is -2. These values are the **integers**.

A strip can have the value 0 without being the empty strip.

```hc
; [value [0b0, 0b1], [0b0, 0b1] = []]
# [0, ()]
```

So a strip holds more than its value. Two different strips can have the same
value, and the Hotel keeps them apart.

**Why is a negative times a negative positive?** `multiply` takes the XOR of
every encounter. Two equal bits give `0b0`, which is +1, and two unequal bits
give `0b1`, which is -1. So the product of two `0b1`s and three `0b1`s is six
encounters of equal bits. That is six `0b0`s, which is +6. The rule of signs is
the table of XOR.

```hc
; [value (multiply [[0b1, 0b1], [0b1, 0b1, 0b1]]), value (multiply [[0b0, 0b0], [0b1, 0b1, 0b1]])]
# [6, -6]
```

**Both readings multiply.** Suppose the first strip has `p` bits `0b0` and `m`
bits `0b1`, and the second has `q` and `n`. The rectangle of step 4 falls into
four blocks.

|                | `q` bits `0b0`   | `n` bits `0b1`   |
| -------------- | ---------------- | ---------------- |
| `p` bits `0b0` | `pq`, each `0b0` | `pn`, each `0b1` |
| `m` bits `0b1` | `mq`, each `0b1` | `mn`, each `0b0` |

- **Count them all.** That is `pq + pn + mq + mn`, which is `(p + m)(q + n)`:
  the product of the two counts.
- **Let opposites cancel.** That is `(pq + mn) - (pn + mq)`, which is
  `(p - m)(q - n)`: the product of the two values.

So each reading of a product is the product of the readings. That is algebra,
and it holds of every two strips. Here it is for `p = 2`, `m = 1`, `q = 1` and
`n = 2`.

```hc
; sides (multiply [[0b0, 0b0, 0b1], [0b0, 0b1, 0b1]])
# [4, 5]
```

The product has `2 * 1 + 1 * 2` bits `0b0` and `2 * 2 + 1 * 1` bits `0b1`. Its
count is 9, which is `3 * 3`, and its value is -1, which is `1 * -1`.

HC can also try many pairs. The next box takes every pair of strips up to three
bits long, and counts the failures. `failing` reverses a test, so the filter
keeps the cases that went wrong. `strips` is every Xorridor of Floors 0 to 3.
That is 15 strips, and the first is the empty one.

```hc
.failing (.test)^{{(test _).!}};
.strips ((floor0 + floor1 + floor2 + floor3) & {_ & {_}});
.cases (strips &|& strips);
; cases.#
# 225
; cases |& failing((.xs, .ys)^{(value (xs + ys)) = ((value xs) + (value ys))}) .#
# 0
; cases |& failing((.xs, .ys)^{(value (multiply [xs, ys])) = ((value xs) * (value ys))}) .#
# 0
; cases |& failing((.xs, .ys)^{(flatten (compose (rows [xs, ys]))) = (multiply [xs, ys])}) .#
# 0
```

There are 225 pairs and no failures. The last line is the three stages of step 4
against `multiply`. That is a count, so it is about those 225 pairs and no
others. The answers from `?~` were about every case at once.
[Appendix B](#appendix-b-how-hc-knows) says how HC can know that.

**Length and rank.** A number is a strip of **entries**, and it has two sizes.

- Its **length** is how many entries it has. Counting reads the length, and
  multiplying two numbers multiplies their lengths.
- Its **rank** is how many bits each entry has. The rank says what kind of
  number it is, and multiplying does not change it.

At rank 0 an entry has no bits. There is one such entry, `\0\`, and the numbers
are the whole numbers. At rank 1 an entry is one bit. There are two, and the
numbers are the integers. In general the entries a number of rank `r` can have
are the addresses of Floor `r`.

The shortest strip for **zero** has no entries, at every rank. It is the empty
list, and so it is Root. The number one, at rank 0, is a single empty row.

```hc
; [[].#, [\0\].#, multiply [[], [0b0, 0b1]]]
# [0, 1, []]
```

## 6. Give each sign a Room

In step 5 an entry of rank 1 was one bit, and that bit was a sign: +1 or -1. An
entry of a higher rank is a longer row, the address of a Room on Floor 2 or
above. Split it into its first bit and the rest. The first bit is still a sign.
The rest is the address of a Room on the Floor below.

A **history** is that pair: a Room, and a sign bit. It is like a term such as
`-x` in algebra, with the Room as the letter and the bit as the sign. `as-room`
puts the bit back in front, and so writes a history as the address it came from.

```hc
.as-room (.r, .s)^{pack ([s] + (r & {_}))};
; [as-room [\0\, 0b1], as-room [0b1, 0b0], as-room [0b01, 0b1]]
# [0b1, 0b01, 0b101]
```

So the histories whose Rooms are on Floor `r - 1` are the addresses of Floor
`r`, and a strip of them is a **number of rank `r`**. It is like an expression
such as `x + x - y`: a sum of terms, each a letter with a sign. At rank 1 the
only Room is Root, so there is one letter.

To multiply two histories, take the XOR of their Rooms and the XOR of their
signs. If that were all, a history times itself would always be home with the
sign `0b0`, so every square would be +1. And the product could never depend on
the order of the two, because XOR does not.

A square can be -1 if we allow one thing more. A product may **turn**: its sign
is flipped once more, depending on which two Rooms were multiplied. A **law** is
a rule that gives a bit for each pair of Rooms, with `0b1` for a turn. The
simplest law, `still`, never turns.

```hc
.stay {[_, 0b0]};
.meet (.law, .h, .k)^{[(h .0) +^ (k .0), (law [h .0, k .0]) +^ ((h .1) +^ (k .1))]};
.times (.law, .xs, .ys)^{(xs &|& ys) & {meet [law, _ .0, _ .1]}};
.still (.p, .q)^{0b0};
; meet [still, [0b01, 0b0], [0b11, 0b1]]
# [0b10, 0b1]
; times [still, [stay 0b01, stay 0b10], [stay 0b11]]
# [[0b10, 0b0], [0b01, 0b0]]
```

`meet` multiplies two histories under a law. In the first line, the XOR of Rooms
`0b01` and `0b11` is Room `0b10`, and the XOR of the signs is `0b1`. `stay`
gives a Room the sign `0b0`. `times` multiplies two numbers as `multiply` did
two strips: every history in one meets every history in the other.

Opposite signs still cancel, but only in the same Room, as `x` cancels `-x` and
not `-y`. Two numbers are `level` when they come to the same thing in every
Room.

```hc
.turned (.room, .side)^{[room, side.!]};
.about {_ & {turned _}};
.level (.xs, .ys)^{
  .all (xs + (about ys));
  (all |& failing{(tally [all, _]) = (tally [all, turned _])} .#) = 0
};
; [level [[[0b01, 0b0], [0b01, 0b1]], []], level [[[0b01, 0b0], [0b10, 0b1]], []]]
# [<>, ()]
```

`turned` flips the sign of a history, and `about` does that to every history in
a strip. `level` joins one strip to the other with its signs flipped, and checks
that every history in the result appears as often as its opposite.

With `still`, the higher ranks add nothing new. Here is the number of pairs of
Rooms on Floors 1, 2 and 3 for which the law gives different bits in the two
orders.

```hc
.orders (.law, .fl)^{(fl &|& fl) |& failing((.p, .q)^{(law [p, q]) = (law [q, p])}) .#};
; floors & {orders [still, _]}
# [0, 0, 0]
```

There are none. Under `still` the order never matters on any Floor, and no
square is negative.

## 7. Let the turn notice when Rooms differ

We want a law that turns when two Rooms differ from home in different ways, and
at no other time. Suppose a Floor has just been added. Let `e` be the Room that
differs from home at the last place only. These are the requirements.

- **Home never turns.** A product with home on either side has no turn, so home
  acts as the number 1.
- **`e` times `e` turns.** So the square of `e` is -1.
- **With `e` and one other Room, the order matters.** The products of `e` and a
  Room `r` in the two orders differ by a turn, unless `r` is home.
- **With `e` and two other Rooms, the grouping matters.** Which two are
  multiplied first changes the product, unless one of the three Rooms is home,
  or two of them are the same, or one is the XOR of the other two.
- **The older Floors are left alone.** Adding a Floor does not change the turns
  between Rooms that were already there.

There is such a law. It is defined by working back from the last bits. Write the
left Room above the right Room. Let `i` be the last bit of the upper row and `j`
the last bit of the lower row, and remove those bits from both rows. Call a row
**home** if every bit left in it is `0b0`, or if it has no bits left. Then do
one of four things.

- `i` and `j` are both `0b0`: do nothing.
- Only `j` is `0b1`: swap the two rows.
- Only `i` is `0b1`: turn, if the lower row is not home.
- Both are `0b1`: turn, if the lower row is home, and then swap the rows.

Repeat with the rows that are left, until no bits remain. A swap changes only
which row is the upper one in the steps that follow. The law answers `0b1` if
the number of turns was odd.

Try `0b10` with `0b01`. The last bits are `0b0` and `0b1`, so swap. That leaves
`0b0` above `0b1`, so swap again. There are no turns.

Now try the other order, `0b01` with `0b10`. The last bits are `0b1` and `0b0`,
and the lower row is left as `0b1`, which is not home, so turn. That leaves
`0b0` above `0b1`, which is only a swap. There is one turn.

**The two orders give different answers.** Before this step, the value of a
product never depended on the order.

Here is the same law in HC. It is named after Arthur Cayley, for a reason given
at the end of step 8.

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

You need not follow every line. It is a fold, like `pack`, that goes along both
rows at once and answers `0b1` for a turn. `.apply_` says what to do with each
pair of bits that the fold feeds in, and `@` changes what is kept from one pair
to the next. It gives the two answers found above.
[Appendix C](#appendix-c-more-about-the-law) reads it line by line.

Does `e` times `e` turn on every Floor? Take any Room `r`. Replace every bit by
`0b0` and put a `0b1` on the end. That is `e`, one Floor up.

```hc
.home {_ & {0b0}};
.newer {(_ & {_}) + [0b1]};
.alone (.law, .r)^{.e (newer (home r)); (law [e, e]) = 0b1};
; {alone [cayley, r]} ?~ (.r Strip)
# <>
; {alone [still, r]} ?~ (.r Strip)
# ()
```

With `cayley` it always does, on every Floor. With `still` it never does.

## 8. Climb the ladder

A number of rank `r` is a strip of histories whose Rooms are on Floor `r - 1`.
Rank 0 only counts. From rank 1 up, each rank answers one question about
multiplication. Try to answer each before you read on.

### Rank 1: what can be built with home alone?

Its histories are at Root, the one Room of Floor 0, which is home. Each is +1 or
-1, and home never turns. These are the integers of step 5, where the whole
numbers fixed which sign is which.

### Rank 2: can a square be negative?

Its histories are at the two Rooms of Floor 1. Apply the law to `0b1` with
`0b1`. Both last bits are `0b1`, and the lower row has no bits left, so it is
home. Turn.

```hc
; times [cayley, [stay 0b1], [stay 0b1]]
# [[0b0, 0b1]]
```

Room `0b1` times itself is home with the sign `0b1`. Write 1 for home and `i`
for Room `0b1`. Then that line says `i * i = -1`. No integer has that square. A
number of rank 2 has some histories at home and some at `i`, so it can be
written `a + bi` with integers `a` and `b`. Those are the **complex numbers**
with integer parts, also called the Gaussian integers. An entry of rank 2 is one
of the four addresses of Floor 2, and they are 1, `i`, -1 and `-i`.

```hc
; [stay 0b0, stay 0b1, turned (stay 0b0), turned (stay 0b1)] & {as-room _}
# [0b00, 0b01, 0b10, 0b11]
```

### Rank 2 is a plane

Plot `a + bi` at the point `(a, b)`. In the next box `east` is 1 and `north` is
`i`. `walk` is `3 + 4i`, written as three of one and four of the other, and
`point` reads off the two coordinates. The last line multiplies `3 + 4i` by `i`.

```hc
.east (stay 0b0); .north (stay 0b1);
.part (.xs, .r)^{value ((xs |& {(_ .0) = r}) & {_ .1})};
.point {[part [_, 0b0], part [_, 0b1]]};
.walk [east, east, east, north, north, north, north];
; point walk
# [3, 4]
; point (times [cayley, [north], walk])
# [-4, 3]
```

Plot `(3, 4)` and `(-4, 3)`, and join each to `(0, 0)`. The second line is the
first one rotated by a quarter turn about `(0, 0)`. So multiplying by `i` is a
rotation by 90 degrees. Doing it twice is a rotation by 180 degrees, which sends
every point to its negative. That is `i * i = -1` as geometry.

### `i` is a choice

At home the sign was fixed in step 5. At Room `0b1` there are two entries as
well, `north` and `turned north`. Each is -1 times the other, and both have the
square -1. `moves` lists the four entries, in the order 1, `i`, -1, `-i`.

```hc
.moves [east, north, turned east, turned north];
; [times [cayley, [north], [north]], times [cayley, [turned north], [turned north]]]
# [[[0b0, 0b1]], [[0b0, 0b1]]]
; times [cayley, [turned east], [north]]
# [[0b1, 0b1]]
```

No whole number is at Room `0b1`, so nothing there says which of the two is the
positive one. We wrote `i` for the entry with the sign `0b0`. **That was a
choice.** The sign bit was carried from home, where the whole numbers fix it, to
a Room where nothing does. Once `i` is chosen, `-i` is fixed: it is -1 times
`i`.

The **opposite choice** writes `i` for the other entry. `conjugate` makes the
opposite choice at every Room that is not home: it flips the sign of every
history there. At rank 2 that is one Room, so `conjugate` sends `a + bi` to
`a - bi`. That number is called the **conjugate** of `a + bi`. For comparison,
`flip-home` flips the sign of every history that is at home. `breaks` takes such
a change and a list of entries. It counts the products of two of those entries
that come out differently after the change. Here there are 16 products.

```hc
.conjugate {_ & (.r, .s)^{[r, (0b1 ~ r) ? s.! : s]}};
.flip-home {_ & (.r, .s)^{[r, (0b1 ~ r) ? s : s.!]}};
.breaks (.f, .es)^{(es &|& es) |& failing((.h, .k)^{(f (times [cayley, [h], [k]])) = (times [cayley, f [h], f [k]])}) .#};
; conjugate moves
# [[0b0, 0b0], [0b1, 0b1], [0b0, 0b1], [0b1, 0b0]]
; [breaks [conjugate, moves], breaks [flip-home, moves]]
# [0, 16]
```

In both, `0b1 ~ r` asks whether the Room `r` has a `0b1` in it. That is so
exactly when `r` is not home, at any rank. `conjugate` flips the sign there, and
`flip-home` flips it everywhere else. So `conjugate` exchanges `i` and `-i`, and
leaves 1 and -1 as they were.

Flipping the sign at home breaks all 16 products, because that sign was fixed
and not chosen. The opposite choice breaks none: the conjugate of a product is
the product of the conjugates. A product of two numbers is made one pair of
entries at a time, so what holds of every two entries holds of every two
numbers. So the opposite choice gives the same plane, with the other entry
called `i`.

### What does not depend on the choice?

Whatever we read off a number should be the same whichever entry we called `i`.
Multiply `3 + 4i` by a copy of itself in two ways: by itself, which is `own`,
and by its conjugate, which is `measure`. Read each product in the two ways of
step 5. Do the same starting from the conjugate.

```hc
.own {times [cayley, _, _]};
.measure {times [cayley, _, conjugate _]};
; [walk, conjugate walk] & {[(own _).#, point (own _)]}
# [[49, [-7, 24]], [49, [-7, -24]]]
; [walk, conjugate walk] & {[(measure _).#, point (measure _)]}
# [[49, [25, 0]], [49, [25, 0]]]
```

| Product            | Count | Opposites cancelled | The same under the opposite choice |
| ------------------ | ----- | ------------------- | ---------------------------------- |
| with itself        | 49    | `-7 + 24i`          | 49, and the part at home, -7       |
| with its conjugate | 49    | 25                  | all of it                          |

The opposite choice does one thing to a number: it changes the sign of its part
at `i`. So it leaves every count alone, and every part at home. In the first
product only the part at home survives: -7, which is `9 - 16`. The second
product has no part at `i`. It survives whole, and **it is 25, which is
`3 * 3 + 4 * 4`.**

Here is where it comes from. `3 + 4i` has 7 entries, so the product is a square
of 7 by 7 encounters, as in step 4. `tally` counts them by where they land: at
1, `i`, -1 and `-i`.

```hc
; moves & {tally [measure walk, _]}
# [25, 12, 0, 12]
```

| Block         | Encounters | Where they land |
| ------------- | ---------- | --------------- |
| 1 with 1      | 3 × 3 = 9  | 1               |
| `i` with `-i` | 4 × 4 = 16 | 1               |
| `i` with 1    | 4 × 3 = 12 | `i`             |
| 1 with `-i`   | 3 × 4 = 12 | `-i`            |

Two of the blocks are squares, 3 by 3 and 4 by 4, and they land at 1. The other
two are rectangles of 3 by 4. The conjugate gives them opposite signs, so they
cancel. What is left is 9 + 16. In symbols, `(a + bi)(a - bi)` is
`a * a + b * b`.

**That is the sum of two squares in Pythagoras' theorem.** We did not look for
it. We chose `i`, asked what does not depend on that choice, and this is the one
product that survives whole. Another thing that survives is 49, the square of 7.

Without the conjugate, the same 49 encounters land differently.

```hc
; moves & {tally [own walk, _]}
# [9, 24, 16, 0]
```

The two rectangles now have the same sign, and the 4 by 4 square lands at -1.
That is `-7 + 24i`.

Give the reading a name: call 25 the squared length of `3 + 4i`. Then `(3, 4)`
is at distance 5 from `(0, 0)`.

Multiply one number by the conjugate of a different one, and keep the part at
home. Call that `across`. For `a + bi` and `c + di` it is `a * c + b * d`, which
is called the dot product. Take two numbers, neither of them 0. **They are at
right angles when `across` of them is 0.** That is a definition. It uses the
multiplication and nothing else.

```hc
.across (.xs, .ys)^{part [times [cayley, xs, conjugate ys], 0b0]};
.squared {across [_, _]};
; [across [walk, walk], across [walk, times [cayley, [north], walk]]]
# [25, 0]
```

`3 + 4i` with itself gives 25. With its quarter turn, `-4 + 3i`, it gives 0. So
a number and its quarter turn are at right angles.

Now add two numbers `u` and `v`. Adding joins the two strips. The squared length
of `u + v` is `u + v` times its conjugate, and that is four products. Two of
them are `u` with its own conjugate and `v` with its own. The other two are
mixed, and they have the same part at home, which is `across`. So:

> the squared length of `u + v` is the squared length of `u`, plus the squared
> length of `v`, plus twice `across` of `u` and `v`.

When `u` and `v` are at right angles, the last term is 0. **Then the squared
length of the sum is the sum of the squared lengths. That is Pythagoras'
theorem,** for the triangle with the sides `u`, `v` and `u + v`.

```hc
.quarter (times [cayley, [north], walk]);
; [squared walk, squared quarter, squared (walk + quarter), point (walk + quarter)]
# [25, 25, 50, [-1, 7]]
```

The triangle has its corners at `(0, 0)`, `(3, 4)` and `(-1, 7)`. Two sides have
the squared length 25, and they are at right angles. The third has 50.
["Three more facts"](#three-more-facts) counts the rule for a sum on 441 pairs,
and three more things about this plane.

Compare this plane with step 3. There, any Room could be home, and one had to be
chosen. This plane has a centre that was not chosen: the number 0. It has
lengths and right angles, and multiplying by a number rotates and scales it. So
far it holds only the points with integer coordinates.

### Rank 3: does the order of the factors matter?

Its histories are at the four Rooms of Floor 2, and three of those are not home.
Write `i` for `0b10`, `j` for `0b01` and `k` for `0b11`. The `i` of rank 2 was
Room `0b1`. It gains a `0b0` at the end, since it does not differ from home at
the new place. The new Room, the `e` of step 7, is `j`. At each of the three
Rooms, which entry has the sign `0b0` is a choice, as it was for `i`. So rank 3
has three choices.

```hc
; [meet [cayley, stay 0b10, stay 0b01], meet [cayley, stay 0b01, stay 0b10]]
# [[0b11, 0b0], [0b11, 0b1]]
```

These are the two products worked out in step 7. `i * j` is `k`, and `j * i` is
`-k`. A multiplication in which the order never matters is called
**commutative**, and this one is not. These numbers are the **quaternions**,
which William Rowan Hamilton found in 1843. They are used to compute rotations
in three dimensions.

At rank 2 the opposite choice changed no product. Here one opposite choice does.
Write `j` for the other entry at Room `0b01`, which is `turned (stay 0b01)`, and
keep `i` and `k`.

```hc
; meet [cayley, stay 0b10, turned (stay 0b01)]
# [0b11, 0b1]
```

Now `i * j` is `-k`. That is what `j * i` was. It is the same multiplication,
with the factors in the other order.

`conjugate` makes all three opposite choices at once. It sends `i`, `j` and `k`
to `-i`, `-j` and `-k`. Take the conjugate of `i * j`, and compare it with the
product of the conjugates in each order.

```hc
.ij (times [cayley, [stay 0b10], [stay 0b01]]);
; conjugate ij
# [[0b11, 0b1]]
; [times [cayley, conjugate [stay 0b10], conjugate [stay 0b01]], times [cayley, conjugate [stay 0b01], conjugate [stay 0b10]]]
# [[[0b11, 0b0]], [[0b11, 0b1]]]
```

The conjugate of `i * j` is `-k`. The conjugates in the same order give `k`, and
in the other order they give `-k`. At rank 2 the order did not matter, so this
did not show. From rank 3 up, the conjugate of a product is the product of the
conjugates in the other order.

Count again the pairs of Rooms for which the order matters, on Floors 1 to 3. A
number of rank `r` uses the Rooms of Floor `r - 1`, so these are the counts for
ranks 2, 3 and 4.

```hc
; floors & {orders [cayley, _]}
# [0, 6, 42]
```

The order matters exactly when the two Rooms are different and neither is home.
Floor 2 has three Rooms that are not home. Each can be paired with two others,
and `3 * 2` is 6. Floor 3 has seven, and `7 * 6` is 42.

### Rank 4: does the grouping matter?

For the numbers you know, `(2 * 3) * 4` and `2 * (3 * 4)` are equal, so the
brackets can be left out. A multiplication like that is called **associative**.
The multiplication of rank 4 is not. Its histories are at the eight Rooms of
Floor 3.

```hc
; meet [cayley, (meet [cayley, stay 0b100, stay 0b010]), stay 0b001]
# [0b111, 0b0]
; meet [cayley, stay 0b100, (meet [cayley, stay 0b010, stay 0b001])]
# [0b111, 0b1]
```

The same three Rooms in the same order give Room `0b111` with one sign or the
other, depending on which two are multiplied first. Apply the law to the last
product of the second line, `0b100` with `0b011`. The last bits say swap, and
that leaves `0b01` above `0b10`. That is `j * i`, which turns. These numbers are
the **octonions**. `groups` counts the ordered triples of Rooms for which the
grouping matters.

```hc
.regroup (.law, .x, .y, .z)^{
  (meet [law, (meet [law, stay x, stay y]), stay z]) = (meet [law, stay x, (meet [law, stay y, stay z])])
};
.groups (.law, .fl)^{((fl &|& fl) &|& fl) |& failing{regroup [law, _ .0 .0, _ .0 .1, _ .1]} .#};
; [groups [cayley, floor2], groups [cayley, floor3]]
# [0, 168]
```

There are none among the Rooms of Floor 2, so the numbers of rank 3 are
associative. There are 168 among the Rooms of Floor 3, for the numbers of
rank 4. [The next section](#three-more-facts) says where 168 comes from.

### Rank 5: can a product be zero when neither factor is?

Through rank 4 it cannot. That is what lets you cancel a factor from both sides
of an equation. The reason has two parts.

**First part: a sum of squares.** Multiply a number of any rank by its
conjugate. Two facts about Rooms decide what comes out.

- A Room that is not home, times itself, is home with the sign `0b1`. `squares`
  counts the Rooms of a Floor for which that fails.
- Two different Rooms that are not home give opposite signs in the two orders.
  `orders` counted the pairs for which the order matters. On a Floor of `n`
  Rooms there are `(n - 1) * (n - 2)` pairs of different Rooms that are not
  home, so the box subtracts that.

Both come to 0 on Floors 1 to 4.

```hc
.squares {_ |& failing{(cayley [_, _]) = ((0b1 ~ _) ? 0b1 : 0b0)} .#};
; [floor1, floor2, floor3, floor4] & {[squares _, (orders [cayley, _]) - ((_.# - 1) * (_.# - 2))]}
# [[0, 0], [0, 0], [0, 0], [0, 0]]
```

So in the product with the conjugate, every part away from home cancels. What is
left is at home, and it is the sum of the squares of the parts. For
`1 + 2i + 3j + k` it is `1 + 4 + 9 + 1`.

```hc
.sample [stay 0b00, stay 0b10, stay 0b10, stay 0b01, stay 0b01, stay 0b01, stay 0b11];
; floor2 & {part [times [cayley, sample, conjugate sample], _]}
# [15, 0, 0, 0]
```

Call that sum the squared length, as at rank 2. A sum of squares is 0 only when
every part is 0. So only the number 0 has the squared length 0. This part holds
at every rank, and it is the same under every opposite choice, since an opposite
choice changes the sign of a part and not its square.

**Second part: the squared length of a product.** Through rank 4, the squared
length of a product is the product of the squared lengths. This page uses that
result and does not derive it. For rank 2 it is counted in
["Three more facts"](#three-more-facts). For ranks 3 and 4 it is known as the
four-square identity of Euler and the eight-square identity of Degen.

Put the two parts together. If neither factor is 0, neither squared length is 0.
Then the squared length of the product is not 0, so the product is not 0.

At rank 5 the first part still holds, and the second fails.

```hc
.first [stay 0b1000, stay 0b0101];
.second [stay 0b1010, stay 0b0111];
; times [cayley, first, second]
# [[0b0010, 0b1], [0b1111, 0b0], [0b1111, 0b1], [0b0010, 0b0]]
; level [(times [cayley, first, second]), []]
# <>
; [first, second, times [cayley, first, second]] & {part [times [cayley, _, conjugate _], 0b0000]}
# [2, 2, 0]
```

Each of the two numbers has two histories in two different Rooms, so nothing in
it cancels, and it is not zero. But their product has two histories in Room
`0b0010` and two in Room `0b1111`, with opposite signs, so each pair cancels and
the product is zero. Each factor has the squared length 2, and the product has 0
and not 4. Such numbers are called **zero divisors**. In school, if `x * y` is 0
then `x` or `y` is 0, and that is how you solve an equation by factoring. Among
the numbers of rank 5, the **sedenions**, that step fails.

### The ranks together

| Rank | Possible entries | Usual name                         | What is new               |
| ---- | ---------------- | ---------------------------------- | ------------------------- |
| 0    | 1                | whole numbers                      | counting                  |
| 1    | 2                | integers                           | opposites cancel          |
| 2    | 4                | complex numbers with integer parts | `i * i = -1`, and a plane |
| 3    | 8                | quaternions                        | not commutative           |
| 4    | 16               | octonions                          | not associative           |
| 5    | 32               | sedenions                          | zero divisors             |

The possible entries at rank `r` are the addresses of Floor `r`. The shortest
strip for zero is the empty one, at every rank.

This sequence is known. It is the **Cayley-Dickson construction**, named after
Arthur Cayley and Leonard Dickson. There, a number of one rank is a pair of
numbers of the rank below, and from rank 2 up one formula says how pairs
multiply:

```text
(a, b)(c, d) = (ac - d*b, da + bc*)
```

The star is the conjugate: it flips the sign of every part that is not at home.
The four terms of the formula are the four cases of the law in step 7. So the
Hotel reaches the same numbers, starting from "same or different?".

## Three more facts

**Where does 168 come from?** Leave home out, and Floor 3 has seven Rooms. Call
them points. The XOR of two different points is a third point. Call those three
points a line.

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

As in step 8, `~` looks inside a row: `0b1 ~ x` asks whether the row `x` has a
`0b1` in it. So a point is a Room that is not home.

There are seven points and seven lines. Every line has three points, and every
point is on three lines. This is the **Fano plane**, the smallest projective
plane. It was not put in. It comes from the XOR of addresses.

Now choose a first point, in 7 ways. Choose a different second point, in 6 ways.
Choose a third that is not on the line through those two, in 4 ways. `7 * 6 * 4`
is 168. Those are exactly the triples for which the grouping matters: three
points that do not lie on one line.

**The shadow of a Room.** The address of a Room is a row of bits, so it can be
read as a strip, and it has a value. Call that value the **shadow** of the Room.
`census` counts, for one Floor, how many Rooms have each shadow.

```hc
.shadow {value (_ & {_})};
.census {.s (_ & {shadow _}); ([4, 3, 2, 1, 0, -1, -2, -3, -4] & {tally [s, _]}) |& {_ .> 0}};
; floor3 & {shadow _}
# [3, 1, 1, -1, 1, -1, -1, -3]
; [floor0, floor1, floor2, floor3, floor4] & {census _}
# [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]]
```

That is Pascal's triangle, one row for each Floor. The reason is that a Room on
Floor `k` has `k` bits, and its shadow depends only on how many of them are
`0b1`. The number of ways to choose which ones is a binomial coefficient.

**More about the plane.** Four more things can be noticed about the plane of
step 8. `walks` holds 21 strips to try them on: the empty strip, the four
entries, and every strip of two entries. They come to 13 different numbers.

- The square of a number changes under the opposite choice for 8 of the 21, and
  its part at home changes for none. The product with the conjugate changes for
  none.
- A quarter turn of both numbers leaves `across` as it was. So rotating changes
  no length and no right angle.
- The squared length of a product is the product of the squared lengths.
- The squared length of a sum is the two squared lengths, plus twice `across`.

```hc
.walks ([[]] + (moves & {[_]}) + (moves &|& moves));
; [walks.#, walks |& failing{(point (own _)) = (point (own (conjugate _)))} .#, walks |& failing{(part [own _, 0b0]) = (part [own (conjugate _), 0b0])} .#, walks |& failing{(point (measure _)) = (point (measure (conjugate _)))} .#]
# [21, 8, 0, 0]
; (walks &|& walks).#
# 441
; (walks &|& walks) |& failing((.xs, .ys)^{(across [times [cayley, [north], xs], times [cayley, [north], ys]]) = (across [xs, ys])}) .#
# 0
; (walks &|& walks) |& failing((.xs, .ys)^{(squared (times [cayley, xs, ys])) = ((squared xs) * (squared ys))}) .#
# 0
; (walks &|& walks) |& failing((.xs, .ys)^{(squared (xs + ys)) = (((squared xs) + (squared ys)) + (2 * (across [xs, ys])))}) .#
# 0
```

The last three hold in all 441 pairs.

## So, is it a shtuka?

Here is what was built, in order. The start was whether two Contrasts are in the
same state, and that is not a number. The Rooms came next, and the Xorridors
between them. The Fano plane was on Floor 3 as soon as addresses were compared.
The whole numbers came from counting a strip, and the integers from letting its
opposites cancel. Each is only one way to read it. Then came a plane. We chose
which entry is `i`, and one of the readings that do not depend on that choice
was the sum of two squares.

Reading a Room as a number loses something. Here are two different Rooms with
the same shadow. Take the XOR of each with Room `0b100`, and the shadows differ.

```hc
; [shadow 0b010, shadow 0b100]
# [1, 1]
; [shadow (0b010 +^ 0b100), shadow (0b100 +^ 0b100)]
# [-1, 3]
```

So the shadow of an XOR cannot be worked out from the two shadows. The integer 1
does not tell those two Rooms apart, and the Hotel does. **The integers are a
shadow of the Hotel.**

That is why we think this is an absolute shtuka: a structure that comes before
the whole numbers and gives them. It is our best guess, and this page does not
settle it.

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
tersely, in the same eight steps and with the same names. It writes `cayley` in
a longer way, to compare it with other laws, and HC says the two are the same
for Rooms of any length. The file holds several things this page only mentions:

- a way to cancel opposites one at a time that uses no number, in step 5,
- a trial of all 16 possible rules for two bits, which picks out XOR, in step 5,
- the case that `cayley` is the only law that meets the requirements, in step 7,
- the Cayley-Dickson formula written out on pairs of integers, in step 8,
- more wrong laws, and what catches each, in "Checking the checks".

Run it yourself with `deno task hc hc/hotel.hc -t`. It takes about a minute. It
prints a line for each claim and a summary at the end, and it should report no
failures. One claim is marked unimplemented: HC cannot settle it yet. The rest
should pass.

The appendices below are for looking things up. The steps above do not need
them.

## Appendix A: the signs in one place

| Sign                 | What it means                                           |
| -------------------- | ------------------------------------------------------- |
| `.x 5;`              | give the name `x` to 5                                  |
| `@x 6`               | inside a function, change what an outer `x` holds       |
| `<>` and `()`        | yes and no                                              |
| `0b0`, `0b1`         | the two bits; `0b011` is a row of three, `\0\` of none  |
| `[1, 2]`, `[]`       | a list, and an empty list                               |
| `xs .0`, `xs.#`      | the first member of `xs`, and how many it has           |
| `{_ * 2}`            | a function; `_` is whatever it is given                 |
| `.a^{a * 2}`         | the same function, with its input named                 |
| `(.a, .b)^{a - b}`   | a function of two inputs                                |
| `test ? this : that` | `this` if the test is yes, and otherwise `that`         |
| `x = y`              | are they the same?                                      |
| `x.!`                | the opposite of `x`                                     |
| `x - y`              | the difference between two Contrasts, or two numbers    |
| `x +^ y`             | XOR, place by place: `0b1` where the bits differ        |
| `x +& y`             | `0b1` where both are                                    |
| `x + y`              | add two numbers, or join two lists                      |
| `<0b0, 0b1>`         | a **schema**, which lists what is allowed               |
| `<^F>`               | the schema of whatever `F` makes                        |
| `<[T]>`              | the schema of a list of `T`s, of any length             |
| `x ~ T`              | is `x` allowed by the schema `T`, or a member of a list |
| `{claim} ?~ (.x T)`  | does the claim hold of every `x` that `T` allows?       |

`x +| y` is `0b1` where either bit is. `x .< y` and `x .> y` ask whether `x` is
less or more than `y`, and `p : q` is "p or q". A branch in braces runs only if
it is chosen.

Six signs work on whole lists. Each line here ends with the name programmers
use.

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
; [0b0, 0b1, 0b1] | \0\ # fold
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
`+` means. HC has the definitions, and reads them. Three kinds of thing are read
on this page.

**A definition that asks a question.** Whichever state a Contrast is in, its
opposite is never the same Contrast, and the opposite of its opposite always is.

```hc
; {s = s.!} ?~ (.s <^Contrast>)
# ()
; {s = s.!.!} ?~ (.s <^Contrast>)
# <>
```

`Contrast` says that an opposite asks one question about the mark, so there are
two ways through it. If the mark is `<>`, the new Contrast gets `[]`. If it is
not, the schema says it must be `[]`, and the new Contrast gets `<>`. HC follows
both. For bits there is nothing to read, because the operators on bits are part
of HC.

**A list of any length.** A Xorridor is made one place at a time, by a zip and a
map. So HC looks at one place and lets it stand for any place, as a letter in
algebra stands for any number. At that place, the claim about `opposite` in step
3 is the claim about two Contrasts in step 1.

**A fold.** The law of step 7 does the same thing at every bit, so a claim about
it can be settled by **induction** on the length of the rows. Show it for empty
rows. Show that if it holds for a row, it holds for that row with one more bit.
Then it holds for every row, however long.

## Appendix C: more about the law

**Reading `cayley`.** The rule in step 7 starts at the last bit and works back.
HC starts at the first bit and works forward. It has not seen the later bits, so
it does not know which row will be the upper one. So `Walk` keeps two answers as
it goes: `turns`, for the rows as they are, and `swapped`, for the rows the
other way round. It also keeps whether each row has differed from home yet.

The zip hands over one bit from each row, `i` from the upper and `j` from the
lower. The line for `turns` is all four cases. There is a turn only when `i` is
`0b1`, and then only if the lower row is not home, or the other way about when
`j` is `0b1` too. After that `j` says whether the rows before it were swapped,
and so which of the two earlier answers to go on from. The line for `swapped` is
the same, with the two rows exchanged.

Here is the whole law on Floor 2. Each row is a left Room, and each column a
right Room, in the order `0b00`, `0b01`, `0b10`, `0b11`. The first row and the
first column are home, and they never turn.

```hc
; floor2 & {.x _; floor2 & {cayley [x, _]}}
# [[0b0, 0b0, 0b0, 0b0], [0b0, 0b1, 0b1, 0b0], [0b0, 0b0, 0b1, 0b1], [0b0, 0b1, 0b0, 0b1]]
```

**Asked of every Floor.** Step 7 asked whether `e` times `e` turns. Two more of
its requirements are asked here. `heredity` says that a new Floor leaves the
older Floors alone: `older` takes a Room one Floor up by adding a `0b0`, so that
it does not differ from home at the new place. `order` says that the law gives
the same bit for two Rooms in either order exactly when one of them is home, or
they are the same Room. `:` is "or".

```hc
.older {(_ & {_}) + [0b0]};
.lefts {_ & {_ .0}};
.rights {_ & {_ .1}};
.heredity (.law, .ps)^{.p (lefts ps); .q (rights ps);
  (law [older p, older q]) = (law [p, q])
};
; {heredity [cayley, xs |&| ys]} ?~ (.xs Strip, .ys Strip)
# <>
.close {.ps _; .h (home ps); (((lefts ps) = h) : ((rights ps) = h)) : ((lefts ps) = (rights ps))};
.order (.law, .ps)^{.p (lefts ps); .q (rights ps);
  ((law [p, q]) = (law [q, p])) = (close ps)
};
; {order [cayley, xs |&| ys]} ?~ (.xs Strip, .ys Strip)
# <>
```

`hc/hotel.hc` asks every requirement in this way, and `cayley` meets them all.

**Is it the only one?** Nearly all of step 7 in `hc/hotel.hc` is about this
question, and it is the hardest part of the file. In outline, it does three
things.

1. It writes three other laws. Each one is allowed when a requirement is left
   out or made weaker. So the list cannot be shortened.
2. It tries every one of the 512 laws on Floor 2 for which home never turns. Two
   pass. They are one law written two ways: exchange the two orders at any one
   Room, and either becomes the other.
3. It argues, with symbols in place of Rooms, that the same holds on every
   Floor. HC checks the bookkeeping of that argument. It does not check the
   reasoning that ties the steps together, and the file says so.

**Is it the Cayley-Dickson construction?** The four cases of the law are asked,
of every Floor. The comparison with the Cayley-Dickson formula is counted, on
every pair of Rooms through Floor 4. The step from the four cases to the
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
