# 10g. A Diaphoric Number is a reading of a Xorridor

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** A definition, ruled by the Executive. It claims no arithmetic. Where
[10f](10f-Ternary-the-diaphoric-number-is-unresolved.md) speaks of what a strip
forgets, read this definition. The Hotel files are not changed yet.

## 1. The rulings

The Executive:

> Xorridors are fixed. They are just strings of bits.
>
> Natural and diaphoric numbers are READINGS of a Xorridor.

> We are just reading a single entry.

> Let's slow down and lock this in as simply defining a Diaphoric Number,
> without claiming any arithmetic.
>
> This appears identical to what HC calls a "grain" on bits, even if used
> differently

## 2. The definition

A Xorridor is a row of bits, and it does not change. A **reading** says what we
count in it.

- **The Natural reading** counts the places.
- **The Diaphoric reading of rank `r`** takes the bits `r` at a time. Each piece
  is an **entry**. It counts how many entries there are of each kind. Those
  counts are the **Diaphoric Number**. Nothing is subtracted.

**Rank 1: Contrast.** An entry is one bit. It is ID or CON, and those are the
two ends of one axis. The Diaphoric Number is the pair `p - m`.

**Rank 2: biContrast.** An entry is two bits, and each is a Contrast.

- **The first says which end,** as it did at rank 1.
- **The second says which axis.** ID is the axis we had, and CON is a second
  one.

| Entry    | Axis   | End      | Count |
| -------- | ------ | -------- | ----- |
| ID, ID   | first  | this end | `A`   |
| ID, CON  | second | this end | `B`   |
| CON, ID  | first  | opposite | `C`   |
| CON, CON | second | opposite | `D`   |

The Diaphoric Number is `A + Bi - C - Di`. Here `i` only names the second axis.

**Rank `r`.** An entry is `r` bits. The first says which end, and the other
`r - 1` say which of `2 ** (r - 1)` axes. Two entries are **opposite** when they
differ in the first bit only. There are `2 ** r` counts, one for each Xorridor
of Floor `r`.

**The first bit is the one that means "opposite"** at every rank, so rank 1
keeps its meaning when more Contrasts are read. The entries alone do not say
this.

## 3. Rank is the grain

HC's bits have a **grain**: the width of one piece
([a29/02](../a29-frame-bits/02-HCL-design.md)). The same bits at another grain
are equal with `=`, and hand out different pieces. So the rank of a reading is
the grain it reads at, and an entry is a piece.

```hc
; [0o1757 = 0b001111101111, 0o1757 & {_}]
# [<>, [0o1, 0o7, 0o5, 0o7]]
; [0b001111101111 .#, 0o1757 .#]
# [12, 4]
```

`diaphoric` reads a Xorridor at its grain. It answers one count for each
Xorridor of a Floor, in the order of that Floor.

```hc
.diaphoric (.x, .floor)^{.entries (x & {_}); floor & {tally [entries, _]}};
; diaphoric [0b001111101111, floor1]
# [3, 9]
; diaphoric [0o1757, floor3]
# [0, 1, 0, 0, 0, 1, 0, 2]
```

The one Xorridor has the Diaphoric Number `3 - 9` at rank 1. At rank 3 it has
one entry at `0b001`, one at its opposite `0b101`, and two at `0b111`.

**HC has the grains 1, 3, 4 and 8.** So ranks 1, 3 and 4 can be written as one
value, with `0b`, `0o` and `0x`. Rank 2 has no spelling, and is written as a
list of its entries. That is what the Hotel files do at every rank.

## 4. What is not claimed

- **No arithmetic.** Nothing here adds or multiplies two Diaphoric Numbers. In
  particular nothing relates one axis to another, so `i * i` has no meaning yet.
- **No resolving.** Carrying out the subtractions is a further step, and it is
  not part of the Diaphoric Number.
- **A grain must fit.** A Xorridor whose length is not a multiple of `r` has no
  Diaphoric reading of rank `r`.

## 5. For the rewrite of #704

This replaces item 11 of 10f, section 5. Define the Diaphoric Number as a
reading, in these words, before anything is multiplied. Items 12 and 13 follow
it.

## 6. What was run

The boxes above, after the definitions of `doc/hotel-tutorial.md` at `ff33e97a`:
all answer as shown.
