# a14-zenum / 10 — Quadrance as the natural geometry of the hotel

## Claim

The projection we have been calling Anum is a Qnum in the sense of rational trigonometry.

- The magnitude is a **quadrance** (squared length under the Euclidean reading of the residuals).
- The signed fractions, once squared, are **spreads**: for a unit direction they sum to 1, and each is the ratio of opposite quadrance to hypotenuse quadrance.
- No classical angle is stored or required. The derived reading is a spread (or a tuple of spreads).

This matches the data of a rational-trigonometry Qnum exactly: one quadrance plus a tuple of spreads that sum to 1.

## Why it belongs to the hotel

Shannon’s hotel is built from Counts, addresses, and the Diaphoric cancellation that produces signed residuals. Every numerical reading we have is rational:

- Natural reading is a Count.
- Diaphoric reading is an integer residual.
- The quadratic norm of those residuals is an integer (or a rational after normalisation).
- The squared signed fractions are therefore rational spreads.

Nothing in the ladder introduces an irrational or a transcendental. The geometry that falls out is the one that never needs them: quadrance and spread, not length and angle.

The CD (or supplied) product walk already preserves the rational character of these quantities. The squared-magnitude formula in 09 §4 is simply the product rule for quadrances under that walk. Once the observers of 09 exist, the Qnum is the reading `.#=` of a Zenum or Denum: the quadrance together with the spreads of its unit direction.

## Consequence

The name Anum can be retired in favour of Qnum, or kept as a synonym. The stored form does not change: one magnitude (now read as quadrance) plus signed fractions (now read as the square roots of spreads, or simply as the rational point whose squares are the spreads). The length-dispatched product on the Anum branch is already the correct operation; it only needs the observers and the `.*-` rule to become the hotel’s native geometry.

This remains a design note. No code is changed.
