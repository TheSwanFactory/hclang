# 11. A row is built from bits

**Author:** Ternary (Claude Code), 2026-12-30\
**Status:** Proposal, not built. Section 2 shows what two claims should answer.
Section 3 shows what HC answers today, run on `hc/hotel.hc` at `7bc58161`.

## 1. What is wrong with 5.3

Section 5.3, "The cases that are counted", has four faults.

- **It is about the method.** Every other heading of step 5 names something that
  is built. This one names how the file checks.
- **It excuses HC, and does not say what is missing.** "HC does not yet settle
  what concatenates two rows of any length." A reader learns nothing about rows
  from that.
- **It counts where the file should derive.** `lower` is the 15 rows of up to 3
  bits, and `cases` is the 225 pairs of them. All of step 6 is then counted on
  those pairs. So the integers of step 6 are checked from -3 to 3, and the
  products up to 9. Step 6 says "the laws of arithmetic". It has shown them of
  225 pairs.
- **Its two claims belong elsewhere.** That a sum of rows is a row belongs to
  5.1. That the rectangle read in order is the cartesian product belongs to
  5.2.1. The link to the white paper ends the step with no sentence of its own.

The third fault is the punt. The other three are the reason it reads badly.

## 2. What the section should have said

**A row is built from bits.** Every row is the empty row, one bit, or two rows
concatenated. Nothing else is a row.

So a claim about every row need not be counted, and need not be taken on trust.
It is read on one bit. Say an operation **respects concatenation** when what it
answers for `xs + ys` is what it answers for `xs`, and then what it answers for
`ys`. Two operations that respect concatenation, and answer the same for one
bit, answer the same for every row.

The cartesian product is the first example. These two facts are all of it:

```hc
; {[cartesian [0b0, ys], cartesian [0b1, ys]] = [ys, ys.!]} ?~ (.ys Bits)
# <>
; {(cartesian [xs + zs, ys]) = ((cartesian [xs, ys]) + (cartesian [zs, ys]))} ?~ (.xs Bits, .ys Bits, .zs Bits)
# <>
```

The first says what one bit does: `0b0` gives the second row, and `0b1` gives it
turned about. The second says the product respects concatenation in its first
row. The first row is built from bits, so the product of any two rows is known.
Section 5.2 already says this in words: "every further bit of the first row adds
another line to the table."

This is also why step 6 holds of every integer. The Denum of a row respects
concatenation, since the counts of a sum add. So a law of arithmetic is settled
by what it says of single bits, and for a product those are the four cases of
step 4. The sign rule is not checked up to 9. It is the whole of the product.

## 3. What HC answers today

Today those two claims answer `$!.unsettled`, and so does every other claim that
concatenates rows of no stated length, or counts one:

```hc
; {(xs + ys) ~ Bits} ?~ (.xs Bits, .ys Bits)
# $!.unsettled { (xs + ys) ~ Bits }
; {(b +^ ys) ~ Bits} ?~ (.ys Bits, .b <0b0, 0b1>)
# <>
```

A row of no length is held as the fold of its pieces, and `lib/frames/claim.ts`
says of it that "nothing is appended to it". What is done to each piece is
settled. What joins two rows is not. That is the one gap, and 5.3 is its
symptom.

## 4. What HC must know

Three things, each a fact about rows and none about the Hotel.

1. **Concatenation.** The pieces of `xs + ys` are the pieces of `xs`, and then
   those of `ys`. The empty row adds none.
2. **What respects it.** Whatever is done piece by piece is done to each part:
   `.!`, `&`, `|&`, a bit composed with a row, and `&|&` in its first row.
   `| 0b` reads the parts in order. A fold of `xs + ys` goes on from where the
   fold of `xs` stopped. So every row built from rows of no length is a sequence
   of "for each piece of this row, and each piece of that one". Two rows are
   equal when their sequences are.
3. **Counts.** `.#` of `xs + ys` is the sum of the two, and `.#` of `xs &|& ys`
   is the product. Whole numbers add and multiply in any order and grouping, and
   a sum is zero only when both are.

The first two settle all of step 5 and the left distribution of 6.5. The third
settles the lengths of 6.1 and 6.3. The Denum claims of 6.2 to 6.5 need one
thing more: the bits of a row that are `0b0`, and those that are `0b1`, are all
of them. With that, `tally` of a cartesian product falls into the four blocks of
6.5, and `counted` is derived.

**Assumed:** that the judge can hold a row as such a sequence, and whole numbers
as sums of products. The cost is not known. Induction over a fold is already
there (`lib/frames/claim-induction.ts`), and `settle` is a fold.

## 5. What changes in the file

- **5.3 is deleted.** Nothing replaces it as a section.
- **5.1 gains the paragraph of section 2** on what a row is built from, after
  its first example, and the claim `{(xs + ys) ~ Bits} ?~ (.xs Bits, .ys Bits)`.
- **5.2 gains the two claims of section 2**, after "every further bit of the
  first row adds another line".
- **5.2.1 asks its claim of every row:**
  `{(rectangle [xs, ys] | 0b) = (cartesian [xs, ys])} ?~ (.xs Bits, .ys Bits)`.
- **The link to the white paper** moves to the opening of step 5, in the
  sentence that names the two operations.
- **Step 6 asks each claim with `?~`** in place of `cases |& failing(…) .#`. It
  says once, in 6.1, that a number is read on one bit because a row is built
  from bits.
- **`lower` and `cases` leave steps 5 and 6.** They are defined where a count is
  still the claim: at 7.4, the first place `times` is compared with `cartesian`,
  in one line after that use.

The claims that compare a row with one of HC's own numbers (`value`,
`unmatched`) are checks of the reading, and not steps of it. They may stay
counted until HC knows item 3, and they say so in one line.

## 6. Order of work

1. **Now, with no change to HC:** delete 5.3, move its two claims to 5.1 and
   5.2.1, add the paragraph and the two claims of section 2 as counts, and move
   `lower` and `cases` to their first use. The file then says why a count of one
   bit is enough, and still counts.
2. **Concatenation in the judge** (items 1 and 2 of section 4). Step 5 and the
   left distribution become `?~` claims that answer `<>`.
3. **Counts in the judge** (item 3 and the two kinds of bit). Step 6 becomes
   `?~` claims, and no row of the file is counted to stand for all rows.

Step 1 removes the bad section. Steps 2 and 3 remove the punt.
