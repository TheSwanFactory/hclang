# 01a. Outline of the tutorial, as built

**Author:** Fridaay (Grok Bot), 2026-12-30\
**Status:** Revises [01](01-Review-outline-of-the-tutorial.md) to match
`doc/hotel-tutorial.md` and `hc/hotel.hc` at `265423c9`, on `hotel-review`. It
judges nothing. [01b](01b-Fridaay-gaps-and-errors.md) lists the gaps and errors.

Since 01, both files were written on rows of Bits
([05](05-Review-the-hotel-on-rows.md)), and the tutorial took `<>` and `[]` as
its two states, as `hc/hotel.hc` had
([04](04-Ternary-the-empty-list-is-a-no.md),
[06](06-Ternary-the-hotel-on-the-built-in-sides.md)). There is no `Strip`, no
`Bit` and no `Contrast` class in either file.

## The tutorial, in its order

1. **The claim** (the introduction). Start with something that has two states,
   and ask only whether two states are the same or different. Numbers and
   geometry might be the shadow of states built from oriented Contrasts. The
   Hotel is built by collecting and comparing Contrast, Orientation and Re-Entry
   ("CORE"). Whether it is an absolute shtuka is left to the reader.
2. **Contrast** (step 1, "Start with Contrast"). A Contrast is a thing with two
   states, written `<>` and `[]`, and `Contrast` is the schema `<<>, []>`. `.!`
   is the opposite and `-` the difference, which is `0b0` or `0b1`. Exchange the
   two states everywhere, and no difference changes. `?~` asks a claim of every
   state at once. With three states, the differences of `r` and `s` and of `r`
   and `t` give the difference of `s` and `t` by XOR, because there are exactly
   two.
3. **Rooms and Floors** (step 2). Returning to one Contrast is Re-Entry, and it
   builds nothing larger. Each Floor adds one distinct Contrast, so Floor `k`
   has `k`. A Room on Floor `k` is a list of `k` states, one for each Contrast.
   Floor 0 has one Room, Root, the empty list. Floor `k` has `2^k` Rooms.
4. **Xorridors** (step 3, "Compare Rooms"). The Xorridor between two Rooms is
   the row of their differences, one bit for each Contrast, gathered with
   `| 0b`. It does not change when every state in both Rooms is replaced by its
   opposite, and the Contrasts can be exchanged separately. A Room cannot be
   written down until we say which state is `<>`, and a Xorridor can, so the
   Hotel is built from its Xorridors. A Xorridor has a label, its row of bits. A
   Room has no name, and none comes first. The Xorridor from a Room to itself is
   the Identity. Xorridors compose by XOR. The Xorridors of Floors 0 to 4 are
   listed, and there are `1, 2, 4, 8, 16` of them.
5. **Rows** (step 4, "Add and multiply Xorridors"). A Xorridor is a row of bits,
   and its length is its Floor. Rows join, XOR matching places, and multiply:
   pair every bit with every bit, take the XOR of each encounter, and gather the
   answers into a row. The encounters are a rectangle. Floors `k` and `l` give
   Floor `k * l`. `Bits` is the type of a row of bits. Turn both rows about, and
   the product is the same, so the two bits are not alike here.
6. **Two readings** (step 5, "Read a row as a number"). Count the bits: the
   lengths are the whole numbers. The product fixes `0b0` as +1 and `0b1` as -1.
   The Denum `[p, m]` counts each kind of bit, and is unresolved. Its natural
   reading is the count `p + m`, and its diaphoric reading, the value `p - m`,
   is an integer. A row can have the value 0 without being empty. The rule of
   signs is the table of XOR. Both readings of a product are the products of the
   readings, counted on 225 pairs.
7. **Length and rank** (step 5, end). A row of entries has a length, how many
   entries it has, which belongs to the row, and a rank, how many bits each
   entry has, which says what kind of number. The entries of rank `r` are the
   Xorridors of Floor `r`. Rank 0 counts, and gives the whole numbers. Zero is
   the empty row at every rank.
8. **Sign and Xorridor** (step 6, "Give each sign a Xorridor"). Rows of wider
   digits, `0c`, `0o` and `0x`, hold entries of two, three and four bits. An
   entry splits into its first bit, called the sign bit, and the rest, a
   Xorridor of the Floor below. To multiply two entries, take the XOR of both,
   and a law may add a turn. `still` never turns, and under it the higher ranks
   add nothing: the order never matters, and no square is negative.
9. **The law** (step 7, "Let the turn notice when Xorridors differ"). Five
   requirements: the Identity never turns, `e` times `e` turns, the order
   matters with `e` and one other, the grouping matters with `e` and two others,
   and the older Floors are left alone. They are Identity, Conjugation,
   Independence and Heredity. `cayley` meets them, read from the last bits back.
   `alone` asks that `e` times `e` turns on every Floor, and it does for
   `cayley` and never for `still`. The Identity is named `home` there.
10. **Rank 1 and rank 2** (step 8, "Climb the ladder"). Rank 1 is the integers,
    at the Identity alone. At rank 2, `0c1` times itself is `0c2`, so
    `i * i = -1`. The Denum of rank 2 is the four counts `A + Bi - C - Di`, and
    its diaphoric reading is `(A - C) + (B - D)i`: the complex numbers with
    integer parts. The sign rule says at which end of an axis a product lands.
    At rank 1 it is forced by XOR. At rank 2 it is the one thing left open, and
    `cayley` puts `i * i` at -1.
11. **Rank 2 is a plane** (step 8). `point` reads `(a, b)`, and multiplying by
    `i` is a quarter turn. `i` is a choice: `0c1` and `0c3` are different
    entries, and which is `i` is an orientation. `conjugate` makes the opposite
    choice and breaks none of the 16 products, while flipping the sign at the
    Identity breaks all 16. The product with the conjugate does not depend on
    the choice, and resolves to 25, which is `3 * 3 + 4 * 4`. The 49 is the
    natural reading and belongs to the row, and 25 is the diaphoric reading and
    belongs to the number. The squared length, `across` and the right angle are
    defined from multiplication, and Pythagoras follows for two numbers at right
    angles. The plane has a centre, 0, which the Rooms did not.
12. **The ladder** (step 8). Rank 3, the quaternions: the order matters, and one
    opposite choice writes the product in the other order. From rank 3 up, the
    conjugate of a product is the product of the conjugates in the other order.
    Rank 4, the octonions: the grouping matters, in 168 triples. Rank 5, the
    sedenions: a product can be zero when neither factor is. Through rank 4 it
    cannot, by a sum of squares and the rule that the squared length of a
    product is the product of the squared lengths, which the page uses and does
    not derive. Rank 5 is written here as a list of entries.
13. **The ranks together** (step 8, end). A table of ranks 0 to 5. Numbers of
    different ranks add by uprank. A sum, a product, a conjugate and an uprank
    each need only the Denums, so HC keeps its numbers as Denums, and `Denum`
    agrees with the rows. The sequence is the Cayley-Dickson construction.
14. **Three more facts.** The 168 comes from the Fano plane on Floor 3. The
    shadow of a Xorridor is its value, and the census of each Floor is a row of
    Pascal's triangle: the shadow keeps how many Contrasts differ and forgets
    which. Four counts on the plane, on 21 rows and 441 pairs.
15. **The shadow** ("So, is it a shtuka?"). Two Xorridors with the same shadow
    have different shadows after XOR with a third, so the shadow of an XOR
    cannot be worked out from the two shadows. The integers are a shadow of the
    Hotel. That this is an absolute shtuka is a best guess: no Frobenius has
    been found.
16. **After the steps.** "Where to go next" points to the white paper and to
    `hc/hotel.hc`. Appendix A lists the signs, B says how HC knows, by counting
    or by asking, C says more about the law, and D checks the checks with
    Clifford's law. "Where to go next" and C say that the claim that `cayley` is
    the only law, on every Floor, is a conjecture.

## Where `hc/hotel.hc` differs

- **Headings.** Step 1 is "Begin with a name", step 2 "Earn each Floor with a
  distinct Contrast", step 5 "Read a row in two ways", and step 7 "Let the turn
  notice when Xorridors diverge". The others match.
- **Words.** It calls the two states sides. It says "Contrast precedes
  orientation" in step 1, and calls the first bit of an entry "still its bit",
  which "says which way round it is". It does not call it the sign bit.
- **Step 3** asks more: the Xorridor of two Rooms in either order, exchange at
  any Contrasts, exchange in one Room only, and the Xorridors from one Room. It
  puts the Fano plane at the end of step 3.
- **Step 5** cancels opposites one at a time, with no number (`settle`), tries
  all 16 rules for two bits, and holds the shadow and its census.
- **Step 7** writes `cayley` as a fold with three settings, and asks every
  requirement. It asks whether `cayley` is the only law, counts the 512 laws on
  Floor 2, and argues the rest with symbols. It calls that claim a conjecture.
- **Step 8** reads rank 2 through Re-Entry, Recurrence and Recursion. It counts
  the opposite choices at ranks 3 and 4, asks Undo, and writes out the
  Cayley-Dickson doubling, with the argument that HC does not check.
- **Two last sections** check the checks, with other turns and with HC's
  `Denum`.
