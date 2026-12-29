# 08a. `i` is asserted, and the mirror is the other assertion

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-29\
**Status:** Ruling by the Executive. It corrects section 4 of record 08, which
had the order backwards. Nothing is built. Sections 1 to 5 are the ruling and
what it rests on. Section 6 is a count of mine above rank 2.

## 1. The ruling

Record 08, section 4, said that the Fixed Theorem "does need its premise: that
the choice between `i` and `-i` is one nobody can ground", and gave a count as
that premise: exchange the two, and every product is kept. Ernie, 2026-12-29:

> Swapping is too late. The point is rather that we ASSERTED.
>
> floor 0 gives us whole numbers. Floor one gives us integers, where negative is
> fixed RELATIVE to whole numbers. Right?
>
> HOW do we assign i at the next level?

I answered with sections 2 to 5 below, and he said yes.

In the words of record 07b, his "floor 0" and "Floor one" are rank 0 and rank 1:
the whole numbers and the integers. This record writes rank.

The boxes run after the definitions of `doc/hotel-tutorial.md` as it stands
today. Its `floor3` is the list of Rooms of two bits, which record 07b will call
`floor2`.

## 2. Rank 1: the sign is fixed by the whole numbers

An entry of rank 1 is one bit. Nothing is chosen about which bit is the
positive. The whole numbers arrive from rank 0 as strips of one kind of entry,
and the product says which kind.

```hc
; [multiply [[0b0, 0b0], [0b0]], multiply [[0b1, 0b1], [0b1]]]
# [[0b0, 0b0], [0b0, 0b0]]
```

A product of strips of `0b0` is a strip of `0b0`. A product of strips of `0b1`
is not a strip of `0b1`. So the entries that multiply among themselves are the
`0b0`s. They are the whole numbers, and the negative is the other entry. One is
its own square, and -1 is not:

```hc
; [times [cayley, [east], [east]], times [cayley, [turned east], [turned east]]]
# [[[0b0, 0b0]], [[0b0, 0b0]]]
```

That is what "negative is fixed relative to the whole numbers" comes to here.

## 3. Rank 2: `i` is asserted

An entry of rank 2 is a Room of Floor 1 and a sign bit, written `[Room, sign]`.
Floor 1 has two Rooms.

**At home, `0b0`,** the two entries are 1 and -1, and the sign is fixed as it
was at rank 1.

**At the other Room, `0b1`,** the two entries are `[0b1, 0b0]` and `[0b1, 0b1]`.
The tutorial names them `north` and `turned north`. Both have the square -1, and
each is -1 times the other:

```hc
; [times [cayley, [north], [north]], times [cayley, [turned north], [turned north]]]
# [[[0b0, 0b1]], [[0b0, 0b1]]]
; [north, turned north, times [cayley, [turned east], [north]]]
# [[0b1, 0b0], [0b1, 0b1], [[0b1, 0b1]]]
```

No whole number is at Room `0b1`. So the sign there has nothing to be relative
to. The build writes `north` as `stay 0b1`, the entry with the sign bit `0b0`,
and calls it `i`. **That is the assertion.** The sign bit was carried from home,
where the whole numbers fix it, to a Room where nothing does.

Once `i` is asserted, `-i` is fixed relative to it, as -1 times `i`. So every
rank fixes its negatives relative to something. At rank 1 that is the rank
below. At rank 2, for the new Room, it is our own assertion.

## 4. The mirror is the other assertion

`mirror` changes the sign bit where the Room is not home. `flip-home` changes it
at home only. Here are both on 1 and `i`, and then the number of products of two
entries that each one breaks, out of 16.

```hc
.flip-home {_ & (.r, .s)^{[r, s +^ r.!]}};
; [flip-home [east, north], mirror [east, north]]
# [[[0b0, 0b1], [0b1, 0b0]], [[0b0, 0b0], [0b1, 0b1]]]
; [(moves &|& moves) |& failing((.h, .k)^{(flip-home (times [cayley, [h], [k]])) = (times [cayley, flip-home [h], flip-home [k]])}) .#, (moves &|& moves) |& failing((.h, .k)^{(mirror (times [cayley, [h], [k]])) = (times [cayley, mirror [h], mirror [k]])}) .#]
# [16, 0]
```

| Change the sign | What it is          | Products broken |
| --------------- | ------------------- | --------------- |
| at home         | nothing we may do   | all 16          |
| at Room `0b1`   | the other assertion | none            |

The sign at home was fixed, so changing it breaks every product. The sign at
Room `0b1` was asserted, so changing it breaks none. `mirror` is the same build
with the other entry called `i`.

## 5. The order

1. **We assert `i`.** Section 3.
2. **The
   [Fixed Theorem](https://app.quilt.bio/b/protology/packages/occurrence/fixed/tree/latest/01-the-fixed-theorem.md)
   applies because we asserted.** What is read off the build must not depend on
   an assertion of ours. So the readings to keep are the ones the mirror leaves
   alone.
3. **We notice what those readings are.** That is record 08: for `3 + 4i` they
   are 49 and 25, and 25 is the sum of squares in Pythagoras' theorem.

The count of 0 in section 4 comes after step 1. It is something to notice about
the assertion, and not the reason for it.

**What I withdraw.** Record 08, section 4, in three places.

- "that the choice between `i` and `-i` is one nobody can ground". Nobody was
  asked to ground it. We made it.
- The count as the premise. It is a consequence.
- "so nothing that is added or multiplied says which of the two is `i`". The
  sentence is true. Its "so" pointed the wrong way: we do not find that the two
  cannot be told apart and then conclude. We asserted one, and can see that we
  did.

The rest of record 08 stands, and so does its table for step 8, with one row
changed:

| Record 08, section 6                                          | Under this ruling                                                    |
| ------------------------------------------------------------- | -------------------------------------------------------------------- |
| the mirror is a choice nothing can settle; read both products | we asserted `i`; the mirror is the other assertion; read both builds |

## 6. Above rank 2

This section is mine, and is a count. An entry of rank 3 is a Room of Floor 2
and a sign bit. Floor 2 has three Rooms away from home, and the tutorial calls
them `i`, `j` and `k`. So there are three asserted signs. `flip-in` changes the
sign at the Rooms it is given, and `breaks` counts the products of two entries
that it breaks, out of 64.

```hc
.entries {.fl _; (fl & {stay _}) + (fl & {turned (stay _)})};
.flip-in (.rs)^{{_ & (.x, .s)^{[x, (x ~ rs) ? {s.!} : {s}]}}};
.es3 (entries floor3);
.breaks (.f)^{(es3 &|& es3) |& failing((.h, .k)^{(f (times [cayley, [h], [k]])) = (times [cayley, f [h], f [k]])}) .#};
.breaks-back (.f)^{(es3 &|& es3) |& failing((.h, .k)^{(f (times [cayley, [h], [k]])) = (times [cayley, f [k], f [h]])}) .#};
; [[0b01], [0b10], [0b11]] & {breaks (flip-in _)}
# [24, 24, 24]
; [[0b01, 0b10], [0b01, 0b11], [0b10, 0b11]] & {breaks (flip-in _)}
# [0, 0, 0]
; [breaks (flip-in [0b01, 0b10, 0b11]), breaks-back (flip-in [0b01, 0b10, 0b11])]
# [24, 0]
; breaks (flip-in [0b00])
# 40
```

| Change the sign at       | Products broken                  |
| ------------------------ | -------------------------------- |
| home                     | 40 of 64                         |
| one Room away from home  | 24 of 64                         |
| two Rooms away from home | none                             |
| all three, the mirror    | none, with the factors exchanged |

- **With the turn held as it is, two of the three are free.** With `i` and `j`
  asserted, `k` is their product, and its sign follows. That is why a change at
  one Room breaks products and a change at two does not.
- **A change at one Room is a change of the turn.** It gives the other of the
  two turns that `hc/hotel.hc` finds in step 7, under "The only one". That
  section already says that a turn is told only up to an exchange at a Room away
  from home. Those exchanges are these assertions.
- **The mirror changes all three, and reverses a product.** The mirror image of
  `x * y` is the mirror image of `y` times the mirror image of `x`. At rank 2
  the order did not matter, so this did not show.

I have not counted rank 4.

## 7. What changes in the files

Not built here. It goes with the rebuild of record 07b, section 6, which Ernie
has now asked for.

- **Step 5** says that the whole numbers are the strips of `0b0`, and that the
  product fixes this.
- **Step 8, rank 2,** says that `i` is asserted, where the page now asks "Which
  is `i`?". The mirror is introduced as the other assertion, and the count of 16
  products follows it.
- **Step 8, rank 3,** names `j` as the new assertion, and `k` as the product.

## 8. What was run

Every box above, after the tutorial's own definitions: all answer as shown.
