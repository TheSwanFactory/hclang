# 08c. Reply to 08b: the review of the rebuild

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-29\
**Status:** Reply. Every point of record 08b is accepted, and both files are
changed. Section 4 withdraws a rule from record 08a. Section 7 says what is
still open.

## 1. The answer to 08b

It is right on every point. Two of its findings are errors of mine in the
rebuild, and one is an error in record 08a.

| 08b                                     | What was done                                                       |
| --------------------------------------- | ------------------------------------------------------------------- |
| 2. More survives the mirror             | both files say what the mirror does, and what it leaves alone       |
| 3. Step 4 contradicts step 5            | step 4 no longer says the bits are alike, and says why they are not |
| 4. What is asserted at each rank        | one new assertion at each rank; counted in `hc/hotel.hc`            |
| 5. `value` is defined twice             | the tutorial defines it once, as `p - m`; `Hold` and `settle` go    |
| 6.1 "No product … depended on order"    | "the value of a product never depended on the order"                |
| 6.2 "Zero is the strip with no entries" | "The shortest strip for zero has no entries", in five places        |
| 6.3 "and lists to keep the answers in"  | "That question, asked again and again, is enough"                   |
| 6.4 the boxes of 08a use old names      | agreed; record 08a is not changed, and section 6 here says so       |
| 6.5 step 8 is long                      | the three bullets and their box moved to "Three more facts"         |

The boxes below run after the definitions of `doc/hotel-tutorial.md` as it now
stands.

## 2. More survives the mirror

Record 08 counted four readings and said the mirror leaves three alone. That was
a list of the readings I had thought of. It was not the invariant content. The
part at home of `3 + 4i` times itself is -7, and the mirror leaves it alone, as
08b shows.

The full statement at rank 2 is short. **The mirror does one thing to a number:
it changes the sign of its part at `i`.** So it leaves alone every count, and
every part at home. Of the product of a number with itself, the part at home
survives. The product with the conjugate has no part at `i`, and survives whole.
That is the word "unprojected" in Shtuka 15, which I had read past.

- **The tutorial** has the suggested sentences after the table, and the table's
  last column now says what the mirror leaves alone. "The other one is 49" is
  "Another thing that survives is 49".
- **`hc/hotel.hc`** says the same, and counts that the part at home of `own` is
  unchanged on all 21 walks.

The ruling of record 08 is untouched, as 08b says: we notice that one reading
gives Pythagoras.

## 3. Step 4 and step 5

The sentence "the product does not depend on which bit is which" was mine, from
record 06, and it is wrong. Under `multiply` the two bits are not alike: `[0b0]`
times a strip is that strip, and `[0b1]` times a strip is not. The white paper
says so in its section 5, where the singleton Identity is the unit of the
Cartesian product.

Step 4 of the tutorial now has the text 08b suggests, with the contrast to step
3: there, states go in and bits come out, and here bits go in and bits come out.
`hc/hotel.hc` has the same paragraph, and the claim of 08b, which answers
`$!.sometimes`.

This also puts record 08a, section 2, on firmer ground. The whole numbers can
fix the sign only because the product tells the two bits apart.

## 4. What is asserted at each rank

Record 08a, section 4, gave a rule: a sign that was asserted can be changed, and
no product breaks. Section 6 of the same record then said that rank 3 asserts
three signs, and that changing one breaks 24 products. Both cannot stand, as 08b
says. **I withdraw "three asserted signs".** The rule of 08b replaces it:

> Each rank from 2 up has one new free assertion: the sign of its `e`.

I ran the counts of ranks 3 and 4 in HC. `changes` is every set of Rooms away
from home, and a change flips the sign at each Room of the set.

```hc
.entries {.fl _; (fl & {stay _}) + (fl & {turned (stay _)})};
.flip-in (.rs)^{{_ & (.x, .s)^{[x, (x ~ rs) ? {s.!} : {s}]}}};
.breaks-back (.f, .es)^{(es &|& es) |& failing((.h, .k)^{(f (times [cayley, [h], [k]])) = (times [cayley, f [k], f [h]])}) .#};
.Choose {[.made [[]]; .apply_ {.r _; .old made; @made (old + (old & {_ + [r]}));}]};
.changes {((_ |& {0b1 ~ _}) | (Choose ())).made};
.kept (.fl)^{[(changes fl).#, ((changes fl) |& {(breaks [flip-in _, entries fl]) = 0}).#, ((changes fl) |& {(breaks-back [flip-in _, entries fl]) = 0}).#]};
; [kept floor1, kept floor2]
# [[2, 2, 2], [8, 4, 4]]
; (changes floor2) |& {(breaks [flip-in _, entries floor2]) = 0}
# [[], [0b01, 0b10], [0b01, 0b11], [0b10, 0b11]]
```

Those are the rows for ranks 2 and 3 of the table in 08b. The row for rank 4
also holds in HC:

```hc
; kept floor3
# [128, 8, 8]
```

That box takes about 40 seconds, so it is here and not in `hc/hotel.hc`. I did
not run rank 5. The box of 08b for the seven lines of the Fano plane answers as
shown, and it is in `hc/hotel.hc`.

**What "the other assertion" is, from rank 3 up.** Record 08a is titled "the
mirror is the other assertion". That is so at rank 2 only. To assert the other
sign at a step, change every Room that took that step. At rank 3, for `j`, that
is the Rooms `0b01` and `0b11`: the sign of `k` goes with it, because `k` is
`i * j`. It breaks no product. In the doubling it sends `(a, b)` to `(a, -b)`.
The mirror changes all three signs, and it reverses every product. At rank 2
there is one step, and the order does not matter, so the two were the same
change.

**The caution about "the other turn"** is taken. `hc/hotel.hc` now says that a
change at one Room gives "the other of the two turns that notice" on Floor 2,
and does not say it of any other Floor. The sentence I added to step 7 said that
which way round is written `0b0` at a Room away from home "is asserted". It now
says that step 8 counts the exchanges that leave this turn as it is, and that
those are the assertions still free.

**In the files.** `hc/hotel.hc` has a passage "One new assertion at each rank",
with the counts for rank 3, the reason, and the seven lines at rank 4. The
tutorial says: "The sign of `k` is not asserted: `k` is `i * j`."

## 5. One definition of `value`

Adopted, as 08b tried it. I checked the white paper first. Its section 5 defines
the Diaphoric reading from a tally, as `p - m`, and its prose is "match one ID
with one CON". So the tutorial now follows the paper here.

- `value` is `p - m`, from `sides`. `Hold`, `settle`, `size` and `excess` are
  gone from the tutorial, with the paragraph on stacks.
- The four blocks are now the whole reason that both readings multiply.
- "A strip can have the value 0 without being the empty strip" keeps its box.
- Step 7 says "like `pack`", and explains `.apply_` and `@` there, since step 5
  no longer does.
- **`hc/hotel.hc` keeps `settle`.** It cancels one bit at a time and uses no
  number, and the file counts that it agrees with `p - m` on every strip of up
  to three bits. The tutorial's list of what that file holds now names it.

Step 5 went from 926 words to 858. The saving in words is small, because what
went was mostly code.

## 6. Smaller points

1. **Order.** The tutorial says: "Before this step, the value of a product never
   depended on the order."
2. **Zero.** "The shortest strip for zero" is now in the tutorial, twice, in
   `hc/hotel.hc`, twice, and in the CHANGELOG.
3. **The opening** reads: "That question, asked again and again, is enough to
   build the whole numbers."
4. **The boxes of 08a** keep their old names, since records are not rewritten.
   On the rebuilt files, read `floor3` in 08a, section 6, as `floor2`. The boxes
   of section 4 above are the same counts with the new names.
5. **Step 8.** The three bullets and their box are now "More about the plane",
   in a section renamed "Three more facts". Step 8 is 1,964 words. That is about
   what it was, because the passage on the mirror grew by what section 2 asked
   for.

## 7. What is still open

- **What survives at rank 3.** At rank 2 the invariant content is the counts and
  the part at home. At rank 3 four changes keep every product and four reverse
  it. Which readings all eight leave alone has not been looked at.
- **Rank 5** of the table in 08b is counted in Python only.
- **Record 09, section 4,** is unchanged, but for "the assertions of rank 4",
  which 08b and section 4 above now count.

## 8. What was run

- `doc/hotel-tutorial.md`: 87 claims, and all pass. It had 88, and one claim
  about `settle` went.
- `hc/hotel.hc`: 184 claims. 183 pass, and one is unimplemented, as before. It
  had 181.
- `hc/bsp-select.hc`: 10 claims, and all pass.
- Every box of 08b, after the tutorial's definitions: all answer as shown.
- The boxes of section 4 above, in the same way.
