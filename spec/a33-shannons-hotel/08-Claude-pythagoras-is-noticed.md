# 08. Pythagoras is noticed, not justified

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-29\
**Status:** Ruling by the Executive, with what is noticed stated exactly.
Nothing is built. It closes the point that records 07, 07b and 07c left open.

## 1. The ruling

Ernie, 2026-12-29:

> we don't have to justify anything. We simply NOTICE that the diaphoric reading
> under Fixed on complex gives Pythagoras.

Records 07 to 07c left one thing for him: which reading is the square on the
hypotenuse. The ruling does not pick one. It says the question need not be
asked. We build, we read, and we say what the reading is.

This is the method the sources give.

- [Shtuka 06](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/41ddecb49869f13562328c9db4b3a6b0b4ed0df58dbb28a4e0a8fd7e7454af9e/06-all-we-do-is-notice-and-count-contrast.md)
  opens with the Executive's line of 2026-12-11: "All we do is notice and count
  Contrast."
- The
  [Fixed Theorem](https://app.quilt.bio/b/protology/packages/occurrence/fixed/tree/latest/01-the-fixed-theorem.md),
  section 3: "It does not say: Find a familiar observable and prove that it is
  invariant. It says: Compute the full invariant content first. Then accept
  whatever survives."

## 2. What is noticed

The boxes run after the definitions of `doc/hotel-tutorial.md`. A number of rank
2 can meet a copy of itself in two ways: as it is, which is `own`, or with the
copy mirrored, which is the tutorial's `measure`. Each product has two readings.
`point` is the diaphoric reading, and `.#` is the Natural Count.

```hc
.own {times [cayley, _, _]};
; [point (own walk), point (own (mirror walk)), point (measure walk), point (measure (mirror walk))]
# [[-7, 24], [-7, -24], [25, 0], [25, 0]]
; [(own walk).#, (own (mirror walk)).#, (measure walk).#, (measure (mirror walk)).#]
# [49, 49, 49, 49]
```

For `3 + 4i`, that is four readings, and the mirror leaves three of them fixed.

| Product         | Natural Count | Diaphoric reading | Fixed by the mirror |
| --------------- | ------------- | ----------------- | ------------------- |
| with itself     | 49            | `-7 + 24i`        | the count only      |
| with its mirror | 49            | 25                | both                |

**The fixed diaphoric reading is 25, which is `3 * 3 + 4 * 4`.** That is the sum
of squares in Pythagoras' theorem. It is the same on all 21 strips of the
tutorial's `walks`:

```hc
; [walks.#, walks |& failing{(point (own _)) = (point (own (mirror _)))} .#, walks |& failing{(point (measure _)) = (point (measure (mirror _)))} .#]
# [21, 8, 0]
; walks |& failing{.at (point _); (point (measure _)) = [(at .0 * (at .0)) + (at .1 * (at .1)), 0]} .#
# 0
```

The reading of a number with itself changes under the mirror for 8 of the 21.
The reading with its mirror image changes for none, and for every one of them it
is `a * a + b * b` at home and 0 at `i`.

**The Natural Count is fixed too, and it is the square of the length of the
strip:**

```hc
; walks |& failing{(measure _).# = (_.# * (_.#))} .#
# 0
```

So there are two fixed readings of the same 49 encounters, and neither is argued
for. For `3 + 4i` they are 49, which is `(3 + 4)(3 + 4)`, and 25, which is
`3 * 3 + 4 * 4`. They differ by 24, and record 07 shows where those went: two
blocks of 12 encounters that land at `i` with opposite signs.

```hc
.sq (measure walk);
; [east, north, turned east, turned north] & {tally [sq, _]}
# [25, 12, 0, 12]
```

## 3. What is not claimed

- **Not that the Fixed Theorem picks the diaphoric reading.** It is a filter. It
  lets both readings through, and we report both.
- **Not that 25 has been shown to be a length.** No length was defined before
  the reading, so there is nothing to show it equal to. The tutorial may give
  the reading a name, and it is then a name.
- **Not Pythagoras' theorem as a statement about triangles.** What appears is
  its sum of squares. The objection of record 06a, section 4, was to "The
  theorem was not assumed". Under this ruling that sentence is not written, and
  the objection has nothing to object to.
- **Not every number of rank 2.** The counts are on 21 strips, which come to 13
  numbers.
  [Shtuka 15](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/41ddecb49869f13562328c9db4b3a6b0b4ed0df58dbb28a4e0a8fd7e7454af9e/15-conjugation-and-objective-magnitude.md),
  section A, has the algebra for all of them.

## 4. What the Fixed Theorem still needs

Noticing does not need a reason for the reading. The theorem does need its
premise: that the choice between `i` and `-i` is one nobody can ground. The
tutorial has that as a count, added in record 06b. The mirror of a product is
the product of the mirrors, so nothing that is added or multiplied says which of
the two is `i`. That box stays.

## 5. What it closes, and what I withdraw

- **Record 07, section 7,** asked which reading is the square on the hypotenuse,
  and gave a reason for 25: that 49 changes when a balanced pair is added to the
  strip. The question is closed without that reason, and I withdraw it as a
  premise. It is still true, and it is one more thing that could be noticed.
- **Record 07c, section 4,** placed the two numbers: 49 is the reading at rank
  0, and 25 the reading at rank 2. That stands. It is a description of the two
  readings, and not a choice between them.

## 6. What changes in step 8 of the tutorial

Not built. It goes with the rebuild of record 07b, section 6.

| Today, after record 06b                                                                                        | Under this ruling                                                     |
| -------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| "a length must not depend on a choice that nothing can settle"                                                 | the mirror is a choice nothing can settle; read both products         |
| "We asked for a product that does not depend on the choice, and we take this one as the square of the length." | "Notice what this is: the sum of two squares in Pythagoras' theorem." |
| "Two counts support that choice of length."                                                                    | two more things to notice: a quarter turn keeps it, and it multiplies |
| the 49 encounters are not shown                                                                                | the four blocks of record 07, with both readings                      |

The same wording goes into step 8 of `hc/hotel.hc`.
