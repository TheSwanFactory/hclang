# a14-zenum / 05 — Literature search: angular representations and best practice

## Scope

What is best practice for representing angles (arguments, phases, orientations)
when the source data are signed linear coordinates, as in a Zenum or the
Diaphoric reading of a Denum?

## Core best practice: principal argument via atan2

The dominant computational practice is the **principal argument** in −π < θ ≤ π,
obtained by `atan2(y, x)` (or equivalent) on the signed pair.

- `atan2(y, x)` recovers the correct quadrant from the signs of both components.
  Plain `atan(y/x)` does
  not.<grok type="render_inline_citation" citation_id="322" />
- The result is exactly the argument of the complex number
  `x + i y`.<grok type="render_inline_citation" citation_id="325" />
- Principal range is conventionally −π < Arg ≤ π (negative real axis is the
  branch cut).<grok type="render_inline_citation" citation_id="312" />

For a rank-2 plane this is the entire angular reading: one magnitude and one
principal argument. Multiplication of complex numbers adds the arguments and
multiplies the magnitudes; the principal value of the sum may need a 2π
adjustment.<grok type="render_inline_citation" citation_id="316" />

## 2D: unit complex numbers

Best practice for pure 2D rotations is the **unit complex number** (or the polar
form `r (cos θ + i sin θ)`).

- Storage: two reals with the unit constraint, or magnitude + principal
  argument.
- Composition: complex multiplication (argument addition).
- Extraction: `atan2` on the imaginary and real parts.
- Numerically stable, no gimbal lock, trivial to
  normalise.<grok type="render_inline_citation" citation_id="283" />

This matches the Anum sketch at rank 2 once the signed residuals are in hand.

## 3D: unit quaternions (or rotors)

For 3D orientations the literature consensus is **unit quaternions** (versors).

- Four numbers with one unit constraint; composition by quaternion
  multiplication; no gimbal lock; efficient interpolation
  (slerp).<grok type="render_inline_citation" citation_id="288" />
- Double cover: q and −q represent the same
  rotation.<grok type="render_inline_citation" citation_id="305" />
- Axis-angle form is recoverable: axis from the vector part, angle from
  `2 arccos(w)` or `atan2` on the appropriate
  pair.<grok type="render_inline_citation" citation_id="303" />
- Euler angles are cheaper to store but suffer gimbal lock and are more
  expensive to compose; rotation matrices are stable but use nine
  numbers.<grok type="render_inline_citation" citation_id="283" />

Geometric algebra presents the same object as a **rotor** (even subalgebra
element, sandwich product). Rotors are isomorphic to unit quaternions in 3D,
generalise cleanly to higher dimensions, and live in the same space as the
vectors they act on. Many authors prefer the rotor presentation for clarity; the
computational cost is
identical.<grok type="render_inline_citation" citation_id="332" />

## Higher dimensions and mixed signatures

- 4D rotations are pairs of quaternions (or a pair of
  rotors).<grok type="render_inline_citation" citation_id="334" />
- Geometric algebra rotors work for any signature, including Minkowski; the
  sandwich product is
  unchanged.<grok type="render_inline_citation" citation_id="333" />
- For pure phase (no magnitude) the unit constraint is enforced by normalisation
  after arithmetic.

## Implications for Anum

Best practice aligns with the constraints already noted in 03c:

1. Angles are always extracted from **signed** residuals via `atan2` (or the
   quaternion/rotor equivalent). Unsigned Counts supply no argument.
2. The principal range −π < θ ≤ π is the standard storage form; modular
   arithmetic wraps into that range.
3. For rank 2 an Anum is magnitude + one principal argument (polar form of a
   complex number).
4. For rank 3 the efficient standalone form is a unit quaternion / rotor plus
   one magnitude, not three independent Euler angles.
5. The magnitude source (Natural reading vs quadratic norm) remains independent
   of the angular extraction, as in 03b.

## What the literature does not settle

- Whether a first-class Anum should store the principal argument(s) directly, or
  store the unit complex / unit quaternion and derive the argument on demand.
  Both are common; the unit form is more stable under composition.
- How the double cover of the quaternion (or rotor) should be represented when
  the parent is a Denum or Zenum that has no such ambiguity.
- Interaction with the choice of ladder (which steps square to +1) when
  extracting arguments from higher-rank residuals.

## Recommendation

Adopt the principal argument via `atan2` on signed pairs as the definition of an
Anum angle. For rank 2 store magnitude + principal argument (or the unit
complex). For rank 3 prefer a unit quaternion / rotor plus magnitude over raw
Euler angles. Keep the extraction strictly downstream of the signed residual so
that the projection remains a lossy but well-defined reading of a Denum or
Zenum.

This is a literature note, not an implementation.
