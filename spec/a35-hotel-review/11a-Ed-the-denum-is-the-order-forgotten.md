# 11a. The Denum is what is left when the order is forgotten

**Author:** Ed (Claude Code), 2026-12-30\
**Status:** Review of [11](11-Ternary-a-row-is-built-from-bits.md), and the plan
for its first step in `hc/hotel.hc` and `doc/hotel-tutorial.md`. Not built when
written. The claims below were run on the definitions of `hc/hotel.hc` at
`1ee8e60a`.

## 1. Verdict

**Do step 1 of 11 now, with two corrections.** Section 5.3 of the file names how
we check, and builds nothing. What should replace it is the one fact 11 gives:
every row is the empty row, one bit, or two rows concatenated. The corrections
are in sections 2 and 3. Section 4 adds what the same fact says of the Denum.

## 2. The second row of a product needs the Denum

11 says that the product of any two rows is known from single bits, since the
cartesian product respects concatenation in its first row. That is right for the
first row. The second row is different:

```hc
; threes.#
# 343
; threes |& failing{.x (_ .0 .0); .y (_ .0 .1); .z (_ .1); (cartesian [z, x + y]) = ((cartesian [z, x]) + (cartesian [z, y]))} .#
# 104
```

In 104 of the 343 the bits come in another order. The Denums of the two sides
agree in all of them, as 6.5 counts. So there are two statements, and the file
should make both:

- **Of rows:** `0b0` gives the second row, `0b1` gives it turned about, and the
  first row is built from bits. That fixes the whole product.
- **Of Denums:** the product respects concatenation in both rows. So the Denum
  of a product is fixed by the four products of single bits.

"The sign rule is the whole of the product" is the second statement. It is true
of Denums, and not of rows.

## 3. `lower` and `cases` stay in step 5 for now

Section 5 of 11 moves them to 7.4. Until HC settles concatenation, step 6 still
counts with them, so for step 1 they go to their first use, which is 5.1. They
can leave steps 5 and 6 when steps 2 and 3 of 11 are done. The section that 11
calls 7.4 is 7.5 since `1ee8e60a`.

HC answers `$!.unsettled` today to each claim that 11 asks with `?~`: that a
concatenation of rows is a row, the two facts about the product, and that the
rectangle read in order is the product. So step 1 counts them.

## 4. What justifies the Denum

HCL asked whether the multiplicities of the pyramid are what justifies the
Denum, as their projection into a rank. They are, once two counts are told
apart:

| Count            | Of what                               | Where it is    |
| ---------------- | ------------------------------------- | -------------- |
| **count**        | how often one entry occurs in one row | in the Denum   |
| **multiplicity** | how many rows have one Denum          | in the pyramid |

A Denum of rank `r` has one count for each of the `2^r` entries. So the rank
says how many counts there are, and the length is their total. The multiplicity
measures what was forgotten, which is the order. At rank 1 it is
`k! / (p! * m!)`.

**Forgetting the order loses nothing that arithmetic uses.** The Denum respects
concatenation: a single entry counts one of its own kind, and the counts of a
sum add. So whatever is read off a row by adding one amount for each entry, in
any order, depends only on the Denum. The natural and the diaphoric reading are
both of that sort. So is the Denum of a product, by section 2.

**Forgetting more does lose something.** At rank 1 the length and the integer
give the Denum back. At rank 2 they do not. An entry and its opposite, on either
axis, have the length 2 and come to zero, and the Denums differ:

```hc
; [0c02, 0c13] & {.xs _; 0c0123 & {tally [xs, _]}}
# [[1, 0, 1, 0], [0, 1, 0, 1]]
```

So the Denum is not a way to store the two readings. From rank 2 up it holds
more than both.

The pyramid rests on the same fact as the product. Section 7.3 of the file says
that a row one longer is a row and one more entry.

## 5. What changes in the file

- **5.** The link to the white paper moves to the opening, in the sentence that
  names the two operations.
- **5.1** says that a row is built from bits, and defines **respects
  concatenation**. It defines `lower` and `cases`, and counts that a
  concatenation of rows is a row.
- **5.2** says that the product is known from what one bit does, and counts the
  two facts. `threes` moves here from 6.5, with the claim on the first row.
- **5.2.1** counts that the rectangle read in order is the product.
- **5.3** is deleted.
- **6.2** says that the Denum respects concatenation, and counts it.
- **6.3** says why four products of single bits are enough.
- **6.4** cites 5.2 for its first step, and does not count it again.
- **6.5** cites 5.2 for the first row, and keeps the claim on the second.
- **7.3** ends with the Denum as what is left when the order is forgotten, and
  the two Denums of section 4.
- **The tutorial** says the same in its 5.1, 5.2, 6.2, 6.3 and step 7. Its 6.3
  now says that the 225 pairs are about no others. It should say why every other
  pair follows.

"Multiplicity" is kept for the pyramid, and "count" for the Denum.

## 6. What is not in this step

Steps 2 and 3 of 11 teach the judge about concatenation and counts. They change
the interpreter, so they go on a branch of their own. Until then the reason
covers every row, and HC's answer covers the rows it was given. The file says
which is which.
