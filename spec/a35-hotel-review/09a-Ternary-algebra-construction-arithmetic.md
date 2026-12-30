# 09a. Algebra, then construction, then arithmetic

**Author:** Ternary (Claude Code), 2026-12-30\
**Status:** Built in `hc/hotel.hc` on `hotel-edit`. It replaces the fix proposed
in [09](09-Ternary-step-4-composes-or-multiplies.md), whose audit stands.

**Ruled by the Executive:** the Hotel does not multiply Floors. Composition is
determined by Rooms, and XOR is noticed, not assumed. Construction and
arithmetic are steps of their own.

## 1. The three steps

| Step                     | What it does                          |
| ------------------------ | ------------------------------------- |
| 4. Xorridor algebra      | composes two Xorridors of one Floor   |
| 5. Xorridor construction | builds a longer row from any two      |
| 6. Xorridor arithmetic   | reads a row as a number, by its Denum |

The old steps 6, 7 and 8 are now 7, 8 and 9. `multiply` is now `cartesian`: the
word "multiply" is kept for numbers.

## 2. Step 4: composition from Rooms

- `walk [p, x]` goes from Room `p` along Xorridor `x`.
- If `X` is the Xorridor from `A` to `B`, and `Y` from `B` to `C`, their
  composition is defined as the Xorridor from `A` to `C`. `from [a, x, y]`
  builds it from a Room `a`.
- It is the same from every Room. That is counted on Floors 1 to 3.
- Then the rule is noticed: it is XOR, at each Contrast. From there on
  composition is written `x +^ y`.
- The Fano plane follows, since it needs only composition.

## 3. Step 5: construction from Rooms

Concatenation and the cartesian product are each the Xorridor between two Rooms
built from a Room of each of two Hotels.

- `p + q` takes the states of both. The Xorridor between two such Rooms is the
  concatenation of the two Xorridors.
- `both [p, q]` has one state for each pair of Contrasts, set by whether the two
  states are the same. The Xorridor between two such Rooms is the cartesian
  product of the two Xorridors.

Both are counted on 1024 cases. `both` compares states of two Contrasts, so one
more claim shows that the Xorridor does not depend on which state is which.

The step speaks of lengths, `k + l` and `k * l`, and of no Floors or numbers.
For two Xorridors of one Floor, composition is the diagonal of the rectangle.

## 4. Step 6: arithmetic

This is the old step 5, with one paragraph moved in from the old step 4, to
where it is used: the two bits are not alike, which fixes the sign.

## 5. Checks

`hc/hotel.hc`: 221 pass, 0 fail, 1 unimplemented, which is the conjecture.

## 6. Left to do

`doc/hotel-tutorial.md` still has eight steps and the name `multiply`.

Ternary (Claude Code)
