# Shannon's Hotel, one step at a time

Two coins lie covered on a table. A friend peeks under both, and tells you only
whether they match. Then both coins are turned over, still covered. **Does your
friend's answer change?**

It does not. If they matched, they still match. If they differed, they still
differ. You can forget which face is heads, and keep the answer.

[`hc/hotel.hc`](../hc/hotel.hc) starts from that one question, and builds
several number systems out of it. It puts no numbers in. The whole numbers come
out, then the negative numbers, then the complex numbers, and then two stranger
systems called the quaternions and the octonions.

That file is written tersely, for people who already know where it is going.
This page walks the same eight steps slowly. You need school algebra: negative
numbers, and the rule that you multiply two sums by multiplying every part of
one with every part of the other. If you have met `i`, the square root of -1,
you will recognise it on Floor 1. If you have not, you will meet it there.

Every example here is real. A line that begins with `;` is something you can
type into HC, and the line after it, which begins with `#`, is what HC answers.
A line that begins with a dot and ends with `;` gives a name to something, and
answers nothing. The definitions have the names they have in `hc/hotel.hc`, so
you can move to that file when you are ready. Some of the examples are new, and
were chosen to be small.

## Just enough HC

You can read the examples with these few spellings.

- `0b0` and `0b1` are the two **bits**. `0b011` is three bits in a row.
- `x.!` is the opposite of `x`. For a bit, `0b0.!` is `0b1`. `x - y` is the
  difference between `x` and `y`. For numbers, minus is what you know from
  school.
- `x +^ y` compares two bits. It answers `0b0` when they are the same and `0b1`
  when they differ. On longer rows of bits it compares place by place.
- `[1, 2, 3]` is a list, and `xs.#` is how many things are in it. `xs .0` is the
  first of them. `[]` is a list with nothing in it.
- `{_ - 2}` is a small function. The underscore stands for whatever it is given.
  `(.a)^{a - 2}` is a function that names its input `a`. With one input you can
  leave out the brackets: `.a^{a - 2}`.
- `<>` means yes, and `()` means no. `x = y` asks whether two things are the
  same.
- `<0b0, 0b1>` is a **schema**: it lists the values a name may have. `<[T]>` is
  the schema of a list of `T`s, of any length. `<^F>` is the schema of whatever
  the function `F` makes.
- `x ~ T` asks whether `x` is in `T` (a schema or a list).
- `test ? this : that` answers `this` when the test is yes, else `that`. A
  branch in braces runs only if it is chosen.

Four operators work on whole lists. HC spells them with signs and not with
words, so each line below ends with a comment that gives the name programmers
use. Here they are on ordinary numbers.

```hc
; [1, 2, 3] & {_ * 2} # map
# [2, 4, 6]
; [1, 2, 3] |& {_ .< 3} # filter
# [1, 2]
; [1, 2] &|& [3, 4] # cartesian product
# [[1, 3], [1, 4], [2, 3], [2, 4]]
; [1, 2] |&| [3, 4] # zip
# [[1, 3], [2, 4]]
```

So a **map**, `&`, does something to each member, and a **filter**, `|&`, keeps
the members that pass a test. A **Cartesian product**, `&|&`, pairs everything
on the left with everything on the right. A **zip**, `|&|`, pairs them off side
by side, like the two halves of a zip.

Two more turn up inside definitions.

```hc
; [1, 2] &| {[_, _ * 10]} # flat map
# [1, 10, 2, 20]
; [0b0, 0b1, 0b1] | \0\ # fold
# 0b011
```

A **flat map**, `&|`, works like a map, and then joins the answers into one
list. A **fold**, `xs | thing`, feeds the members of `xs` to `thing` one at a
time, and `thing` keeps a running result. Here the running result is a row of
bits, which starts empty as `\0\` and takes in one bit at a time.

The rest of this page uses those six names.

## One way of knowing

Every check on this page does one thing. It builds something, looks at it, and
writes down what it saw. HC's word for that is to **vact**. A fact that has been
vacted is Verified As Constructively True: somebody built the thing, and the
answer was read off it.

There is no second set of rules to learn. HC runs its own operators on what was
built. **The fact is as wide as what was built,** and that gives two ways to
vact.

**Counted.** Build a list of cases, run a test on each, and count the ones that
fail.

```hc
.failing (.test)^{{(test _).!}};
; [1, 2, 3, 4] |& failing{_ .< 3}
# [3, 4]
; [1, 2, 3, 4] |& failing{_ .< 3} .#
# 2
```

`failing` turns a test round. `.!` is the opposite, so it says yes where the
test said no. The filter keeps the members that do not pass, and `.#` counts
them. Two of those four numbers are not less than 3, so two fail.

A count of 0 is a fact about the cases in the list. It says nothing about any
other case. A test that says neither yes nor no has no opposite, so the answer
is an error and not a count.

**Asked.** Build less. Write a claim in braces. After it write `?~`, and then
the names the claim is about, each with its schema. Say what each name may be,
and not which.

```hc
; {(x +^ x) = 0b0} ?~ (.x <0b0, 0b1>)
# <>
```

`?~` asks whether the claim holds of those names. HC answers `<>` when it always
holds, and `()` when it never holds. When it holds for some values and not for
others, HC answers `$!.sometimes`, and shows one of each. When HC cannot tell,
it says so, with `$!.unsettled`. It never guesses.

How can HC answer for every value at once? It does not try them one after
another. It does what you do in algebra. You know that `x + x` is `2x` without
trying a single number, because you know what `+` means. HC knows what every
word in a claim means, because it has the definitions: of each schema, of each
operator, and of each function the claim uses. It reads them. Only the schema
was built, so what has been vacted is about everything the schema allows.

HC reads three kinds of thing on this page. Each is explained where it first
appears: a definition that asks a question in step 1, a list of any length in
step 3, and a fold over such a list in step 7.

`hc/hotel.hc` always says which kind of check it is making, and so does this
page.

## 1. Begin with a name

Start with as little as possible: one thing that can go one of two ways. HC
calls such a thing a **Contrast**. To work with it we need two marks, one for
each way. HC has two things that need nothing before them: `<>`, which you met
as yes, and `[]`, the list with nothing in it. They will do. `()` would not: it
means that nothing is there, so a function handed `()` has been handed nothing.

**Opposite and difference.** Everything we do with a Contrast comes from one
question: are these two the same? `s.!` is the **opposite** of `s`, which is the
other side. `s - t` is the **difference** between two sides. It is a bit, `0b0`
for the same and `0b1` for different.

To write that down, we make the coins. `Contrast` is a **constructor**: a
function that makes a thing. Hand it a mark, and it hands back a coin that keeps
the mark and knows both of those.

```hc
.Contrast (.mark <<>, []>)^{[
  .^ Contrast;
  .! {Contrast ((mark = <>) ? [] : <>)};
  .- .t^{(mark = (t .0)) ? 0b0 : 0b1};
  mark
]};
```

The first line says that `mark` is `<>` or `[]`, and nothing else. The second
says who made the coin. The third is the opposite: a coin with the other mark.
The fourth is the difference: it compares its own mark with the mark of another
coin, `t`. The last keeps the mark in the coin, so `t .0` reads the mark of `t`.
That is all there is to know about a Contrast. Nothing else about it is stated
anywhere.

Make one of each.

```hc
.heads (Contrast <>); .tails (Contrast []);
; [heads .0, tails .0]
# [<>, []]
; [heads.! = tails, tails.! = heads]
# [<>, <>]
; [heads - heads, heads - tails, tails - heads, tails - tails]
# [0b0, 0b1, 0b1, 0b0]
```

`<^Contrast>` is the schema of whatever `Contrast` makes. It reads the line that
says who made the coin.

```hc
; [heads, tails.!, 7] & {_ ~ <^Contrast>}
# [<>, <>, ()]
```

**Work that waits.** A function is work that waits for a value. This one has a
coin already, and waits for another to compare with it.

```hc
.from-heads {heads - _};
; from-heads tails
# 0b1
; [heads, tails, tails] & from-heads
# [0b0, 0b1, 0b1]
```

**Asking.** A function tells you about the one value you give it. `?~` gives no
value, and tells you about all of them.

```hc
; {s = s.!} ?~ (.s <^Contrast>)
# ()
; {s = s.!.!} ?~ (.s <^Contrast>)
# <>
; {s = s.!.!.!} ?~ (.s <^Contrast>)
# ()
```

Whichever side `s` is, its opposite is never `s` itself, and the opposite of its
opposite always is. HC read what Contrast says an opposite is. That definition
asks one question about the mark, so there are two ways through it. On the
first, the mark is `<>`, and the new coin gets `[]`. On the second, the mark is
not `<>`. The schema says it must then be `[]`, and the new coin gets `<>`.
Either way the opposite is not `s`, and the opposite of that is.

**Which side is which?** Go back to the covered coins. We gave `<>` to heads and
`[]` to tails. That was our own choice, and the other would do as well. What
does not depend on it is whether two coins match, and `s - t` answers that. So
we can ask about coins without saying which way up they are.

```hc
; {(s - s) = 0b0} ?~ (.s <^Contrast>)
# <>
; {(s - s.!) = 0b1} ?~ (.s <^Contrast>)
# <>
; {s = t} ?~ (.s <^Contrast>, .t <^Contrast>)
# $!.sometimes { s = t } <> (.s (Contrast <>), .t (Contrast <>)) () (.s (Contrast <>), .t (Contrast []))
```

A coin does not differ from itself, and it does differ from its opposite. Are
`s` and `t` the same? Sometimes, and HC shows both ways. After `<>` are two
coins for which it is so: heads and heads. After `()` are two for which it is
not: heads and tails. Each coin is written as the call that makes it.

Now turn both coins over.

```hc
; {(s.! - t.!) = (s - t)} ?~ (.s <^Contrast>, .t <^Contrast>)
# <>
```

The difference is unchanged. That is the puzzle this page began with, and HC has
answered it. Which face to call heads was our choice, and the difference never
depended on it. That is why the Hotel is built from differences.

**Compare through a third coin.** Put one coin on the table and call it `h`, for
home. You are told whether `s` matches it, and whether `t` does. Do `s` and `t`
match each other? Work it out before reading on.

If both match home, they match each other. If neither does, they match too,
because there is only one other face. If just one does, they differ. So compare
the two answers.

```hc
; {((h - s) +^ (h - t)) = (s - t)} ?~ (.h <^Contrast>, .s <^Contrast>, .t <^Contrast>)
# <>
```

Minus compares two coins, and `+^` compares two differences. Each answers a bit,
with `0b0` for the same.

Now try a coin with a third face. If two of them both differ from home, must
they still match each other? They need not, so this only works because there are
exactly two sides. HC knows there are two because `Contrast` takes only two
marks.

## 2. Let it happen, and keep what happens

Now give `a` a value. It does not matter which, so take `heads`. Each time we
come back to it we may flip it or leave it, and we keep a record in `kept`.

```hc
; .a heads; .kept [a];
; .a (a.!); .kept (kept + [a]);
; .a (a.!); .kept (kept + [a]);
; [a = (kept .0), kept.#]
# [<>, 3]
.marks {_ & {_ .0}};
; marks kept
# [<>, [], <>]
```

`marks` reads the mark of each coin in a list.

By itself `a` is a coin on a table. It has been turned over twice, and it is
back where it began. The record is different: it holds three things, and it can
only grow. The coin forgets, and the record remembers.

**A Room is what has been kept so far,** oldest first. Its schema is a list of
whatever `Contrast` makes. The schema says nothing about how long the list is.

```hc
.Room <[^Contrast]>;
; [kept ~ Room, [heads, 7] ~ Room]
# [<>, ()]
```

The next time round, the side is kept or changed. So above every Room there are
two more Rooms, one for each. That is a tree, and its levels are the **Floors**
of the Hotel. Floor 0 has one Room, with nothing kept yet. Floor 1 has two,
Floor 2 has four, and each Floor has twice as many as the one below.

## 3. Compare Rooms

Compare two Rooms side by side, and write one bit for each place: same, or
different. That row of bits is the **Xorridor** between them. The name is a pun
on "XOR", the programmers' name for what `+^` does. In HC it is a zip of the two
Rooms, and then a map that takes the difference of each pair.

```hc
.xorridor (.p, .q)^{(p |&| q) & (.s, .t)^{s - t}};
; xorridor [[heads, tails, tails], [heads, heads, tails]]
# [0b0, 0b1, 0b0]
```

Those two Rooms differ in the middle place only. Now swap the two sides
everywhere, in both Rooms, as if you had turned every coin over. `opposite` does
that to one Room, with a map.

```hc
.opposite {_ & {_.!}};
; marks (opposite [heads, tails, tails])
# [[], <>, <>]
; xorridor [opposite [heads, tails, tails], opposite [heads, heads, tails]]
# [0b0, 0b1, 0b0]
```

The Xorridor is unchanged. That was one example. Here it is asked of every two
Rooms, of any length.

```hc
; {(xorridor [opposite p, opposite q]) = (xorridor [p, q])} ?~ (.p Room, .q Room)
# <>
```

Nobody could try every Room, since there is always a longer one. HC does not
have to. A Xorridor is made one place at a time, by a zip and a map. So HC looks
at one place and lets it stand for any place, as a letter in algebra stands for
any number. At that place the claim is the two coins of step 1, and that is
already a fact.

So a Room, as we wrote it, depends on which face we called heads. A Xorridor
does not: it is the same row of bits whichever choice we made.

**Pick a home.** Choose any Room and call it home. Every other Room then has an
**address**, which is its Xorridor from home. Take the Room with three heads as
home, and find the addresses of two others. `pack` writes a list of bits as one
row.

```hc
.pack {_ | \0\};
.hhh [heads, heads, heads];
.hth [heads, tails, heads];
.htt [heads, tails, tails];
; [pack (xorridor [hhh, hth]), pack (xorridor [hhh, htt])]
# [0b010, 0b011]
; [0b010 +^ 0b011, pack (xorridor [hth, htt])]
# [0b001, 0b001]
```

The last line compares the two addresses, and then the two Rooms themselves. The
answers agree. At each place, that is the third coin of step 1.

Home's own address is all `0b0`, because it does not differ from itself
anywhere. From here on, "a Room" is short for its address, written as a row of
bits with the oldest first. Add a bit at the end, and you are one Floor up.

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

`\0\` is a row of no bits at all, which is the one Room of Floor 0. `next` takes
a Room to the two above it.

## 4. Collect differences into strips

A Room's address has one bit for each step. A **strip** is a list of bits that
can be as long as you like. Here are two strips, put together in three ways.

```hc
.Bit <0b0, 0b1>;
.Strip <[Bit]>;
.multiply (.xs, .ys)^{(xs &|& ys) & (.x, .y)^{x +^ y}};
; [0b0, 0b1] + [0b1, 0b1] # join
# [0b0, 0b1, 0b1, 0b1]
; ([0b0, 0b1] |&| [0b1, 0b1]) & (.x, .y)^{x +^ y} # matching places
# [0b1, 0b0]
; multiply [[0b0, 0b1], [0b1, 0b1]] # every pair
# [0b1, 0b1, 0b0, 0b0]
```

- **Join** them end to end. This is how strips add.
- **Compare matching places.** This is the zip of step 3, and it is how Rooms
  are compared.
- **Compare every pair.** Each bit of one meets each bit of the other, the way
  you multiply two sums in algebra. This is how strips multiply. It is a
  Cartesian product, and then a map.

If everyone on one team shakes hands with everyone on the other, which of the
three counts the handshakes?

Turn every bit over in both strips, and the product is the same as before. That
is asked, of any two strips.

```hc
; {(multiply [xs & {_.!}, ys & {_.!}]) = (multiply [xs, ys])} ?~ (.xs Strip, .ys Strip)
# <>
```

In step 1 HC read what Contrast says an opposite is. A bit is not a Contrast.
Its opposite is HC's own, and so is `+^`. HC knows its own operators on bits as
you know your times tables, so there is no definition to read here. Turning two
bits over never changes whether they match.

## 5. Read a strip in two ways

**The first way: count.** Join a strip of two to a strip of three, and there are
five members. Multiply them, and there are six, as two players shaking hands
with three make six handshakes. Counting the members of strips gives you the
whole numbers, with their adding and their multiplying.

**The second way: let opposites cancel.** Go along the strip. Each bit cancels
an opposite bit if one is being held, and otherwise it is held. `settle` does
that with a fold, and what is left is what the strip comes to.

```hc
.Hold {[.held []; .apply_ {
  .b _; .h held;
  @held ((h = []) ? [b, h] : {((h .0) = b.!) ? (h .1) : [b, h]});
}]};
.settle {(_ | (Hold ())).held};
; [settle [0b0, 0b0, 0b1], settle [0b1, 0b1]]
# [[0b0, []], [0b1, [0b1, []]]]
```

In the first strip one pair cancelled, and one `0b0` is left. In the second
nothing cancelled, and two `0b1` are left. No number was used. What is left is
written as bits tucked inside each other.

Take a step forward and a step back. You are where you began, and yet you
walked. The Hotel keeps both facts.

```hc
; [(settle [0b0, 0b1]) = [], [0b0, 0b1] = []]
# [<>, ()]
```

The strip settles to nothing, and it is not the same as nothing. It comes to
zero, and it happened.

These are the **integers**: the whole numbers and their negatives. To see that,
`value` reads what is left as one of HC's own numbers. It calls leftover `0b0`
positive and leftover `0b1` negative. That choice is only a name, and the other
choice would tell the same story.

```hc
.size {.x _; (x = []) ? 0 : {1 + (size (x .1))}};
.value {.v (settle _); (v = []) ? 0 : {((v .0) = 0b0) ? (size v) : (-(size v))}};
; [value [0b0, 0b0, 0b0], value [0b1, 0b1], value [0b0, 0b1, 0b0, 0b1, 0b1]]
# [3, -2, -1]
; value ([0b0, 0b0, 0b0] + [0b1, 0b1, 0b1, 0b1, 0b1])
# -2
```

Three and minus five make minus two.

**Why minus times minus is plus.** You were probably told this as a rule. Here
it is not a rule. Multiplying compares. Let two `0b1`s meet three `0b1`s. That
is six pairs, and in every pair the two bits match. So the product is six
`0b0`s, which is plus six.

```hc
; [value (multiply [[0b1, 0b1], [0b1, 0b1, 0b1]]), value (multiply [[0b0, 0b0], [0b1, 0b1, 0b1]])]
# [6, -6]
```

Minus two times minus three is six, and two times minus three is minus six.

**Why you may cancel first.** Suppose a strip holds a `0b0` and a `0b1`, which
cancel. Let both of them meet one bit of the other strip. One matches it and the
other does not, so their two answers cancel as well. In short: turn over one of
two bits, and their comparison turns over.

```hc
; {(b.! +^ c) = (b +^ c).!} ?~ (.b Bit, .c Bit)
# <>
```

Here is a count over every pair of strips up to three bits long, 225 pairs in
all. Joining adds the values, and multiplying multiplies them, with no failures.

```hc
.strips ([[]] + ((floor1 + floor2 + floor3) & {_ & {_}}));
.cases (strips &|& strips);
; cases.#
# 225
; cases |& failing((.xs, .ys)^{(value (xs + ys)) = ((value xs) + (value ys))}) .#
# 0
; cases |& failing((.xs, .ys)^{(value (multiply [xs, ys])) = ((value xs) * (value ys))}) .#
# 0
```

Why compare, and not some other rule? `hc/hotel.hc` tries all 16 possible rules
for two bits. Only comparing, and its mirror image, let a step out and back
count for nothing inside a product.

## 6. Give each difference its Room

So far a strip holds bits and nothing else. Now let each bit remember the Room
it was found in. A **history** is a pair: a Room, and a bit that says which way
round it arrives. A strip is now a list of histories.

A term in algebra, such as `-3x`, has a sign and a letter. A history is like
that. The Room is the letter, and the bit is the sign.

When two histories meet, compare their Rooms, and compare their bits. If that
were all, what would happen when a history meets itself? It would come home with
the bit `0b0`, always. So every square would be plus one. And the order of two
histories could never matter, because comparing gives the same answer either way
round.

Can a square be minus one? It can if we allow one thing more. The meeting may
**turn**: flip the bit once more, depending on which two Rooms met. When it does
is ours to choose, and a **law** is one such choice. The simplest law, `still`,
never turns.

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

Rooms `0b01` and `0b11` compare to Room `0b10`, and the bits `0b0` and `0b1`
compare to `0b1`. `times` is `multiply` again: every history in one strip meets
every history in the other.

Two strips are `level` when they come to the same thing at every Room, once
opposites cancel there. It is like collecting like terms. `tally` counts how
many times something appears in a list.

```hc
.tally (.xs, .x)^{(xs |& {_ = x}).#};
.turned (.room, .side)^{[room, side.!]};
.about {_ & {turned _}};
.level (.xs, .ys)^{
  .all (xs + (about ys));
  (all |& failing{(tally [all, _]) = (tally [all, turned _])} .#) = 0
};
; [level [[[0b01, 0b0], [0b01, 0b1]], []], level [[[0b01, 0b0], [0b10, 0b1]], []]]
# [<>, ()]
```

Two opposite histories in one Room come to nothing. In different Rooms they do
not cancel.

With `still`, the Rooms add nothing new. Any two histories meet alike in either
order. `orders` counts the pairs of Rooms where the order makes a difference, on
Floors 1, 2 and 3.

```hc
.orders (.law, .fl)^{(fl &|& fl) |& failing((.p, .q)^{(law [p, q]) = (law [q, p])}) .#};
; floors & {orders [still, _]}
# [0, 0, 0]
```

## 7. Let the turn notice

What should the law be? Here is what `hc/hotel.hc` wants from it. Call the
newest step `e`: the Room that differs from home at the newest place only.

- **Home is quiet.** Meeting home never turns. Home is only where the comparing
  starts.
- **By itself.** `e` met with `e` comes home turned.
- **With one other Room.** The order of the two matters, unless the other Room
  is home.
- **With two other Rooms.** How you group the three matters, when the three are
  truly different: none is home, and no comparison among them is.
- **Heredity.** A new Floor leaves the older Floors alone. What was noticed
  stays noticed.

In short, the turn should notice exactly when Rooms go different ways, and at no
other time.

**The law, by hand.** You can find the turn with a fingertip. Write the left
Room above the right one. Look at the last bit of each row, and then cover both.
In what is still showing, a row is **home** if every bit is `0b0`. A row with
nothing showing counts as home. Now do one of four things.

- Neither covered bit is `0b1`: do nothing.
- Only the lower one is: swap the two rows.
- Only the upper one is: turn, if the lower row is away from home.
- Both are: turn, if the lower row is home, and then swap the rows.

Repeat with what is showing until nothing is left. A swap affects only what you
do next.

Try `0b10` with `0b01`. The last bits are `0b0` and `0b1`, so swap. That leaves
`0b0` above `0b1`, so swap again. No turns. Now try them the other way round,
`0b01` with `0b10`. The last bits are `0b1` and `0b0`, and the lower row still
shows a `0b1`, so turn. That leaves `0b0` above `0b1`, which is only a swap. One
turn. The order mattered.

Here it is in HC. The law is named after Arthur Cayley, whom you will meet again
in step 8.

You started at the newest bit and worked back. HC starts at the oldest and works
forward, with a fold. It has not seen the later bits, so it does not know which
row will be on top. So it keeps two answers as it goes: `turns`, for the rows as
they are, and `swapped`, for the rows the other way round. It also keeps whether
each row has left home yet.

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

The zip hands over one bit from each row, `i` from the upper and `j` from the
lower. `+|` answers `0b1` when either bit is, and `+&` when both are.

The line for `turns` is all four cases. There is a turn only when the upper bit
`i` is `0b1`, and then only if the lower row is away, or the other way about
when `j` is `0b1` too. After that `j` says whether the rows below were swapped,
and so which of the two older answers to go on from. The line for `swapped` is
the same, with the two rows exchanged.

```hc
; floor2 & {.x _; floor2 & {cayley [x, _]}}
# [[0b0, 0b0, 0b0, 0b0], [0b0, 0b1, 0b1, 0b0], [0b0, 0b0, 0b1, 0b1], [0b0, 0b1, 0b0, 0b1]]
```

The table above is the whole law on Floor 2. Each row is a left Room, and each
column a right Room, in the order `0b00`, `0b01`, `0b10`, `0b11`. The first row
and the first column are home, and they never turn.

**Asked on every Floor.** The law does the same thing at every bit, so a claim
about it can be settled the way a row of dominoes falls. Show it for empty rows.
Show that if it holds for a row, it holds for that row with one more bit. Then
it holds for every row, however long. This is called induction, and it is how HC
reads a fold over a list of any length.

```hc
.home {_ & {0b0}};
.older {(_ & {_}) + [0b0]};
.newer {(_ & {_}) + [0b1]};
.alone (.law, .r)^{.e (newer (home r)); (law [e, e]) = 0b1};
; {alone [cayley, r]} ?~ (.r Strip)
# <>
; {alone [still, r]} ?~ (.r Strip)
# ()
```

Here `r` is any Strip, so it is a Room of any length, and the answer is about
every Floor at once. No Floor was tried. With `cayley`, the newest step met with
itself always comes home turned. With `still` it never does.

Heredity is asked the same way. `older` takes a Room one Floor up without
leaving home at the new place.

```hc
.lefts {_ & {_ .0}};
.rights {_ & {_ .1}};
.heredity (.law, .ps)^{.p (lefts ps); .q (rights ps);
  (law [older p, older q]) = (law [p, q])
};
; {heredity [cayley, xs |&| ys]} ?~ (.xs Strip, .ys Strip)
# <>
```

`hc/hotel.hc` asks every item on the list above in this way, and `cayley` passes
them all.

**Is it the only one?** Nearly all of step 7 in `hc/hotel.hc` is about this
question, and it is the hardest part of the file. In outline, it does three
things.

1. It writes three other laws. Each one gets in when a test is left out or made
   weaker. So the list cannot be shortened.
2. It tries every one of the 512 laws on Floor 2 that are quiet at home. Two
   pass. They are one law told two ways: exchange the two ways round at any one
   Room, and either becomes the other.
3. It argues, with symbols in place of Rooms, that the same holds on every
   Floor. HC checks the bookkeeping of that argument. It does not check the
   reasoning that ties the steps together, and the file says so.

## 8. Climb the ladder

With the law chosen, each Floor is a rung, and each rung has a question. Try to
answer it before you read on.

**Floor 0: with only home, what can you count?** Each history is a plus or a
minus, and there is nothing to turn on. This is step 5 again: the integers.

**Floor 1: can a square be negative?** By hand, `0b1` with `0b1` is the fourth
case. Nothing is left showing, so the lower row is home. Turn.

```hc
; times [cayley, [stay 0b1], [stay 0b1]]
# [[0b0, 0b1]]
```

Room `0b1` times Room `0b1` is home, with the bit flipped. Call home 1, and call
Room `0b1` by the letter `i`. Then that line says `i` times `i` is -1. No
integer does that. Now you can write numbers like `3 + 2i`, with three at home
and two in Room `0b1`. Floor 1 is the complex numbers with whole-number parts.

**Floor 2: can you swap the factors?** Give the three Rooms away from home the
names `i` for `0b10`, `j` for `0b01` and `k` for `0b11`.

```hc
; [meet [cayley, stay 0b10, stay 0b01], meet [cayley, stay 0b01, stay 0b10]]
# [[0b11, 0b0], [0b11, 0b1]]
```

You did both of these by hand in step 7. `i` times `j` is `k`, and `j` times `i`
is minus `k`. These are the **quaternions**, which William Rowan Hamilton found
in 1843. They are used today to turn things in three dimensions, in games and in
spacecraft.

Two Rooms meet alike in either order exactly when one of them is home, or they
are the same Room. That is asked, of every Floor. Then the pairs where order
matters are counted, on Floors 1, 2 and 3.

```hc
.close {.ps _; .h (home ps); (((lefts ps) = h) : ((rights ps) = h)) : ((lefts ps) = (rights ps))};
.order (.law, .ps)^{.p (lefts ps); .q (rights ps);
  ((law [p, q]) = (law [q, p])) = (close ps)
};
; {order [cayley, xs |&| ys]} ?~ (.xs Strip, .ys Strip)
# <>
; floors & {orders [cayley, _]}
# [0, 6, 42]
```

Floor 2 has three Rooms away from home. Each can be paired with two others, and
three times two is 6. Floor 3 has seven, and seven times six is 42.

**Floor 3: can you move the brackets?** In school, `(2 * 3) * 4` and
`2 * (3 * 4)` are the same, and you stop writing the brackets. On Floor 3 you
have to keep them.

```hc
; meet [cayley, (meet [cayley, stay 0b100, stay 0b010]), stay 0b001]
# [0b111, 0b0]
; meet [cayley, stay 0b100, (meet [cayley, stay 0b010, stay 0b001])]
# [0b111, 0b1]
```

The same three Rooms in the same order come to Room `0b111` one way round, or
the other, depending on which two meet first. Do the second one by hand: `0b100`
with `0b011`. The last bits say swap, and that leaves `0b01` above `0b10`. That
is `j` times `i`, the pair that turned. These are the **octonions**. `groups`
counts the triples of Rooms where grouping matters.

```hc
.regroup (.law, .x, .y, .z)^{
  (meet [law, (meet [law, stay x, stay y]), stay z]) = (meet [law, stay x, (meet [law, stay y, stay z])])
};
.groups (.law, .fl)^{((fl &|& fl) &|& fl) |& failing{regroup [law, _ .0 .0, _ .0 .1, _ .1]} .#};
; [groups [cayley, floor2], groups [cayley, floor3]]
# [0, 168]
```

There are none on Floor 2, and 168 on Floor 3. The first side trip below finds
out where 168 comes from.

**Floor 4: can two things that are not nothing multiply to nothing?** On every
Floor so far they never do, and so multiplying can be undone, the way dividing
undoes it. On Floor 4 they can, and undoing ends.

```hc
.first [stay 0b1000, stay 0b0101];
.second [stay 0b1010, stay 0b0111];
; times [cayley, first, second]
# [[0b0010, 0b1], [0b1111, 0b0], [0b1111, 0b1], [0b0010, 0b0]]
; level [(times [cayley, first, second]), []]
# <>
```

Each of those strips has two histories in two different Rooms, so neither comes
to nothing. Their product has two histories in Room `0b0010` and two in Room
`0b1111`, and each pair cancels. In ordinary algebra, if `x * y` is 0 then `x`
or `y` is 0. That is how you solve equations by factoring. On Floor 4 it is no
longer so.

Here is the whole ladder.

| Floor | Rooms | Usual name                    | What it shows                |
| ----- | ----- | ----------------------------- | ---------------------------- |
| 0     | 1     | integers                      | where the counting starts    |
| 1     | 2     | complex numbers (whole parts) | a square can be -1           |
| 2     | 4     | quaternions                   | order matters                |
| 3     | 8     | octonions                     | grouping matters             |
| 4     | 16    | sedenions                     | multiplying cannot be undone |

**Why it is called a ladder.** The usual recipe for these systems is named after
Arthur Cayley and Leonard Dickson. A number on one Floor is a pair of numbers
from the Floor below, and one formula says how pairs multiply:

```text
(a, b)(c, d) = (ac - d*b, da + bc*)
```

The star flips the sign of every part that has left home. On Floor 0 nothing has
left home, so the star does nothing there, and on Floor 1 the formula is the
school rule for multiplying `a + bi` by `c + di`. Try it.

The four cases of the law in step 7 are the four terms of this formula.
`hc/hotel.hc` asks each case of every Floor, and then writes the formula out a
second time, on plain pairs of integers. The two agree on every pair of Rooms
through Floor 4. So the Hotel is the same ladder, reached from one question with
two answers.

Be clear about which kind of check that is. The four cases are asked, of every
Floor. The comparison with the formula is counted, through Floor 4. The step
from the four cases to the formula, on every Floor, is an argument written out
in the file, and HC does not check it.

## Two side trips

`hc/hotel.hc` makes these on the way, in steps 3 and 5.

**Seven points and seven lines.** Leave home out, and Floor 3 has seven Rooms.
Call them points. Compare any two and you get a third. Call those three a line.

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

There are seven points and seven lines. Every line has three points, and every
point is on three lines. Mathematicians call this the Fano plane, and it is the
smallest geometry of its kind. Nobody drew it. It fell out of comparing Rooms.

Now for the 168. Pick a first point, in 7 ways. Pick a different second point,
in 6 ways. The third must be off the line through those two, and 4 points are.
Seven times six times four is 168. Those are exactly the triples where grouping
matters: three points that do not lie on one line.

**Shadows.** A Room is a row of bits, so it can be read as a strip too. Call the
value it comes to its shadow. On each Floor, count how many Rooms cast each
shadow.

```hc
.sides {[(tally [_, 0b0]), (tally [_, 0b1])]};
.excess {.s (sides _); (s .0) - (s .1)};
.shadow {excess (_ & {_})};
.census {.s (_ & {shadow _}); ([4, 3, 2, 1, 0, -1, -2, -3, -4] & {tally [s, _]}) |& {_ .> 0}};
; floor3 & {shadow _}
# [3, 1, 1, -1, 1, -1, -1, -3]
; [floor0, floor1, floor2, floor3, floor4] & {census _}
# [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]]
```

That is Pascal's triangle, one row for each Floor.

## Checking the checks

A test that cannot fail tells you nothing. In a science experiment you run a
control: a case where you know what should happen, to show that your instrument
works. `hc/hotel.hc` ends with controls. Each is a law that is wrong in a known
way, and each must be caught.

You have seen one already. `still` never turns, and `alone` answered `()` for
it. Here is another. `marked` is Clifford's law, which belongs to a different
family of number systems. It never swaps the rows. And it does not ask whether
the lower row shows any `0b1`, but whether it shows an odd number of them.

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

The two laws are the same on Floors 1 and 2, and they part on Floor 3.
Clifford's law never shows grouping there. If the checks could not tell these
two apart, they would not be worth much.

## Where to go next

Open [`hc/hotel.hc`](../hc/hotel.hc). Its eight steps have the same numbers as
the steps here. It holds several things this page only described:

- the test that picks comparing out of the 16 rules for two bits, in step 5,
- the case that `cayley` is the only law that notices, in step 7,
- the formula written out on pairs of integers, in step 8,
- more wrong laws, and what catches each, in "Checking the checks".

Run it yourself with `deno task hc hc/hotel.hc -t`. It takes about a minute. It
prints a line for each claim and a summary at the end, and every claim should
pass.
