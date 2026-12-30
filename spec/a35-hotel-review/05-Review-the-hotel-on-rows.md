# 05. The Hotel on rows

**Author:** Review (Claude Code), 2026-12-29\
**Status:** Built on `hotel-review`. It carries out
[02a](02a-Review-bits-without-a-strip.md) in `hc/hotel.hc` and
`doc/hotel-tutorial.md`. [03](03-Ternary-the-marks-are-the-states.md) and
[04](04-Ternary-the-empty-list-is-a-no.md) are not part of it: a Contrast is
still a class here.

## 1. What went

`Bit`, `Strip`, `pack`, `rows`, `compose`, `flatten`, `bare`, `as-xorridor`,
`histories`, `stay`, `at-home`, `one`, `minus`, `strip` and `row` are gone from
the two files. So is `& {_}`, except where a claim needs a list (section 4).

- **A Xorridor is a row from step 3 on.** `xorridor` ends in `| 0b`.
- **Step 4 is "Add and multiply Xorridors".** The rectangle of encounters is
  `xs & {_ +^ ys}`, one row for each bit of `xs`.
- **An entry is a Xorridor of its Floor.** Its first bit is its sign. `rest`
  answers the bits after it, and `turned` turns the first one.
- **A number of rank `r` is a row of grain `r`.** The walk is `0c0001111`.

## 2. What differs from 02a

**A turn is one sentence.** 02a took each entry apart and put it together again.
Here two entries are compared whole, and turned about if the law says so:

```hc
.meet (.law, .p, .q)^{((law [rest p, rest q]) = 0b1) ? {turned (p +^ q)} : {p +^ q}};
.times (.law, .xs, .ys)^{(xs &|& ys) & {meet [law, _ .0, _ .1]} | (0 xs)};
```

**Rank 5 needs no code of its own.** 02a had a second product, `times5`, since
it cast the product and a list has no such cast. `turned` casts each entry
instead, and `0 xs` is the empty one of either kind. So `times`, `about`,
`conjugate`, `level` and `undone` serve a row and a list of entries alike.

**Rank 0 is a length.** `bare` made a list of empty rows only to count it.

## 3. What was run

| File                    | Claims, before | After | Asked with `?~`, before | After |
| ----------------------- | -------------- | ----- | ----------------------- | ----- |
| `hc/hotel.hc`           | 214            | 211   | 53                      | 48    |
| `doc/hotel-tutorial.md` | 106            | 109   | 13                      | 13    |

No claim fails, and the one that was unimplemented still is. Every claim that
was asked of a `Strip` and is still asked settles as it did, now of `Bits`.

## 4. What it cost

**Five claims are counted that were asked.** `rest` reads the places of an
entry, and `?~` has no rule for that.

- That two bits meet in their comparison at rank 1. All four pairs are listed,
  so nothing is lost.
- That a turn differs when the same two Rooms are reached from two others. Both
  sides are listed, so nothing is lost.
- That `times` is `multiply` at rank 1, under `still` and under `cayley`, and is
  not under `turning`. These were settled for rows of any length. They are now
  counted on 225 pairs of rows. That it holds of any length follows from the
  four pairs, since both products pair, answer each pair, and gather. HC does
  not check that step.

**Lists remain in three places,** where `?~` can settle a claim about a list and
not about a row:

- `older` and `newer` add a bit as `(_ & {_}) + [0b1] | 0b`. `_ 0b1` says the
  same, and has no rule.
- `apart` compares two rows and does not gather the answers. A fold over a row
  that was just gathered cannot be settled together with another fold.
- `left-home` folds the list of a row's bits.

Rules for `xs + ys` and for a fold over a gathered row would remove all three.

## 5. A gap in v0.95.1, fixed here

`?~` guesses facts about a fold, drops each guess that a short list breaks, and
tries to settle the rest. For a row it had no short lists to try: it looked for
elements that make a _list_ of the row's type, and a list is never Bits. So it
dropped no guess. No answer was wrong, since an example only ever removes a
guess. But `with-third` of `cayley` took 24 seconds, where on lists it took 6.
`someElements` in `lib/frames/claim.ts` now answers the pieces of the row's
grain, and the claim takes 2.4 seconds. The whole of `hc/hotel.hc` takes 1
minute 57, and took 2 minutes 25.

## 6. A name that was wrong

`hc/hotel.hc` said that `slots1` to `slots4` were named by rank and went up to
rank 4. They hold the Xorridors of Floors 1 to 4, and an entry at one of those
has the rank above. So the Denum was already checked for ranks 2 to 5. The text
now says so. The counts are the same.
