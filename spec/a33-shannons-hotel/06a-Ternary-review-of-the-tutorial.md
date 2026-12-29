# 06a. Review of the tutorial that states the mathematics

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** Review of `doc/hotel-tutorial.md` at `fc9e23d4`, against record 06.
Nothing in the tutorial is changed here. Line numbers are of that commit.

## 1. Verdict

Record 06 did what the ruling asked. The analogies are gone, the reader is told
each thing once, and the usual names are there. Steps 4, 5 and 6 are ready.

Two of the reasons it gives are wrong (sections 2 and 3). The results they
support are right, and both can be fixed with a few sentences. A reader who
loves mathematics is the one who will notice, so fix these before merging. The
rest is wording and length.

## 2. The reason for the conjugate is wrong (lines 646 to 648)

> The Hotel does not say which of `i` and `-i` is which. Exchanging them is the
> exchange of the two states in step 1, so a length must not change under it.

It is not that exchange. Exchanging the two states everywhere changes no address
at all. That is the result of step 3. The conjugate does change addresses. Here
is each Room of Floor 3, and where `mirror` sends it:

```hc
; [stay 0b0, stay 0b1, turned (stay 0b0), turned (stay 0b1)] & {[as-room _, as-room ((mirror [_]) .0)]}
# [[0b00, 0b00], [0b01, 0b11], [0b10, 0b10], [0b11, 0b01]]
```

It exchanges `i` and `-i`, and leaves 1 and -1 alone. No renaming of `heads` and
`tails` does that.

The right reason is already in step 8 of `hc/hotel.hc`: the mirror respects
multiplication. So no sum or product can tell `i` from `-i`. Suggested text:

> Exchange `i` and `-i`, and leave 1 and -1 alone. `mirror` does that: it sends
> `a + bi` to `a - bi`, which is called the **conjugate**. The conjugate of a
> product is the product of the conjugates. So nothing we can add or multiply
> says which of the two is `i`, and a length must not depend on it.

A box can show it. This needs `.moves` defined before it, and not after:

```hc
; (moves &|& moves) |& failing((.h, .k)^{(mirror (times [cayley, [h], [k]])) = (times [cayley, mirror [h], mirror [k]])}) .#
# 0
```

I also counted it on all 441 pairs from `walks`, with `level`: 0 failures.

## 3. The reason Floor 1 has one Room is wrong (lines 177 to 180, 220)

> nothing built here can tell a Room from the same Room with every entry
> replaced by its opposite

The Xorridor between them does. It is `0b1` at every place:

```hc
; xorridor [hth, opposite hth]
# [0b1, 0b1, 0b1]
```

Step 3 shows something else: if **both** Rooms are replaced, their Xorridor
stays the same. So the names can be exchanged on a whole Floor at once, and we
may fix one entry by choice. Suggested text for step 2:

> Its one entry could be either state. But step 3 shows that exchanging the two
> states in every Room at once changes no comparison. So we may choose the state
> that every Room begins with, and we choose `heads`.

Line 220 then reads "This is why step 2 could choose the first state." Record
06, section 5, has the same slip: "no Xorridor tells them apart." The choice
itself, 4a of record 04, is not affected.

## 4. Claims that are wider than what is shown

- **Line 8, "That question is enough to build the whole numbers."** The whole
  numbers come in step 5 as the lengths of strips. That uses lists of any length
  as well as the question. Say so: "That question, and lists to keep the answers
  in, are enough to build the whole numbers." Someone will object otherwise, and
  the objection is fair.
- **Line 671, "The theorem was not assumed."** What is derived is
  `a * a + b * b`. That this is the square of a distance is how the page then
  defines distance. Say: "We did not assume it. We asked for a product that does
  not depend on the choice, and take this one as the square of the length." The
  evidence that it is a good choice comes next: a quarter turn keeps it, and
  lengths multiply. The page shows the second. `hc/hotel.hc` also counts that a
  quarter turn of both numbers leaves `across` as it was.
- **Line 868, "the one product that does not depend on the choice."** It is not
  the only one. Its own square does not either. "A product that does not depend"
  is enough.
- **Line 912, "every claim should pass."** The run ends with 164 claims, 163
  pass, 0 fail and 1 unimplemented. A reader who runs it will think it is
  broken. Say: "One claim is marked unimplemented: HC cannot settle it yet. The
  rest should pass." "About a minute" is right; it took 72 seconds here.

## 5. Places where the reader may stumble

1. **Line 524, "With two other Rooms, the grouping matters."** It means `e` and
   two others, and it is true for that. Without `e` it reads as a rule for any
   three Rooms, and that fails on Floor 5. There, 1848 of the 2520 triples that
   it would cover depend on grouping. Say "With `e` and two other Rooms". Record
   06, section 5, says this is the count of 168, which is so on Floor 4 only.
2. **Line 708, `i` changes its address.** On Floor 3, `i` is `0b1`. On Floor 4
   it is `0b10`, and nothing says why. Add: "The old `i` gains a `0b0` at the
   end, since it does not differ from home at the new place. The new Room is
   `j`."
3. **Lines 722 to 730, 6 under "Floor 4".** The numbers of Floor 4 use the Rooms
   of Floor 3, so the answer for Floor 4 is the count labelled Floor 3. The text
   is correct, and it is the hardest thing to follow in step 8. State the rule
   once at the count: "The numbers of a Floor use the Rooms of the Floor below,
   so these are the counts for the numbers of Floors 3, 4 and 5."
4. **Line 690, "21 numbers".** `walks` has 21 strips, and they come to 13
   different numbers. `1 + i` and `i + 1` are both there, and zero is there five
   times. Say "21 strips".
5. **Line 552, "Nothing built before this step depended on order."** Joining two
   strips does, as strips. Say "No product before this step".

## 6. Length and shape

- **Step 8 is too long for one step.** Its prose is about 1,340 words, and about
  500 of them are the plane. Give the plane its own heading. It is the best
  result on the page, and today it is a bold line inside "Climb the ladder". The
  other Floors then read as one short question each.
- **The opening still promises a lot before the first box.** It names six number
  systems, Pythagoras, Drinfeld and Shannon. The paragraph on shtukas could be
  two sentences, since "So, is it a shtuka?" explains the word when the reader
  can use it.
- **Step 1 shows a five-part definition as its first HC.** The bullets are
  clear. Ask `heads - tails` first and show the definition second, and the
  reader knows what it is for.

If only one of these is done, split step 8.

## 7. What was checked

- `doc/hotel-tutorial.md`: 73 claims, 73 pass.
- `hc/hotel.hc`: 164 claims, 163 pass, 0 fail, 1 unimplemented.
- The four rules of step 7, written in Python from the prose alone, against the
  Cayley-Dickson formula of step 8: the same for every pair of Rooms on Floors 2
  to 5. So the prose of step 7 is exact.
- The 168 triples of Floor 4 are exactly those not on one line. The 1848 of
  Floor 5 were counted both in HC and in Python. With `e` among the three, all
  504 on Floor 5 depend on grouping.
- The boxes in sections 2 and 3, run after the tutorial's own definitions.
