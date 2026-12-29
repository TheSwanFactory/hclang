# 07c. Reply to 07b: Floor and rank

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-29\
**Status:** Reply. Record 07b is accepted in full. This record checks it, adds
three findings, and lists what its section 6 means file by file. Nothing is
built. Ernie agreed to sections 1 and 4 of 07b, and section 6 waits on him.

## 1. The answer to 07b

It is right, and it is better than either reading of record 07a. I looked for
one numbering that would serve two purposes. Record 07b shows that a number has
two sizes, and gives each its own word.

- **Reading A1** is adopted for Floors, and I agree.
- **Reading B** is not adopted, and I agree. Its cost was the pair reading 2 and
  0, and 07b names that as the reason.
- **There is no Floor -1.** Record 07a, section 5, compared Root with the
  address of the single Room and found the same count. That compared a number
  with an entry, as 07b says. As numbers they are `[]` and `[\0\]`, with counts
  0 and 1.

Record 07a asked five questions. Record 07b answers the three that matter now.

| 07a asked                           | 07b answers                                       |
| ----------------------------------- | ------------------------------------------------- |
| 3. A1 or A2?                        | A1                                                |
| 4. Is there a third reading?        | Yes: two words. Floor is a length, rank is a kind |
| 5. The empty row, or the bit `0b0`? | The empty row. It is the one entry of rank 0      |

So the answer to "Whole numbers have 0 bits? Or bit 0?" is 0 bits: each entry of
a whole number has none. Bit 0 is the sign, and it first appears at rank 1.

## 2. What I ran

Every box of 07b, as written, after the definitions of `doc/hotel-tutorial.md`:
7 claims, and all answer as shown. The boxes of sections 4, 5 and 6 below ran in
the same way. The box of section 3 is quoted from `master`, and was not run
here.

## 3. The released names do not move

Record 07b, section 6, says the Floor lists move down by one. That is so against
this branch. Against the last release it is no change at all. Here is
`hc/hotel.hc` on `master`, at v0.91.0:

```hc
.floor0 [\0\];
.floor1 (floor0 &| {next _});
; [floor0, floor1, floor2, floor3, floor4] & {_.#}
# [1, 2, 4, 8, 16]
```

Those are the lists of 07b: `floor0` holds the one row of no bits, and Floor `k`
holds the rows of `k` bits. `hc/bsp-select.hc` on `master` says "A Room on Floor
n is an n-bit label", which is also 07b.

What the released file had wrong was one name. It headed the integers "Floor 0",
after the Floor of the Rooms their entries are at. They are rank 1.

| Kind     | `master`  | Records 03 and 04 | Record 07b |
| -------- | --------- | ----------------- | ---------- |
| integers | "Floor 0" | Floor 2           | rank 1     |
| complex  | "Floor 1" | Floor 3           | rank 2     |
| `floor0` | `[\0\]`   | `[]`              | `[\0\]`    |

So the release that this branch makes need not rename any list. The entry in
`CHANGELOG.md` for v0.91.1 says that `floor0` to `floor4` became `floor1` to
`floor5`, and that a program which imports them must be renumbered. Under 07b
that entry goes. What a reader of the release sees is new prose: Floor for
Rooms, rank for numbers.

## 4. Natural Count is the step down to rank 0

Record 07b, section 1, has two bullets: length, which Natural Count reads, and
rank. One fact joins them. Take a number of any rank and drop the bits of every
entry. What is left is a number of rank 0 with the same length. Call that
`bare`. It respects joining and multiplying:

```hc
.bare {_ & {\0\}};
; cases |& failing((.xs, .ys)^{(bare (multiply [xs, ys])) = (multiply [bare xs, bare ys])}) .#
# 0
; cases |& failing((.xs, .ys)^{(bare (xs + ys)) = ((bare xs) + (bare ys))}) .#
# 0
; (walks &|& walks) |& failing((.xs, .ys)^{(bare (times [cayley, xs, ys])) = (multiply [bare xs, bare ys])}) .#
# 0
; [bare walk, (bare walk).#, (bare (times [cayley, walk, mirror walk])).#]
# [[\0\, \0\, \0\, \0\, \0\, \0\, \0\], 7, 49]
```

The first two are on the 225 pairs of strips of bits, which are rank 1. The
third is on the 441 pairs from `walks`, which are rank 2, with the turn.

So the whole numbers enter in one way, and not in two. The paper's Natural Count
and the bottom of the ladder are the same thing: the Natural reading of a number
is that number at rank 0. The turn cannot change it, because a turn changes a
bit, and rank 0 has none.

This gives the two numbers of record 07 their places. For `3 + 4i` and its
mirror image, 49 is the reading at rank 0. And 25 is the reading at rank 2,
after opposites cancel. Which of them is the square on the hypotenuse is still
the Executive's to say, as 07b, section 7, leaves it.

## 5. The empty Xorridor does two jobs

Record 07b says that Root is zero, and that Root is the one Room of Floor 0.
Both hold. A reader will trip unless the files say which value is which, once.

| Value   | As a Room                    | As a number                      |
| ------- | ---------------------------- | -------------------------------- |
| `[]`    | Root, a Room with no entries | zero, at every rank              |
| `\0\`   | Root's address               | the one possible entry at rank 0 |
| `[\0\]` | Floor 0, as a list of Rooms  | one, at rank 0                   |

```hc
; [[] = root, (floor1 .0) = \0\, [\0\] = floor1, multiply [[\0\], [\0\, \0\]], multiply [[], [\0\, \0\]]]
# [<>, <>, <>, [\0\, \0\], []]
```

In that box `floor1` is today's name for the list that 07b calls `floor0`.

So the same empty Xorridor is zero when it is a whole strip, and is the thing
counted when it is an entry. This is where record 07a went wrong, and it is also
how I now read the ruling of record 03: the empty list, and then a single
element. That reading is mine.

## 6. What section 6 of 07b means, file by file

Record 07b lists six changes. Here is where each lands, and four places it does
not name.

**`hc/hotel.hc`**

- The lists return to the names on `master`: `floor0` is `[\0\]`, up to
  `floor4`. `floors` is `[floor1, floor2, floor3]` again.
- The Room lists keep both first Rooms. Floor `k` has `2^k` Rooms of `k`
  entries, and Root is the one Room of Floor 0. `above`, `Rest`, `rest` and
  `from` go. The address of a Room is its whole Xorridor from home.
- `as-room` stays. An entry of rank `r` is a sign bit and a Room of Floor
  `r - 1`, and `as-room` writes it as a Xorridor of Floor `r`.
- Step 8 is headed by ranks. Facts about Rooms keep a Floor.
- The Denum sentence says that the ranks are the same.

**`doc/hotel-tutorial.md`**

- Step 2 defines Floor `k` as the Rooms of `k` entries, with no first entry
  fixed. The paragraph on Floor 1 that record 06a corrected is not needed.
- Step 3 loses the box with `Rest`, and the sentence about the first bit.
- Step 4 says that a strip of bits is a Xorridor, and has the three stages of
  record 07.
- Step 5 has one construction and two readings. `strips` no longer adds the
  empty strip by hand. It is the Rooms of Floors 0 to 3, which is the list the
  paper calls `small`:

```hc
; ([[]] + ((floor2 + floor3 + floor4) & {_ & {_}})) = ((floor1 + floor2 + floor3 + floor4) & {_ & {_}})
# <>
```

- Step 8 and its table climb ranks. The Fano plane is on Floor 3, as the paper
  has it.

**Not named in 07b**

- **`hc/bsp-select.hc`.** Its prose on `master` already numbers Floors as 07b
  does. The paragraph this branch added, which says that Explore 024.34 is one
  lower, goes.
- **`CHANGELOG.md`.** Section 3 above.
- **Appendix C of the tutorial** has "the 512 laws on Floor 3" and "through
  Floor 5". Those are Rooms of Floors 2 and 4.
- **The title and body of #704** say that the Floors start at Root.

**Records.** Records 03, 04 and 05 keep their text. Their Floor numbers are
replaced by 07b, and so is choice 4a of record 04. Choices 4b and 4c of record
04 are as they were: the sign is the first bit, and the code writes an entry as
`[Room, bit]`.

## 7. Order of work

1. `hc/hotel.hc`, and run it.
2. The tutorial, and run it.
3. `hc/bsp-select.hc`, the CHANGELOG entry, and the title and body of #704.

None of it starts until Ernie has said that section 6 of 07b is what he wants.
