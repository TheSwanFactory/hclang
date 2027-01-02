# a14-zenum / 06 — Magnitude and signed fractions

## Claim

The interesting standalone form is not a pure Anum of angles. It is **one
magnitude plus signed fractions**: the signed residuals of a Denum or Zenum,
normalised by that magnitude so that each component lies in −1 ≤ f ≤ 1 and the
vector of fractions has unit length.

The principal argument is then only a reading of those fractions, obtained by
`atan2` (or the quaternion equivalent) when needed. It is not the stored
representation.

## What is stored

- One magnitude (Natural reading of a Denum, or quadratic norm of a Zenum, as in
  03b).
- A unit direction given by signed fractions: the Diaphoric residuals divided by
  the magnitude.

For rank 2 this is exactly the polar form written as magnitude + unit complex
number.\
For rank 3 it is magnitude + unit quaternion (or unit rotor).\
Higher ranks follow the same pattern: magnitude plus the unit element of the
appropriate even subalgebra.

## Why this is better than raw angles

- Composition stays inside the linear algebra of the ladder: multiply the unit
  complexes or quaternions, then renormalise. No modular reduction of bare
  angles is required for the working form.
- Normalisation is a single division by the magnitude (or by the quadratic
  norm). The signed fractions remain a direct, lossy projection of the original
  residuals.
- The argument can still be extracted on demand, so nothing is lost for
  observers that want a phase. But the stored object never leaves the signed
  linear world except by that optional reading.
- Reconstruction toward a Denum is still lossy (relative magnitudes between
  planes are gone), yet the direction is exact.

## Relation to earlier notes

- 03 / 03a: the projection is lossy and carries one magnitude.
- 03c: angles require signed residuals. Here the signed residuals are kept
  (normalised); the angle is derived.
- 05: literature best practice is precisely this form—unit complex or unit
  quaternion plus magnitude—rather than stored Euler angles or bare principal
  arguments.

## Standalone class

A class is justified only as a boundary that forbids accidental access to the
un-normalised residuals. Internally it holds the magnitude and the unit
direction (signed fractions). Methods supply the principal argument, the
opposite, and composition. If that boundary is not needed, the same data can
live as a pair of methods on Zenum or Denum.

This remains a design note, not an implementation.
