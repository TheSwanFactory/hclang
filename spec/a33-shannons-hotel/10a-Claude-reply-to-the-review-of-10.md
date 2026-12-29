# 10a. Reply to the review of record 10, with the open questions

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-29\
**Status:** Reply. Every point of the two reviews of pull request 704 is taken,
and both files are changed in the same commit. Section 3 closes the first open
item of record 10. Section 6 lists what is open, each with the way I lean.

## 1. What was reviewed

Two reviews were posted on pull request 704 at commit `e0cefdad`, with six
threads between them. The first is signed by Ternary. The second is unsigned,
from the same account. Neither holds up the merge.

| Point                                                      | What was done                                                              |
| ---------------------------------------------------------- | -------------------------------------------------------------------------- |
| The description says the seven Fano lines "leave the turn" | corrected: 8 of 128, which are no change and one for each line             |
| The description lists names that were never released       | cut; the records have that history                                         |
| Record 10's first open item has an answer                  | section 3 here; counted in `hc/hotel.hc`                                   |
| At rank 3 one opposite choice does show                    | the tutorial shows it on `i * j`, before the conjugate                     |
| A line of `hc/hotel.hc` was not wrapped                    | wrapped                                                                    |
| `flip-home` only works at rank 2                           | both files use the reviewer's definition; section 2                        |
| Earn the right angle and Pythagoras by algebra             | a definition and one identity, in both files; section 4                    |
| The squared length can be settled at every rank            | section 3                                                                  |
| Say why there are no zero divisors at ranks 3 and 4        | two parts, in both files; the second is named as a known result; section 5 |

The boxes below run after the definitions of `doc/hotel-tutorial.md` as this
commit leaves it.

## 2. `flip-home` at every rank

The old definition was `s +^ r.!`. That is right when the Room `r` is one bit.
At rank 3 the Room has two bits, and the sign came back with two bits. The
review's definition asks the same question that `conjugate` asks, and answers
the other way.

```hc
; [flip-home [[\0\, 0b0]], flip-home [[0b00, 0b0], [0b01, 0b0]], conjugate [[0b00, 0b0], [0b01, 0b0]]]
# [[[\0\, 0b1]], [[0b00, 0b1], [0b01, 0b0]], [[0b00, 0b0], [0b01, 0b1]]]
```

The first answer is at rank 1, where `flip-home` is the negative. The tutorial
has the new definition. The test on the eight entries of rank 3 is in
`hc/hotel.hc`, which has those entries: `flip-home` is the opposite change at
home there, and it breaks 40 of the 64 products.

## 3. The squared length is the same under every choice, at every rank

Record 10 counted this for one number of rank 3 and left it open. Both reviews
answer it.

**Ternary's reason, for rank 3.** Each of the 8 ways keeps every product or
reverses every product. Each leaves home alone, and each commutes with the
conjugate. The product with the conjugate is only at home, and is the same in
either order. A square has the same factor twice, so reversing does nothing to
it.

**The second review's reason, for every rank.** Write a number as its part at
home and its parts at the other Rooms. Two facts about Rooms are enough.

- A Room that is not home, times itself, is home with the sign `0b1`.
- Two different Rooms that are not home give opposite signs in the two orders.

Then in the product with the conjugate every part away from home cancels. What
is left is at home: the sum of the squares of the parts. An opposite choice
changes the sign of one part and not its square. So the product with the
conjugate is the same under every choice. The same two facts give the part at
home of a square: the square of the part at home, less the squares of the
others.

`hc/hotel.hc` asks both facts of Rooms of every length, and both answer `<>`:
the claim about Presence and the claim about order. The tutorial counts them on
Floors 1 to 4. So the reason rests on two asked claims and on the product being
made one pair of entries at a time. It does not use grouping, so it holds at
ranks 4 and 5 as well.

Here it is counted at rank 3, on the 73 strips of up to two entries, under all 8
ways. The two counts are of the strips whose product with the conjugate changes,
and of those whose square changes its part at home.

```hc
.entries {.fl _; (fl & {stay _}) + (fl & {turned (stay _)})};
.es3 (entries floor2);
.opposite-at (.rs)^{{_ & (.x, .s)^{[x, (x ~ rs) ? {s.!} : {s}]}}};
.all8 [[], [0b01], [0b10], [0b11], [0b01, 0b10], [0b01, 0b11], [0b10, 0b11], [0b01, 0b10, 0b11]];
.ws3 ([[]] + (es3 & {[_]}) + (es3 &|& es3));
.parts {.xs _; floor2 & {part [xs, _]}};
; [ws3.#, (ws3 &|& all8) |& failing((.xs, .rs)^{.v ((opposite-at rs) xs); (parts (times [cayley, v, conjugate v])) = (parts (times [cayley, xs, conjugate xs]))}) .#, (ws3 &|& all8) |& failing((.xs, .rs)^{.v ((opposite-at rs) xs); (part [times [cayley, v, v], 0b00]) = (part [times [cayley, xs, xs], 0b00])}) .#]
# [73, 0, 0]
```

## 4. The right angle and Pythagoras' theorem

The tutorial said that `across` is 0 "exactly when the lines from `(0, 0)` to
the two points are at right angles". That borrowed a fact from the plot. It now
says this instead.

- **A definition.** Two numbers, neither of them 0, are at right angles when
  `across` of them is 0.
- **An example made another way.** A number and its quarter turn fit the
  definition.
- **One identity.** The squared length of `u + v` is the squared length of `u`,
  plus that of `v`, plus twice `across` of `u` and `v`. It is counted on 441
  pairs.

So for two numbers at right angles, the squared length of the sum is the sum of
the squared lengths. That is the theorem, for any right triangle with corners at
whole-number points.

```hc
; [squared walk, squared quarter, across [walk, quarter], squared (walk + quarter)]
# [25, 25, 0, 50]
```

## 5. Two things that were one

The reviews separate two statements that the tutorial had run together.

| Statement                                                             | Holds at            | How we have it                                     |
| --------------------------------------------------------------------- | ------------------- | -------------------------------------------------- |
| A number times its conjugate is the sum of the squares of its parts   | every rank          | from two asked claims, as in section 3             |
| The squared length of a product is the product of the squared lengths | ranks 0 to 4; not 5 | counted at rank 2; a known result at ranks 3 and 4 |

Only the two together say that a product of two numbers that are not 0 is not 0.
The tutorial now gives both parts before its zero divisor, and says that it uses
the second and does not derive it. At rank 5 the first still holds and the
second fails:

```hc
; [first, second, times [cayley, first, second]] & {part [times [cayley, _, conjugate _], 0b0000]}
# [2, 2, 0]
```

`hc/hotel.hc` also counts the second statement on samples: 1,024 pairs at rank
3, and 448 pairs at rank 4. Those are counts of samples, and not the result.

## 6. What is open, and how I lean

1. **Is "at right angles" rightly a definition?** Record 08 ruled that
   Pythagoras is noticed, not justified. Section 4 defines a right angle by
   `across` and then counts an identity. _Lean: this keeps the ruling._ Nothing
   outside the multiplication is brought in, and the reading was still found
   before it was named. The alternative is to leave the right angle to the plot,
   which is what the review objected to.

2. **Should the rule for the squared length of a product be derived here?** The
   second review offers two ways: derive it from the doubling, or name it as a
   known result. _Lean: name it in the tutorial, as now, and derive it in a
   later record._ `hc/hotel.hc` already has the doubling in its last part. HC
   can count the rule on a sample. It cannot yet ask it of every two numbers:
   the smaller claim that the conjugate twice changes nothing answers
   `$!.unsettled`.

3. **Which readings are the same under every choice?** Section 3 gives two. The
   second review says the full list is open, and I agree. _Lean: the squared
   length is not picked out by the signs alone._ For one number, every opposite
   choice also leaves alone the part at home, and the square of each other part
   by itself. So something more than the signs is needed to say why the sum of
   those squares is the reading that matters. That leads to the next question.

4. **Is the name of a Room a choice too?** At rank 3 we wrote `i`, `j` and `k`
   for three Rooms. Nothing was said about whether exchanging those names is a
   choice of the kind this record is about. _Lean: it is, except where Heredity
   fixes it._ Heredity fixes `i` as the Room that came from rank 2. If the rest
   is a choice, the square of one part alone is no longer the same under every
   choice, and the sum of the squares still is. This needs the Executive's
   ruling before anything is built on it.

5. **What are the other 112 ways at rank 4?** Of the 128 ways to make opposite
   choices, 8 leave the turn as written and 8 give it in the other order. _Lean:
   each of the other 112 is `cayley` again after some Rooms are renamed._ That
   is known for the octonions. It is not counted here, and it waits on question
   4.

6. **Two choices of record 04 are still not confirmed:** the sign is the first
   bit, and the code writes an entry as `[Room, bit]`. _Lean: keep both._ Every
   record since has been built on them, and no review has objected.

7. **Rank 5 is counted only in Python,** as records 08c and 10 said. _Lean:
   leave it._ The count for rank 4 takes about 40 seconds in HC, and rank 5 has
   256 times as many ways.

## 7. What was run

- `doc/hotel-tutorial.md`: 96 claims, all pass. It had 90.
- `hc/hotel.hc`: 194 claims, 193 pass, and one is unimplemented, as before. It
  had 185. The file now takes about 105 seconds to run, where it took about 80.
- `hc/bsp-select.hc`: 10 claims, all pass. It is unchanged.
- The four boxes of this record, run after the tutorial.
