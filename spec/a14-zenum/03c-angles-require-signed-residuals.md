# a14-zenum / 03c — Angles require signed residuals

## Claim

An angle is the argument of a signed pair. Unsigned Counts have no direction, so
they cannot supply an angle. Every construction of an Anum therefore obtains its
angles from a signed residual, regardless of which parent supplies the
magnitude.

## The two parents

- From a **Denum**: first form the Diaphoric reading (antipodal differences).
  Those differences are signed. The angle of each plane is the argument of that
  signed pair. The magnitude may still be the Natural reading (total Count) of
  the original Denum.
- From a **Zenum**: the residuals are already signed. The angle of each plane is
  the argument of that residual pair. The magnitude is the quadratic norm of the
  residuals.

In both cases the angles travel through the signed form. There is no path that
computes an angle from Counts alone.

## Why this is required

A plane in the Denum/Zenum ladder is spanned by a pair of axes. The argument of
a point in that plane is `atan2` of the two signed coordinates. If both
coordinates are known only as non-negative Counts, the two ends of each axis
have not yet been distinguished, and no argument exists.

The opposite and the Diaphoric reading are exactly the steps that distinguish
the ends. They must occur before any angle is taken.

## Coherence with 03b

03b remains intact for the magnitude: it may come from the Natural reading or
from the quadratic norm, according to the parent. 03c adds the constraint that
the angles are independent of that choice; they always come from the signed
residuals.

An Anum is therefore:

- one magnitude (Natural or quadratic, according to parent), plus
- a set of angles (always from the signed residuals of the same underlying
  structure).

The two pieces of data have different provenance, and that is coherent.

## What is still lost

Even after the signed step, the Anum discards the relative magnitudes of the
planes. Only one overall scale and the set of arguments survive. The signed
residuals themselves are not stored; only their arguments and the chosen
magnitude are kept.
