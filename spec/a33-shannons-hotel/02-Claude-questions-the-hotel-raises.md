# 02. Questions the Hotel raises

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-28\
**Status:** Questions for Ernie, each with a lean. Nothing here is built. What
was measured ran on `942f8d0d`, on definitions copied from `hc/hotel.hc`.

## Question 1. Is length the thread of the ladder?

**Context.** On Floor 1 a walk has a length, and lengths multiply when walks do.
The same rule works on any Floor: change the sign at every Room away from home,
multiply, and read the integer at home. I took every strip of two histories in
two different Rooms, and every pair of those strips.

| Floor | Pairs of strips | Pairs whose lengths do not multiply |
| ----- | --------------- | ----------------------------------- |
| 1     | 1               | 0                                   |
| 2     | 36              | 0                                   |
| 3     | 784             | 0                                   |

On Floor 4, `first` and `second` from step 8 each have squared length 2, and
their product has 0, where 4 was due. So what ends on Floor 4 is the ruler.

- **1a.** Should step 8 of both files carry length up every Floor?
- **1b.** Should Floor 4 be told as the place where the ruler breaks?

**Lean:** yes to both. It joins Pythagoras to the top of the Hotel. That lengths
multiply through Floor 3 is classical.

## Question 2. Should the Hotel show that nothing else will do for a mirror?

**Context.** Shtuka 15 picks the mirror. Both files only show that it works.
There are four ways to change signs at the two Rooms of Floor 1. Take the walk
one east and one north, and its mirror image. Multiply each by its own changed
copy, under each rule.

| Sign changed at | The walk | Its mirror image | Alike? |
| --------------- | -------- | ---------------- | ------ |
| neither         | (0, 2)   | (0, -2)          | no     |
| the step away   | (2, 0)   | (2, 0)           | yes    |
| home            | (-2, 0)  | (-2, 0)          | yes    |
| both            | (0, -2)  | (0, 2)           | no     |

Two pass: the mirror and its opposite. The opposite gives a step east the length
-1. This has the same shape as step 5, where only comparing and its opposite
respect cancelling.

**Lean:** add this table to `hc/hotel.hc` as one count, and one sentence to the
tutorial.

## Question 3. Is the mirror a Frobenius?

**Context.** The tutorial says that nobody has found Frobenius in the Hotel. On
Floor 1 there is something to say. Take a point of the plane, and multiply it by
itself until there are `p` copies. Compare the answer with the point, and with
its mirror image, up to multiples of `p`. I tried the 49 points from (0, 0) to
(6, 6).

| Prime | Differ from the point | Differ from its mirror image |
| ----- | --------------------- | ---------------------------- |
| 2     | 21                    | 21                           |
| 3     | 28                    | 0                            |
| 5     | 0                     | 35                           |
| 7     | 42                    | 0                            |
| 11    | 42                    | 0                            |
| 13    | 0                     | 42                           |

So at 3, 7 and 11 the `p`-th power is the mirror. At 5 and 13 it is no change.
At 2 it is neither. The same primes sort by length: 2, 5 and 13 are squared
lengths of walks, and 3, 7 and 11 are not. So 5 comes apart on the plane, as
(2 + i)(2 - i), and 3 does not.

This is standard number theory, about the integers with `i` added. It is not a
shtuka: there is no leg, and no comparison away from one. But the mirror was
picked by asking that a length not depend on which way is north, and it turns
out to be the Frobenius twist at those primes.

It is a different question from
[Shtuka 012.12a](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/41ddecb49869f13562328c9db4b3a6b0b4ed0df58dbb28a4e0a8fd7e7454af9e/issues/012-complex-geometry/012.12a-Hilary-where-the-twist-meets-Frobenius.md),
which rotates the bits of a Room, and finds that this fails to respect meeting
from its rank 4 on.

- **3a.** Does this belong in Shtuka 007 or 012 on protology before it goes in
  either file?
- **3b.** Should the tutorial's sentence change? "Nobody has yet found that
  twist in the Hotel" is too strong if this counts.

**Lean:** protology first, for review by agents who know the subject. Then
change the sentence, to say what is found on Floor 1 and what is still missing.

## Question 4. What should a leg be?

**Context.** A shtuka is nearly the same as its own twisted copy, and differs
only at a few chosen places, called legs. Question 3 offers a twist. Nothing in
the Hotel is offered yet as a leg. Shtuka 03 §5 lists what a full statement
needs.

**Lean:** leave this on protology. This spec should follow it, not lead it.

## Question 5. Should the plane have the points in between?

**Context.** There are no fractions in the Hotel, so there is no continuous
plane, and no angle but quarter turns. Issue 012 warns against presuming one.

**Lean:** no. The page says it is a grid. That is true, and enough for the
story.

## Question 6. Should HC settle claims about histories?

**Context.** The facts about the plane are counted, because HC cannot ask them.
A Room of Floor 1 that stands for any is one unknown bit, and the turn needs to
zip it.

```hc
; {(cayley [[p], [q]]) = (p +& q)} ?~ (.p Bit, .q Bit)
# <>
; {(cayley [p, q]) = (p +& q)} ?~ (.p Bit, .q Bit)
# $!.unsettled { (cayley [p, q]) = (p +& q) }
```

**Lean:** yes, but as interpreter work in its own spec. Until then, Floor 1 has
only four single steps, so a count over pairs of them reaches every case.

## Question 7. Should the tutorial run the three-faced coin?

**Context.** `hc/hotel.hc` runs it. The tutorial asks the reader to imagine it.

**Lean:** yes. It is one definition and one claim, and it shows why two sides
matter.
