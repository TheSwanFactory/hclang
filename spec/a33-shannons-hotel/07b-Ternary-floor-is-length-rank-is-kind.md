# 07b. The Floor is a length, and the rank is the kind of number

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** Ernie agreed to sections 1 and 4 on 2026-12-29: Floor is the
paper's, rank is the kind of number, and Root is zero. Section 6 is what I take
to follow. Not built. It answers record 07a with a third reading, and changes no
result. It replaces the Floor numbers of record 03 and choice 4a of record 04.

## 1. The answer

A number is a strip of entries. So it has two sizes, and the Hotel's files call
both of them "Floor".

- **Length** is how many entries the strip has. Natural Count reads it. It
  multiplies.
- **Rank** is how many bits each entry has. It says what kind of number this is.
  Multiplying does not change it.

"Floor" goes back to what the
[white paper](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/41ddecb49869f13562328c9db4b3a6b0b4ed0df58dbb28a4e0a8fd7e7454af9e/final/shtuka-white-paper.md)
means by it: Floor `k` has the Xorridors of `k` bits, and there are `2^k`.
"Rank" is the word HC's Denum already uses. The paper's Appendix B calls its
integers "rank-one".

| Rank | Possible entries        | Kind of number  | Record 03 called it |
| ---- | ----------------------- | --------------- | ------------------- |
| 0    | 1, the empty Xorridor   | whole numbers   | Floor 1             |
| 1    | 2, Identity or Contrast | integers        | Floor 2             |
| 2    | 4                       | complex numbers | Floor 3             |
| 3    | 8                       | quaternions     | Floor 4             |
| 4    | 16                      | octonions       | Floor 5             |
| 5    | 32                      | sedenions       | Floor 6             |

As before, from rank 2 up these are the numbers with integer parts.

Rank is not a second kind of Floor. **The possible entries at rank `r` are the
Xorridors of Floor `r`.** In the paper every entry is one bit. So the rank is
always 1, the strip is itself a Xorridor, and its length is its Floor. One
numbering was enough there. The Hotel goes on to entries of more bits, and needs
the second word.

## 2. Count already multiplies

Record 07a looked for a numbering in which "Floors k and l produce Floor k·l".
That sentence is about length, and it holds at every rank with nothing
renumbered. The boxes run after the definitions of `doc/hotel-tutorial.md`.
`as-room` writes an entry as its row of bits, so the second line gives the bits
of each entry.

```hc
.squares (times [cayley, walk, mirror walk]);
; [walk.#, (mirror walk).#, squares.#]
# [7, 7, 49]
; [walk, squares] & {_ & {((as-room _) & {_}).#} |& {_ = 2} .#}
# [7, 49]
; (walks &|& walks) |& failing((.xs, .ys)^{(times [cayley, xs, ys]).# = (xs.# * (ys.#))}) .#
# 0
```

`3 + 4i` has 7 entries of 2 bits. Its product with its mirror has 49 entries of
2 bits.

At rank 0 there is one possible entry, so a strip has a length and nothing else:

```hc
; multiply [[\0\, \0\], [\0\, \0\, \0\]]
# [\0\, \0\, \0\, \0\, \0\, \0\]
```

## 3. Where the paper's two operations go

The paper has two ways to combine Xorridors. A product of two numbers uses both,
and then one thing the paper does not have.

1. **Every entry meets every entry.** This is the paper's Cartesian product. The
   lengths multiply.
2. **Each pair of entries is XORed, bit by bit.** This is the paper's
   composition on one Floor. The rank stays the same.
3. **From rank 2 up, the turn may flip the sign.** This is step 7 of the
   tutorial.

With the law `still`, which never turns, only the first two are left. Here is
every pair of entries at ranks 1 to 4:

```hc
.entries {.fl _; (fl & {stay _}) + (fl & {turned (stay _)})};
; [floor1, floor2, floor3, floor4] & {.es (entries _); (es &|& es) |& failing((.h, .k)^{(as-room (meet [still, h, k])) = ((as-room h) +^ (as-room k))}) .#}
# [0, 0, 0, 0]
```

## 4. Root, zero and one

There is no Floor -1. Record 07a met it because it put the empty list and the
ranks on one scale. The empty list is not a rank. It is the number with no
entries, which is zero at every rank.

Record 07a, section 5, found that count does not tell Root from the address of
the single Room. It compared a number with an entry. As numbers, count does tell
them apart: no entries, and one empty entry.

```hc
; [[].#, [\0\].#]
# [0, 1]
; [times [cayley, [], walk], times [cayley, walk, []]]
# [[], []]
```

Those are `floor0` and `floor1` in `hc/hotel.hc` today: zero, and the one
possible entry at rank 0.

Root is the one Room of Floor 0, and it has only the Identity Xorridor. That is
the ruling of 2026-12-15, the paper, and reading A1 of record 07a.

## 5. The readings of record 07a

- **Reading A1** is right about Floors, and is adopted for them.
- **Reading A2** is not needed, since there is no Floor -1.
- **Reading B** is not adopted. It makes the pair read 2 and 0, where the ruling
  of record 03 has the pair give the integers. It also has no `[0b1]`, which the
  paper reads as -1 and uses for the rule of signs.

The ladder of record 03 stands: the empty list, one element, a pair, four, and
so on by doubling. What changes is its name and its numbers. A single element is
rank 0, a pair is rank 1, and four are rank 2. The empty list is zero, and has
no rank.

## 6. What changes in the files

1. **The Floor lists move down by one.** Floor `k` has the rows of `k` bits.
   `floor1` to `floor5` become `floor0` to `floor4`. Today's `floor0`, the empty
   list, is zero.
2. **Both first Rooms are kept.** Floor 1 has `[heads]` and `[tails]`, as in the
   paper. The Xorridor from home is then the whole address. No first bit is
   dropped, so `Rest`, `rest` and `from` are no longer needed in step 3 of the
   tutorial. That was its hardest box, and it also ends the trouble of record
   06a, section 3.
3. **A strip of bits is a Xorridor.** Step 4 says so, and does not introduce it
   as a new list. Its length is its Floor. The three stages of record 07 go
   here.
4. **Step 5 reads one Xorridor in two ways,** by count and by excess. The
   integers are rank 1.
5. **Step 8 climbs ranks, not Floors.** Each fact about Rooms has a Floor, and
   each fact about numbers has a rank:

   | Fact                                    | Today   | Becomes |
   | --------------------------------------- | ------- | ------- |
   | The Fano plane                          | Floor 4 | Floor 3 |
   | Pascal's row of `k + 1` numbers         | `k + 1` | Floor k |
   | A square can be -1; the plane           | Floor 3 | rank 2  |
   | Order matters                           | Floor 4 | rank 3  |
   | Grouping matters, 168 times             | Floor 5 | rank 4  |
   | Two numbers, not zero, multiply to zero | Floor 6 | rank 5  |

6. **The Denum check** in `hc/hotel.hc` says "the Floor is one more than the
   rank." It can now say that the ranks are the same.

An entry of rank `r` is still written as a history: a sign bit, and a Room of
Floor `r - 1`. So the 168 triples are of Rooms of Floor 3, for the numbers of
rank 4.

## 7. The gap this closes in 07

Record 07, section 7, left two sentences waiting.

- **Closure in terms of Floors** is settled. The product of two numbers of rank
  `r` is a number of rank `r`, and its length is the product of the lengths. At
  rank 1, where a length is a Floor, that is the paper's sentence.
- **Which reading is the square on the hypotenuse** is still open. This record
  says only that 49 is a length, and that 25 is what is left after opposites
  cancel.

## 8. What was run

Every box above, after the tutorial's own definitions: all answer as shown. The
third claim of section 2 is on the 441 pairs from `walks`. Section 3 is on every
pair of entries at ranks 1 to 4. Nothing in section 6 has been built.
