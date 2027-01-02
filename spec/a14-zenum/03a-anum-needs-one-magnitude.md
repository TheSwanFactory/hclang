# a14-zenum / 03a — Anum needs one shared magnitude

## Claim

A pure angular projection discards every scale. For the use cases that make an
Anum worth standing alone (a complex number, a directed plane, a rotation that
still has a size), an Anum must carry exactly one shared magnitude together with
its angles.

## What is kept and what is lost

From a Denum of rank r:

- The Natural reading (total Count) or the quadratic norm supplies the single
  magnitude.
- Each plane collapses to one angle (the argument of that complex pair, or the
  directed turn of that spatial plane).
- The relative magnitudes between planes are discarded. Only the common scale
  and the set of directions survive.

The result is milder than an angles-only projection:

- **Zenum** keeps a signed residual per axis and discards the absolute Counts of
  each antipodal pair.
- **Anum** keeps one overall magnitude and collapses every plane to an angle.

## Why one magnitude is enough

- A complex number is magnitude plus argument.
- A directed vector in a plane is magnitude plus one angle.
- A rotation or boost that must still scale is one magnitude plus the angles of
  the planes it acts on.

In each case the per-plane Counts are unnecessary once the common scale has been
factored out. The Anum stores that scale once and the angles thereafter.

## Reconstruction

Still lossy. Many Denums share the same magnitude and the same angles (any
distribution of the magnitude across the planes that preserves the arguments).
The reverse map from Anum to Denum requires an additional choice about how the
magnitude is allocated.

Because the reverse is not unique, the Anum remains a standalone representation:
it can be constructed, added (modular angles, ordinary addition of magnitudes),
and observed without a live Denum.

## Operations (sketch)

- Magnitude: ordinary non-negative number (Count or integer).
- Angles: modular.
- Addition: add magnitudes, add angles modulo the circle.
- Negation: reverse every angle; magnitude unchanged.
- Scaling: multiply the magnitude; angles unchanged.
- Composition of turns: add angles; magnitudes multiply or stay according to the
  use case.

## Relation to the earlier proposal

This refines 03. An Anum is not angles alone; it is one magnitude plus angles.
That keeps it a lossy projection of a Denum while making it the efficient form
for every computation that needs direction and a single scale but not the full
set of Counts.
