# 10. Choice, the opposite choice, and the conjugate

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-29\
**Status:** Ruling by the Executive on three words, and what follows from them.
Both files are changed in the same commit. The words "assertion" and "mirror"
are retired. Section 6 says what this changes in records 08a, 08b and 08c.

## 1. The ruling

The Executive asked two questions and then ruled.

> Is "mirror" even the right term anymore? Is that causing excessive complexity?

> I wonder if we should call it "choice" instead of assertion, and then "the
> opposite choice". Then conjugate as all the opposite choices?

> Yes

The last answer was to the proposal to write this record and to change both
files.

## 2. The three words

A Room that is not home has two entries, one with each sign. Nothing at that
Room says which of them is written with the sign `0b0`.

- **A choice** is which of the two entries at such a Room has the sign `0b0`.
  There is one choice at each Room that is not home.
- **The opposite choice** at a Room writes the other entry with the sign `0b0`.
  It flips the sign of every entry at that Room.
- **The conjugate** is all the opposite choices at once. It flips the sign of
  every entry that is not at home.

At home the sign is not a choice. Record 08a showed that it is fixed by the
whole numbers: the strips of `0b0` are closed under the product, and the strips
of `0b1` are not. So rank 1 is fixed, and from rank 2 up there are choices.

| Rank | Rooms that are not home | Choices | Names of the chosen entries |
| ---- | ----------------------- | ------- | --------------------------- |
| 1    | 0                       | 0       | none                        |
| 2    | 1                       | 1       | `i`                         |
| 3    | 3                       | 3       | `i`, `j`, `k`               |
| 4    | 7                       | 7       | the seven points of Fano    |

The boxes below run after the definitions of `doc/hotel-tutorial.md` as this
commit leaves it. At rank 2 there is one choice, so the opposite choice and the
conjugate are the same change. It breaks none of the 16 products of two entries.
Flipping the sign at home breaks all 16.

```hc
; [conjugate moves, breaks [conjugate, moves], breaks [flip-home, moves]]
# [[[0b0, 0b0], [0b1, 0b1], [0b0, 0b1], [0b1, 0b0]], 0, 16]
```

## 3. Why "mirror" was the wrong word

It named two things. In record 08a it was "the other assertion". In the tutorial
it was also the conjugate. At rank 2 those are one change, so the word seemed to
fit. At rank 3 they are different changes, and they do different things.

Take `w`, which is `1 + 2i + 3j + k`. `parts` lists its parts at the four Rooms
of Floor 2, in the order 1, `j`, `i`, `k`. Multiply `w` by its conjugate, and
then by `w` with the opposite choice at `j` only.

```hc
.opposite-at (.rs)^{{_ & (.x, .s)^{[x, (x ~ rs) ? {s.!} : {s}]}}};
.w ([stay 0b00, stay 0b10, stay 0b10, stay 0b01, stay 0b01, stay 0b01, stay 0b11]);
.parts {.xs _; floor2 & {part [xs, _]}};
; [parts w, parts (times [cayley, w, conjugate w]), parts (times [cayley, w, (opposite-at [0b01]) w])]
# [[1, 3, 2, 1], [15, 0, 0, 0], [5, 0, 10, -10]]
```

The product with the conjugate is 15, which is `1 + 4 + 9 + 1`, and it has no
part away from home. The product with one opposite choice has parts at `i` and
at `k`. Only the first is the sum of squares. So "the mirror" could not go on
meaning both.

## 4. What an opposite choice does to the turn

The turn `cayley` was written with the choices we made. `breaks-under` takes a
turn, a change and a list of entries. It counts the products of two entries
that, after the change and under that turn, do not come out as they did under
`cayley` before the change. `reordered` is `cayley` with its two Rooms
exchanged. `es3` holds the eight entries of rank 3.

```hc
.entries {.fl _; (fl & {stay _}) + (fl & {turned (stay _)})};
.es3 (entries floor2);
.breaks-under (.law, .f, .es)^{(es &|& es) |& failing((.h, .k)^{(f (times [cayley, [h], [k]])) = (times [law, f [h], f [k]])}) .#};
.reordered (.x, .y)^{cayley [y, x]};
.all8 [[], [0b01], [0b10], [0b11], [0b01, 0b10], [0b01, 0b11], [0b10, 0b11], [0b01, 0b10, 0b11]];
; all8 & {breaks-under [cayley, opposite-at _, es3]}
# [0, 24, 24, 24, 0, 0, 0, 24]
; all8 & {breaks-under [reordered, opposite-at _, es3]}
# [24, 0, 0, 0, 24, 24, 24, 0]
; [((opposite-at [0b01, 0b10, 0b11]) es3) = (conjugate es3), [cayley, reordered] & {breaks-under [_, conjugate, es3]}]
# [<>, [24, 0]]
```

`all8` lists the 8 ways to make opposite choices at the three Rooms. The two
counts say this:

| Opposite choices made    | The turn, as it is then written |
| ------------------------ | ------------------------------- |
| none, or two             | `cayley`, as before             |
| one, or all three        | `cayley` in the other order     |
| all three: the conjugate | `cayley` in the other order     |

So at rank 3 an opposite choice never gives a different multiplication. It gives
the same one, or the same one with the order of the factors exchanged. One
opposite choice is the exchange of step 7 in `hc/hotel.hc`, and the turn it
writes is the other of the two turns that notice. The conjugate is one of the
four that exchange the order. That is the reason the conjugate of a product is
the product of the conjugates in the other order.

At rank 2 the order of the factors does not matter, so `cayley` and `reordered`
are the same turn there, and the one opposite choice changes nothing.

At rank 4 there are 128 ways. Record 08c counted them: 8 leave the turn as it is
written, and 8 give it in the other order. The other 112 write it in neither
way. `hc/hotel.hc` counts the first 8 again under the new names: the seven that
change something are the lines of the Fano plane.

## 5. What does not depend on the choices

A reading should be the same whichever choices we made. At rank 2, record 08c
has the answer: every count, every part at home, and the whole product with the
conjugate.

At rank 3, take the same `w` under all 8 ways. Its product with its own
conjugate is 15 every time. Its square changes, and the part of the square at
home does not.

```hc
; all8 & {.v ((opposite-at _) w); parts (times [cayley, v, conjugate v])}
# [[15, 0, 0, 0], [15, 0, 0, 0], [15, 0, 0, 0], [15, 0, 0, 0], [15, 0, 0, 0], [15, 0, 0, 0], [15, 0, 0, 0], [15, 0, 0, 0]]
; all8 & {.v ((opposite-at _) w); parts (times [cayley, v, v])}
# [[-13, 6, 4, 2], [-13, -6, 4, 2], [-13, 6, -4, 2], [-13, 6, 4, -2], [-13, -6, -4, 2], [-13, -6, 4, -2], [-13, 6, -4, -2], [-13, -6, -4, -2]]
```

This is counted for one number, `w`. It is not asked of all numbers of rank 3.

## 6. What this changes in the earlier records

The records are not edited. These are the corrections.

| Record                       | It said                                                | Now                                                                                              |
| ---------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| 08a, title and section 3     | `i` is asserted                                        | `i` is chosen. The order stands: choose, then the Fixed Theorem, then notice                     |
| 08a section 4                | the mirror is the other assertion                      | the conjugate is all the opposite choices. At rank 2 that is one                                 |
| 08b section 4, 08c section 4 | a rank asserts one new thing, the sign at its new step | there is a choice at every Room that is not home                                                 |
| 08b section 4, 08c section 4 | the counts 2, 4 and 8 of free assertions               | the counts stand. They count the ways that leave the turn as it is written                       |
| the tutorial, at rank 3      | "The sign of `k` is not asserted: `k` is `i * j`."     | the sign of `k` is a choice. With `i` and `j` chosen, one choice of `k` leaves `cayley` as it is |

Record 08a, section 6, said that rank 3 has three asserted signs, and record 08c
withdrew that for the rule of 08b. Under this ruling the number three is right
again: there are three choices. The rule of 08b is right about something
smaller, which is the count in the fourth row.

Record 08a's point is unchanged in substance. The sign at home is fixed, and the
sign at `i` is not. The count of what the conjugate breaks does not justify the
choice. It says what the choice left alone.

The names in code change with the words.

| Before        | After                          | Note                                                    |
| ------------- | ------------------------------ | ------------------------------------------------------- |
| `mirror`      | `conjugate`                    | now flips at every Room with a `0b1`, at any rank       |
| `flip-in`     | `opposite-at`                  | `hc/hotel.hc` only                                      |
| `breaks-back` | `breaks-under` and `reordered` | `hc/hotel.hc` only; `breaks` is the case for `cayley`   |
| `flip-home`   | `flip-home`                    | unchanged; it is the contrast, where the sign was fixed |

One claim in `hc/hotel.hc` changed its kind. "The mirror twice is as it was" was
asked of every pair of strips. With the definition for every rank that question
answers `$!.unsettled`, so it is now counted on the four entries of `moves`.

`hc/hotel.hc` still says "its mirror image" once, in step 8 at rank 4. That
sentence reports Shtuka 010.12 on a different matter, the rules that keep undo,
and it is left as it is.

## 7. What is still open

- Which readings are the same under every choice at rank 3. Section 5 counts one
  number. The product with the conjugate is the candidate, and it is the sum of
  four squares there.
- Rank 5 is still counted only in Python, as record 08c said.
