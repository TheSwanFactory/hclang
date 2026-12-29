# Shannon's Hotel

## Is all of mathematics a shadow of constructive states?

Take two coins. Never ask which side is heads. Ask only whether they match.

**That is enough to build the whole numbers.** Then the negatives, and why two
of them multiply to a plus. Then a square root of -1, and with it a flat plane,
with right angles, and Pythagoras' theorem. Then the numbers that steer
spacecraft, and stranger ones, where even the brackets matter. No number goes
in, and no ruler.

So perhaps numbers are not where mathematics begins. Perhaps they are a shadow,
and something else is casting it. Mathematicians are hunting for such a thing,
and they have a name for it: an **absolute shtuka**. _Shtuka_ is Russian for
"thing". In the 1970s Vladimir Drinfeld found shtukas behind some close cousins
of the whole numbers. An absolute one would stand behind the whole numbers
themselves.

**We think this is one. You are about to build it.**

Lay the coins on a table, covered. A friend peeks under both, and tells you only
whether they match. Then both coins are turned over, still covered. **Does your
friend's answer change?**

It does not. If they matched, they still match. If they differed, they still
differ. You can forget which face is heads, and keep the answer.

That is the only idea you need. From it we will build a hotel, one Floor at a
time, and see who is living there.

Everything in the boxes on this page has been run. That the Hotel is an absolute
shtuka is our claim, and there is no agreed definition to settle it by.
[When you have built it](#so-is-it-a-shtuka), judge for yourself.

You need school algebra and no programming. The boxes hold a language called HC,
which does the building. In a box, a line that begins with `;` asks something,
and the line after it, which begins with `#`, is what HC answered. Each new sign
is explained where it first appears. If you forget one, look in
[Appendix A](#appendix-a-the-signs-in-one-place).

## 1. Two coins

We need something that can go one of two ways, and knows two things: what its
other side is, and whether it matches another one. Call it a **Contrast**. A
coin is one.

```hc
.Contrast (.mark <<>, []>)^{[
  .^ Contrast;
  .! {Contrast ((mark = <>) ? [] : <>)};
  .- .t^{(mark = (t .0)) ? 0b0 : 0b1};
  mark
]};
.heads (Contrast <>); .tails (Contrast []);
```

A dot gives a name to something, so this box makes three names. `Contrast` is a
coin maker. Hand it a mark, and it hands back a coin. Here is what it says, line
by line.

- **The mark is one of two things.** The outer angle brackets list what is
  allowed: `<>` or `[]`. Any two marks would do, and these are the plainest HC
  has.
- **Who made it.** `.^` records that this coin came from `Contrast`.
- **Its opposite,** `.!`, is a coin with the other mark. Braces hold work to be
  done when it is asked for. Read `test ? this : that` as "if the test is so,
  this, and otherwise that".
- **Its difference** from another coin `t` is `.-`. It is `0b0` if the two marks
  are the same, and `0b1` if they are not. Those are the two **bits**.
- **The mark itself** is kept inside, where `t .0` can find it.

Now play the opening trick with two coins that differ. Square brackets make a
list, so this asks two things at once.

```hc
; [heads - tails, heads.! - tails.!]
# [0b1, 0b1]
```

Different before, and different after. But that was one pair of coins, face up.
The trick was played with the coins covered. Can HC answer without looking?

```hc
; {(s.! - t.!) = (s - t)} ?~ (.s <^Contrast>, .t <^Contrast>)
# <>
```

It can. In braces is a claim about two coins, `s` and `t`. After `?~`, we say
only that each is something `Contrast` made, and not which way up it is. The
answer `<>` is HC's word for yes. It means **always**, whichever coins they are.
The word for no is `()`. (Yes, `<>` is also the mark we gave to heads.)

Not every claim is so lucky.

```hc
; {s = t} ?~ (.s <^Contrast>, .t <^Contrast>)
# $!.sometimes { s = t } <> (.s (Contrast <>), .t (Contrast <>)) () (.s (Contrast <>), .t (Contrast []))
```

Are two covered coins the same? Sometimes. HC shows a pair for which it is so,
heads and heads, and a pair for which it is not, heads and tails.

**A third coin.** Put one more coin on the table and call it `h`, for home. You
are told whether `s` matches home, and whether `t` does. Do `s` and `t` match
each other? Work it out before reading on.

If both match home, they match each other. If neither does, they match too,
because there is only one other face. If just one does, they differ. So compare
the two answers. `+^` compares two bits, and like minus it says `0b0` for the
same.

```hc
; {((h - s) +^ (h - t)) = (s - t)} ?~ (.h <^Contrast>, .s <^Contrast>, .t <^Contrast>)
# <>
```

Now imagine coins with three faces. If two of them both differ from home, must
they still match each other? They need not. Everything that follows works
because there are exactly two sides.

## 2. Keep a diary

Put one coin on the table and come back to it each evening. Sometimes you turn
it over, and sometimes you leave it. Every evening, write down what you see.

```hc
.a heads; .kept [a];
.a (a.!); .kept (kept + [a]);
.a (a.!); .kept (kept + [a]);
; [a = (kept .0), kept.#]
# [<>, 3]
```

The coin is `a` and the diary is `kept`. Giving a name a second time replaces
what it had. `+` joins one list to the end of another, `kept .0` is the first
thing in the diary, and `kept.#` is how many there are.

The coin has been turned over twice, and it is back where it began. The diary
has three entries, and it can only grow. The coin forgets, and the diary
remembers.

**A Room is a diary:** what has been kept so far, oldest first. It is a list of
coins, and it may be any length.

```hc
.Room <[^Contrast]>;
; [kept ~ Room, [heads, 7] ~ Room]
# [<>, ()]
```

`x ~ T` asks whether `x` is a `T`. The diary is a Room. A list with a 7 in it is
not, because `Contrast` never made a 7.

Before the coin is on the table, the diary is empty. That Room is **Root**.

```hc
.root [];
; [root ~ Room, root.#]
# [<>, 0]
```

Put the coin down, and the diary has one entry. Which face is up? Nobody can
say, and it does not matter: turn over every coin in the story, and it is the
same story. So Root has one Room above it. On every evening after that, the coin
is left alone or turned over, so every other Room has two Rooms above it, and
those have two each.

This is the Hotel, and its levels are the **Floors**. It is named after Claude
Shannon, who showed that all information can be measured in bits. Floor 0 is
Root. Floor 1 has the one Room where the coin has just been put down. Floor 2
has a pair of Rooms, Floor 3 has four, and each Floor has twice as many as the
one below.

## 3. Find your way around

Two guests compare diaries, evening by evening: same, or different? The row of
answers is the **Xorridor** between their two Rooms. The name is a pun on "XOR",
the programmers' name for what `+^` does.

```hc
.xorridor (.p, .q)^{(p |&| q) & (.s, .t)^{s - t}};
; xorridor [[heads, tails, tails], [heads, heads, tails]]
# [0b0, 0b1, 0b0]
```

These guests disagree about the second evening only. The two signs do what the
guests did. `p |&| q` lays the lists side by side and pairs them off, which
programmers call a **zip**. `&` then does something to each pair, which they
call a **map**. What it does is in the braces, and `(.s, .t)^` names the two
coins it is given.

Suppose the hotel got heads and tails the wrong way round, in every diary. In
`opposite`, the underscore stands for whatever is handed in: first the diary,
and then, in the inner braces, each coin.

```hc
.opposite {_ & {_.!}};
; {(xorridor [opposite p, opposite q]) = (xorridor [p, q])} ?~ (.p Room, .q Room)
# <>
```

No Xorridor changes. That is so of every two Rooms, on Floors nobody will ever
visit. It is the coin trick, played once for each evening.

So a diary depends on which face we called heads, and a Xorridor does not. **The
Hotel is built from its Xorridors.**

**Pick a home.** Choose any Room and call it home. Compare every other Room on
its Floor with it. Let home be three heads.

```hc
.hhh [heads, heads, heads];
.hth [heads, tails, heads];
.htt [heads, tails, tails];
; [xorridor [hhh, hth], xorridor [hhh, htt]]
# [[0b0, 0b1, 0b0], [0b0, 0b1, 0b1]]
```

Both answers begin with `0b0`, and on one Floor they always will. Every diary
there began the same way, with the coin being put down. So the first bit says
nothing. Leave it out, and what is left is the Room's **address**: one bit for
each evening after the first.

```hc
.Rest {[.begun []; .rest []; .apply_ {.x _; .b begun; .r rest;
  @rest ((b = []) ? {r} : {r + [x]});
  @begun [x];
}]};
.rest {(_ | (Rest ())).rest};
.from (.start, .p)^{rest (xorridor [start, p])};
.pack {_ | \0\};
; [pack (from [hhh, hth]), pack (from [hhh, htt])]
# [0b10, 0b11]
```

`rest` answers a list without the first thing in it, and `from` is the address
of a Room, seen from home. You need not read `Rest` yet. It works like `Hold`,
which step 5 explains.

`pack` only makes the answer shorter to write. It takes a list of bits and
pushes them together into one row. `\0\` is an empty row, and `|` feeds the list
into it one bit at a time. That is a **fold**.

How far apart are those two Rooms? You can compare their addresses, or walk the
Xorridor between them.

```hc
; [0b10 +^ 0b11, pack (from [hth, htt])]
# [0b01, 0b01]
```

The answers agree. On each evening, that is the third coin of step 1.

From here on we can throw the diaries away. **A Room is its address,** a row of
bits. Home is all `0b0`, since it does not differ from itself. To go up a Floor,
add a bit at the end. So a Room on Floor 3 has two bits, and the one Room on
Floor 1 has none, which is written `\0\`. Root has no address at all, because it
has no first coin to compare with. `floor0` is Root itself, the empty list.

```hc
.next {[_ 0b0, _ 0b1]};
.floor0 root;
.floor1 [\0\];
.floor2 (floor1 &| {next _});
.floor3 (floor2 &| {next _});
.floor4 (floor3 &| {next _});
.floor5 (floor4 &| {next _});
.floors [floor2, floor3, floor4];
; floor3
# [0b00, 0b01, 0b10, 0b11]
; [floor0, floor1, floor2, floor3, floor4, floor5] & {_.#}
# [0, 1, 2, 4, 8, 16]
```

`next` answers the two Rooms above a Room: hand a row a bit, and it goes on the
end. `&|` does that for every Room on a Floor, and joins the answers into one
list. The Hotel is open.

## 4. Change who meets whom

A bit is a Room of Floor 2: the coin was put down, and on the one evening since
it was left alone, `0b0`, or turned over, `0b1`. Bits can be collected as well
as compared. Call a list of bits a **strip**. It can be as long as you like.
Take two strips, and put them together in three ways.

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

A `Bit` is one of two things, and a `Strip` is a list of them, as a Room was a
list of coins. The three ways are these.

- **Join** them end to end.
- **Compare matching places,** as the two guests did.
- **Compare every pair.** Each bit of one strip meets each bit of the other.
  `&|&` makes all the pairs, and then each pair is compared.

If everyone on one team shakes hands with everyone on the other, which of the
three counts the handshakes?

It is the last, so we call it `multiply`. It still does not care which side is
which. Turn over every bit in both strips, and the product is the same.

```hc
; {(multiply [xs & {_.!}, ys & {_.!}]) = (multiply [xs, ys])} ?~ (.xs Strip, .ys Strip)
# <>
```

## 5. Numbers walk in

**Count a strip.** Join a strip of two to a strip of three, and there are five
bits. Multiply them, and there are six, as two players meeting three make six
handshakes. There are the whole numbers, with adding and multiplying. Nobody put
them in. Counting is all that Floor 1 can do, since its one Room has nothing to
cancel against.

**Now let opposites cancel.** Floor 2 has a pair of Rooms, and they are
opposites. Read `0b0` as a step forward and `0b1` as a step back. Walk along the
strip. Whenever a step undoes one you are still holding, drop them both.
`settle` does this, and answers what is left in your hand.

```hc
.Hold {[.held []; .apply_ {
  .b _; .h held;
  @held ((h = []) ? [b, h] : {((h .0) = b.!) ? (h .1) : [b, h]});
}]};
.settle {(_ | (Hold ())).held};
; [settle [0b0, 0b0, 0b1], settle [0b1, 0b1]]
# [[0b0, []], [0b1, [0b1, []]]]
```

`Hold ()` is a fresh hand, and it starts empty. `.apply_` says what to do with
each step `b` that the fold feeds in, and `@held` changes what is held. If the
hand is empty, take the step. If the last step you took is its opposite, drop
that one. Otherwise take this one too. So the first strip leaves one step
forward, and the second leaves two steps back, one tucked inside the other.

Take a step forward and a step back. You are where you began, and yet you
walked. The Hotel keeps both facts.

```hc
; [(settle [0b0, 0b1]) = [], [0b0, 0b1] = []]
# [<>, ()]
```

The strip settles to nothing, and it is not nothing. It comes to zero, and it
happened.

These are the **integers**: the whole numbers and their negatives. To see them
in ordinary dress, let `value` count what is left, and put a minus in front if
the steps are backward.

```hc
.size {.x _; (x = []) ? 0 : {1 + (size (x .1))}};
.value {.v (settle _); (v = []) ? 0 : {((v .0) = 0b0) ? (size v) : (-(size v))}};
; [value [0b0, 0b0, 0b0], value [0b1, 0b1], value [0b0, 0b1, 0b0, 0b1, 0b1]]
# [3, -2, -1]
; value ([0b0, 0b0, 0b0] + [0b1, 0b1, 0b1, 0b1, 0b1])
# -2
```

Three and minus five make minus two.

**Why is minus times minus plus?** You were probably told this as a rule. In the
Hotel it is something you can see. Multiplying compares. Let two `0b1`s meet
three `0b1`s. That is six pairs, and in every pair the bits match. So the
product is six `0b0`s, which is plus six.

```hc
; [value (multiply [[0b1, 0b1], [0b1, 0b1, 0b1]]), value (multiply [[0b0, 0b0], [0b1, 0b1, 0b1]])]
# [6, -6]
```

**May you cancel first, and multiply afterwards?** Suppose a strip holds a step
forward and a step back. Let both of them meet one bit of the other strip. One
matches it and the other does not, so their two answers cancel as well. In
short, turn over one of two bits and their comparison turns over.

```hc
; {(b.! +^ c) = (b +^ c).!} ?~ (.b Bit, .c Bit)
# <>
```

So strips should add and multiply just as the integers do. Let us try it on
every pair of strips up to three bits long, and count the failures. `|&` is a
**filter**: it keeps the members of a list that pass a test. `failing` turns the
test round, so what it keeps is what went wrong. `strips` is every Room on
Floors 2 to 4, read as a strip, and the empty strip as well. That is 15.

```hc
.failing (.test)^{{(test _).!}};
.strips ([[]] + ((floor2 + floor3 + floor4) & {_ & {_}}));
.cases (strips &|& strips);
; cases.#
# 225
; cases |& failing((.xs, .ys)^{(value (xs + ys)) = ((value xs) + (value ys))}) .#
# 0
; cases |& failing((.xs, .ys)^{(value (multiply [xs, ys])) = ((value xs) * (value ys))}) .#
# 0
```

225 pairs, and no failures. That is a count, so it is about those 225 pairs and
no others. The answers from `?~` were about every case at once.
[Appendix B](#appendix-b-how-hc-knows) says how HC can know that.

## 6. Put a name on the luggage

So far a step is forward or back, and that is a Room of Floor 2. A Room upstairs
has more evenings in its diary. Keep its first evening as the step, forward or
back. Read the later evenings as where in the Hotel it went. They are written
like a Room of the Floor below.

A **history** holds the two apart: a Room, and a bit that says which way round
it arrives. It is like `-3x` in algebra, which has a letter and a sign. The Room
is the letter, and the bit is the sign. `as-room` puts the bit back in front,
and shows the Room that a history is.

```hc
.as-room (.r, .s)^{pack ([s] + (r & {_}))};
; [as-room [\0\, 0b1], as-room [0b1, 0b0], as-room [0b01, 0b1]]
# [0b1, 0b01, 0b101]
```

So the histories at the Rooms of one Floor are the Rooms of the next Floor up. A
strip of them is a **number** of that Floor.

When two histories meet, compare their Rooms and compare their bits. If that
were all, what would happen when a history meets itself? It would come home with
the bit `0b0`, always. So every square would be plus one. And the order of two
histories could never matter, because comparing gives the same answer either way
round.

Can a square be minus one? It can if we allow one thing more. A meeting may
**turn**: flip the bit once more, depending on which two Rooms met. When it
turns is ours to choose, and a **law** is one such choice. The laziest law,
`still`, never turns.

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

In the first meeting, Rooms `0b01` and `0b11` compare to Room `0b10`, and the
bits compare to `0b1`. `stay` gives a Room the bit `0b0`. `times` is `multiply`
again: every history in one strip meets every history in the other.

Opposites still cancel, but only in the same Room, as `x` cancels `-x` and not
`-y`. Two strips are `level` when they come to the same thing in every Room.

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

`tally` counts how often something appears in a list. `level` puts one strip
together with the other turned about, and checks that every history there has as
many opposites as copies.

With `still`, nothing upstairs is any different from downstairs. Count the pairs
of Rooms on Floors 2, 3 and 4 where the order makes a difference.

```hc
.orders (.law, .fl)^{(fl &|& fl) |& failing((.p, .q)^{(law [p, q]) = (law [q, p])}) .#};
; floors & {orders [still, _]}
# [0, 0, 0]
```

A hotel where every Floor is the same is not worth climbing.

## 7. Let the turn notice

We want a law that notices when two Rooms go different ways, and at no other
time. Say that a new Floor has just been added. Call its newest step `e`: the
Room that differs from home at the last place only.

- **Home is quiet.** Meeting home never turns.
- **By itself,** `e` turns. So `e` times `e` is minus one.
- **With one other Room,** the order of the two matters, unless the other is
  home.
- **With two other Rooms,** it matters which two meet first, when all three
  truly go different ways.
- **The older Floors are left alone.** What was noticed stays noticed.

There is such a law, and you can work it out with a fingertip. Write the left
Room above the right one. Look at the last bit of each row, and then cover both.
In what is still showing, a row is **home** if every bit is `0b0`, or if nothing
is showing at all. Now do one of four things.

- Neither covered bit is `0b1`: do nothing.
- Only the lower one is: swap the two rows.
- Only the upper one is: turn, if the lower row is away from home.
- Both are: turn, if the lower row is home, and then swap the rows.

Repeat with what is showing until nothing is left. A swap affects only what you
do next.

Try `0b10` with `0b01`. The last bits are `0b0` and `0b1`, so swap. That leaves
`0b0` above `0b1`, so swap again. No turns.

Now try them the other way round, `0b01` with `0b10`. The last bits are `0b1`
and `0b0`, and the lower row still shows a `0b1`, so turn. That leaves `0b0`
above `0b1`, which is only a swap. One turn.

**The order mattered.** No meeting in the Hotel has done that before.

Here is the same law in HC. It is named after Arthur Cayley, whom you will meet
again in step 8.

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

You need not follow every line. It is a fold, like `settle`, that walks along
both rows at once and answers `0b1` for a turn. It gives the two answers you
found by hand. [Appendix C](#appendix-c-more-about-the-law) reads it line by
line.

Does the newest step always notice itself, on every Floor? Take any Room `r`.
Make it all home, and put a `0b1` on the end. That is `e`, one Floor up.

```hc
.home {_ & {0b0}};
.newer {(_ & {_}) + [0b1]};
.alone (.law, .r)^{.e (newer (home r)); (law [e, e]) = 0b1};
; {alone [cayley, r]} ?~ (.r Strip)
# <>
; {alone [still, r]} ?~ (.r Strip)
# ()
```

With `cayley` it always does, however high you climb. With `still` it never
does.

## 8. Climb the ladder

Now go up. The numbers of a Floor are strips of histories, at the Rooms of the
Floor below. Floor 0 is Root, and Floor 1 can only count. From Floor 2, each
Floor has a question at the top of the stairs. Try to answer it before you read
on.

**Floor 2: with only home, what can you count?** Its histories are at the one
Room of Floor 1. Each is a plus or a minus, and there is nothing to turn on.
These are the integers of step 5.

**Floor 3: can a square be negative?** Its histories are at the two Rooms of
Floor 2. Do `0b1` with `0b1` by hand. It is the fourth case. Nothing is left
showing, so the lower row is home. Turn.

```hc
; times [cayley, [stay 0b1], [stay 0b1]]
# [[0b0, 0b1]]
```

Room `0b1` times itself is home, with the bit flipped. Call home 1, and call
Room `0b1` by the letter `i`. Then that line says `i` times `i` is -1. No
integer does that. Now you can write numbers like `3 + 2i`, with three at home
and two in Room `0b1`. Floor 3 is the **complex numbers** with whole-number
parts. It has four Rooms, and they are 1, `i`, -1 and -`i`.

```hc
; [stay 0b0, stay 0b1, turned (stay 0b0), turned (stay 0b1)] & {as-room _}
# [0b00, 0b01, 0b10, 0b11]
```

**And now there is a plane.** Let home be a step east, and let `i` be a step
north. A number of Floor 3 is then a walk, and `point` says where it ends. Go
three east and four north. Then multiply the whole walk by `i`.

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

Draw both points on squared paper, and join each to the start. The second line
is the first after a quarter turn. The turn we allowed in step 6 really turns
things. Do it twice, and you face the other way. That is what `i` times `i` is
-1 looks like.

**How long is the walk?** Nobody has given us a ruler. But we know what to ask
of one. North could as well have been south, just as heads could have been
tails, so a length must not depend on it. `mirror` exchanges north and south.
Multiply the walk by itself, and then do the same with its mirror image.

```hc
.mirror {_ & (.r, .s)^{[r, s +^ r]}};
; [point (times [cayley, walk, walk]), point (times [cayley, mirror walk, mirror walk])]
# [[-7, 24], [-7, -24]]
```

Those differ, so that is no ruler. Now let the walk meet its own mirror image.

```hc
.measure {times [cayley, _, mirror _]};
; [point (measure walk), point (measure (mirror walk))]
# [[25, 0], [25, 0]]
```

The two agree, and the north part has gone. What is left is 25, which is
`3 * 3 + 4 * 4`. That is **Pythagoras' theorem**: a walk of 3 and 4 is 5 long,
and we have found the square of it. Nobody put it in. It is what is left when
the answer may not depend on which way is north.

Let two different walks meet in the same way, and keep the east part. Call it
`across`. It tells you whether they are at right angles.

```hc
.across (.xs, .ys)^{part [times [cayley, xs, mirror ys], 0b0]};
.squared {across [_, _]};
; [across [walk, walk], across [walk, times [cayley, [north], walk]]]
# [25, 0]
```

A walk and its quarter turn give 0. That is a right angle.

Do lengths multiply when walks do? Try every walk of up to two steps, in any of
the four directions, with every other.

```hc
.moves [east, north, turned east, turned north];
.walks ([[]] + (moves & {[_]}) + (moves &|& moves));
; (walks &|& walks).#
# 441
; (walks &|& walks) |& failing((.xs, .ys)^{(squared (times [cayley, xs, ys])) = ((squared xs) * (squared ys))}) .#
# 0
```

They do. Look at what has changed since step 3. There, any Room could be home,
and we had to pick one. This plane has a centre that nobody picked, the walk
that comes to nothing. It has lengths and right angles, and multiplying turns
and stretches it. So far it is a grid: you can stand only at whole-number
points, and the space between them is still to be earned.

**Floor 4: can you swap the factors?** Its histories are at the four Rooms of
Floor 3, and three of those are away from home. Call them `i` for `0b10`, `j`
for `0b01` and `k` for `0b11`.

```hc
; [meet [cayley, stay 0b10, stay 0b01], meet [cayley, stay 0b01, stay 0b10]]
# [[0b11, 0b0], [0b11, 0b1]]
```

These are the two you did by hand. `i` times `j` is `k`, and `j` times `i` is
minus `k`. These are the **quaternions**, which William Rowan Hamilton found in
1843. They are used today to turn things in three dimensions, in games and in
spacecraft.

Count again the pairs of Rooms where order matters, on Floors 2, 3 and 4.

```hc
; floors & {orders [cayley, _]}
# [0, 6, 42]
```

Order matters exactly when the two Rooms are different and neither is home.
Floor 3 has three Rooms away from home. Each can be paired with two others, and
three times two is 6. Floor 4 has seven, and seven times six is 42.

**Floor 5: can you move the brackets?** In school, `(2 * 3) * 4` and
`2 * (3 * 4)` are the same, and you stop writing the brackets. Among the numbers
of Floor 5 you have to keep them. Its histories are at the eight Rooms of
Floor 4.

```hc
; meet [cayley, (meet [cayley, stay 0b100, stay 0b010]), stay 0b001]
# [0b111, 0b0]
; meet [cayley, stay 0b100, (meet [cayley, stay 0b010, stay 0b001])]
# [0b111, 0b1]
```

The same three Rooms, in the same order, come to Room `0b111` one way round or
the other, depending on which two meet first. Do the last meeting by hand:
`0b100` with `0b011`. The last bits say swap, and that leaves `0b01` above
`0b10`. That is `j` times `i`, the pair that turned. These are the
**octonions**. `groups` counts the triples of Rooms where the brackets matter.

```hc
.regroup (.law, .x, .y, .z)^{
  (meet [law, (meet [law, stay x, stay y]), stay z]) = (meet [law, stay x, (meet [law, stay y, stay z])])
};
.groups (.law, .fl)^{((fl &|& fl) &|& fl) |& failing{regroup [law, _ .0 .0, _ .0 .1, _ .1]} .#};
; [groups [cayley, floor3], groups [cayley, floor4]]
# [0, 168]
```

There are none among the Rooms of Floor 3, and 168 among those of Floor 4.
Remember that number.

**Floor 6: can two things that are not zero multiply to zero?** On every Floor
so far they never do. That is why you can undo a multiplication by dividing.

```hc
.first [stay 0b1000, stay 0b0101];
.second [stay 0b1010, stay 0b0111];
; times [cayley, first, second]
# [[0b0010, 0b1], [0b1111, 0b0], [0b1111, 0b1], [0b0010, 0b0]]
; level [(times [cayley, first, second]), []]
# <>
```

Each strip has two histories in two different Rooms, so neither comes to zero.
But their product has two histories in Room `0b0010` and two in Room `0b1111`,
and each pair cancels. In school, if `x * y` is 0 then `x` or `y` is 0, and that
is how you solve equations by factoring. On Floor 6, among the **sedenions**, it
is no longer so.

Look back down the stairs.

| Floor | Rooms | Usual name                    | What it shows                |
| ----- | ----- | ----------------------------- | ---------------------------- |
| 0     | Root  |                               | nothing has happened yet     |
| 1     | 1     | whole numbers                 | counting                     |
| 2     | 2     | integers                      | opposites cancel             |
| 3     | 4     | complex numbers (whole parts) | a square can be -1: a plane  |
| 4     | 8     | quaternions                   | order matters                |
| 5     | 16    | octonions                     | brackets matter              |
| 6     | 32    | sedenions                     | multiplying cannot be undone |

Mathematicians climb this ladder too. Theirs is named after Arthur Cayley and
Leonard Dickson. A number on one Floor is a pair of numbers from the Floor
below, and from Floor 3 up one formula says how pairs multiply:

```text
(a, b)(c, d) = (ac - d*b, da + bc*)
```

The star flips the sign of every part that has left home. The four terms of the
formula are the four things you did with your fingertip. It is the same ladder,
and we reached it from two covered coins.

## Two side trips

**Where does 168 come from?** Leave home out, and Floor 4 has seven Rooms. Call
them points. Compare any two and you get a third. Call those three a line.

```hc
.points (floor4 |& {0b1 ~ _});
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

Here `~` looks inside: `0b1 ~ x` asks whether the row `x` has a `0b1` in it. So
a point is a Room that is not home.

There are seven points and seven lines. Every line has three points, and every
point is on three lines. Mathematicians call this the **Fano plane**, and it is
the smallest geometry of its kind. Nobody drew it. It fell out of comparing
Rooms.

Now pick a first point, in 7 ways. Pick a different second point, in 6 ways. The
third must be off the line through those two, and 4 points are. Seven times six
times four is 168. Those are exactly the triples where brackets matter: three
points that do not lie on one line.

**What shadow does a Room cast?** A Room is a row of bits, so it can be read as
a strip too. Call the value it comes to its shadow. On each Floor, count how
many Rooms cast each shadow.

```hc
.sides {[(tally [_, 0b0]), (tally [_, 0b1])]};
.excess {.s (sides _); (s .0) - (s .1)};
.shadow {excess (_ & {_})};
.census {.s (_ & {shadow _}); ([4, 3, 2, 1, 0, -1, -2, -3, -4] & {tally [s, _]}) |& {_ .> 0}};
; floor4 & {shadow _}
# [3, 1, 1, -1, 1, -1, -1, -3]
; [floor1, floor2, floor3, floor4, floor5] & {census _}
# [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]]
```

That is Pascal's triangle, one row for each Floor from 1 up.

## So, is it a shtuka?

Look at what you have built. You began with whether two coins match, and that is
not a number. The Rooms came next, and the Xorridors between them. The Fano
plane was there on Floor 4 as soon as you compared Rooms. The integers came from
reading strips, and they are only one way to read them. Then came a plane, and
the ruler for it was the one thing that did not care which way was north.

And reading loses something. Here are two different Rooms that cast the same
shadow. Compare each of them with Room `0b100`, and look at the shadows again.

```hc
; [shadow 0b010, shadow 0b100]
# [1, 1]
; [shadow (0b010 +^ 0b100), shadow (0b100 +^ 0b100)]
# [-1, 3]
```

The number 1 cannot tell those Rooms apart. The Hotel can. **The integers are
the shadow. The Hotel is the structure.**

That is why we think this is an absolute shtuka: a thing that comes before the
whole numbers, and casts them. It is our best guess, and this page does not
settle it. Mathematicians will ask for more. Drinfeld's shtukas come with a
special twist, called **Frobenius**, that belongs to a prime number. A shtuka is
nearly the same as its own twisted copy, and differs from it only at a few
chosen places. Nobody has yet found that twist in the Hotel, or matched the
Hotel to it for every prime.

If you know how, or know why it cannot be done, please tell us.

## Where to go next

The
[white paper](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/41ddecb49869f13562328c9db4b3a6b0b4ed0df58dbb28a4e0a8fd7e7454af9e/final/shtuka-white-paper.md)
takes the shadows further, and says where the question came from.

This page follows [`hc/hotel.hc`](../hc/hotel.hc), which tells the same story
tersely, in the same eight steps and with the same names. It writes `cayley` in
a longer way, to compare it with other laws, and HC says the two are the same
for Rooms of any length. The file holds several things this page only mentions:

- a trial of all 16 possible rules for two bits, which picks out comparing, in
  step 5,
- the case that `cayley` is the only law that notices, in step 7,
- the Cayley-Dickson formula written out on pairs of integers, in step 8,
- more wrong laws, and what catches each, in "Checking the checks".

Run it yourself with `deno task hc hc/hotel.hc -t`. It takes about a minute. It
prints a line for each claim and a summary at the end, and every claim should
pass.

The appendices below are for looking things up. The story does not need them.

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
| `x - y`              | the difference between two coins, or two numbers        |
| `x +^ y`             | compare bits, place by place: `0b1` where they differ   |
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

HC does not try the values one after another. It does what you do in algebra.
You know that `x + x` is `2x` without trying a single number, because you know
what `+` means. HC has the definitions, and reads them. Three kinds of thing are
read on this page.

**A definition that asks a question.** Whichever side a coin is, its opposite is
never the same coin, and the opposite of its opposite always is.

```hc
; {s = s.!} ?~ (.s <^Contrast>)
# ()
; {s = s.!.!} ?~ (.s <^Contrast>)
# <>
```

`Contrast` says that an opposite asks one question about the mark, so there are
two ways through it. If the mark is `<>`, the new coin gets `[]`. If it is not,
the schema says it must be `[]`, and the new coin gets `<>`. HC follows both.
For bits there is nothing to read. HC knows its own operators on bits, as you
know your times tables.

**A list of any length.** A Xorridor is made one place at a time, by a zip and a
map. So HC looks at one place and lets it stand for any place, as a letter in
algebra stands for any number. At that place, the claim about `opposite` in step
3 is the two coins of step 1.

**A fold.** The law of step 7 does the same thing at every bit, so a claim about
it can be settled the way a row of dominoes falls. Show it for empty rows. Show
that if it holds for a row, it holds for that row with one more bit. Then it
holds for every row, however long. This is called induction.

## Appendix C: more about the law

**Reading `cayley`.** By hand, you started at the newest bit and worked back. HC
starts at the oldest and works forward. It has not seen the later bits, so it
does not know which row will be on top. So `Walk` keeps two answers as it goes:
`turns`, for the rows as they are, and `swapped`, for the rows the other way
round. It also keeps whether each row has left home yet.

The zip hands over one bit from each row, `i` from the upper and `j` from the
lower. The line for `turns` is all four cases. There is a turn only when `i` is
`0b1`, and then only if the lower row is away, or the other way about when `j`
is `0b1` too. After that `j` says whether the rows below were swapped, and so
which of the two older answers to go on from. The line for `swapped` is the
same, with the two rows exchanged.

Here is the whole law on Floor 3. Each row is a left Room, and each column a
right Room, in the order `0b00`, `0b01`, `0b10`, `0b11`. The first row and the
first column are home, and they never turn.

```hc
; floor3 & {.x _; floor3 & {cayley [x, _]}}
# [[0b0, 0b0, 0b0, 0b0], [0b0, 0b1, 0b1, 0b0], [0b0, 0b0, 0b1, 0b1], [0b0, 0b1, 0b0, 0b1]]
```

**Asked of every Floor.** Step 7 asked whether the newest step notices itself.
Two more items on that list are asked here. `heredity` says that a new Floor
leaves the older Floors alone: `older` takes a Room one Floor up without leaving
home at the new place. `order` says that two Rooms meet alike in either order
exactly when one of them is home, or they are the same Room. `:` is "or".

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

`hc/hotel.hc` asks every item on the list in this way, and `cayley` passes them
all.

**Is it the only one?** Nearly all of step 7 in `hc/hotel.hc` is about this
question, and it is the hardest part of the file. In outline, it does three
things.

1. It writes three other laws. Each one gets in when a test is left out or made
   weaker. So the list cannot be shortened.
2. It tries every one of the 512 laws on Floor 3 that are quiet at home. Two
   pass. They are one law told two ways: exchange the two ways round at any one
   Room, and either becomes the other.
3. It argues, with symbols in place of Rooms, that the same holds on every
   Floor. HC checks the bookkeeping of that argument. It does not check the
   reasoning that ties the steps together, and the file says so.

**Is it the usual ladder?** The four cases of the law are asked, of every Floor.
The comparison with the Cayley-Dickson formula is counted, on every pair of
Rooms through Floor 5. The step from the four cases to the formula, on every
Floor, is an argument written out in the file, and HC does not check it.

## Appendix D: checking the checks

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
; [groups [marked, floor4], groups [cayley, floor4]]
# [0, 168]
```

The two laws are the same on Floors 2 and 3, and they part on Floor 4.
Clifford's law never shows grouping there. If the checks could not tell these
two apart, they would not be worth much.
