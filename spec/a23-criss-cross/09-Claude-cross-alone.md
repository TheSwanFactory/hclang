# 09. Cross Alone

**Author:** Claude, recording Ernie's answers to record 08 and his question.\
**Status:** Partly ruled. Questions 1 and 2 of record 08 are ruled. The proposal
that criss retires as a leaf construction awaits Ernie.\
**Answers:** [08](08-Claude-two-multiplications.md).

## Rulings

1. **Signs.** Coordinates keep the Denum halves. Each coordinate is a load of
   the first half minus its opposite in the second (`doc/GRAMMAR.md`), as
   `.####` reads them today.
2. **Names.** The two readings are variants of `.##`: `.##*` for the linear one
   and `.##^` for the Cayley–Dickson one. After the dot, `#` is an operator
   character, so each lexes as one name. Both are unbound at `eb11ad11`:

   ```hc
   ; [1, 2].##*
   # $!.name-missing “$:FrameArray.98.##*”;
   ```

   This record assumes `*` is linear and `^` is Cayley–Dickson.

## Question

> Now I wonder if criss and cross are redundant. Criss decomposes into cart +
> trace?

Yes, for both readings. Under the halves ruling, criss is also not enough: a
leaf criss cannot produce the familiar products.

## Criss is the diagonal of cross

Record 07 showed that pair `k` of `A |&| B` is `(A &|& B).k.k`. HC can already
take a diagonal by applying each row to its own address:

```hc
; [[11, 12, 13], [21, 22, 23]] && {_.1 (_.0)}
# [11, 22]
; [[11, 12], [21, 22], [31, 32]] && {_.1 (_.0)}
# [11, 22, $!.bounds-exceeded “[0..2].2”;]
```

The derived diagonal refuses a grid with more rows than columns, where record
06a ruling 3 truncates. The readings below never meet that case.

## Halves make a leaf criss wrong

With halves, coordinate `k` is the pair of loads `k` and `k + h`, where `h` is
half the padded arity. The product of coordinates `k` of `A` and `B` expands
into four load pairs:

`(aₖ − aₖ₊ₕ)(bₖ − bₖ₊ₕ) = aₖbₖ − aₖbₖ₊ₕ − aₖ₊ₕbₖ + aₖ₊ₕbₖ₊ₕ`

A leaf criss pairs loads by position, so it makes only the first and last of
these. The middle two are pairs of the cross. Measured at `eb11ad11`, `A` has
coordinate 0 equal to 1 from its first half, and `B` has it equal to −1 from its
second:

```hc
; ([1, 0, 0, 0, 0, 0, 0, 0] &|& [0, 0, 0, 0, 1, 0, 0, 0]).####
# [-1, 0, 0, 0]
```

The product −1 comes from the load pair `(0, 4)`. The load criss pairs `(0, 0)`
and `(4, 4)`, each with a zero, and answers 0.

## Both readings come from cross

Fold the halves first. The cross of loads becomes a signed grid of coordinate
products `cᵢdⱼ`, square because both inputs pad to the same arity. Then:

- **`.##*`, linear,** is its trace: `Σ cₖdₖ`, the dot product. This is cart plus
  trace. With equal arities, padding supplies zeros where a coordinate is
  missing, so truncation never arises.
- **`.##^`, Cayley–Dickson,** routes each product to slot `i ⊕ j` with its sign,
  as `lib/frames/kd-signed-xor.ts` does. That is the full product `AB`. Its slot
  0 collects exactly the trace pairs, since `i ⊕ j = 0` only when `i = j`, so
  slot 0 is `Re(AB)`. Record 08's Cayley–Dickson criss reading is that slot.

The two readings stay tied by conjugation: `(A &|& B).##*` is `Re(A B̄)`. A
number is one load, so `5` and `6` make a 1 × 1 grid, and both readings answer
30. Magnitude is `|A|² = (A &|& A).##*`.

This replaces record 08's linear routing, which sent every product to slot 0 and
so answered the product of the coordinate sums. That sum is not a familiar
product, while the trace is.

## Consequences

- **Rank (record 08, question 3).** Moot. The observables read only cross grids,
  so they never need to tell a criss from a cross.
- **Unequal leaf counts (record 06a, ruling 3).** Moot for the readings, which
  pad.
- **`|&|`.** Record 06a ruling 8 would change it from today's zip of immediate
  children (#498) into leaf criss. If criss retires, `|&|` can keep its meaning
  as a positional pairing, or retire with it.

## Questions for Ernie

1. **Assignment.** Is `.##*` the linear reading and `.##^` the Cayley–Dickson
   one?
2. **Criss.** Does criss retire as a leaf construction, leaving cross as the
   only one?
3. **`|&|`.** If so, does `|&|` keep zipping immediate children, or retire?
4. **`.##`.** Record 08's question 4 is still open. Does `.##` stay the unsigned
   counting measure?
