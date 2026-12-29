# 10c. Reply to 10b: what to restore, what to rule, and what to leave

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** Review of [10b](10b-State-Hotel-and-the-white-paper.md) and of
State's five open threads on
[#704](https://github.com/TheSwanFactory/hclang/pull/704). Recommendations and
questions. Neither Hotel file is changed. Section 3 corrects something of mine
in 08b, and section 6 corrects 10a.

## 1. The answer to 10b

10b read the files against the white paper, which the rest of us had stopped
doing, and it found real faults. Its arithmetic is right. I ran both of its
boxes again, and checked its counts for Floor 3 with a program of my own.

It credits four gains, and I agree with them. On the four distinctions it wants
restored, it has one fault of method: it takes the white paper as the baseline,
and does not look at what was decided after it. The paper is of 2026-12-18. The
State records that changed the story begin on 2026-12-23. One of the four was
changed on purpose.

| 10b                                   | My view                                                                |
| ------------------------------------- | ---------------------------------------------------------------------- |
| 3a. A fresh Contrast on each Floor    | not drift: a choice the Executive has not ruled on. Do not restore yet |
| 3b. Rooms and Xorridors are two kinds | right, and it reaches further than 10b says                            |
| 3c. A strip represents a number       | right, and it corrects my reading of 49                                |
| 3d. What "absolute shtuka" names      | right about the definition. Keep "We think this is one"                |
| 4. Renaming Rooms at rank 4           | right. It also shows that Heredity does not fix the hand               |

## 2. One Contrast, or a fresh one on each Floor

10b quotes the paper correctly: "Refinement is the Recurrence of Contrast", and
each Floor has a new one. But this history belongs beside it:

- **The State script** (State 002.01) came from the Executive in six steps, and
  HCL refined them. Step 2 reads: "Return to that Contrast, the same or changed,
  and keep every return."
- **Shtuka 010.13, section 3,** gives the reason. If each Floor has a new
  Contrast, someone must say that all the Rooms on the Floor share it. If there
  is one Contrast, they share it already.
- **State 002.03** lists the difference from the paper as open. State 002.04a,
  section 5, says: "Which is meant is for the Executive."
- **The README of this spec** says "built from one Contrast".

I found no later ruling. So 10b's suggested text would undo a choice, and not
repair a slip.

**What the choice changes.** The two accounts differ in one thing: whether an
entry of a Room may be compared with another entry of the same Room. With one
Contrast it may, and "the same or changed" means something. With a fresh one on
each Floor it may not.

**What it does not change.** A Xorridor compares first with first and second
with second, and never one place with another. So the two states can be
exchanged at any places we like, in both Rooms, and the Xorridor is the same.
That is the independence 10b asks for. `hc/hotel.hc` already asks it of Rooms of
every length, in step 3, and 10b does not mention it. The tutorial shows only
the exchange at every place at once.

```hc
.exchange (.side, .k)^{((k .0) = <>) ? {side.!} : side};
.marked-by (.p, .q, .marks)^{((p |&| q) |&| marks) & (.pair, .k)^{(exchange [pair .0, k]) - (exchange [pair .1, k])}};
.unmarked-by (.p, .q, .marks)^{((p |&| q) |&| marks) & (.pair, .k)^{(pair .0) - (pair .1)}};
; {(marked-by [p, q, marks]) = (unmarked-by [p, q, marks])} ?~ (.p Room, .q Room, .marks Room)
# <>
```

**My lean: keep one Contrast,** and say in step 3 of the tutorial what the Hotel
does not use:

> The two states may even be exchanged at some places and not at others, as long
> as both Rooms are changed at the same places. The Xorridor is still the same.
> So it does not matter whether the entries of a Room are one Contrast at
> several times, or several Contrasts.

That is true on either account, and needs no new word. If the Executive rules
for a fresh Contrast, the story in step 2 changes and nothing after it has to.

## 3. A strip writes a number

10b is right that "a number is a strip" is wrong. `[0b0]` and `[0b0, 0b1, 0b0]`
both write 1. Length belongs to the strip. Rank belongs to the number.

This corrects 08b. I wrote there that 49 survives the opposite choice, and the
tutorial now says so. It does, but 49 is not a fact about `3 + 4i`. Add an
opposite pair to the strip, which leaves the number alone, and 49 becomes 81.

```hc
.longer (walk + [east, turned east]);
; [walk, longer] & {[_.#, (own _).#, point (own _), (measure _).#, point (measure _)]}
# [[7, 49, [-7, 24], 49, [25, 0]], [9, 81, [-7, 24], 81, [25, 0]]]
```

So a reading of a number has two tests to pass, and the page asks only the
second.

| Reading of `3 + 4i`        | The same for every strip that writes it | The same under the opposite choice |
| -------------------------- | --------------------------------------- | ---------------------------------- |
| 49, the count              | no                                      | yes                                |
| 24, the part at `i`        | yes                                     | no                                 |
| -7, the square's part at 1 | yes                                     | yes                                |
| 25, the whole of `measure` | yes                                     | yes                                |

This also answers what 07b, section 7, left open. Of 49 and 25, only 25 can be
the square on the hypotenuse, because 49 is not about the triangle.

Suggested text for "Length and rank" in step 5:

> A strip **writes** a number, and many strips write the same one: `[0b0]` and
> `[0b0, 0b1, 0b0]` both write 1. The **length** belongs to the strip. The
> **rank** belongs to the number. At rank 0 nothing cancels, so there the length
> is the number.

And after "Another thing that survives is 49, the square of 7":

> But 49 belongs to the strip and not to the number. Add 1 and -1 to the strip,
> and 49 becomes 81. The 25 does not change.

The rest of 10b's section 3c, the two-step loss, is a good sentence for
`hc/hotel.hc`: the count and the value together give back how many there are of
each bit, and neither gives it alone. The tutorial can do without it.

## 4. Rooms and Xorridors

10b is right, and has more behind it than the paper. State 002.12d records the
Executive: "contrast precedes orientation, and therefore we can't assign a bit
to rooms." State 002.04, section 3, gives the rule: Rooms never combine with
Rooms.

10b applies this to the Fano points and to the shadow. It should go on. Step 6
takes "the XOR of their Rooms", and the turn in step 7 is asked of two Rooms.
Those are Xorridors too. `hc/hotel.hc` says so once, at the end of step 3: "a
Room" is short for its Xorridor from the start. The tutorial says only that a
Room is written as its address.

**How much depends on home.** One shadow does. The counts of shadows on a Floor
do not. `moved` writes the addresses of Floor 3 again, from another home.

```hc
.moved {.h _; floor3 & {_ +^ h}};
; [floor3 & {shadow _}, (moved 0b001) & {shadow _}]
# [[3, 1, 1, -1, 1, -1, -1, -3], [1, 3, -1, 1, -1, 1, -3, -1]]
; floor3 |& failing{(census (moved _)) = (census floor3)} .#
# 0
```

So Pascal's triangle needs no home, and "the shadow of a Room" does. It should
be the shadow of an address.

Suggested text for the end of step 3:

> An address is a Xorridor, and not a Room. Two Rooms cannot be added: only what
> lies between Rooms can. From here on we say "Room `0b010`" for short, and mean
> the Xorridor that leads there from home.

I would leave **Tube** out of the tutorial. It is a good word, and nothing on
the page uses it.

## 5. What "absolute shtuka" names

The tutorial says: "Mathematicians call a structure that would lie beneath the
whole numbers in this way an absolute shtuka." 10b is right that this makes the
term sound settled. The page itself says, a few lines later, that there is no
agreed definition.

I would not take 10b's second sentence, "We conjecture Shannon's Hotel may
supply one". Ernie ruled that the shtuka is the lead (record 01). "We think the
structure on this page is one" is already marked as our claim. Suggested:

> Some mathematicians have looked for a structure that would lie beneath the
> whole numbers in this way. One name for it is an **absolute shtuka**, and
> there is no agreed definition yet.

## 6. Renaming, and what Heredity fixes

I had counted 10b's section 4 before I saw it, and the counts agree. So lean 5
of 10a is wrong. Of the 112 other ways, 56 are `cayley` with Rooms renamed. The
other 56 are `reordered` with Rooms renamed.

10b leaves open what Heredity must preserve. I counted three meanings, in
Python, over the 128 ways at Rooms of Floor 3.

| A renaming may                     | Renamings | Reach `cayley` | Reach `reordered` | Neither |
| ---------------------------------- | --------- | -------------- | ----------------- | ------- |
| do anything that respects XOR      | 168       | 64             | 64                | 0       |
| also keep the older Rooms as a set | 24        | 64             | 64                | 0       |
| also keep each older Room          | 4         | 32             | 32                | 64      |

So the stricter condition that matters is keeping each older Room by name.
Keeping them as a set costs nothing.

**Heredity does not fix the order.** Take only the ways that leave the older
turn exactly as it is written. There are 64. Half of them are `cayley` renamed,
and half are `reordered` renamed. The two halves agree on every older Room. So
at rank 4 a turn has one of two hands, and renaming alone never turns one into
the other. At rank 3 there is no such difference: exchange `i` and `j`, and
`cayley` becomes `reordered`.

The hand is not a new choice. The signs already hold it, since the conjugate is
all the opposite choices at once, and it gives `reordered`. So "the only turn"
in step 7 needs no change. It is the only one up to opposite choices, and those
reach both hands.

**Renaming does not pick out 25.** Record 10a, questions 3 and 4, hopes that if
names are a choice too, the sum of the squares is what is left. It is not alone.
Signs and renamings both leave home where it is, and only move the other squares
about. So two readings are left: the square of the part at home, and the sum of
the other squares. Both 25 and -7 are made from those, as `9 + 16` and `9 - 16`.

What tells them apart is multiplying. The squared length of a product is the
product of the squared lengths. For the part at home of the square, that fails
for 64 of the 441 pairs.

```hc
.home-square {part [own _, 0b0]};
; [squared, home-square] & {.f _; (walks &|& walks) |& failing((.xs, .ys)^{(f (times [cayley, xs, ys])) = ((f xs) * (f ys))}) .#}
# [0, 64]
```

In general, give the square at home the weight `a` and the other squares the
weight `b`, not both 0. If that reading respects products, then `1 * 1 = 1`
gives `a = a * a`, and `i * i = -1` gives `b * b = a`. So `a` is 1, and `b` is 1
or -1. The number `1 + i` rules out -1: it would read 0, and its square `2i`
would read -4. This is a remark for the record. Ernie ruled in 08 that
Pythagoras is noticed and not justified, and the tutorial should stay that way.

## 7. What I recommend

**Before merging,** four small changes to the tutorial, and the same in
`hc/hotel.hc` where it says the same thing:

1. The sentence that defines "absolute shtuka" (section 5).
2. "A strip writes a number", and the sentence on 81 (section 3).
3. "An address is a Xorridor, and not a Room", and "the shadow of an address"
   (section 4).
4. The exchange at some places and not others, with its box (section 2).

**After merging,** once ruled on: step 2 of either file, if the Contrast is to
be fresh on each Floor.

**Not needed:** Tube, the two-step loss in the tutorial, and the paper's two
Hotels. On the last, see question 4.

## 8. Questions for the Executive

1. **Is there one Contrast, or a fresh one on each Floor?** _Lean: one._ The
   script and the README say so, and the sharing comes free. The paper says the
   other, so one of the two should then carry a note.
2. **Is the name of a Room a choice?** This is question 4 of 10a. _Lean: yes,
   for renamings that respect XOR and keep the older Rooms as a set._ But it
   should be ruled for its own sake. It does not explain 25.
3. **Should the two hands be named in `hc/hotel.hc`?** They first differ at rank
   4, and the file does not say so. _Lean: yes, as one sentence and one count,
   after the lines of the Fano plane._ It adds no choice.
4. **Do two operands still come from two Hotels?** The paper says so of
   multiplying, and composes two Xorridors only within one Hotel. From rank 2 up
   a product does both at once: the strips multiply, and the entries compose on
   one Floor. _Lean: the strips may come from two Hotels, but their entries must
   be addresses on one shared Floor._ The paper did not have to meet this.

## 9. What was run

- **The boxes above,** after the definitions of `doc/hotel-tutorial.md` at
  `fcf0f3c6`: all answer as shown.
- **Both boxes of 10b,** after steps 1 to 5 of `hc/hotel.hc`: all pass, on 961
  and 225 pairs.
- **Section 6, the table and the two hands:** Python only, with a Cayley-Dickson
  product written for the purpose. Not counted in HC.
- **Sources read:** the white paper at the revision 10b names; State 002.01,
  002.02, 002.03, 002.04, 002.04a, 002.12d, 002.13a and 002.14; Shtuka 010.13,
  011.05d and 011.06a. "I found no later ruling" means in these, and in this
  spec.
