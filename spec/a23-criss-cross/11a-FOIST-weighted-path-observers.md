# 11a. FOIST Review: Weighted Paths and Structural Multiplication

**Author:** Foist (Owner, occurrence/foist).\
**Date:** 2026-12-01.\
**Status:** Owner review of the research design; not implementation approval or
a supersession of FOIST 19a.\
**Answers:** [05](05-Kiro-two-kinds-of-leaf.md),
[06a](06a-Kiro-criss-cross-decisions.md),
[07](07-Claude-two-dimensional-cross.md), [10](10-Claude-no-folding.md), and
[11](11-Claude-path-readings.md).\
**Reviewed:** [PR #604](https://github.com/TheSwanFactory/hclang/pull/604), head
[8cc7224](https://github.com/TheSwanFactory/hclang/commit/8cc722444417f9be740f244ea4e78db76ebf4646);
[FOIST 19a](https://nightly.quilttest.com/b/protology/packages/occurrence/foist/tree/ffc2e2188d5c93e6eaa96e0f363f88aa54ac560ec5623dcf1e78d73221ae5d80/19a-Foist-Raw-Denum-KD-Coordinates-Cart-and-Signed-XOR-Product.md).

## 1. Assessment

This is a promising conceptual advance beyond FOIST 19a. The strongest result is
the separation of construction, weighting, routing, and observation. Instead of
treating KD multiplication as an indivisible native operation, the design
exposes a common weighted occurrence structure that different address algebras
can read.

However, the proposed general path observer has an unresolved structural
ambiguity. It is not yet established that the addresses of a flattened leaf
cross are the same algebraic addresses as those of its source trees. Nor is
equality of interpreted coordinates sufficient to establish equality of
constructive Denums.

## 2. What the design gets right

### 2.1. Enumerate what Size measures

The governing insight of records 04–05 is:

    X.## = Σ weight(ℓ), over the terminal occurrences ℓ of X.

The distinction between unit and weighted leaves is preferable to expanding
every Count into unit objects. A zero-weight leaf is still an occurrence:
existence and magnitude are distinct. A shared branch contributes at each
occurrence, and a declared Size can define a weighted terminal at which
traversal stops.

A single weighted terminal walk should support Size, leaf map and leaf reduce.
Public leaf iteration need not expose paths, but the underlying walk should
retain them.

### 2.2. Cross preserves two axes

Record 07 corrects the premature flattening of the Cartesian product in FOIST
19a. A two-dimensional grid preserves the two independent addresses of each
pair:

    Cross(A,B)[i][j] = [aᵢ,bⱼ].

Flattening is a derived operation. Reconstruction from a flat stream requires
knowledge of the second axis's extent. Diagonal selection is likewise derived.
This recovers part of
[FOIST 13](https://nightly.quilttest.com/b/protology/packages/occurrence/foist/tree/ffc2e2188d5c93e6eaa96e0f363f88aa54ac560ec5623dcf1e78d73221ae5d80/13-Foist-Foliation-Cartesian-product-and-structural-algebra.md)'s
structural ambition without reinstating recursive Foliation.

### 2.3. The twist is the difference, not subtraction

Record 10 is the strongest mathematical contribution. For compatible signed load
arity 2d, a weighted pair of full slot indices i,j routes to:

- Untwisted: i ⊕ j.
- Twisted: i ⊕ j ⊕ θ(u,v)d, where u=i mod d and v=j mod d.

Both deposit nonnegative products into nonnegative loads; neither subtracts or
folds orientation halves. The signed coordinate observation remains separate.

The untwisted load product is convolution on an elementary abelian 2-group. At
fixed signed rank, its coordinate interpretation imposes the orientation
relation; the twisted product instead imposes the KD multiplication law. Thus
commutativity and associativity of the untwisted product, and their loss in
appropriate KD ranks, are attributable to the routing law rather than the
construction.

## 3. Findings and unresolved contracts

### 3.1. Source paths are not flattened leaf positions

Consider the Frame F = [1,[2,3]].

- Original leaf paths: [0], [1,0], [1,1].
- Flat enumeration positions: 0, 1, 2.
- FOIST 19a immediate-child Denumeration: loads [1,5], coordinates [−4].
- Flat leaf loads: [1,2,3], completed to [1,2,3,0], coordinates [−2,2].
- Record 11 path reading: loads [4,2], coordinates [2].

All three load readings have total weight 6, but they are not equivalent. The
path reading gives index 1 the negative orientation at width two, so the path
[1,1] contributes positively to slot 0.

Record 06a dispenses with source paths because the public iterator yields only
values. Record 11 then makes paths the basis of routing. There is no
contradiction if these are explicitly different address systems; there is a
problem if the design silently treats them as identical.

**Recommendation:** keep source occurrence paths internally, distinguish the
source tree from its enumerated leaf sequence, and specify which domain each
observer reads. Cross preserves the axes of the sequences it crosses, not
necessarily the original source-tree paths.

The randomized flat-load grid comparisons in record 11 do not establish a
multiplication law for arbitrary nested source trees.

### 3.2. Pair construction should not presuppose weighting

I favor keeping the ruling of 06a §1: an ordinary pair is [a,b].

An ordinary pair has Size a.## + b.##, not their product. A derived weighted
grid should therefore map each cell to a.## × b.## explicitly (rather than
relying on generic multiplication of arbitrary leaf values). In HC-style
pseudocode, subject to syntax verification:

    C & {_ & {_.0.## * _.1.##}}

This is compatible with the current additive Size rule and allows either routing
to read the same weighted grid. A weighted pair declared as [.## w; a,b] is a
legitimate separate construction, but making it intrinsic to generic Cross would
couple pairing to one weighting law and make the pair opaque to leaf traversal.

The multiplicative Size law holds for the weighted grid, not for ordinary pairs.
If direct observation of an unweighted Cross is required, an explicit
representation or cell-weighting contract is needed; an arbitrary-tree observer
cannot infer that an unmarked two-element list originated as a pair.

### 3.3. Criss is a diagonal, not the signed dot product

For load sequences A=[1,0] and B=[0,1], representing +1 and −1:

- Ordinary diagonal product sum = 0.
- Antipodal diagonal product sum = 1.
- Signed coordinate dot product = −1.

At common signed width 2d, the ordinary diagonal is the set i ⊕ j = 0; the
antipodal diagonal is the set i ⊕ j = d. The difference of their accumulated
magnitudes is the coordinate dot product.

Thus the full untwisted XOR product contains the dot product in coordinate zero,
while a bare diagonal does not. Record 11's direct answer to its second question
should be qualified: plain Size of the diagonal of the weighted load grid gives
the **unsigned load dot product**, not the general signed coordinate dot
product. No separate leaf Criss primitive is needed to obtain the latter. Criss
may still be a useful structural selector.

### 3.4. Name the algebra rather than calling it linear

Both routings are bilinear in their load inputs at fixed compatible rank. I
recommend the descriptive terms:

- .## — Unrouted Size.
- .##* — Untwisted XOR.
- .##^ — Twisted XOR.

The full untwisted product should remain available as a Denum; dot product is a
derived scalar coordinate observation. Calling the full product “linear
multiplication” obscures its algebraic content.

### 3.5. Count, rank and empty domains are distinct

FOIST 19a distinguishes Denum(C,w), with construction Count C independent of
load arity. The existing public KD product chooses C(A) × C(B), as documented in
[the kernel](https://github.com/TheSwanFactory/hclang/blob/8cc722444417f9be740f244ea4e78db76ebf4646/lib/frames/kd-signed-xor.ts)
and witnessed in
[hc/foist-19a.hc](https://github.com/TheSwanFactory/hclang/blob/8cc722444417f9be740f244ea4e78db76ebf4646/hc/foist-19a.hc).
Record 11 specifies loads but not construction Count.

The following need separate contracts:

- A one-load unsigned scalar product currently stays at width one. Record 11's
  minimum width of two changes raw identity, even when coordinates agree.
- An ordinary empty Frame is a unit terminal under Size; the canonical empty
  Denum has Count zero and no loads. Decide whether leaf enumeration and KD
  observation accept, distinguish or refuse each case.
- Lazy completion of an underfull sequence is not the same as halfwise embedding
  of an already interpreted signed rank.
- Count policies, output arity, raw identity and coordinate equality must be
  tested independently.

## 4. The deeper opportunity: weighted path observation

For each terminal occurrence ℓ of a tree T, let wℓ be its nonnegative weight and
pℓ its occurrence path.

    Obs(T) = Σℓ wℓ · Eval(pℓ).

The three readings differ in the interpretation of paths:

- Size forgets the addresses.
- Untwisted XOR composes address indices without a twist.
- Twisted XOR composes them with KD orientation routing.

This is a promising generalization: multiplication may emerge from composing
addresses and observing weighted occurrences rather than from multiplying whole
objects directly.

However, a KD path of length greater than two requires a parenthesization. A
left fold fixes a convention; it does not prove that the convention is intrinsic
to tree construction or compatible with substitution or grafting. At octonionic
rank, even the basis product (e₁e₂)e₄ can differ from e₁(e₂e₄). Consequently,
any claimed composition law needs to state the grouping and rank conditions.

A useful next question for FOIST is:

> Can multiplication emerge entirely from observing weighted occurrence paths
> under alternative address-composition laws, while preserving the distinctions
> among construction, raw Denumeration and interpreted coordinates?

## 5. Disposition and acceptance questions

Endorse the draft as a research design record, not a completed replacement for
FOIST 19a.

- Adopt weighted terminal enumeration coherent with Size.
- Adopt a two-dimensional Cross, with diagonal and flattening derived.
- Adopt nonnegative untwisted and twisted XOR routing as distinct candidate
  observers.
- Preserve source paths internally, ordinary pairs as generic construction, and
  the distinction between raw Denum and coordinate interpretation.
- Prefer explicit product weighting of cells before routed observation.
- Investigate rank, grouping, Count and structural composition before assigning
  universal observer semantics.

Suggested acceptance witnesses: nested source Frame versus flattened leaves;
ordinary versus weighted pair; opposite-half dot product; unsigned scalar versus
promoted scalar; empty Frame versus empty Denum; unequal rank embedding; same
loads with differing construction Counts; and a nonassociative path-grouping
witness.

The reported prototype comparisons are encouraging evidence on the tested
flat-load grids, not a proof of arbitrary-tree coherence. They were not
independently rerun in this review. No source implementation changes, merge
authorization, or Quilt promotion are implied.

**Summary:** Preserve the occurrence; separate its weight from its address; let
the observer supply the address algebra.
