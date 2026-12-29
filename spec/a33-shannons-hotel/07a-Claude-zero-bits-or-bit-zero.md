# 07a. Zero bits, or bit 0? Two readings, unresolved

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-29\
**Status:** Unresolved, and written for review. It is not a ruling, and nothing
in `hc/hotel.hc` or `doc/hotel-tutorial.md` is changed. I give no preference
here, so that the review is not led by one.

## 1. The question

Record 07 found that the post's sentence "Floors k and l produce Floor k·l"
cannot be copied into the Hotel's files as they stand. Ernie then asked:

> it does seem like we should cleanup our floor numbering so that count
> multiplies cleanly. As an 07a ruling? Does that give us a -1 floor?

I proposed to number a Floor by the bits in its addresses. He asked:

> Whole numbers have 0 bits? Or bit 0?

Those are two different readings, and each one makes count multiply cleanly.
They disagree about what is multiplied. This record states both.

## 2. What both readings start from

**The ruling of record 03.** Floor 0 is the empty list. Floor 1 is a single
element. Floor 2 is a pair, which gives the integers. Floor 3 is four elements,
which give the complex numbers.

**The post.** A number is one Xorridor, a strip of bits, and its count is its
Floor. Joining adds the Floors and the Cartesian product multiplies them. Every
strip is a Xorridor, so Floor k has `2^k` of them. `[0b1]` is on Floor 1, and it
reads -1.

**`hc/hotel.hc` today**, as built in record 04. A Room of Floor `n` is a list of
`n` entries. All the Rooms of one Floor begin with the same entry, so the first
bit of every Xorridor from home is `0b0`. `from` leaves that bit out, and what
is left is the address, of `n - 1` bits. The Floor lists hold addresses.

The boxes in this record run after the definitions of `doc/hotel-tutorial.md`,
with these three names. `addr` is a Room's address as a strip. `full` puts the
fixed first bit back.

```hc
.addr {_ & {_}};
.full {[0b0] + (_ & {_})};
.above-root (floor1 + floor2 + floor3 + floor4);
; [floor1, floor2, floor3] & {_ & {.a _; [(addr a).#, (full a).#]}}
# [[[0, 1]], [[1, 2], [1, 2]], [[2, 3], [2, 3], [2, 3], [2, 3]]]
```

So today a Room of Floor `n` has an address of `n - 1` bits and a full strip of
`n`. The product of two addresses lands where the count says, and the count is
one less than the Floor:

```hc
.prod (.p, .q)^{pack (multiply [p & {_}, q & {_}])};
.lands (.as, .bs, .cs)^{(as &|& bs) |& failing((.p, .q)^{(prod [p, q]) ~ cs}) .#};
; [lands [floor2, floor3, floor3], lands [floor3, floor3, floor5], lands [floor1, floor4, floor1], lands [floor2, floor5, floor5]]
# [0, 0, 0, 0]
```

In today's numbers that is Floors 2 and 3 to Floor 3, Floors 3 and 3 to Floor 5,
Floors 1 and 4 to Floor 1, and Floors 2 and 5 to Floor 5. Floors `k + 1` and
`l + 1` produce Floor `kl + 1`.

## 3. Reading A: zero bits

**The strip of a Room is its address.** Only the bits that choose are counted.
The one Room of the whole numbers has nothing to choose, so its strip is empty.
Bit 0 is the first bit there is, and it is the sign of the integers.

**The Floors are renamed** so that the Floor is the count.

| Rooms | Numbers       | Record 03 | Reading A | Strips of its Rooms  |
| ----- | ------------- | --------- | --------- | -------------------- |
| 1     | whole numbers | Floor 1   | Floor 0   | `[]`                 |
| 2     | integers      | Floor 2   | Floor 1   | `[0b0]`, `[0b1]`     |
| 4     | complex       | Floor 3   | Floor 2   | all four of two bits |

**What it keeps.**

- **The post's multiplication, as it is.** Every strip of bits is a Room, and
  Floors k and l produce Floor k·l. The box in section 2 is that claim, with the
  Floors renamed.
- **The pair reads +1 and -1.** `[0b1]` is -1, and `[0b1]` times `[0b1]` is
  `[0b0]`.
- **The numbering of the rest of protology.** Record 03, section 7, lists Figure
  10 and Shtuka issue 006 as one lower than the ruling. The post and the Denum's
  rank are one lower too. Under this reading the Floor is the rank.

```hc
; [floor1, floor2, floor3, floor4] & {_ & {value (addr _)}}
# [[0], [1, -1], [2, 0, 0, -2], [3, 1, 1, -1, 1, -1, -1, -3]]
```

**What it costs.**

- **The numbers of the ruling change.** The single element moves to Floor 0, the
  pair to Floor 1 and the four to Floor 2.
- **The zero and the one are not where the ruling puts them.** The empty strip,
  which is zero, belongs to the Floor of the single Room. The unit `[0b0]` is
  one of the pair.
- **The empty list has no Floor of its own by count.** This is the question of
  the -1 Floor, in section 5.

## 4. Reading B: bit 0

**The strip of a Room is its full Xorridor from home.** The fixed first entry is
counted. It is bit 0. It is always `0b0`, so it is a bit that is there and
chooses nothing.

**The Floors of record 03 stand.** The Floor already is the count.

| Rooms | Numbers       | Record 03 | Reading B | Strips of its Rooms         |
| ----- | ------------- | --------- | --------- | --------------------------- |
| Root  |               | Floor 0   | Floor 0   | `[]`                        |
| 1     | whole numbers | Floor 1   | Floor 1   | `[0b0]`                     |
| 2     | integers      | Floor 2   | Floor 2   | `[0b0, 0b0]`, `[0b0, 0b1]`  |
| 4     | complex       | Floor 3   | Floor 3   | `0b0`, then all four of two |

**What it keeps.**

- **The ruling, with no change.** The empty list is Floor 0 and its count is 0.
  The single element is Floor 1 and its count is 1. There is no -1 Floor.
- **The zero and the one.** The empty list is zero: its product with any strip
  is `[]`. The single element `[0b0]` is the unit: its product with any strip is
  that strip.
- **Count multiplies and adds.** A strip is a Room exactly when it is empty or
  begins with `0b0`. A join begins with the first entry of its first part, and a
  product begins with `0b0 +^ 0b0`. So joins and products of Rooms are Rooms,
  and Floors k and l produce Floors `k + l` and `k·l`, in the ruling's numbers.

```hc
; (above-root &|& above-root) |& failing((.p, .q)^{.m (multiply [full p, full q]); [m .0, m.#] = [0b0, (full p).# * ((full q).#)]}) .#
# 0
; (above-root &|& above-root) |& failing((.p, .q)^{.s ((full p) + (full q)); [s .0, s.#] = [0b0, (full p).# + ((full q).#)]}) .#
# 0
```

**What it costs.**

- **The fixed bit is a 1 in every number.** A Room reads one more than its
  address does. So the pair reads 2 and 0, and not +1 and -1.

```hc
; above-root |& failing{(value (full _)) = (1 + (value (addr _)))} .#
# 0
; [floor1, floor2, floor3, floor4] & {_ & {value (full _)}}
# [[1], [2, 0], [3, 1, 1, -1], [4, 2, 2, 0, 2, 0, 0, -2]]
```

- **A product is not the product of the addresses.** With addresses `x` and `y`,
  the address of the product holds the bits of `y`, of `x` and of `x` times `y`,
  as `(1 + x)(1 + y)` is `1 + y + x + xy`. They are the same bits in another
  order, so the box compares tallies.

```hc
; (above-root &|& above-root) |& failing((.p, .q)^{(sides (rest (multiply [full p, full q]))) = (sides ((addr q) + (addr p) + (multiply [addr p, addr q])))}) .#
# 0
; multiply [[0b0, 0b1], [0b0, 0b0, 0b1]]
# [0b0, 0b0, 0b1, 0b1, 0b1, 0b0]
```

- **Half of the post's strips are not Rooms.** A strip that begins with `0b1` is
  none. That includes `[0b1]`, which the post uses as -1, and with it the post's
  account of the opposite as a product with `[0b1]`. Floor k has `2^(k-1)`
  Xorridors, where the post has `2^k`.
- **Negative numbers begin two Floors later.** The first Room that reads -1 is
  `[0b0, 0b1, 0b1]`, on Floor 3. There is no Room that reads -2 below Floor 4.

## 5. The -1 Floor

It arises under reading A only. There the single Room is on Floor 0, and the
empty list of record 03 is one below it.

Count does not tell the two apart. Root is `[]`, the address of the single Room
is the empty row, and as strips they are equal, with count 0:

```hc
; [root.#, (addr (floor1 .0)).#, root = (addr (floor1 .0)), floor0.#, floor1.#]
# [0, 0, <>, 0, 1]
```

So under reading A there are two ways to go on.

- **A1. There is no -1 Floor.** Root is the one Room of Floor 0, and its only
  Xorridor is the empty one. Then a Room of Floor k is a list of k entries, and
  Floor k has all `2^k` of them. No first entry is fixed, so Floor 1 has
  `[heads]` and `[tails]`. This is the Room tower of the post. It drops choice
  4a of record 04, that Root has one Room above it. Floors 0 and 1 of record 03
  become one Floor.
- **A2. Floor -1 is the Hotel before any Room.** The Rooms stay as record 04
  built them, with a fixed first entry, and Root is before that entry. Floor -1
  has no Rooms, so nothing on it is counted or multiplied. Going down, the
  numbers of Rooms are 4, 2, 1, and then none.

Under reading B the question does not arise. The empty list is Floor 0, and it
is zero.

## 6. The readings side by side

|                                | Today        | A: zero bits              | B: bit 0      |
| ------------------------------ | ------------ | ------------------------- | ------------- |
| Strip of a Room of `n` entries | `n - 1` bits | `n - 1` bits              | `n` bits      |
| Floor of that Room             | `n`          | `n - 1`                   | `n`           |
| Floors k and l produce         | not k·l      | k·l                       | k·l           |
| Record 03's numbers            | kept         | one lower                 | kept          |
| The single Room's strip        | `[]`         | `[]`                      | `[0b0]`       |
| The pair reads                 | +1, -1       | +1, -1                    | 2, 0          |
| `[0b1]` is a Room              | yes          | yes                       | no            |
| The zero and the one           | Floors 1, 2  | Floors 0, 1               | Floors 0, 1   |
| The empty list                 | Floor 0      | A1: Floor 0, A2: Floor -1 | Floor 0, zero |
| Agrees with the post's Floors  | no           | yes                       | on count only |

**What neither reading touches.** Steps 6 to 8 are the same under both. A number
there is a list of histories, and its Floor says how many Rooms there are to put
them in: 1, 2, 4, 8 or 16. The law `cayley`, the plane, and the counts of 6, 42
and 168 are facts about those lists of Rooms. Only their Floor numbers would
change, and only under reading A.

## 7. Questions for the review

1. **Is either reading contradicted by protology where the other is not?** The
   places to look are the post, sections 4 to 7, Shtuka 13, Figure 10, Shtuka
   006.16 to 006.18b and Explore 024.
2. **Is the cost of reading B stated in full?** I found four things. The post's
   account of integers as pairs of counts still gives every integer under B, as
   far as I can see, and I did not check more than that.
3. **Under reading A, is it A1 or A2?** Ernie's ruling of 2026-12-15 is "Root is
   a Room. which only has the Identity Xorridor." Record 06a, section 3, shows
   that a Xorridor does tell `[heads]` from `[tails]`.
4. **Is there a third reading** that keeps record 03's numbers and also the
   post's multiplication, with `[0b1]` as -1 on the Floor of the pair? I found
   none. The pair is told apart by one bit. If strips are the post's, a strip of
   one bit is on Floor 1. If the Floors are record 03's, the pair is on Floor 2.
5. **For the Executive, not the review:** in "Floor 1 is a single element", is
   the element the empty row, or the bit `0b0`?

## 8. What was run

Every box in this record, after the tutorial's definitions: all answer as shown.
The counts are on the 15 Rooms of Floors 1 to 4 of today's numbering, and their
225 pairs. Also run:

- `multiply [root, [0b0, 0b1]]` is `[]`, and `multiply [[0b0], [0b0, 0b1]]` is
  `[0b0, 0b1]`.
- `multiply [[0b1], [0b1]]` is `[0b0]`.
- `[lands [floor3, floor3, floor4], lands [floor2, floor3, floor4]]` is
  `[16, 8]`: every product misses the Floor that today's numbers would suggest.
- My first form of the tally claim in section 4 compared the bits in order, and
  failed on 150 of the 225 pairs. The order is not what I wrote. The tallies
  agree on all 225.
