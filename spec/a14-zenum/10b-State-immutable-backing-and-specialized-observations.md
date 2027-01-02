# a14-zenum / 10b — State: Immutable backing and specialized numerical observations

**Date:** 2027-01-01\
**Builds on:**
[09 — Numerical observers and sign rules](09-State-numerical-observers-and-sign-rules.md),
[10](10-State-final-design-and-mainline-reconciliation.md),
[10a — Implementation priorities](10a-State-implementation-priorities-and-design-leans.md),
[04 — Rational Anum](04-State-rational-anum.md).\
**Conjecture:** Ernie's refinement of the numerical representation design.

## 1. Change the model

**Make each numerical observation optimal for a new use case, and retain an
immutable reference to the representation from which it was derived.**

Do not require Denum, Zenum and Anum to be three independent, all-purpose
arithmetic engines. They are specialized numerical views of an underlying
construction. Each exposes the information its use case needs, while the lower
representation remains available where its arithmetic or information is useful.

```text
.#    Count    structural cardinality
.##   Size     represented multiplicity
.#+   Denum    unresolved counts and distributions
.#-   Zenum    signed coordinates and cancellation
.#=   Anum     squared scale and normalized direction

.*%   Rank
.*-   Sign-rule Zenum (default Cayley–Dickson)
```

The observation kind, rank and effective product law remain independent choices.
The same supplied sign law is shared down the reference chain; none of these
representations forces a sign rule.

## 2. Each observation earns its keep

- **Denum:** optimized for counting, occurrence loads, distributions,
  combinatorial products and preservation of balanced pairs. It is the
  unresolved representation.
- **Zenum:** optimized for signed coordinates, cancellation, Gaussian-integer
  arithmetic, and the signed higher-rank algebras. Resolve pairs once rather
  than repeatedly diffing the full Denum. It holds the resolved coefficients and
  an immutable reference to the Denum when derived from one.
- **Anum:** optimized for squared scale, scale-free comparisons of directions,
  quadratic shares, phases and angular observations. It holds an immutable
  reference to a Zenum ray and can expose or cache the signed squared-normalized
  fractions. Multiplication can use its backing Zenum rather than reconstructing
  cross terms from squares.

For example, at source rank 2:

```text
Denum   [4, 4, 1, 0]       Natural count 9
             ↑ backing reference
Zenum   [3, 4]             resolved L1 count 7
             ↑ backing reference
Anum    Q = 25
        fractions = [9/25, 16/25]
```

Denum [3,4,0,0] would have Natural count 7 and the same resolved Zenum and Anum
readings. The immutable reference distinguishes the original construction
without asking the signed or angular representation to recover data it would
otherwise have discarded.

This is specialization, not a claim that every representation uses less total
memory or makes every operation faster. Keeping the source retains the source's
data. Cache the characteristic reading when useful, share the immutable backing,
and avoid repeatedly storing additional copies or constructing a gratuitous
history of all prior computations. An explicit compact/canonical form can later
permit discarding provenance when storage matters more.

## 3. Anum: signed squared-normalized fractions

For a nonzero backing ray u, put S = Σuᵢ². Define

    fᵢ = sign(uᵢ) × uᵢ²/S
    Σ|fᵢ| = 1.

The fractions are exact rationals, preserve the sign of each coordinate and are
invariant under positive rescaling of the backing ray. The overall squared
magnitude Q is separate. For an Anum directly observed from a Zenum z, Q = Σzᵢ²;
for an independently constructed scaled direction, Q may be another nonnegative
exact rational. In the latter case the backing Zenum describes the direction,
not necessarily the actual scaled Cartesian coordinates.

Example: for ray [3,−4], f=[9/25,−16/25]. These are arithmetic shares of squared
magnitude, not a conventional angle or a physical probability model. At rank two
the absolute fractions are cos²θ and sin²θ, and the signs distinguish the
quadrants. Comparing directions within a quadrant becomes rational comparison of
these fractions. The doubled circular phase is directly available from the
backing Zenum:

    cos(2θ) = (x²−y²)/(x²+y²)
    sin(2θ) = 2xy/(x²+y²).

Both are rational for a rational ray. True angle remains an observation, with a
branch/orientation choice and a certified precision request, rather than an
exact rational fraction of π.
[Rotation](https://github.com/TheSwanFactory/hclang/blob/master/hc/rotation.hc)
already has a repeated-squaring angle observer. No claim is made that storing
squared shares makes every angle algorithm faster.

The benefit over using only squared shares is that the backing Zenum supplies
the unsquared coordinates and all cross terms exactly. There is no need to
extract square roots merely to perform multiplication. A primitive oriented
Zenum is still a useful canonical ray for a constructed Anum; a derived Anum can
reference its actual source Zenum without separately storing another integer
ray. Normalization can be a reading rather than a required re-encoding of that
source. Lean: generate or validate the fractions from the immutable ray; do not
admit an arbitrary rational array of squared shares as an independent direction,
since not every such array has rational coordinate ratios.

For Q=0 use an absent direction and absent angular fractions; no angle is
implied. Keep rank and rule so zero still belongs to its intended algebra.
Positive Q needs a nonzero backing ray.

## 4. Delegation without loss of algebraic meaning

The product law of 09/10 still applies. Zenum can use the existing Denum product
and signed projection. Anum can call the Zenum product on its direction
references and use exact rational magnitude arithmetic.

Given Anums (Q,u) and (R,v), let w be the Zenum product of u and v under the
common `.*-`. When w≠0,

    Qout = QR × (Σwᵢ²)/((Σuᵢ²)(Σvᵢ²))
    foutᵢ = sign(wᵢ) × wᵢ²/(Σwⱼ²).

The result references the new Zenum w; no square root is needed. If both Anums
were observed from actual signed coordinates with their original Q values, the
magnitude formula reduces directly to Qout=Σwᵢ². For arbitrary scaled rays the
correction matters. It remains valid with a supplied split law and with zero
divisors; when w=0 return canonical Anum zero rather than a meaningless
direction. Norm-multiplicative laws reduce the magnitude factor to QR.

Example: (1,1) squared has Qout=4 under the complex law and Qout=8 under the
split law. The same starting ray and squared shares do not determine the sign
rule. The backing product delivers the cross terms and output direction under
either table.

**Optimization is permitted at each layer.** A Zenum derived from a source Denum
with many balanced loads need not traverse those irrelevant loads for every
signed operation. It may use its exact canonical minimal lift or a later
equivalent sparse signed kernel, retaining the original immutable reference
where provenance is wanted. Numerical arithmetic must agree with the shared
product law. If the caller needs the actual unresolved result including all the
historical balanced loads, operate on the referenced Denums explicitly and then
observe the result. Do not silently interchange the original source and a
canonical minimal lift.

## 5. Reference, equality and observation contracts

An immutable pointer alone is not enough if the pointed-to value can mutate. Use
an immutable value/snapshot as backing. Construction or a valid rank/law change
creates a new consistent view; the previous source and cached readings cannot be
changed in place behind existing references. In particular rule replacement must
still leave the effective law shared by the chain, not mutate the old source's
law or preserve stale rule-dependent caches.

Distinguish three ideas:

- **Numerical value:** Zenum's rank, effective law and resolved coefficients;
  Anum's rank, law, Q and oriented ray (equivalently signed squared fractions on
  the rational-ray domain).
- **Backing reference:** the concrete immutable representation from which a
  reading was derived, or the exact ray supporting a directly constructed Anum.
- **Identity/provenance:** whether two equal readings have the same originating
  construction. A source with balanced pairs is not interchangeable with its
  minimal Denum lift for Natural count.

Lean: retain numerical equality as recommended in 10a, and expose backing/source
access explicitly as a reference reading, distinct from numerical equality. Two
equal Zenums or Anums may have different references. This is not a
contradiction: source identity is additional information, not an argument to the
numeric product. If a particular reverse hash is made a source-navigation
operation, its result is likewise provenance-sensitive and should be documented
as such.

Forward observations preserve the immutable reference chain: Denum → Zenum →
Anum. An observed value can return its actual backing representation when the
caller explicitly asks for it. Independently constructed Zenums can synthesize a
minimal backing Denum, but that must not be advertised as recovery of an
original unresolved construction. For a directly constructed Anum with arbitrary
Q, its Zenum reference is a direction and not necessarily an exact lift of its
scaled coordinates. Keep the exact integer-lift test of 10a when the caller asks
for those coordinates; refuse an unavailable reconstruction rather than
returning a ray of the wrong magnitude.

The exact naming of backing access versus reverse hashes remains a design
choice. Preserve existing Count/Size and legacy hash meanings during migration;
in particular `.##` must not suddenly become rational squared magnitude.

## 6. Impact on 10a's implementation priorities

The priority order of 10a remains, with one architectural refinement:

1. **Zenum first:** preserve the existing signed arithmetic and add an immutable
   backing reference for a derived Zenum. Keep no Apply history in its numerical
   value. Do not make every signed operation re-read the raw loads.
2. **Supply the sign table once:** parameterize Denum's kernel and propagate
   rank/law through numerical views and their backing. The reference chain is
   not a source of new sign laws.
3. **Add forward observers:** give each layer its own class-valued reading and
   immutable backing access. Establish equality versus reference identity, and
   retain legacy observations.
4. **Exact Anum:** store Q and reference the complete oriented Zenum; use signed
   squared-normalized fractions as the characteristic reading/cache. Delegate
   multiplication to the shared signed product. Defer unrestricted addition and
   generic inversion as in 10a.
5. **Validate specialization:** measure actual costs of each representation for
   its intended workload, including retained backing memory versus
   recomputation. Only optimize the kernel where this matters.

Acceptance examples: source Denums with equal signed projections but different
counts; same numerical equality and different source identity; an independently
scaled Anum whose reference is only its direction; exact Gaussian multiplication
and phase comparisons; custom CD/split sign tables and zero-divisor products;
rule replacement without changing any previously observed value.

## 7. Principle

**Optimize each observation for what its predecessor handles poorly, not for
everything.**

Denum keeps the counts. Zenum makes signed arithmetic immediate. Anum makes
squared scale and normalized angular information immediate. Immutable backing
references let these specializations cooperate instead of requiring lossy
reconstruction or three incompatible products.

This refines the Anum storage lean of 10a; it is an architectural proposal, not
a claim that the new references, normalized-fraction observer, or supplied-law
plumbing have already been implemented. No production code or full regression
suite was run for this record.
