# 04. A consistent `hc/hotel.hc` for record 03

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-28\
**Status:** Built. `hc/hotel.hc` in this commit is the baseline for the
questions that follow. The tutorial is not moved yet.

## 1. The answer

Yes. `hc/hotel.hc` now follows the ruling of record 03 from Root to the
sedenions.

- It has 164 claims. 163 pass, and one is unimplemented, as before.
- The 150 claims it had keep their answers. Only the names of the lists changed,
  and the list of Floor sizes gained Floor 0.
- 14 claims are new. They are what the new numbering has to earn.

It needed one thing record 03 did not say (section 3). It makes three choices
that the ruling does not settle (section 4). Five things are still loose
(section 5).

## 2. The Hotel, as built

| Floor | Rooms | Told in | Its numbers         | What it shows                   |
| ----- | ----- | ------- | ------------------- | ------------------------------- |
| 0     | Root  |         |                     | nothing has occurred            |
| 1     | 1     | no bits | the whole numbers   | counting, with no opposite      |
| 2     | 2     | 1 bit   | the integers        | opposites cancel                |
| 3     | 4     | 2 bits  | the complex numbers | a square can be -1, and a plane |
| 4     | 8     | 3 bits  | the quaternions     | order matters; the Fano plane   |
| 5     | 16    | 4 bits  | the octonions       | grouping matters, 168 times     |
| 6     | 32    | 5 bits  | the sedenions       | undo ends                       |

Five rules give that table. Each is in the file, with how it is known.

1. **Root is the empty list, and it is Floor 0.** It is a Room. It has one
   Xorridor, to itself, and that is empty.

   ```hc
   ; [root ~ Room, root.#, xorridor [root, root]]
   # [<>, 0, []]
   ```

2. **Root has one Room above it. Every other Room has two.** The name occurs,
   and either side tells the same story. After that, each return keeps the side
   or changes it.

   ```hc
   ; [[root], rooms1, rooms2, rooms3, rooms4] & {_.#}
   # [1, 1, 2, 4, 8]
   ```

3. **A Room of Floor `n` has `n` sides: one occurrence, and `n - 1` returns.**
   Two Rooms of one Floor began alike, so the first bit of their Xorridor is
   always `0b0`. Leave it out, and a Room is told from a start in `n - 1` bits.
   The lists `floor1` to `floor5` are those. `floor0` is Root itself.

   ```hc
   ; [floor0, floor1, floor2, floor3, floor4, floor5] & {_.#}
   # [0, 1, 2, 4, 8, 16]
   ; ([rooms1, rooms2, rooms3, rooms4] & {.rs _; rs & {pack (from [rs .0, _])}}) = [floor1, floor2, floor3, floor4]
   # <>
   ```

4. **A number of Floor `n` is a strip of Rooms of Floor `n`.** On Floor 1 that
   can only be counted. On Floor 2 it is a strip of bits, which is the integers
   of step 5. From there up the file writes a Room in two parts, as it did: a
   history `[Room, bit]`. The bit is the first return. The Room is the returns
   after it, written like a Room of the Floor below. `as-room` puts the bit back
   in front.

   ```hc
   ; [as-room [\0\, 0b1], as-room [0b1, 0b0], as-room [0b01, 0b1]]
   # [0b1, 0b01, 0b101]
   ; ([floor1, floor2, floor3, floor4] & {.fl _; ([0b0, 0b1] &|& fl) & {as-room [_ .1, _ .0]}}) = [floor2, floor3, floor4, floor5]
   # <>
   ```

5. **Two Rooms meet in their Xorridor, and a turn changes the first return
   only.** With `still`, the first is counted through Floor 4 with no failure.
   With `cayley`, the second is counted through Floor 5 with no failure. On
   Floor 2 there is nothing to turn on, and that is asked:

   ```hc
   ; {(meet [cayley, [\0\, p], [\0\, q]]) = [\0\, p +^ q]} ?~ (.p Bit, .q Bit)
   # <>
   ```

So one list has one Floor. Record 03 found that the old file used each list
under one number for two Floors. That is gone.

## 3. What record 03 did not say

Record 03 said "A Room of Floor `k` has `k - 1` returns." That holds, and only
because the Room has `k` sides. The first side is the name occurring. It is not
a return.

Without that, the Room that kept nothing would be the one Room of Floor 1, and
Root would not be a Room of Floor 0. Ernie ruled on 2026-12-15 that Root is a
Room, and today that Root is Floor 0.

The file's step 2 already kept the first side before any return, and already
said that `heads` is used "and `tails` would tell the same story." The old file
then counted a Floor by bits, and lost that side. Rule 3 puts it back.

## 4. Three choices the ruling does not settle

**4a. One Room above Root.** The ruling says Floor 1 is a single element. The
tree in Explore 024 and the Hotel drawn for the video give Root two children.
The build gives it one, because nobody can say which side came first. With two,
Floor 1 has two Rooms and Floor 2 has four. Those are the numbers of Shtuka
issue 006, one lower than the ruling's.

**4b. The side is the first return, not the last.** A history `[r, s]` is the
Room `s r`. Then the doubling of the tree is the Cayley-Dickson doubling: the
two Rooms above a Room are the two halves of the pair. And Heredity for numbers
is Heredity for Rooms, since `older` adds the new return at the end. With the
side last, a history would be one of the two Rooms above `r`, which reads well.
But each new Floor would put its bit in the middle.

**4c. The pair spelling stays.** Record 03 allowed this in 5a, and asked for one
asked claim that a pair is the same Room. The claim is in the file, but counted,
on Floors 2 to 5. HC does not settle it.

## 5. What is still loose

1. **A list still plays two parts, on two Floors that are now named.** `floor2`
   is the Rooms of Floor 2, plus and minus. It is also where the histories of
   Floor 3 are, home and the step away. So the file labels a fact about Rooms,
   or about the turn, by the Floor of the Rooms. It labels a fact about numbers
   by the Floor of the numbers, which is one higher.

   | Fact                              | About   | Floor |
   | --------------------------------- | ------- | ----- |
   | The Fano plane                    | Rooms   | 4     |
   | The only turn, tried on 512 turns | Rooms   | 3     |
   | A square can be -1; the plane     | numbers | 3     |
   | Order matters                     | numbers | 4     |
   | Grouping matters, 168 times       | numbers | 5     |
   | Undo ends                         | numbers | 6     |

   Record 03 wrote "a direction of Floor 3" in its table 5d. In the file that is
   a Room of Floor 2.

2. **Floor 0 counts two ways.** Root is a Room, so Floor 0 has one. Nothing is
   told of it, so `floor0.#` is 0. Both are in the file.

3. **Floor 1 has no histories.** A history is at a Room of the Floor below, and
   nothing is told below Floor 1. Its numbers are strips of its one Room. The
   two ways to write a number agree from Floor 2 up.

4. **Most of the new claims are counted.** That Rooms begin alike is counted on
   Floors 3 and 4. `as-room`, and both halves of rule 5, are counted through
   Floor 4 or 5. HC answers `$!.unsettled` when asked whether `from` depends on
   which side is which. That rests on the asked claim about `xorridor`. This is
   Question 6 of record 02.

5. **The Denum orders its loads another way.** It puts the side above every
   other bit, and the newest return above the older ones. That is not the Room
   read side first. The Denum check still passes for every pair of Rooms, and
   the file now says "the Floor is one more than the rank."

## 6. What is not moved

- `doc/hotel-tutorial.md` has the old numbers. Its claims still pass, because it
  defines its own lists. Until it moves, the two files disagree.
- `hc/bsp-select.hc` says "Floor 4, the sedenions."
- The records in protology keep their numbers. The file says so once, where it
  cites Shtuka 010.12.

The v0.90.1 entry in `CHANGELOG.md` is corrected: the plane is on Floor 3, and
the lists that were `floor0` to `floor4` are `floor1` to `floor5`.

## 7. What was run

- `hc/hotel.hc` alone: 164 claims, 163 pass, 0 fail, 1 unimplemented. It was
  150, 149, 0 and 1.
- `doc/hotel-tutorial.md` alone: 69 claims, 69 pass.
- `deno task test:all`: it passed, with 46 testdocs executed and 0 failed.
