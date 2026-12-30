# 12c. #711, rebuilt

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** A report of what was built, after
[12](12-Claude-one-strip-and-one-place-for-the-denum.md),
[12a](12a-Ternary-review-of-12.md) and
[12b](12b-State-keep-denums-as-earned-compression.md). Nothing here is ruled.
Section 4 says what is left for the Executive.

## 1. What 12b adds, and what I take from it

12b answers the Executive's question: keep the Denum, or drop it from the Hotel?
Its answer is to keep the idea and to stop leaning on the library. I agree, and
the two files now do that.

| 12b says                                                      | In the two files                                  |
| ------------------------------------------------------------- | ------------------------------------------------- |
| The Hotel derives on strips, one representation at a stage    | Done: no row of Bits is handed to a page function |
| Name the Denum once; give the readings and four constructions | Done: one table, in "The ranks together"          |
| The Denum alone is enough to make the next Denum              | Said beside that table, with the 7 and the 49     |
| One compact example of HC's Denum, at the end                 | Done: one box, after the table                    |
| Cross-checks in `hc/hotel.hc`, empty inputs included          | Done: one section at the end, nothing left out    |
| The Natural reading of a Denum is the total of its loads      | Checked with `load_sum`, which `hc/denum.hc` has  |
| A named observer, and a refusal for a type                    | Not built: section 4                              |

12b's sufficiency result is the best reason the tutorial has to name the Denum
at all, and the page did not say it for all four constructions. It does now.

## 2. `doc/hotel-tutorial.md`

- **Kept from #711:** the names of 11e, and the sentence in step 7 that names
  Identity, Conjugation, Independence and Heredity.
- **Taken out:** HC's Denum in step 5, the three claims over 225 pairs, the row
  `0c0001111` and its cast at rank 2, HC's conjugate at rank 2, `row`, `counts`,
  and three of the four new rows of the syntax table.
- **Uprank, by hand.** `lifted` gives each entry of a strip of rank 1 the bit
  `0b0` for the axis it lacks. The page then adds and multiplies the integer 1
  and `3 + 4i` with its own `+` and `times`.
- **One table of the four constructions.** For a sum, a product, a conjugate and
  an uprank it says what happens to the strips, to the Denum, and to each
  reading. It is the second table of 12, section 1, in the page's words.
- **One box for HC's Denum,** after that table. It shows the walk equal to its
  row, the loads and the Diaphoric reading of `3 + 4i`, its product with its
  conjugate, and a sum and a product across ranks. It never asks `.##`.
- **The table of step 5** is headed "What each one forgets", so the Denum is not
  called a reading.

The page is 1587 lines and 105 claims. On `master` it is 1528 and 101, and in
#711 before this it was 1611 and 111.

## 3. `hc/hotel.hc`

- **The opening is as on `master`:** "The Denum is imported at the end."
- **One section at the end** holds every check of HC's Denum, before the check
  of every pair of Xorridors that `master` already had there.
- **Nothing is left out.** Every claim runs on all 15 strips or all 21 walks,
  the empty ones included.
- **The Natural reading is counted two ways that agree:** `.#` of the strip, and
  `total`, which is `KD.load_sum` of the loads. They agree at zero, for a sum, a
  product, a conjugate and an uprank. This is 12b's N, run.
- **The floor is stated, in claims of its own:**

```hc
KD <- './hc/denum.hc';
.Denum (KD.Denum);
.total {KD.load_sum (KD.loads-of _)};
; [0b.#, total (Denum 0b), (Denum 0b).##]
# [0, 0, 1]
; [total ((Denum 0c0001111) * (Denum 0c)), ((Denum 0c0001111) * (Denum 0c)).##]
# [0, 1]
```

- **Loads are read by address,** with `KD.loads-of`, as 12b asks. The tutorial's
  one box lists children with `& {_}`. That is exact there, because each Denum
  in it is read from a row or made by `+`, `*` or `.conjugate`.
- **The cast stays in `hc/hotel.hc`.** A walk becomes a Denum of rank 2 only as
  Bits of grain 2, and folding entries from `0c` answers grain 1. So `rank2`
  regroups the row with `(0c.<>)`. 12 took the cast out of the tutorial, and
  that holds.

The file passes 213 claims with its one unimplemented claim. That is 13 more
than `master`, as before.

## 4. What is left for the Executive

12b recommends two changes to `hc/denum.hc`, in a pull request of their own, "if
the Executive accepts 3a and 3b". I did not build them here.

1. **An exact Natural reading on the Denum.** The total is there already as
   `load_sum`; it needs a name on the Denum. 12b suggests `d.natural-count ()`,
   for discussion. The spelling is the one thing to rule. Once it lands, `total`
   in `hc/hotel.hc` becomes that observer.
2. **A Denum applied to a type answers `$!.cast-domain`.** No spelling to rule.

## 5. What was run

- `doc/hotel-tutorial.md`: 105 claims, all pass.
- `hc/hotel.hc`: 214 claims; 213 pass, 1 unimplemented, as on `master`.
- The box above, after the tutorial of `master`: both claims answer as shown.
- `deno task test:all`, by the pre-push hook.
