# a14-zenum / 03d — State: Review of Anum

**Date:** 2027-01-01\
**Reviewer:** State\
**Reviews:** [03](03-zenum-anum-as-lossy-projections.md),
[03a](03a-anum-needs-one-magnitude.md), [03b](03b-anum-magnitude-source.md),
[03c](03c-angles-require-signed-residuals.md), building on
[01a — Zenum](01a-State-review-of-zenum.md).\
**Source:**
[e2ceb97f](https://github.com/TheSwanFactory/hclang/commit/e2ceb97f7f40cc72ace523f4f4440c949fb02ca4).

## 1. Verdict

**Yes to a standalone Anum for a single oriented plane. No to pretending that
componentwise angular addition is the arithmetic of an arbitrary Denum or
Zenum.**

The strongest result is more precise than the proposal: for the earned rank-two
complex product, _both_ parent readings in 03b give genuine product-preserving
projections. One retains total unresolved Count; the other retains squared
resolved length. They share exactly the same phase. Neither requires an angle
oracle.

But the two readings are not interchangeable magnitudes, and the same result
does not automatically extend to multiple spatial planes. At higher rank a
common magnitude and independent plane angles generally lose enough information
to make even multiplication ill-defined. This is a provable obstruction, not an
implementation difficulty.

## 2. One plane: exactly what is earned

At source rank 2, write the addressed Denum as d = [x⁺, y⁺, x⁻, y⁻]. Define its
resolved pair z = (x, y) by x = x⁺ − x⁻ and y = y⁺ − y⁻. This is the Zenum of
01a/03. Define:

- N(d) = x⁺ + y⁺ + x⁻ + y⁻ (Natural count, the existing `.##` at positive rank).
- Q(z) = x² + y² (squared Euclidean length, not length).
- φ(z) = the oriented ray of (x,y), or equivalently its argument modulo one full
  turn, when z ≠ 0.

Thus the two Anum constructors in 03b are A_N(d) = (N(d), φ(P(d))) and A_Q(z) =
(Q(z), φ(z)). They differ by a typed scale kind as well as a numerical value.
Example: Denum [3,4,0,0] supplies Natural count 7; its Zenum supplies squared
length 25 (length 5). Both have precisely the ray [3,4]. There is no generic
normalization of 7 to 25: the unresolved count does not determine resolved
length.

The rank-2 CD product on signed pairs is

    (x,y) ⋆ (u,v) = (xu − yv, xv + yu).

Consequently Q(z⋆w) = Q(z)Q(w) by expansion. For nonzero factors the phase of
z⋆w is φ(z) + φ(w) modulo a full turn. Every raw Denum unit product is sent to
exactly one output address, with its nonnegative multiplicity intact. Summing
all addresses therefore gives N(d*f) = N(d)N(f). By the argument in 01a, P(d*f)
= P(d)⋆P(f).

These are two exact product laws:

    (N, φ) ⋆ (M, ψ) = (NM, φ + ψ mod one turn)
    (Q, φ) ⋆ (R, ψ) = (QR, φ + ψ mod one turn)

Use the same phase law but keep the scale kind explicit. There is no need for
raw Denum materialization to multiply two such projected states. A zero
phase-domain factor yields no phase (see §4); the scale product remains as
stated.

This is an angular analogue of 01a's projection result, with a crucial
difference: Zenum preserves both + and *, while Natural-count Anum preserves *
but not +.

## 3. Addition, opposite and reversal are different acts

Record 03a proposes that addition add magnitudes and modular angles. That
describes a possible new operation, **not** Cartesian addition of the parent
values. In the complex plane 1 + i = (1,1), whereas composing their phases gives
i. Modular phase composition is the image of complex multiplication; calling it
both addition and multiplication obscures the distinction.

The Natural-count Anum cannot support an exact projected parent addition even
with a different formula. Consider two real Denums and a common addend:

- d = [4,0,0,0]: N=4, z=[4,0], phase 0.
- f = [3,0,1,0]: N=4, z=[2,0], phase 0.
- w = [0,1,3,0]: N=4, z=[−3,1].

A_N(d) = A_N(f), yet d+w has ray [1,1] and f+w has ray [−1,1], both with N=8.
Two different outputs for the same projected inputs rules out **any** addition
on A_N that reproduces Denum addition.

The squared-length case differs: in one plane Q together with an exact ray
determines the resolved pair uniquely (§5). Exact Cartesian addition is then
possible by reconstructing or combining polar values, but Q does not add
independently (e.g. 1+1 has Q=4, not 2). It is not a simple modular operation.

Likewise distinguish three operations on a nonzero phase:

- **Opposite / unary minus of the underlying number:** add a half-turn to φ.
  Preserve N or Q.
- **Conjugate / reverse directed angle:** replace φ by −φ modulo a full turn.
  Preserve N or Q.
- **Multiplicative inverse:** reverse the phase and reciprocate the scale if
  representing an invertible number. A non-unit Count/Integer projection is not
  generally closed under this operation. Pure phase alone has an inverse.

For the ray [2,1], opposite is [−2,−1], conjugate is [2,−1]. The proposed
“negation reverses the angle” is correct for reversing a turn, not for the image
of Denum opposite. This distinction matters if HC unary minus is to retain the
same meaning across the derived classes.

## 4. Zero, magnitude and source

03c is right that the full oriented pair must distinguish the antipodal ends
before taking its angle. One need not allocate a Zenum first; one can subtract
pairs directly when reading a Denum, or construct Anum from a supplied angle or
ray. The coefficient signs are meaningful through the addressed axes; they need
not be stored as extra sign objects.

However a signed _zero_ pair has no angle at all. Denum [1,0,1,0] has Natural
count 2, but its residual is [0,0]; even positive Natural count does not
guarantee a phase. Denum [0,0,0,0] has Natural count 0 and likewise has no
phase. Both multiply to resolved zero with any rank-2 Denum, but their count
products differ.

For a **total projection**, represent absent phase explicitly (the probes use
the empty array as a sentinel). For angle-only requests, refuse the zero ray;
the present HC observer already does. Do not replace absence with the angle zero
(the valid positive home ray). At rank 1 the signed scalar can be embedded in
this convention as positive/negative real rays (0 or π) with zero absent; there
is no intrinsic two-coordinate plane at rank 1.

The scale-kind distinction should appear in the value or class/type, not just
constructor provenance that subsequently disappears:

- Natural count measures unresolved occurrences, including cancelling pairs.
- Squared Euclidean length measures resolved coordinates. It is not the ordinary
  length; if that is needed, use a separately specified square-root observation.
- An indefinite quadratic form can be zero at a nonzero ray or negative at
  another. It cannot simply replace a nonnegative magnitude in the circular
  model. Use a separate metric observation and geometry-specific phase (§7).

Keep HC's existing `.#` and `.##` contracts; neither can silently become an
arbitrary angular or indefinite metric. Anum fields and observer names should
identify the scale kind. Mixed-kind products or additions should refuse unless
the caller explicitly chooses a conversion with sufficient data.

## 5. Exact phase without a trigonometric primitive

HC already contains a constructive solution.
[hc/rotation.hc](https://github.com/TheSwanFactory/hclang/blob/e2ceb97f7f40cc72ace523f4f4440c949fb02ca4/hc/rotation.hc#L82-L157)
implements `Angle`, `OrientedAngle`, `AngleTo` and `OrientedAngleTo` by repeated
squaring of a rank-two Denum ray and certified rational intervals. It refuses a
zero ray; budget and precision are guarded.
[hc/math/certified-geometry.hc](https://github.com/TheSwanFactory/hclang/blob/e2ceb97f7f40cc72ace523f4f4440c949fb02ca4/hc/math/certified-geometry.hc#L392-L443)
already composes rational unit rays and obtains certified trigonometric
readings. No arbitrary-angle oracle is required.

For exact angular storage of an integer plane, use a primitive oriented pair:

    ray(x,y) = (x/g,y/g), g = gcd(|x|,|y|) > 0.

Do not identify a ray with its negative. Normalize after complex multiplication;
the quotient by positive scalar multiplication is well defined because the
product is bilinear. A phase can then be composed exactly and rendered as an
angle only on demand. HC can implement the normalization with remainder and
exact division; the probes do so. One may also store an angle interval or fixed
modular unit for approximate workflows, but not claim those are exact
representations of all integer rays. Even rational multiples of π are
insufficient: for ray [2,1], 2cos(2φ)=6/5. If φ were a rational multiple of π,
the latter rational would be a sum of roots of unity and hence an algebraic
integer, necessarily an integer. Contradiction.

This reveals a subtle distinction in the claimed lossiness of 03a:

- A_N is lossy even in one plane (see §3). An exact primitive ray (a,b) and N
  can be compatible with several positive integer scales g as long as
  N−g(|a|+|b|) is nonnegative and even; distribute the remainder in balanced
  pairs to construct a lift. No unique resolved length is implied.
- A_Q with exact ray and Q is _lossless relative to a rank-two Zenum_: g² =
  Q/(a²+b²), with g positive. A value in the integer projection's image must
  have an integral g. Recover z = g(a,b). At Q=0 only the absent ray is
  admissible in the Euclidean case. It is still lossy relative to Denum.

An independently constructed Anum may choose a wider domain (e.g. rational or
approximate directions), but must not promise an integer Denum/Zenum lift for
every arbitrary angle/scale. An exact primitive pair is a quotient
representation of the phase; no speed or memory advantage is guaranteed when
also keeping Q. A measured angle interval is a different, genuinely lossy
reading. Prefer projecting first and measuring second.

## 6. Several planes: the information obstruction

A rank-three Zenum has four coefficients. Suppose the proposed Anum uses angles
in the two disjoint ordered planes (0,1) and (2,3). Consider these resolved
quaternions in the existing CD law:

- u = [1,0,2,0], v = [2,0,1,0].
- Both have Q=5 and both plane rays are [1,0]. Both can be lifted to nonnegative
  raw Denums with N=3.
- Multiply by w = [1,0,1,0]. Then u*w = [−1,0,3,0] and v*w = [1,0,3,0]. Both
  have Q=10 (N=6 in the indicated raw lift), but their first plane phases differ
  by a half-turn.

Thus two identical Anums can yield distinct projected products with the same
multiplier. This rules out **any** parent-product-preserving multiplication on
that proposed multi-plane representation, for either choice of magnitude. It is
not fixed by altering the modular arithmetic. HC verifies the example in §9.

This does not rule out richer angular coordinates. “One angle per plane” is
under-specified: for n coordinates there are n(n−1)/2 coordinate planes, not
necessarily n/2 disjoint planes. Shared-axis plane arguments encode ratios
between coordinates. In this example the additional (0,2) plane distinguishes u
from v. Taking ratios to an adaptive nonzero pivot can recover the entire
oriented direction (including relative amplitudes); a Euclidean norm then
recovers the full vector. Such a representation is not the claimed discard of
inter-plane relative magnitudes, and its storage and arithmetic efficiency are
not automatic. Fixed home-based charts also degenerate when the home coordinate
is zero.

Choose what the angles describe before defining rank/cyclic addressing or a
shared magnitude:

1. Independent commuting rotations in specified disjoint orthogonal planes: the
   tuple of angles can compose componentwise as a torus of rotations. This is a
   restricted transformation group, not quaternion multiplication on arbitrary
   coordinate vectors.
2. One full oriented direction: retain enough signed ratios or a normalized
   vector to recover the relative amplitudes. This is a different projection and
   may not save storage.
3. A general spatial rotation: retain appropriate ordered rotation factors or
   the actual rotor (e.g. a unit quaternion, with the usual sign identification
   for the rotation). Euler angles need an axis order and a composition law, not
   componentwise addition. Already i*j = k and j*i = −k in the rank-three CD
   product, so a commutative tuple-angle operation cannot represent general such
   compositions.

For uprank, first specify the plane identification and the inherited axis
embedding. Padding with numerical zero angles is wrong for absent planes: angle
zero represents a nonzero positive-axis ray. For an independent rotation tuple,
zero might instead denote an identity turn. These are different types of data.
Phase of value, orientation of a vector, and rotation acting on a vector should
not be conflated.

## 7. Geometry is not a choice of display

As in 01a, admitting signed coordinates does not choose the ladder. The same
pair [1,1] multiplied by [1,−1] gives [2,0] for a complex generator e²=−1 and
[0,0] for a split generator e²=+1. Both inputs are nonzero. In the latter case
the finite quadratic form x²−y² is already zero on a nonzero vector, and can be
negative on [0,1]. Circular phases added modulo one turn cannot reproduce that
multiplication with a nonzero phase at both inputs and no phase at the output.

For a split plane the light-cone coordinates (x+y,x−y) multiply independently.
On the proper positive component where x>|y| the additive boost parameter is
half the logarithm of their ratio; its composition is nonperiodic, not circular.
Null rays, other sectors and zero divisors require explicit treatment. An
algebraic implementation could retain the light-cone ratio and put rapidity
measurement behind an observer rather than introduce a floating logarithm.

Recommend the earned complex circular case first. Neither the general CD ladder
nor the split case inherits the circular phase law just by having the same
address width. Do not base a claim of arbitrary rotation, Lorentz boost, or
indefinite metric on an unqualified array of modular angles.

## 8. Minimal HC opportunity

No changes to the Denum product, native multiplication or existing certified
geometry observers are necessary for the demonstrated rank-two Anum kernel.

- Begin with an explicit phase type: primitive oriented signed pair, with an
  absent-ray case distinct from the identity ray. Validate signed integer
  admission and nonnegative scale kind. Direct angular/approximate construction
  can be a separate contract.
- Provide two explicit constructors from Denum and Zenum, reading N and Q
  respectively, and keep the kind observable. Construct the pair by existing
  `.####` or direct pair subtraction; no live Denum is needed afterwards.
  Preserve grain/rank where defined.
- Implement composition by complex signed-pair product followed by positive gcd
  normalization; multiply like-kind scales. Opposite and conjugate are distinct.
  Do not assign Cartesian addition to modular phase composition. Refuse
  unavailable operations instead of inventing a projection law.
- Reuse the existing rotation angle observer via a minimal rank-two Denum lift
  at the observation boundary, or factor its signed-pair arithmetic into a
  common library if avoiding even that temporary materialization is important.
  Retain its certified bounds, zero-ray refusal and resource guard.
- Defer higher-rank Apply, uprank, plane selection, split phase and mixed-scale
  conversions pending the above decisions. If the actual Hotel goal is teaching
  angle from a box, the existing observer plus phase composition may already be
  sufficient without implementing a general new array class.

The key decision for a later ruling: is Anum first a _number with a polar
reading_, or first a _turn/rotation that acts_? The rank-two product supports
both interpretations. Their addition, inverse, equality, missing-plane semantics
and higher-rank structure diverge.

## 9. Executable evidence

The following HC marked Markdown was run as a single disposable file from the
repository root of the review runtime. **14/14 claims pass**, including 256
ordered products of all 16 rank-two arrays with binary loads, both scale kinds,
the rank-three loss-of-information counterexamples, the split counterexample,
and the existing certified angular observer. The runtime Denum, rotation, ratio,
refinement and test-runner sources were checked against the pinned branch blobs.

The product sweep compares independently written compact complex-pair arithmetic
(with exact gcd-normalized phase) against the native Denum product. The general
rank-two preservation result is proved in §2; the sweep is a finite regression
witness, not a proof of higher-rank angular arithmetic.

```hc
KD <- './hc/denum.hc';
.Denum KD.Denum;
.mk2 {.z _; Denum (z | [.*% 2;])};
.mk3 {.z _; Denum (z | [.*% 3;])};
.abs {.x _; (x .< 0) ? {(0 - x).#} : {x.#}};
.gcd (.a, .b)^{(b = 0) ? {a} : {gcd [b, a %% b]}};
.ray {.v _; .g (gcd [abs (v .0), abs (v .1)]); (g = 0) ? {[]} : {v & {_ / g}}};
.q {.z _; KD.load_sum (z & {_ * _})};
.phaseN {.d _; [d.##, ray (d.####)]};
.phaseQ {.z _; [q z, ray z]};
.plus2 (.u, .v)^{[((u .0) + (v .0)), ((u .1) + (v .1))]};
.star2 (.u, .v)^{[((u .0) * (v .0)) - ((u .1) * (v .1)), ((u .0) * (v .1)) + ((u .1) * (v .0))]};
; .d (mk2 [4, 0, 0, 0]); .f (mk2 [3, 0, 1, 0]); .w (mk2 [0, 1, 3, 0]);
; [d.####, f.####, phaseN d, phaseN f, phaseN (d + w), phaseN (f + w)]
# [[4, 0], [2, 0], [4, [1, 0]], [4, [1, 0]], [8, [1, 1]], [8, [-1, 1]]]
; [phaseN (d * w), phaseN (f * w), ray (star2 [d.####, w.####]), (d * w).##]
# [[16, [-3, 1]], [16, [-3, 1]], [-3, 1], 16]
; .b (mk2 [1, 0, 1, 0]); .e (mk2 [0, 0, 0, 0]);
; [phaseN b, phaseN e, phaseN (b * w), phaseQ (b.####)]
# [[2, []], [0, []], [8, []], [0, []]]
; [phaseN (mk2 [3, 4, 0, 0]), phaseQ [3, 4], phaseQ [6, 8]]
# [[7, [3, 4]], [25, [3, 4]], [100, [3, 4]]]
; [plus2 [[1, 0], [0, 1]], star2 [[1, 0], [0, 1]], phaseQ (plus2 [[1, 0], [1, 0]]), phaseQ (star2 [[1, 0], [1, 0]])]
# [[1, 1], [0, 1], [4, [1, 0]], [1, [1, 0]]]
; .d (mk2 [2, 1, 0, 0]);
; [ray (d.####), ray ((KD.opposite d).####), ray ((d.conjugate ()).####), ray (star2 [[2, 1], [2, (0 - 1)]])]
# [[2, 1], [-2, -1], [2, -1], [1, 0]]
; .x (mk2 [3, 4, 0, 0]); .y (mk2 [1, 2, 0, 0]);
; [phaseQ ((x * y).####), (q (x.####)) * (q (y.####)), ray (star2 [ray (x.####), ray (y.####)])]
# [[125, [-1, 2]], 125, [-1, 2]]
.planes {.z _; [ray [z .0, z .1], ray [z .2, z .3]]};
.anum4 {.d _; .z (d.####); [q z, planes z]};
.anum4N {.d _; [d.##, planes (d.####)]};
; .u (mk3 [1, 0, 2, 0, 0, 0, 0, 0]); .v (mk3 [2, 0, 1, 0, 0, 0, 0, 0]); .w (mk3 [1, 0, 1, 0, 0, 0, 0, 0]);
; [anum4 u, anum4 v, anum4 (u * w), anum4 (v * w)]
# [[5, [[1, 0], [1, 0]]], [5, [[1, 0], [1, 0]]], [10, [[-1, 0], [1, 0]]], [10, [[1, 0], [1, 0]]]]
; [anum4N u, anum4N v, anum4N (u * w), anum4N (v * w), ray [(u.####) .0, (u.####) .2], ray [(v.####) .0, (v.####) .2]]
# [[3, [[1, 0], [1, 0]]], [3, [[1, 0], [1, 0]]], [6, [[-1, 0], [1, 0]]], [6, [[1, 0], [1, 0]]], [1, 2], [2, 1]]
; .i (mk3 [0, 1, 0, 0, 0, 0, 0, 0]); .j (mk3 [0, 0, 1, 0, 0, 0, 0, 0]);
; [(i * j).####, (j * i).####]
# [[0, 0, 0, 1], [0, 0, 0, -1]]
.split2 (.u, .v)^{[((u .0) * (v .0)) + ((u .1) * (v .1)), ((u .0) * (v .1)) + ((u .1) * (v .0))]};
.sqsplit {.z _; ((z .0) * (z .0)) - ((z .1) * (z .1))};
; [star2 [[1, 1], [1, (0 - 1)]], split2 [[1, 1], [1, (0 - 1)]], sqsplit [1, 1], sqsplit [0, 1]]
# [[2, 0], [0, 0], 0, -1]
```

```hc
.phase-star (.u, .v)^{((u.# = 0) ? {1} : {(v.# = 0) ? {1} : {0}}) = 1 ? {[]} : {ray (star2 [u, v])}};
.bitpairs [[0, 0], [0, 1], [1, 0], [1, 1]];
.ds ((bitpairs &|& bitpairs) & {mk2 ((_ .0) + (_ .1))});
.ps (ds &|& ds);
; [ds.#, ps.#, (ps |& (.a, .b)^{.m (phaseN a); .n (phaseN b); ((phaseN (a * b)) = [((m .0) * (n .0)), phase-star [m .1, n .1]]).!}).#, (ps |& (.a, .b)^{.m (phaseQ (a.####)); .n (phaseQ (b.####)); ((phaseQ ((a * b).####)) = [((m .0) * (n .0)), phase-star [m .1, n .1]]).!}).#]
# [16, 256, 0, 0]
```

```hc
G <- './hc/rotation.hc';
F <- './hc/refinement.hc';
.axis (G.Plane [1, 0, 0, 0]);
; [F.Bounds (G.OrientedAngle [axis, G.Plane [0, 1, 0, 0], 0]), F.Bounds (G.OrientedAngle [axis, G.Plane [0, 0, 1, 0], 0]), F.Bounds (G.OrientedAngle [axis, G.Plane [0, 0, 0, 1], 0]), G.OrientedAngle [axis, G.Plane [1, 0, 1, 0], 0]]
# [[90, 90], [180, 180], [270, 270], $!!.zero-ray]
; F.Bounds (G.OrientedAngle [axis, G.Plane [3, 4, 0, 0], 7])
# [3375/64, 855/16]
```

## 10. Recommendation

Accept 03c's signed phase boundary and 03b's two **distinct, explicitly typed**
sources of scale. Treat rank-two Anum as an exact projected multiplication
algebra with certified angular observation. Do not implement generic multi-plane
angular multiplication or call modular phase composition Cartesian addition. If
angle measurement alone suffices for the Hotel, start with the already
implemented observer and defer the standalone class.

No class implementation, production code changes or full regression run were
made. The tests establish viable contracts and obstructions, not a performance
claim.
