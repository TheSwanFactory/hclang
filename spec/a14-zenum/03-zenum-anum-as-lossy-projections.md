# a14-zenum / 03 — Zenum and Anum as standalone lossy projections of Denums

## Big idea

A Denum stores every load as a Count on a cyclic address. That is the full,
unresolved form: nothing is cancelled, nothing is reduced, every address keeps
its non-negative multiplicity.

For many use cases the full form is more than is needed, and more expensive than
is wanted. Two lossy projections are useful enough to stand alone:

- **Zenum** — the signed linear reading. Each pair of antipodal loads collapses
  to a single integer (positive minus negative). Ordinary integer arithmetic.
  Efficient for Euclidean and Minkowski coordinates, quadratic forms, and any
  computation that only needs the Diaphoric residual.
- **Anum** — the angular reading. Each plane (or each directed turn) collapses
  to a single angle. Modular arithmetic and composition of turns. Efficient for
  orientations, phases, rotations, and any computation that only needs the
  argument of the earned complex or spatial structure.

Both are projections: they discard information that the Denum keeps. Both can be
computed from a Denum. Both can also be constructed and operated on
independently, without ever materialising the full Denum, when the use case does
not need the discarded loads.

## What is lost

A Denum of rank r has `2 ** r` non-negative Counts.

- A Zenum of the same rank has `2 ** (r-1)` signed integers (the Diaphoric
  residuals). The absolute scale of each pair is lost; only the difference
  survives. Rank-1 `[p, n]` becomes the single integer `p - n`. Rank-2
  `[x+, y+, x−, y−]` becomes the pair `[x+ - x−, y+ - y−]`.
- An Anum of the same rank has one angle per plane (or per directed turn). The
  magnitudes are lost; only the direction survives. At rank 2 the complex pair
  collapses to its argument. At higher rank each spatial plane collapses to its
  own angle.

The Natural reading (total Count) is lost in both projections. The opposite and
conjugate acts of the Denum become simple negation or modular reversal on the
projected form.

## Why standalone is useful

The projection can be the working representation, not merely a view:

- **Memory.** A Zenum stores half as many numbers as the corresponding Denum,
  and each number is an ordinary integer rather than a Count that must later be
  differenced. An Anum stores one angle per plane rather than a full set of
  Counts.
- **Arithmetic.** Zenum addition is ordinary integer addition. Zenum
  multiplication can reuse the same product walk as the Denum, but on the signed
  residuals, or a simpler bilinear form when only the quadratic form is needed.
  Anum addition is modular; Anum “multiplication” is composition of turns
  (addition of angles). Both avoid the full BSP/XOR walk over `2 ** r` Counts
  when the use case does not need it.
- **Construction.** When the input is already a set of signed coordinates or a
  set of angles, there is no need to lift them into Counts, run the Denum
  arithmetic, and project back. The projection can be the native form for that
  computation.
- **Observers.** The existing Denum observers (SSL, KPSL, KDSL) read residuals
  and sizes of Counts. A Zenum can answer the same residuals directly. An Anum
  can answer phase or directed turn directly. The observer no longer has to
  reconstruct the projection on every read.

## Relation to the Denum

Both projections are lossy and one-way in general:

- From Denum to Zenum: take the Diaphoric residual of each antipodal pair. This
  is already what `.####` computes.
- From Denum to Anum: take the argument of each complex pair (or the directed
  turn of each plane) after the Diaphoric reading. This is a further map; it is
  not currently a method on the Denum.
- From Zenum or Anum back to Denum: not uniquely determined. Many Denums project
  to the same Zenum (any common additive constant on an antipodal pair). Many
  Denums project to the same Anum (any common magnitude on a complex pair).
  Reconstruction requires an additional choice (for example, non-negative loads,
  or a fixed magnitude).

Because the reverse is not unique, the projections are not merely views. They
are alternative representations that can be operated on without reference to a
canonical Denum.

## Operations on the projections

### Zenum

- Addition: ordinary integer addition of the residuals.
- Negation: negation of each residual (the image of the Denum opposite).
- Multiplication: either the signed form of the existing product walk, or the
  bilinear form that produces the quadratic form directly when only the norm is
  needed.
- Uprank: pad with zero residuals (the image of Denum uprank).
- Observers: the residuals are already the answer; Size is the sum of squares of
  the residuals (or the quadratic form of the chosen ladder).

### Anum

- Addition: modular sum of angles.
- Negation: reversal of each angle.
- Composition: addition of angles (the angular image of successive turns).
- Uprank: pad with zero angles, or lift each angle into a higher-rank plane
  according to the same address rule used by Denum uprank.
- Observers: phase, directed turn, or the angular form of the chosen ladder.

Both can share the ranked cyclic addressing of the Denum so that the address
arithmetic stays the same; only the type of the load and the meaning of the
arithmetic change.

## Efficiency claim

For use cases that only need the signed linear coordinates (Euclidean plane, 3+1
Minkowski vector, quadratic form, Lorentz residual), a Zenum is strictly smaller
and its arithmetic is ordinary integer arithmetic. The full Denum walk is
unnecessary.

For use cases that only need orientations or phases (rotation, argument of a
complex number, directed turn in a plane), an Anum is smaller still and its
arithmetic is modular addition. The linear magnitudes are never materialised.

In both cases the projection can be constructed directly from the input data,
operated on, and observed, without ever allocating the `2 ** r` Counts of the
parent Denum.

## Open questions

- Concrete representation of an Anum angle inside HC (rational multiple of π,
  integer pair, modular count).
- Whether Zenum multiplication reuses the existing `bsp_product` / `cd_sign`
  walk on signed values, or uses a simpler form when only the quadratic form is
  required.
- Whether the two projections can be mixed (a Zenum and an Anum derived from the
  same Denum) and what observers should answer in that case.
- How the choice of ladder (CD / SCD / C / SC) affects the angular reading: the
  same residuals can have different arguments depending on which steps square to
  +1.
- Whether a third projection (for example a pure magnitude / Natural reading
  that discards all signs and angles) is worth naming, or whether `. ##` already
  covers it.

## Recommendation

Implement Zenum and Anum as first-class, standalone classes whose loads are
integers and angles respectively. Provide conversion methods from Denum (the
projections) and note that the reverse is lossy. Do not require a live Denum for
arithmetic or observation on the projected forms. This keeps the earned diagrams
(Counts and the box rule) as the source of truth while giving the common use
cases a representation that is both smaller and closer to the arithmetic they
actually perform.

This is a design proposal, not an implementation.
