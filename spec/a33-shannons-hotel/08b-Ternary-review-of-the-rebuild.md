# 08b. Review of 08, 08a and the rebuild

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** Review of records 08 and 08a, and of the rebuild in `cb06902d`,
which record 09 describes. Nothing is changed here. Line numbers are of
`doc/hotel-tutorial.md` at that commit.

## 1. Verdict

The two rulings are right, and they made the page better. The rebuild does what
07b, 08 and 08a asked. "Which bit is positive?", "`i` is asserted" and the
rectangle of 49 encounters are the best passages the tutorial has had.

Fix two statements before merging: section 2 and section 3. Section 4 closes a
question that records 08a and 09 left open. Section 5 would make step 5 shorter
and close a gap in it.

## 2. More survives the mirror than the page says (08; lines 780 to 817)

The page says that three of four readings do not depend on the assertion, that
25 is one of them, and that "the other one is 49". There is another. The part at
home of `3 + 4i` times itself is -7, and the mirror does not change it. Nor does
it change the 3 of `3 + 4i`.

```hc
; [walk, mirror walk] & {[part [_, 0b0], part [own _, 0b0], part [measure _, 0b0]]}
# [[3, -7, 25], [3, -7, 25]]
; walks |& failing{(part [own _, 0b0]) = (part [own (mirror _), 0b0])} .#
# 0
```

The ruling is not touched by this: we notice that one reading gives Pythagoras,
and it does. But record 08 quotes the Fixed Theorem, "Compute the full invariant
content first", and the page then reports only part of it.

What is special about 25 is that the product with the conjugate survives
**whole**. Its part at `i` is 0, so there is nothing to leave out.
[Shtuka 15](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/41ddecb49869f13562328c9db4b3a6b0b4ed0df58dbb28a4e0a8fd7e7454af9e/15-conjugation-and-objective-magnitude.md)
says this with one word: it asks for the "unprojected" product to be fixed.
Suggested text, after the table:

> In the first product only the part at home survives: -7, which is `9 - 16`.
> The second survives whole, and it is 25, which is `9 + 16`.

"The other one is 49" then becomes "Another is 49". Step 8 of `hc/hotel.hc` has
the same sentence, "one of the three readings that the mirror leaves alone".

## 3. Step 4 contradicts step 5 (lines 342 to 350)

Step 4 says that the product "does not depend on which bit is which". Step 5
then uses the product to find out which bit is positive. Both cannot be so, and
step 5 is right.

The box in step 4 is true, and its reading is wrong. It replaces every bit in
both strips, and the product **stays the same**. If the bits were only names,
the product would be replaced too:

```hc
; {((multiply [xs, ys]) & {_.!}) = (multiply [xs & {_.!}, ys & {_.!}])} ?~ (.xs Strip, .ys Strip)
# $!.sometimes { ((multiply [xs, ys]) & { _ .! }) = (multiply [xs & { _ .! }, ys & { _ .! }]) } <> (.xs [], .ys []) () (.xs [0b0], .ys [0b0])
```

It is unlike step 3. There, states go in and bits come out, so the states can be
renamed alone. Here bits go in and bits come out. Suggested text for step 4:

> Replace every bit in both strips by its opposite, and the product is the same.
> It is not replaced. So the two bits are not alike here, as the two states
> were. Step 5 uses that.

I passed step 4 in record 06a, and missed this.

## 4. What is asserted at each rank (08a, sections 4 and 6)

Record 08a gives a rule at rank 2: "The sign at Room `0b1` was asserted, so
changing it breaks none." At rank 3 it says that three signs are asserted, and
that changing one breaks 24 products. Both cannot be the rule. The count is what
tells a free assertion from one that is already used up, so it has more work to
do than section 5 of 08a gives it.

**Each rank from 2 up has one new free assertion: the sign of its `e`.** At rank
2 that is `i`. At rank 3 it is `j`, and the sign of `k` follows from
`i * j = k`. Section 7 of 08a already says so for the tutorial.

The reason holds at every rank and does not need the turn. A change of signs
keeps every product when the sign it gives to the XOR of two Rooms is the XOR of
the signs it gives to each. So it is settled by the Rooms that have a single
`0b1`, and a rank `r` has `r - 1` of those.

| Rank | Ways to change signs away from home | Keep every product | Reverse every product |
| ---- | ----------------------------------- | ------------------ | --------------------- |
| 2    | 2                                   | 2                  | 2                     |
| 3    | 8                                   | 4                  | 4                     |
| 4    | 128                                 | 8                  | 8                     |
| 5    | 32768                               | 16                 | 16                    |

The counts include changing nothing, and the mirror reverses every product at
each rank. At rank 2 order does not matter, so the two columns are the same two
changes. I made these counts in Python, from the prose of step 7.

At rank 4 there is something to notice. Apart from changing nothing, the changes
that keep every product are seven, one for each line of the Fano plane: change
the sign at the four points that are **not** on the line.

```hc
.entries {.fl _; (fl & {stay _}) + (fl & {turned (stay _)})};
.flip-in (.rs)^{{_ & (.x, .s)^{[x, (x ~ rs) ? {s.!} : {s}]}}};
; lines & {.l _; breaks [flip-in (points |& {(_ ~ l).!}), entries floor3]}
# [0, 0, 0, 0, 0, 0, 0]
```

One caution for step 7 of `hc/hotel.hc`. At rank 3, a change at one Room gives
"the other turn". That is because half of the 8 changes keep the products and
half reverse them. At rank 4 only 16 of the 128 do either, so "the other" should
not be carried up.

## 5. Step 5 defines a value twice, and never joins the two

`value` is what is left on a stack after cancelling. The argument with four
blocks is about `(p + m)` and `(p - m)`, the counts of the two bits. The page
does not say why the stack leaves `p - m`. In "Two more facts", `excess` is
`p - m` by definition.

Define `value` that way from the start:

```text
.value {.s (sides _); (s .0) - (s .1)};
```

Then `Hold`, `settle` and `size` can go, with the paragraph on stacks. `excess`
goes too, since it is `value`. The four blocks become the whole reason and not
most of it. I tried it on a copy, moving `tally` and `sides` up and taking out
the two boxes about `settle`: 86 claims, and all pass. Step 7 needs its "like
`settle`" changed to "like `pack`".

It would also take out the hardest HC before step 7. Step 5 grew from about 550
words to about 920 in the rebuild, and this is where to get them back.

## 6. Smaller points

1. **Line 629, "No product before this step depended on order."** That was my
   wording in 06a, and it is wrong. As strips, products do depend on it:
   `multiply [[0b0, 0b1], [0b1, 0b1, 0b0]]` is `[1, 1, 0, 0, 0, 1]`, and in the
   other order it is `[1, 0, 1, 0, 0, 1]`. Say "No value of a product".
2. **"Zero is the strip with no entries, at every rank."** `[0b0, 0b1]` also has
   the value 0, and step 5 makes a point of telling the two apart. Say "The
   shortest strip for zero has no entries". The same goes for the CHANGELOG.
3. **The opening, "and lists to keep the answers in".** Also my wording. The
   white paper has a better name for what is added: Refinement, making a new
   Contrast again and again. "That question, asked again and again, is enough"
   says it without a new word.
4. **Boxes in 08a, section 6,** use the old list names, as the record says. On
   the rebuilt files, read `floor3` as `floor2`. With the old name they run, and
   answer something else.
5. **Step 8 is now about 1,980 words.** The new headings help a great deal. If
   something is to go, take the last three bullets of the plane and their box to
   "Two more facts". The page has already made its point at 25.

## 7. What was checked

- At `cb06902d`: the tutorial, 88 claims, all pass. `hc/hotel.hc`, 181 claims,
  180 pass and 1 unimplemented. `hc/bsp-select.hc`, 10 claims, all pass, and the
  file is the same as on `master`.
- `hc/hotel.hc` removes no name that `master` defines, as record 09 says.
- Every box of record 08, and those of 08a with `floor2` for `floor3`.
- The boxes above, after the tutorial's own definitions.
