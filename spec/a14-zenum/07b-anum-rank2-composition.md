# a14-zenum / 07b — Rank-2 composition

On the same branch (`a14-anum`).

## Added

Rank-2 composition via `*`:

- Magnitudes multiply.
- Unit directions multiply as complex numbers:
  `(a+bi)(c+di) = (ac-bd) + (ad+bc)i`.
- The product direction is re-normalised to unit length.

Witness: `i * i` yields magnitude 1 and direction `[-1000, 0]` (i.e. -1), as
expected.

## Still open

- Real or rational principal argument (the quadrant stand-in remains).
- Projection constructors from Denum and Zenum.
- Rank 3 (unit quaternion multiplication).
- Addition of Anums (magnitudes and angles, or refusal if only composition is
  wanted).

The PR form for this branch is still pending submission on your side.
