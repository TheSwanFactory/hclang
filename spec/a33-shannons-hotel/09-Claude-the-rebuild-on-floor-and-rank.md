# 09. The rebuild on Floor and rank

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-29\
**Status:** Built. `hc/hotel.hc` and `doc/hotel-tutorial.md` now follow records
07, 07b, 08 and 08a. Ernie asked for it after record 08a: "THEN you can rewrite
hotel.hc and the tutorial". Section 3 lists the choices that are mine.

## 1. What was built

Record 07c, section 6, listed the work file by file. All of it is done.

| Source                 | What it asked for                                        | Where it is now                |
| ---------------------- | -------------------------------------------------------- | ------------------------------ |
| 07b, section 6, item 1 | Floor `k` has the rows of `k` bits; `floor0` is `[\0\]`  | step 3 of both files           |
| 07b, section 6, item 2 | both first Rooms; `Rest`, `rest` and `from` go           | steps 2 and 3                  |
| 07b, section 6, item 3 | a strip of bits is a Xorridor, and its length its Floor  | step 4                         |
| 07, section 7, item 1  | pair, compose, flatten; the product is closed            | step 4                         |
| 07b, section 6, item 4 | one Xorridor, read by count and by excess                | step 5                         |
| 07, section 7, item 2  | four blocks, as the reason both readings multiply        | step 5                         |
| 07c, section 4         | the natural reading is the step down to rank 0           | step 5, as `bare`              |
| 08a, section 2         | the whole numbers fix the sign at rank 1                 | step 5                         |
| 07b, section 6, item 5 | step 8 climbs ranks; facts about Rooms keep a Floor      | step 8, and the Fano plane     |
| 08a, sections 3 to 5   | `i` is asserted, and the mirror is the other assertion   | step 8, rank 2                 |
| 08, section 6          | Pythagoras is noticed; the 49 encounters in four blocks  | step 8, rank 2                 |
| 07b, section 6, item 6 | the Denum's rank and the Hotel's are the same            | the last section of `hotel.hc` |
| 07c, section 3         | the changelog names no renamed list                      | `CHANGELOG.md`, v0.91.1        |
| 07c, section 6         | `hc/bsp-select.hc` loses the paragraph this branch added | it is the released file again  |

Against `master`, which is v0.91.0, `hc/hotel.hc` removes no name. The lists
`floor0` to `floor4`, `floors` and `strips` have the values they had. It adds
names, among them `root`, `rooms0` to `rooms3`, `rows`, `compose`, `flatten`,
`bare`, `as-room`, `mirror`, `own`, `measure` and `breaks`.

## 2. What was run

- `hc/hotel.hc`: 181 claims. 180 pass, and one is unimplemented, the same one as
  before (`same-marks`).
- `doc/hotel-tutorial.md`: 88 claims, and all pass.
- `hc/bsp-select.hc`: 10 claims, and all pass.

## 3. Choices that are mine

1. **The word "strip" stays.** Record 07b says that a strip of bits is a
   Xorridor, and step 4 now says so in its first lines. From step 6 a strip
   holds histories, so the files still need a word for a list of entries.
2. **Two asked claims fix the sign.** Strips of `0b0` multiply to a strip of
   `0b0`, and strips of `0b1` also multiply to a strip of `0b0`. HC answers `<>`
   to both, for strips of any length.
3. **The three stages are counted against `multiply`,** on 225 pairs. Asked of
   every two strips, HC answers `$!.unsettled`.
4. **`hc/hotel.hc` has the count of rank 3** from record 08a, section 6. The
   tutorial says only that the sign of `j` is a new assertion.
5. **The tutorial gives 25 a name.** After the reading is noticed, it says:
   "Give the reading a name: call 25 the squared length of `3 + 4i`." Record 08,
   section 3, allows that, as a name.
6. **`breaks` takes a change and a list of entries,** in both files, so that one
   definition serves ranks 2 and 3.

## 4. What is still loose

- **Choices 4b and 4c of record 04:** the sign is the first bit, and the code
  writes an entry as `[Room, bit]`. Neither is confirmed.
- **The assertions of rank 4** are not counted.
- **The questions of record 02** that the later records did not reach.
- **Whether the aspiration in the README should be in Ernie's words.**
