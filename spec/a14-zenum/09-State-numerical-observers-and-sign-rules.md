# a14-zenum / 09 — State: Numerical observers and supplied sign rules

**Date:** 2027-01-01\
**Builds on:** [01a — Zenum](01a-State-review-of-zenum.md),
[01b — Addresses and rank](01b-Ternary-addresses-and-the-rank-limit.md),
[03d — Anum](03d-State-review-of-anum.md),
[04 — Rational Anum](04-State-rational-anum.md),
[04a](04a-Ternary-review-of-rational-anum.md),
[06 — Magnitude and signed fractions](06-magnitude-and-signed-fractions.md).\
**Proposed ruling:** Ernie's numerical observers and orthogonal multiplication
properties.\
**Source:**
[c05fa035](https://github.com/TheSwanFactory/hclang/commit/c05fa035f00e64119e163fab0e2a85f6d6c29f6e).

## 1. The observer family

Replace the idea of successively more hashes with names that describe the kind
of numerical observation:

- `.#` — **Count:** structural count.
- `.##` — **Size:** existing represented Size.
- `.#+` — **Denum:** unresolved, positive Count loads at addressed ends.
- `.#-` — **Zenum:** resolved, signed coefficients obtained by cancelling
  antipodal loads.
- `.#=` — **Anum:** scale and normalized direction, with angles available as
  observations.

The suffixes distinguish accumulation (+), cancellation (−), and normalization
(=). They do not specify an arithmetic law. The Count and Size contracts are
unchanged.

The new observers should answer the corresponding numerical classes, not merely
anonymous arrays. This is a proposal for new names and contracts, not an
implicit removal or change of the existing `.###` and `.####` paths;
compatibility and migration from those paths should be explicit.

At positive rank, the natural flow is Frame → Denum → Zenum → Anum. Preserve
rank and the supplied product law through the projections. A projection need not
be reversible: Zenums lose unresolved multiplicity, and the unrestricted
rational polar Anum may have no exact integer Cartesian lift. Refuse unavailable
readings or name explicit lifts rather than silently inventing missing data.

## 2. Two independent multiplication properties

- `.*%` — **rank**, determining the address space and cyclic period.
- `.*-` — **sign rule**, determining the polarity of each basis product.

Neither Denum, Zenum nor Anum forces a sign law. The **default** is
Cayley–Dickson (CD); the caller can supply another rule at construction and
replace it later, in the manner of the rank property.

Proposed notation (not executable in the present runtime):

```text
.CDPlane (Zenum [.*% 3; 1, 1, 1, -1]);
.SplitPlane (Zenum [.*% 3; 1, 1, 1, 1]);

.z (Zenum [.*% 2; 1, 1]);
.s (Zenum [.*% 2; .*- SplitPlane; 1, 1]);

.zSplit (z | [.*- SplitPlane;]);
```

Here the default rule gives the CD plane. The explicit property supplies the
split plane. Replacing the rule changes how future products are interpreted, not
the stored coefficients, load counts, or geometric direction. The final line
illustrates a prospective functional property replacement; the spelling and
mutation/copy behavior should be decided consistently with HC's existing
property operations.

Reserve `.#+`, `.#-`, `.#=` for observations and `.*%`, `.*-` for properties of
the algebra. In particular the sign-rule property is **`.*-`**, not `.#*`.

## 3. A sign rule is itself a Zenum

At positive source rank r, a Denum has 2ʳ addressed ends and the resolved Zenum
has n = 2ʳ⁻¹ axes. A general signed XOR product requires one sign for each
ordered pair of axes (a,b):

    Eₐ Eᵦ = T[a,b] Eₐ⊕ᵦ,   T[a,b] ∈ {−1,+1}.

Store T itself as a Zenum, indexed by the concatenated axis addresses a and b
(row-major index a·n+b). This needs n² signed coefficients, so the sign-rule
Zenum has rank 2r−1 in the same Denum grain convention. The rank of the rule and
the rank of its operand are deliberately different: one describes pairs of the
other's axes.

For two resolved axes (source rank 2), the ordered table is:

- CD: [1, 1, 1, −1].
- Split: [1, 1, 1, 1].

These are rank-3 Zenums with four coefficients. For an identity at the home
axis, the first row and column must both be +1. Other properties such as
associativity, commutativity, alternativity and multiplicativity of a particular
norm depend on the supplied table; they are not guaranteed by its
representation. A literal rule is admitted only at the appropriate rank and with
exactly the required ±1 coefficients.

Interpret the sign-rule Zenum as **data** during a product: read its
coefficients, do not multiply the table with itself or recursively consult its
own sign rule. This avoids any circular definition. The default table may be
generated lazily from the existing CD sign walk, rather than allocating n²
entries merely to use a sparse product. Explicit materialization, if requested,
should have the normal resource guards.

## 4. Same rule, three representations

Split a full Denum address into its end bit s and its axis a. Write sign T[a,b]
= (−1)^τ(a,b). Then the same supplied rule has three meanings appropriate to the
three storage forms:

- **Denum:** Route the product of nonnegative loads to axis a⊕b, at end
  s⊕t⊕τ(a,b). Every pair of loads contributes its full Count to exactly one
  address.
- **Zenum:** Route the signed product of a pair of coefficients to axis a⊕b and
  multiply it by T[a,b]. Accumulate by exact signed sum; do not apply the sign
  again by moving to a negative-end address.
- **Anum:** Multiply the rational normalized directions with that same signed
  bilinear kernel, then renormalize and account for the magnitude of the
  product.

The first two commute with the cancellation projection by bilinearity,
regardless of which ±1 table is supplied. CD is a useful default, not a
condition of that proof.

For the proposed squared-Euclidean-magnitude Anum (Q,u), choose a normalized
rational ray u on the unit cross-polytope Σ|uᵢ|=1. (For rank 2 this is the
diamond of 04.) Given (Q,u) and (R,v), let w be the signed product of u and v
using `.*-`. When w≠0,

    direction = w / Σ|wᵢ|
    squared magnitude = QR × (Σwᵢ²) / ((Σuᵢ²)(Σvᵢ²)).

Every quantity remains rational. If w=0, return the zero Anum with absent
direction. The correction factor equals one for norm-multiplicative laws but
need not otherwise. Thus a non-norm-preserving or even zero-divisor product is
well-defined; there is no need to force CD, or to restrict the product to the
lower norm-multiplicative CD ranks. Do not promise inverses or division merely
because a table defines multiplication.

The normalized direction retains the relative amplitude of its axes, not just
independent plane arguments; Record 06's signed-fraction approach should use an
exactly rational normalization, not division by √Q or Q under the assumption
that it yields a Euclidean unit ray. Ordinary Euclidean magnitude and circular
angle are measurements, not required stored irrational scalars. This is a
proposed Anum convention consistent with 04/04a; an unrelated Natural-count
scale is not interchangeable with Q.

## 5. Orthogonality and consistency constraints

- The product law is preserved by observations and by same-rank operations on
  compatible values; changing representations does not change the law.
- `.*-` does not affect Count, Size, address normalization, signed cancellation
  or the choice of rational direction for an already constructed value.
- Product of operands with distinct sign rules must not silently favor either
  value. Require an explicit common law (e.g. replace one rule) or refuse.
- A supplied table has a particular axis width. Upranking needs a compatible
  extension of the rule; the old axes must retain their products. Default CD
  knows how to extend. An arbitrary supplied table does not, so do not silently
  invent its extension.
- Values having the same coefficients but different rules can have identical
  numerical observations and different products. The equality/type and dispatch
  contracts should distinguish those algebraic contexts, rather than claim
  substitutability for every operation.

These are proposed consistency requirements to be resolved with the
class/property specification, not claims about existing HC dispatch.

## 6. Executable witness

The following marked HC probe passes all three claims. It models sign-rule
Zenums using the existing signed Denum projection (the actual Zenum class and
`.*-` property are not implemented yet). It independently supplies CD and split
tables to raw-address and resolved-coefficient products.

It verifies the cancellation law across all 256 ordered pairs of rank-two
binary-load Denums for **each** table. Zero raw contributions are filtered
before the current Size-based gather, as in the existing sparse kernel; signed
accumulation uses the numerical `load_sum`, not Size.

```hc
KD <- './hc/denum.hc';
.Denum KD.Denum;
.pick (.xs,.i)^{xs (.0 + i)};
.upto {.n _; (n = 0) ? {[]} : {(upto ((n - 1).#)) + [(n - 1).#]}};
.coeff (.rule,.x,.y)^{.n x.#;
  .pairs ((n &|& n) & {.a (_ .0); .b (_ .1);
    [KD.xor [a,b], (pick [rule, (a*n)+b]) * ((pick [x,a]) * (pick [y,b]))]});
  (upto n) & {.j _; KD.load_sum ((pairs |& {(_ .0) = j}) & {_ .1})}};
.raw (.rule,.x,.y)^{.n ((x.# / 2).#);
  .pairs (((2*n) &|& (2*n)) & {.a (_ .0); .b (_ .1);
    .u (a %% n); .v (b %% n);
    .s ((a .>= n) ? {1} : {0}); .t ((b .>= n) ? {1} : {0});
    .c (((pick [rule,(u*n)+v]) = 1) ? {0} : {1});
    [(KD.xor [u,v]) + (n * ((s+t+c) %% 2)), (pick [x,a]) * (pick [y,b])]
  }); KD.gather [(pairs |& {(_ .1) .> 0}), 0, 2*n]};
.read2 {.w _; (Denum (w | [.*% 2;])).####};
.cd ((Denum [.*% 3; 1,1,1,0,0,0,0,1]).####);
.split ((Denum [.*% 3; 1,1,1,1]).####);
; [cd, split, coeff [cd,[1,1],[1,1]], coeff [split,[1,1],[1,1]]]
# [[1, 1, 1, -1], [1, 1, 1, 1], [0, 2], [2, 2]]
; [read2 (raw [cd,[1,1,0,0],[1,0,0,1]]), read2 (raw [split,[1,1,0,0],[1,0,0,1]])]
# [[2, 0], [0, 0]]
.bitpairs [[0,0],[0,1],[1,0],[1,1]];
.ds ((bitpairs &|& bitpairs) & {(_ .0) + (_ .1)});
.ps (ds &|& ds);
.misses {.rule _; (ps |& (.x,.y)^{((read2 (raw [rule,x,y])) = (coeff [rule,read2 x,read2 y])).!}).#};
; [ps.#, misses cd, misses split]
# [256, 0, 0]
```

## 7. Ruling proposed

Adopt the five numerical observation names and the two independent properties:

```text
.#    Count
.##   Size
.#+   Denum
.#-   Zenum
.#=   Anum

.*%   Rank
.*-   Sign-rule Zenum (default CD)
```

Implement the common signed XOR law as a supplied parameter, rather than three
separate hard-wired products. The observer, rank and sign law become independent
parts of the numerical contract.

No production code changes were made and the full regression suite was not run.
