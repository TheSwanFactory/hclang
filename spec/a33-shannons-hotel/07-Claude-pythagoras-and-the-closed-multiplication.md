# 07. Pythagoras, and the multiplication the post closed

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-29\
**Status:** Finding. Nothing in `doc/hotel-tutorial.md` or `hc/hotel.hc` is
changed here. Section 7 says what would change, and what it waits on.

## 1. The two questions

Ernie asked two things about the tutorial after record 06b.

> How did we lose Pythagoras? What are we missing for a true derivation?

> The original shtuka post explicitly closed multiplication as Cartesian xor
> plus flattening. Did we lose that?

The answer to the second is yes, in part. It is also most of the answer to the
first.

## 2. How Pythagoras was lost

It was never derived. Three versions of the tutorial said three things.

| Version               | What step 8 said of `a * a + b * b`                                                                            |
| --------------------- | -------------------------------------------------------------------------------------------------------------- |
| Before record 06      | "Nobody put it in."                                                                                            |
| Record 06             | "The theorem was not assumed."                                                                                 |
| Record 06b, after 06a | "We asked for a product that does not depend on the choice, and we take this one as the square of the length." |

Record 06a was right to object: the page derived the sum of two squares, and
then defined distance by it. The third wording is true. But it also dropped a
result that protology does have.

- **The mirror is required.** The
  [Fixed Theorem](https://app.quilt.bio/b/protology/packages/occurrence/fixed/tree/latest/01-the-fixed-theorem.md)
  says an observable must not depend on the choice between `i` and `-i`.
- **One product is selected.**
  [Shtuka 15](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/41ddecb49869f13562328c9db4b3a6b0b4ed0df58dbb28a4e0a8fd7e7454af9e/15-conjugation-and-objective-magnitude.md)
  takes a number times a copy of itself under a sign rule. There are two sign
  rules. One gives `z * z`, which is not fixed. The other gives `z * mirror z`,
  which is.
- **The tutorial tries both** and does not say that they are the only two. So it
  reads as two attempts and a pick.

Both sources state their limits. The Fixed Theorem, section 3: "The Fixed
Theorem is a filter, not a generator of desired physics." Shtuka 15, section D:
"This selects conjugation within the specified construction, not every
conceivable invariant observable or every possible geometry."

## 3. What the post says about multiplication

The post is the
[white paper](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/41ddecb49869f13562328c9db4b3a6b0b4ed0df58dbb28a4e0a8fd7e7454af9e/final/shtuka-white-paper.md).
Its section 4 multiplies two Xorridors in three stages.

1. **Pair.** Each position of the first meets each position of the second. The
   result is rows of encounters, one row for each position of the first.
2. **Compose.** XOR is applied to each pair.
3. **Flatten.** The rows are read in order into one strip.

Four things are said of it there, and in
[Shtuka 13](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/41ddecb49869f13562328c9db4b3a6b0b4ed0df58dbb28a4e0a8fd7e7454af9e/13-natural-and-diaphoric-arithmetic.md).

- **It is closed.** "You get one Xorridor back in the first Hotel." And: "In
  general, Floors k and l produce Floor k·l of the first Hotel."
- **Count multiplies with no further rule.** "Natural Count needs only the fact
  that every encounter yields one occurrence." Shtuka 13: "No sign law or Cable
  is required for that identity."
- **The rows are an area.** Shtuka 13: "This is counting area, not imported
  Euclidean metric geometry."
- **The stages can be looked at one by one.** "Pair, compose and flatten are
  separately inspectable stages." And in section 6: "The pair operations are
  closed before either numerical observation."

Section 6 of the post then shows that both readings multiply, for every two
strips. It splits the encounters into four blocks by the kinds of the two bits.
If the strips have `p` and `q` of one kind and `m` and `n` of the other, the
blocks have `pq`, `pn`, `mq` and `mn` encounters. The count of all four is
`(p + m)(q + n)`, and the excess is `(p - m)(q - n)`.

## 4. What the tutorial kept, and what it lost

**Kept: the operation.** `multiply` in step 4 makes the Cartesian pairs and
applies XOR to each. `&|&` answers the pairs in one list, so the product is
already flat. The post checks that its three stages and this one line agree.

**Lost: three things.**

| Lost                 | In the post                                       | In the tutorial                                           |
| -------------------- | ------------------------------------------------- | --------------------------------------------------------- |
| The rows             | pair, compose, flatten: a rectangle of encounters | one sign pairs and flattens at once; no rectangle appears |
| Closure              | the product is a Xorridor again, on Floor k·l     | a strip is "a list of bits"; the product is not placed    |
| The general argument | four blocks, for every two strips                 | a count of 225 pairs                                      |

The second loss came with the Floors of record 04. There a strip is a list of
Rooms of one Floor. In the post a strip is one Xorridor, and its length is its
Floor. Record 04, section 5, lists "a list plays two parts" as a loose end. This
is where it costs something.

The first loss is mine, in record 06. The earlier text compared the product to
two teams shaking hands. I removed the analogy and put "the lengths multiply" in
its place. The rectangle was not an analogy. It is the construction.

## 5. Why the rows are the missing piece

Record 06b left this gap: why should a length be a product at all? The post
answers it. An area is a count of encounters, and the square on a strip is the
strip meeting a copy of itself.

Here is `3 + 4i` meeting its mirror image, counted before anything cancels. The
boxes run after the definitions of `doc/hotel-tutorial.md`. The four counts are
of home with a plus, `i` with a plus, home with a minus, and `i` with a minus.

```hc
.sq (times [cayley, walk, mirror walk]);
; [walk.#, sq.#]
# [7, 49]
; [east, north, turned east, turned north] & {tally [sq, _]}
# [25, 12, 0, 12]
```

| Block                     | Encounters | Where they land |
| ------------------------- | ---------- | --------------- |
| east with east            | 3 × 3 = 9  | home, plus      |
| north with mirrored north | 4 × 4 = 16 | home, plus      |
| north with east           | 4 × 3 = 12 | `i`, plus       |
| east with mirrored north  | 3 × 4 = 12 | `i`, minus      |

So the product is a square of 7 by 7 encounters. Two of its blocks are the
squares on the two legs, and they land at home with a plus. The other two are
rectangles of 3 by 4. The mirror gives them opposite signs, so they cancel. What
is left is 25, which is 9 + 16. In symbols, `(a + b)(a + b)` is
`a*a + 2ab + b*b`, and the mirror cancels the `2ab`.

Without the mirror the same 49 encounters do not cancel in that way:

```hc
.sq2 (times [cayley, walk, walk]);
; [east, north, turned east, turned north] & {tally [sq2, _]}
# [9, 24, 16, 0]
```

The two rectangles now agree, and the square on the north leg lands at home with
a minus. That is `-7 + 24i`.

## 6. What I said before, and withdraw

After record 06b I proposed to make "the length of a product is the product of
the lengths" a third premise, beside the count along an axis and the mirror. I
said that protology has it only as a consequence, and asked for a ruling.

That was wrong. The count of a product is the product of the counts by
construction (section 3), and needs no premise. The proposal is withdrawn.

One thing from it stands. The symmetries of the grid alone do not pick out the
sum of two squares: `(|a| + |b|)^2` is fixed by the mirror and by a quarter
turn, and agrees with counting along an axis. So something beyond those
symmetries is needed, and section 5 says what it is.

## 7. What would change, and what it waits on

Three additions to the tutorial follow from this record, and `hc/hotel.hc` would
carry the same claims.

1. **Step 4:** the three stages, with the rows shown before they are flattened,
   and the product stated as closed.
2. **Step 5:** one construction with two readings, and the four blocks as the
   reason both readings multiply.
3. **Step 8:** the 49 encounters of section 5, in their four blocks.

Two of their sentences wait on the Executive.

- **Which reading is the square on the hypotenuse.** The square of section 5
  reads 49 naturally and 25 diaphorically. The reason I can give for 25 is that
  49 changes when a balanced pair is added to the walk, so it is a fact about
  the walk and not about the number. That reason is mine. Shtuka 13 says only
  that neither reading factors through the other.
- **Closure in terms of Floors.** "Floors k and l produce Floor k·l" counts a
  Floor by the length of a Xorridor. In `hc/hotel.hc`, as built in record 04, an
  address of `k` bits is on Floor `k + 1`. So the post's sentence cannot be
  copied as it stands.

Everything else in the three additions can be written without those two
sentences.

## 8. What was run

- The two boxes of section 5, after the tutorial's own definitions: both answer
  as shown.
- `multiply [[0b0, 0b1], [0b1, 0b0, 0b1]]` has 6 bits and is
  `[0b1, 0b0, 0b1, 0b0, 0b1, 0b0]`. That is the post's
  `product [[0, 1], [1, 0, 1]]`.
- Read on protology for this record: the white paper, Shtuka 13, Shtuka 15,
  Shtuka 006.16b and the Fixed Theorem.
