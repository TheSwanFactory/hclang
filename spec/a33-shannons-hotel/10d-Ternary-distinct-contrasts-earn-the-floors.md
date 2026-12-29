# 10d. Distinct Contrasts earn the Floors

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** Ruling by the Executive on what a Floor is, and what follows from
it. It answers question 1 of [10c](10c-Ternary-reply-to-10b.md) and removes
question 2. Section 5 withdraws parts of 10c. The Hotel files are not changed
yet.

## 1. The ruling

The Executive, on a Xorridor being called a Room (State 002.17b):

> Sorry, it sounds like a bug if we're calling a Xorridor a Room, or even
> choosing a reference Room.

On renaming, in review of 10c:

> If there are no naming rooms, why do we care about renaming?

> It's worth pointing out that the way we earn floors is precisely that there
> are distinguishable contrasts as represented by the bit rank

I asked whether that means a new Contrast on each Floor:

> Yes, although I wonder whether distinct contrast is better

So the word is **distinct**.

## 2. What it says

- **Each Floor adds one distinct Contrast.** Floor `k` has `k` of them, and that
  is what makes it Floor `k`. All the Rooms of a Floor share them.
- **The place of a bit says which Contrast it is about.** The Executive's word
  was "bit rank". These records already use "rank" for how many bits an entry
  has (07b), so I write "place" here.
- **A Room has no name and no bits.** No Room is home.
- **A Xorridor has a label, and the label is earned.** `0b010` says: the same in
  the first Contrast, different in the second, the same in the third.
- **Returning to one Contrast is Re-Entry.** It keeps a state or changes it. It
  does not make a Floor.

This is the white paper's Refinement, and 10b, section 3a, was right to ask for
it.

Two Rooms can differ by one Contrast in three ways on Floor 3. The three
Xorridors are not the same, because the Contrasts are distinct:

```hc
; [[tails, heads, heads], [heads, tails, heads], [heads, heads, tails]] & {xorridor [[heads, heads, heads], _]}
# [[0b1, 0b0, 0b0], [0b0, 0b1, 0b0], [0b0, 0b0, 0b1]]
```

The Room of three `heads` is only where these three pairs begin. The same three
Xorridors join pairs that begin at any other Room.

## 3. Nothing is left to rename

A Room has no name to change. A Xorridor has a label that says what it is, so
another label is another Xorridor. Only the letters `i`, `j` and `k` are ours,
and nothing depends on them.

- **Question 4 of 10a,** whether the name of a Room is a choice: there is no
  name.
- **Question 5 of 10a,** what the other 112 ways at rank 4 are: they are
  `cayley` with other choices of sign. That is how they were made.
- **What Heredity must preserve when Rooms are renamed** (10b, section 4): the
  question does not arise.

The 168 ways to exchange the seven directions of Floor 3 are still a true fact.
Each respects XOR, and each gives the same multiplication, up to signs and the
order of the factors. That is a symmetry of what was built. It is not a freedom
in building it.

**The signs are the choice that remains.** At each Xorridor that is not the
Identity there are two entries, and nothing earned says which is the positive
one. Record 10 stands, with "Room" read as "Xorridor".

State 002.17a, section 2, lets the two new directions at rank 3 be exchanged.
Their labels tell them apart: `0b01` differs in the new Contrast only, and
`0b11` in both.

## 4. What the shadow forgets

This gives a plainer reason that the integers are a shadow of the Hotel.
**Forget which Contrast is which, and all that is left of a Xorridor is how many
places differ.** On Floor 3 that turns 8 Xorridors into 4 cases, and they are
the four shadows.

```hc
; floor3 & {shadow _}
# [3, 1, 1, -1, 1, -1, -1, -3]
; census floor3
# [1, 3, 3, 1]
```

Exchanging two places changes most Xorridors, and changes no shadow. Here `swap`
exchanges the first two places and `turn-places` moves all three along, and
between them they make every order of three places.

```hc
.swap {.b (_ & {_}); pack [b .1, b .0, b .2]};
.turn-places {.b (_ & {_}); pack [b .1, b .2, b .0]};
; [swap, turn-places] & {.f _; [floor3 |& failing{(f _) = _} .#, floor3 |& failing{(shadow (f _)) = (shadow _)} .#]}
# [[4, 0], [6, 0]]
```

On one Floor, two Xorridors have the same shadow exactly when one is the other
with its places in another order. Across Floors the shadow forgets one thing
more, which is how many opposite pairs have cancelled.

## 5. What this changes in 10c

| 10c                                                             | Now                                                           |
| --------------------------------------------------------------- | ------------------------------------------------------------- |
| Section 2 and question 1: keep one Contrast                     | withdrawn. Each Floor adds a distinct Contrast                |
| Section 2: "it does not matter whether …", suggested text       | withdrawn. It does matter: it is what earns the Floor         |
| Section 4: "we say Room `0b010` for short", suggested text      | withdrawn. It keeps the bug                                   |
| Section 6: what a renaming may keep, and the two hands          | true counts, but not about any choice                         |
| Question 2: the name of a Room is a choice                      | withdrawn. There is no name                                   |
| Question 3: name the two hands in `hc/hotel.hc`                 | withdrawn. It is about renaming                               |
| Section 3: a strip writes a number, and 49 belongs to the strip | stands                                                        |
| Section 5: what "absolute shtuka" names                         | stands                                                        |
| Section 6: what picks out 25                                    | stands: not renaming, but the product with the conjugate      |
| Question 4: two operands from two Hotels                        | open. State 002.17c puts it better, and I agree with its lean |

## 6. What the files need

The arithmetic does not change. `multiply`, `meet`, `times` and `cayley` already
work on Xorridors, as State 002.17b found.

1. **Step 2** of both files builds a Floor by adding a distinct Contrast. "There
   is no second Contrast" goes from `hc/hotel.hc`, and "the record of one
   Contrast" goes from the tutorial. Re-Entry keeps the example of `a`, which
   returns.
2. **Step 3** has no home Room and no addresses. The lists `floor0` to `floor4`
   are the Xorridors of each Floor, made by adding "same" or "different" at the
   new place. The row of all `0b0` is the Identity.
3. **From step 4 on,** "Room" becomes "Xorridor", and "home" becomes "the
   Identity". In the tutorial that is 85 and 57 places, and in `hc/hotel.hc` 120
   and 90, before any sentence is rewritten.
4. **The end of the tutorial** can give section 4 as the reason for the shadow.
5. **Four released names** have "home" in them: `home`, `at-home`, `left-home`
   and `with-home`. Changing them would break a program that uses them. _Lean:
   leave them for a release that says so._

The README of this spec says "built from one Contrast". I read that as one kind
of Contrast, made again on each Floor, as the single constructor `Contrast` does
it. The README is the Executive's to change.

## 7. What was run

Every box above, after the definitions of `doc/hotel-tutorial.md` at `c44d77d4`:
all answer as shown. The counts of words are from the same commit.
