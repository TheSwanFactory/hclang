# a14-zenum / 03b — Magnitude source depends on the parent

## Claim

The single magnitude carried by an Anum is taken from its parent, and the parent
decides which reading is used:

- Constructed from a **Denum**: the magnitude is the Natural reading (the total
  Count, `. ##`).
- Constructed from a **Zenum**: the magnitude is the quadratic norm of the
  residuals (sum of squares, or the quadratic form of the chosen ladder).

## Why the two differ

A Denum stores non-negative Counts. Its Natural reading is exactly the sum of
those Counts; nothing has been cancelled. That sum is the scale before any
Diaphoric reduction.

A Zenum stores only the signed residuals. The absolute Counts of each antipodal
pair have already been discarded, so the Natural reading is no longer available.
The remaining scale is the quadratic norm of the residuals that survive.

Both are legitimate magnitudes; they are not interchangeable. An Anum built from
a Denum and an Anum built from the Zenum of that same Denum will in general
carry different magnitudes, because the Zenum step has already thrown away the
common additive part of each antipodal pair.

## Consequence for construction

- `Anum.from-denum d` takes `d.##` as the magnitude and the arguments of the
  Diaphoric planes as the angles.
- `Anum.from-zenum z` takes the quadratic norm of `z` as the magnitude and the
  arguments of its residual planes as the angles.

The two constructors are not required to agree. The choice of parent is part of
the projection.

## Open point

Whether a later observer or conversion should normalise the two magnitudes onto
a common scale (for example by recording which parent was used), or whether the
difference is left as a visible consequence of the lossy step. The present note
only records that the source, and therefore the value, depends on the parent.
