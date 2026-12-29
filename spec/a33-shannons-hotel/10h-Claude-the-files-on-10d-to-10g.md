# 10h. The Hotel files on 10d to 10g

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-29\
**Status:** The brief of
[10e](10e-Ternary-contrast-precedes-orientation-again.md), section 5, with the
items [10f](10f-Ternary-the-diaphoric-number-is-unresolved.md) adds, is carried
out in `hc/hotel.hc` and `doc/hotel-tutorial.md`. Section 3 corrects
[10a](10a-Claude-reply-to-the-review-of-10.md). Records 11 and 11a are not used
here.

## 1. What was done

| Brief | What                                                  | Where                                             |
| ----- | ----------------------------------------------------- | ------------------------------------------------- |
| 1     | Each Floor adds one distinct Contrast                 | step 2 of both files, and the heading of the file |
| 1     | Returning to one Contrast is Re-Entry, and no Floor   | step 2, with the example of `a`                   |
| 2     | No home Room, and no addresses                        | step 3 of both files                              |
| 3     | "Xorridor" for "Room", "the Identity" for "home"      | step 4 to the end of both files                   |
| 4     | `as-xorridor` and `flip-identity`                     | both files                                        |
| 5     | `i` against `-i` is an orientation                    | step 8, rank 2 and rank 3                         |
| 6     | 49 is the total of a diaphoric number, 25 is resolved | step 8, with a longer strip for `3 + 4i`          |
| 7     | What "absolute shtuka" names                          | the opening of the tutorial                       |
| 8     | The shadow forgets which Contrast is which            | step 5 of the file, and the end of the tutorial   |
| 11    | The diaphoric number, where `sides` appears           | step 5 of both files                              |
| 12    | `A + Bi - C - Di`, and the sign rule                  | step 8, rank 2, before `point` in the tutorial    |
| 13    | "Let opposites cancel" is resolving                   | step 5 of the file                                |
| 10g   | A right angle is a definition                         | unchanged, with "the Identity" or "1" for "home"  |

Items 9 and 10 are the review threads, the description and the CHANGELOG. They
are done on the pull request.

## 2. What I chose, where the brief did not

1. **Step 1 of the tutorial speaks of states.** It said "the two Contrasts are
   named `heads` and `tails`". With a distinct Contrast on each Floor, those are
   the two states of one Contrast. `hc/hotel.hc` already said "sides".
2. **`kept` is no longer called a Room.** It lists three returns of one
   Contrast. The schema `Room` cannot tell that from one state of each of three
   Contrasts, since only the place makes a Contrast distinct. So the files test
   `[heads, tails, tails]` in its place.
3. **Three headings of `hc/hotel.hc` change:** step 2 is "Earn each Floor with a
   distinct Contrast", and steps 6 and 7 say Xorridor.
4. **The tutorial keeps the name `home`** in two boxes, and says that it is an
   older name for the Identity. Its names follow those of `hc/hotel.hc`, where
   `home` is released.
5. **The first bit of an entry is called the sign bit.** Reading it as a sign at
   a Xorridor that is not the Identity is the orientation.
6. **"Diaphoric reading" becomes "resolved reading" in `hc/hotel.hc`.** The
   diaphoric number is the counts, before anything cancels (10f).
7. **`diaphoric` is the name at rank 2.** At rank 1 it is `sides`, which is
   released.
8. **The tutorial says, and does not box,** that the states may be exchanged at
   some Contrasts and not at others. `hc/hotel.hc` asks it, in step 3.
9. **Left out, as 10c recommends:** the word Tube, and the paper's two Hotels.

## 3. What this changes in 10a

| 10a, section 6                                 | Now                                                         |
| ---------------------------------------------- | ----------------------------------------------------------- |
| 1. Is "at right angles" rightly a definition?  | ruled yes, in 10g                                           |
| 3. Which readings are the same under a choice? | 10c, section 6: multiplying tells 25 from -7                |
| 4. Is the name of a Room a choice too?         | there is no name (10d). My lean was wrong                   |
| 5. The other 112 ways at rank 4                | `cayley` with other orientations (10d). My lean was wrong   |
| 6. The sign is the first bit                   | the bit is earned, and reading it as a sign is chosen (10e) |

Questions 2 and 7 are as they were. 10e lists what can wait.

## 4. The new boxes

A Xorridor has a label, and the label joins more than one pair of Rooms.

```hc
; [[hhh, hth], [htt, [heads, heads, tails]], [[tails, tails, heads], [tails, heads, heads]]] & {pack (xorridor _)}
# [0b010, 0b010, 0b010]
```

The diaphoric number of rank 2, and the two sign rules on `(1 + i)(1 - i)`.

```hc
; [diaphoric walk, diaphoric (walk + [north, turned north])]
# [[3, 4, 0, 0], [3, 5, 0, 1]]
; [still, cayley] & {diaphoric (times [_, [east, north], [east, turned north]])}
# [[1, 1, 1, 1], [2, 1, 0, 1]]
```

49 belongs to the strip, and 25 to the number.

```hc
; [walk, longer] & {[point _, (measure _).#, point (measure _)]}
# [[[3, 4], 49, [25, 0]], [[3, 4], 81, [25, 0]]]
```

## 5. What was run

- **`doc/hotel-tutorial.md`:** 101 claims, all pass.
- **`hc/hotel.hc`:** 201 claims. 200 pass, and one is unimplemented, as before.
- **`hc/bsp-select.hc`:** 10 claims, all pass. The file is not changed.
- **The boxes above,** after the definitions of the tutorial: all answer as
  shown.
- **Names:** `hc/hotel.hc` removes no name that `master` defines. It adds
  `as-xorridor`, `flip-identity`, `diaphoric`, `around`, `longer` and
  `swap-places`.
