# a14-zenum / 01 — Proposed design

## Motivation

A Denum keeps loads as Counts (non-negative whole numbers). Sign is handled
structurally: opposite exchanges antipodal halves, conjugate exchanges the ends
of later axes, and the signed product is produced by the BSP/XOR walk. The minus
is not in the values; it is an act performed on the structure.

A Zenum collapses that. The loads are integers (positive, negative, or zero).
The minus is already in the values. Addition is ordinary integer addition of the
addressed loads. Multiplication still uses the cyclic addressing and the sign
rule from the walk, but the result loads are simply integers.

This lets the box rule and the (1, −1, −1, −1) diagonal appear as ordinary
integer arithmetic on the loads, without a separate opposite step.

## Definition

A Zenum is a ranked, cyclically addressed array of integers, written

```
Zenum [.*% r; a, b, c]
```

- Rank `.*% r` makes the addresses cyclic with period `2 ** r` (rank zero has no
  cycle).
- Each child is the integer load at its address.
- Excess children wrap and sum into existing addresses (ordinary integer sum).
- There is no separate Count; the number of children is the structural size, and
  the phase is where the next Apply lands.

A Zenum stores signed loads. It does not require a separate opposite or
conjugate to express negation; negation is the integer negation of each load.

## Operations

- **Addition** (`+`): address-wise integer addition of the loads. When ranks
  differ, uprank the lower to the higher (preserving loads, zero-filling the new
  addresses) before adding.
- **Negation** (`-` unary, or opposite): integer negation of every load. Ranked
  subtraction is addition of the negated right-hand side.
- **Multiplication** (`*`): the same sparse BSP/XOR walk used by ranked Denum
  product, but the loads being multiplied and the result loads are integers. The
  sign rule from the walk is applied to the integer product of the pair of
  loads.
- **Conjugate**: still exchanges the two ends of every later axis (the
  structural act remains useful for the geometric reading), but it now operates
  on integer loads.
- **Uprank**: identical to Denum uprank — loads move to the expanded addresses,
  new addresses are zero.
- **Apply**: appends the Size of the argument as the next integer load, routed
  by the cyclic address.

## Relation to Denum

A Denum can be read as a Zenum by treating its Counts as non-negative integers
and applying the structural sign acts (opposite, conjugate) to produce signed
loads. A Zenum can be projected back to a Denum only when all loads are
non-negative (or after separating the sign structure).

The geometric observers (SSL, KPSL, KDSL) read a Zenum the same way they read a
Denum, except that the residuals and sizes are now computed from integer loads
rather than from Counts plus a later sign step.

## What this enables

- The box rule (one diagonal cancels, the other adds) becomes ordinary integer
  arithmetic on the loads of a rank-1 or rank-2 Zenum.
- The (1, −1, −1, −1) diagonal on home plus three steps is the integer loads of
  a rank-3 Zenum; no separate opposite is required to see the Minkowski form.
- Euclidean and Minkowski geometries at 2, 4, or more dimensions are visible as
  the two ways to fill the last cell of the same earned box, now carried by
  integer loads.

## Open questions

- Whether ranked subtraction should be refused (as Denum does) or answered as
  addition of the negated right-hand side.
- Whether the sparse product should live in the Zenum class or remain shared
  with Denum.
- How Xorridor reading interacts with signed loads (a Xorridor is still a row of
  bits; the loads it produces are non-negative counts of matching entries).
- Whether the fourth-hash path (`.####`) should answer a Zenum when the loads
  are already signed, or remain Denum-only.

This is a design proposal, not an implementation.
