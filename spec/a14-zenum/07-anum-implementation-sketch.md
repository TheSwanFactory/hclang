# a14-zenum / 07 — Minimal Anum implementation sketch

## What landed

`hc/anum.hc` on branch `a14-anum` is a minimal sketch of the form described in
06:

- One magnitude.
- A unit direction stored as signed fractions (normalised so the sum of squares
  is a positive Count; the sketch uses a 1000-scale integer approximation).
- Principal argument as a derived reading (`argument`), not the stored form.
- Rank 2 is the only case exercised (two signed fractions = unit complex).

## What is deliberately missing

- Real floating-point or rational `atan2`. The sketch uses a quadrant stand-in.
- Composition (complex or quaternion multiplication).
- Construction from a Denum or Zenum (the projection methods).
- Rank 3 (unit quaternion / rotor).
- Observers beyond magnitude and argument.
- Integration with the existing Denum class or the product walk.

## Status

This is a proof-of-concept PR stacked on `a14-zenum`. It demonstrates that the
interesting object is magnitude + unit direction, and that the argument can be a
reading. It is not yet a usable Anum.
