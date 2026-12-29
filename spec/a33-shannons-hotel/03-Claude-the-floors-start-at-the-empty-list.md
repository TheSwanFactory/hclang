# 03. The Floors start at the empty list

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-28\
**Status:** Ernie's ruling on how the Floors are numbered, and the fix it calls
for. Nothing here is built. It replaces every Floor number in records 01 and 02,
which stay as written. What was measured ran on `5c8814b2`.

## 1. The ruling

Ernie, 2026-12-28:

> Floor 0 is the empty list\
> Floor 1 is a single element\
> Floor 2 is a pair, giving the integers
>
> THIS WAS THE ORIGINAL SHTUKA VIDEO in math/shtuka.
>
> FLOOR 3 is FOUR elements, giving the complex numbers.\
> THIS IS THE STEP-LADDER.

And just before it: "Did we lose the Root ('[]') as Floor 0?"

## 2. The Floors

| Floor | Elements | What it gives                |
| ----- | -------- | ---------------------------- |
| 0     | 0        | the empty list, `[]`: Root   |
| 1     | 1        | a single element             |
| 2     | 2        | the integers                 |
| 3     | 4        | the complex numbers          |
| 4     | 8        | the quaternions              |
| 5     | 16       | the octonions                |
| 6     | 32       | the sedenions, where it ends |

Floors 0 to 3 are the ruling. Floors 4 to 6 follow from it, because each rung of
the
[Step Ladder](https://app.quilt.bio/b/protology/packages/occurrence/figure/tree/latest/10-kaylee-dixon-counting-first-step-ladder.md)
is a pair of the rung below. From Floor 1 up, a Floor has one Contrast fewer
than its number: none on Floor 1, one on Floor 2, two on Floor 3.

## 3. What is wrong today

`hc/hotel.hc`, `doc/hotel-tutorial.md`, and records 01 and 02 call the integers
Floor 0 and the complex numbers Floor 1. Every number they give a number system
is two too low. Neither file shows Floor 0 or Floor 1, and neither has the word
Root.

The cause is in one sentence of `hc/hotel.hc`: "The rank is one more than the
Floor, for the side." The file numbers a Floor by the returns in a Room's diary.
A history is then a Room and a side, and the side is a Contrast that no Floor
counts.

This came in with v0.77.0 (`be686191`), which put the integers on Floor 0. I did
not check it against protology. I copied it into the tutorial and into records
01 and 02, and when Ernie asked where Floor 0 and Floor 1 had gone, I answered
from the file.

## 4. One name, two Floors

The lists `floor0` to `floor4` hold 1, 2, 4, 8 and 16 Rooms. The file uses each
list in two ways, under one number.

- **As Rooms.** Steps 2 and 3, the Fano plane and the shadows compare Rooms
  alone. A list of Rooms with `n` returns has 2ⁿ elements. That is Floor
  `n + 1`.
- **As numbers.** From step 5 a history is a Room and a side. There are twice as
  many, 2ⁿ⁺¹. That is Floor `n + 2`.

| The file's list | Rooms | Floor, as Rooms | Histories | Floor, as numbers | Read as     |
| --------------- | ----- | --------------- | --------- | ----------------- | ----------- |
| `floor0`        | 1     | 1               | 2         | 2                 | integers    |
| `floor1`        | 2     | 2               | 4         | 3                 | complex     |
| `floor2`        | 4     | 3               | 8         | 4                 | quaternions |
| `floor3`        | 8     | 4               | 16        | 5                 | octonions   |
| `floor4`        | 16    | 5               | 32        | 6                 | sedenions   |

The counts, on the file's definitions through `cayley`:

```hc
.sides [0b0, 0b1];
.two (at-home sides);
; [two, floor1 &|& sides, floor2 &|& sides, floor3 &|& sides, floor4 &|& sides] & {_.#}
# [2, 4, 8, 16, 32]
```

## 5. The fix: the side is the first Contrast

This section is my reading of the ruling. Sections 1 and 2 are the ruling.

The pair of Floor 2 is plus and minus. So the side of a history is not something
added to the Hotel. It is the first return in the diary, and Floor 2 is where it
is made. Every later return is a direction. A history `[Room, side]` is one Room
of the next Floor, with the side written first.

Then one rule covers both uses in section 4. A Room of Floor `k` has `k - 1`
returns. The directions of Floor `k` are the Rooms of Floor `k - 1`. That is
also what the doubling says: a number on one Floor is a pair of numbers from the
Floor below.

It keeps No Special Cases: the side is a Contrast like the others.

Today's file already agrees on Floor 2. With nowhere to go, meeting two
histories is the Xorridor of their sides, and the turn has nothing to say.

```hc
; (two &|& two) & {meet [cayley, _ .0, _ .1]}
# [[\0\, 0b0], [\0\, 0b1], [\0\, 0b1], [\0\, 0b0]]
; {(meet [cayley, [\0\, p], [\0\, q]]) = [\0\, p +^ q]} ?~ (.p Bit, .q Bit)
# <>
```

So "minus times minus is plus" is Floor 2's own Xorridor. The turn begins on
Floor 3, the first Floor with somewhere to go.

### 5a. `hc/hotel.hc`

1. Step 2 names Root: the empty list `[]`, Floor 0. The file already answers
   `<>` to `[] ~ Room`. Floor 1 is shown next, with its single element.
2. `floor0` becomes `[]`. Today's `floor0` to `floor4` become `floor1` to
   `floor5`. The file says once that the directions of a Floor are the Rooms of
   the Floor below.
3. The first return is the side. `stay`, `turned`, `meet`, `level` and `value`
   read it there. If the file keeps the pair `[Room, side]` as a spelling, one
   asked claim shows that it is the same Room.
4. Where a list is used as Rooms, its number goes up by one: the Fano plane is
   on Floor 4, and Pascal's rows start at Floor 1.
5. Where it is used as numbers, its number goes up by two. Step 8 becomes Floor
   2 the integers, Floor 3 the step that comes home turned and the plane, Floor
   4 order, Floor 5 grouping, Floor 6 the end of undo. The only turn is counted
   on Floor 4.
6. The Denum check says "The Floor is one more than the rank."

No count should change, except lists that run over the Floors, which gain
Floor 0. Printed histories change if the pair spelling goes.

### 5b. `doc/hotel-tutorial.md`

The tutorial follows the file, step for step.

1. Step 2 says: Floor 0 is the empty list, Root. Floor 1 has one Room, Floor 2
   has two, and each Floor has twice as many as the one below.
2. Step 5 says that plus and minus are the two Rooms of Floor 2.
3. Step 8 asks its questions on Floors 2 to 6, and its table gains rows for
   Floors 0 and 1.
4. The Fano plane is found on Floor 4, and the 168 on Floor 5.

### 5c. `CHANGELOG.md`

The v0.90.1 entry says the plane is on Floor 1. It is on Floor 3. The release is
not out, so the entry is corrected in #704.

### 5d. Records 01 and 02

They are not rewritten. Read them with these numbers.

| Record | It says                               | Read                      |
| ------ | ------------------------------------- | ------------------------- |
| 01     | the Fano plane, counted on Floor 3    | Floor 4                   |
| 01     | the only turn, counted on Floor 2     | Floor 4                   |
| 01     | a strip on Floor 1 is a walk          | Floor 3                   |
| 02 Q1  | lengths multiply on Floors 1, 2 and 3 | Floors 3, 4 and 5         |
| 02 Q1  | the ruler breaks on Floor 4           | Floor 6                   |
| 02 Q2  | the two Rooms of Floor 1              | two directions of Floor 3 |
| 02 Q3  | Frobenius and the mirror, on Floor 1  | Floor 3                   |
| 02 Q6  | a Room of Floor 1                     | a direction of Floor 3    |

## 6. Question 2 of record 02 is withdrawn

It asked whether the Hotel should show that nothing but the mirror will do, as
if the mirror were found by trying sign rules. Ernie: "The mirror follows from
The Fixed Theorem for observables."
[The theorem](https://app.quilt.bio/b/protology/packages/occurrence/fixed/tree/latest/01-the-fixed-theorem.md)
says that what is observed must not depend on a choice nobody can ground. On
Floor 3 that choice is which direction is `i`.
[Shtuka 15](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/latest/15-conjugation-and-objective-magnitude.md)
applies it and gets the mirror. The table in Question 2 is an instance of the
theorem, and not the reason for the mirror.

## 7. The same rungs under other numbers

Protology prints other numbers for these rungs. Whoever checks the files against
it needs this table.

| Where                                          | One element | The pair, integers | Four, complex |
| ---------------------------------------------- | ----------- | ------------------ | ------------- |
| The ruling                                     | Floor 1     | Floor 2            | Floor 3       |
| Figure 10, the Step Ladder                     | D₀          | D₁                 | D₂            |
| Shtuka issue 006: 006.16, 006.17b and 006.18b  | Floor 0     | Floor 1            | Floor 2       |
| `hc/hotel.hc`, the tutorial, records 01 and 02 | not shown   | Floor 0            | Floor 1       |

The ruling starts one rung sooner, at the empty list. The Hotel's files use the
ruling's numbers, and say so where they cite a source that counts otherwise.

## 8. Order of work

1. `hc/hotel.hc`, as in 5a, and run it.
2. The tutorial, as in 5b, and run it.
3. The CHANGELOG entry, and the body of #704.

None of it starts until Ernie has read this record.
