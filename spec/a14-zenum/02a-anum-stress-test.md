# a14-zenum / 02a — Stress test of Anum

## Verdict

**a) Coherent as a design sketch, under-specified as a proposal.**\
**b) Not derivable directly from Denums.** An Anum would be a new class (or a
derived reading), not a re-reading of the existing Denum loads.

## What a Denum actually is

From `hc/denum.hc` on master:

- A Denum is an array of **Counts** (non-negative integers) on cyclic addresses
  of period `2 ** r`.
- Loads are always Counts. The constructor refuses anything that is not a Count.
- Ranked addition is load-wise sum of Counts.
- Ranked multiplication is the BSP/XOR product walk (`bsp_product` + `cd_sign`),
  which produces a new array of Counts.
- Signed arithmetic is not stored: it is the **opposite** (exchange of antipodal
  halves) plus the **Diaphoric reading** (`.####` cancels the two ends of each
  axis). A rank-1 Denum `[p, n]` reads as `p - n`; a rank-2 plane reads as a
  pair of signed integers.
- There is no stored angle, no modular angle load, and no composition-of-turns
  operation. Angular ideas appear only in Hotel diagrams (`angle.svg`,
  `plane.svg`, etc.), not in the Denum data structure.

## Coherence of the Anum sketch

The 02 proposal is coherent at the level of a wish:

- Same ranked cyclic addressing as a Zenum/Denum.
- Loads that are angles rather than linear coordinates.
- Modular addition, negation as reversal, composition of turns instead of linear
  multiplication.

It is under-specified on the points that matter for an implementation:

- Concrete representation of an angle inside HC (rational multiple of π, integer
  pair standing for a directed turn, modular count in a fixed unit, …).
- Whether the product walk is replaced, or whether an Anum is only a reading of
  a Zenum/Denum and never multiplies its own loads.
- How modular wrap interacts with the existing opposite/conjugate acts that
  already move loads between addresses.
- What the observers (SSL, KPSL, KDSL) should answer for an angular form. They
  currently read residuals and sizes of Counts.

Without those choices the sketch does not yet constrain an implementation.

## Derivability from Denums

An Anum is **not** a direct re-reading of a Denum:

1. **Load type.** A Denum load is a Count. An angle is not a Count. You cannot
   store an angle in a Denum without changing the type of the load. The existing
   constructor and arithmetic refuse non-Counts.

2. **Addition.** Denum `+` is ordinary sum of Counts (or load-wise sum at
   positive rank). Modular addition of angles is a different operation. There is
   no modular wrap in the Denum arithmetic.

3. **Multiplication.** Denum `*` is the linear (or CD-signed) product of Counts
   via the XOR walk. Composition of turns is addition of angles, not
   multiplication of loads. The product walk does not produce an angle.

4. **Signed reading is linear.** The Diaphoric reading and the opposite already
   give signed integers from Counts (`[p, n]` → `p - n`). That is a Zenum-like
   reading, not an angular one. Extracting an argument from a pair of loads is a
   further derived map, not a stored structure.

5. **Observers.** The existing observers read residuals and quadratic sizes of
   Counts. An angular form would need new observers that answer phase or
   directed turn. Those do not exist today.

What _is_ derivable is an angular _reading_ of a Zenum or Denum:

- At rank 2, the argument of the complex pair of loads (or of the Diaphoric
  residual).
- At rank 1, a half-turn or full turn according to whether the step squares to
  −1 or +1 (already earned by the box rule).
- At higher rank, a collection of such arguments, one per plane.

That reading can be computed from the loads; it does not require a new stored
array of angles. An Anum as a first-class stored structure would be a parallel
class, not a derivation of the Denum.

## What would make Anum earnable

If the goal is that every diagram is earned from Counts and the box rule, then
an angular coordinate should be a reading, not a primitive load:

- Keep the Zenum (or Denum) as the stored form.
- Add an observer or a method that answers the angular reading of the existing
  loads.
- Composition of turns becomes addition of those readings, not a new product
  walk on angular loads.

If the goal is a first-class Anum that stores angles, then it is a new class
whose loads are not Counts, and it is not derived from Denums. That is coherent,
but it is a different proposal from “read the same earned diagrams angularly.”

## Recommendation

Treat Anum as a derived reading of a Zenum/Denum, not as a parallel stored
structure, until a concrete representation and a clear interaction with the
product walk and the observers are specified. The current 02 sketch is a useful
wish; it is not yet a design that can be implemented against the existing Denum.
