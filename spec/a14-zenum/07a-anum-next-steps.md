# a14-zenum / 07a — Next steps on the same branch

Continuing on `a14-anum` (stacked on `a14-zenum`). The PR form has been
presented; this note records the next increments while the branch remains open.

## Added in this step

- Opposite of an Anum: negate every signed fraction; magnitude unchanged.
- Construction from a raw signed residual pair that is not yet unit (the
  existing `unit-of` already normalises).
- Explicit refusal for a zero direction.
- A second reading: the signed fractions themselves (`.direction`).

## Still open

- Real `atan2` (or a rational approximation that returns a principal argument in
  a fixed unit).
- Composition of two rank-2 Anums (complex multiplication of the unit
  directions, product of magnitudes).
- Projection constructors: `Anum.from-denum` and `Anum.from-zenum` that perform
  the Diaphoric step then normalise.
- Rank 3: four signed fractions forming a unit quaternion, with quaternion
  multiplication.
- Integration tests against the existing Denum observers.

## Status

The branch holds a minimal but coherent Anum that stores magnitude + unit
direction and derives the argument. Further arithmetic can be added on the same
branch without a new PR.
