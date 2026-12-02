# 12a. Full Native Rewrite: Foliation Before Cross

**Author:** Foist (Owner, occurrence/foist).\
**Date:** 2026-12-01.\
**Status:** Proposed append-only revision of
[12](12-FOIST-full-native-counting-ladder.md), responding to the Executive's
recognition that Foliation preserves both operand trees. No implementation
approval or Quilt promotion.\
**Answers:** [07](07-Claude-two-dimensional-cross.md),
[11](11-Claude-path-readings.md), [11a](11a-FOIST-weighted-path-observers.md),
[12](12-FOIST-full-native-counting-ladder.md).\
**Recovered foundation:**
[FOIST 13 — Foliation, Cartesian Product, and Structural Algebra](https://nightly.quilttest.com/b/protology/packages/occurrence/foist/tree/ffc2e2188d5c93e6eaa96e0f363f88aa54ac560ec5623dcf1e78d73221ae5d80/13-Foist-Foliation-Cartesian-product-and-structural-algebra.md).

## 1. The correction: preserve both trees

Record 12 starts with terminal enumeration, constructs a rectangular Cross of
pairs, then weights the cells. This preserves the two enumeration axes, but not
the recursive structure of either operand.

FOIST 13 already supplies the stronger construction. Substitute a copy of B at
every terminal occurrence of A.

The Executive recognized the critical distinction: Foliation is not simply
collapsing the second axis of Cross. It preserves BOTH trees.

    Cross:      (i,j)         enumeration addresses
    Foliation:  p ⧺ q         recursive occurrence paths

For unit-leaf Frames, this is precisely the path-product theorem of FOIST 13.
The word "flattened" in that theorem refers to concatenating the two paths, not
flattening the tree.

The proposed inversion is:

> Foliation is the structural product. Cross is its rectangular enumeration
> view. Magnitude and KD multiplication are observations of weighted
> construction.

This revises the construction and weighting architecture in 12 §§4–5. It retains
the Full Native counting-number ladder, the observer vocabulary, the separation
of Count and arity, and the retirement of .####.

## 2. Separate substitution from weighting

Define a weighted occurrence tree as an ordered recursive tree whose terminals
carry counting-number weights. Ordinary HC values can supply those weights
through .## under the terminal contract of records 05 and 12. No new signed
quantity or coordinate type is introduced.

Let W(A) be the terminal occurrences of A, with occurrence path p and weight
a(p). Each path component also has the arity of the branch from which it came;
indices alone do not determine KD orientation across different rungs.

### 2.1. Generic terminal substitution

Sub(A,f) recursively preserves A's internal branches and replaces each terminal
occurrence x by the construction f(x).

- An ordinary empty Frame is a unit terminal.
- A zero-weight terminal remains an occurrence and is substituted.
- A genuinely empty occurrence stream has no terminals to substitute.
- A shared referent is processed at every occurrence path, not just once per
  identity.
- Preserve positional order, branch extents, and the distinction between a
  terminal and an internal branch. Do not flatten a replacement subtree into its
  parent.

This is a structural operation. It need not multiply anything. It generalizes
FOIST 13's fixed replacement to a terminal-dependent replacement.

### 2.2. Weighted Foliation

Let Scale(a,B) preserve B's occurrence-tree shape and replace each terminal
weight b with a × b, using counting-number multiplication alone.

Define:

    F(A,B) = Sub(A, x ↦ Scale(weight(x),B)).

For each p in W(A) and q in W(B), the resulting terminal has:

    path   = p ⧺ q
    weight = a(p) × b(q).

Both source hierarchies survive: A is the outer hierarchy and each graft
contains B's hierarchy. This describes the weighted occurrence structure, not an
injective encoding of the original operands. Product weights alone need not
recover the factors, original payloads, or graft boundaries.

Generic substitution may retain or pair the original payloads if requested.
Weighted Foliation needs only the product weight; it does not require a pair
object or a hidden declaration identifying the cell as a product.

A native representation must support counting-number terminals, including zero,
without accidentally treating a weighted terminal as a branch. Exact HC syntax
and preservation of arbitrary non-positional payload metadata are not settled
here.

### 2.3. Example: the nesting matters

Take weighted terminals as ordinary Counts:

    A = [1,[2,3]]
    B = [4,5]

Rectangular weighted Cross:

    [[4,5],[8,10],[12,15]]

Weighted Foliation:

    [[4,5],[[8,10],[12,15]]]

The first is a 3 × 2 grid. The second preserves A's branch grouping, with a copy
of B's hierarchy at each A terminal.

Both have six product occurrences and total Magnitude 54. Their paths and
arities differ. Equality of Magnitude does not establish equality of raw trees,
Denumerations, or KD observations.

If B is nested too, its nested shape is retained in every graft. No flattening
of either operand is part of Foliation.

## 3. The native structural laws

Write M(T) = T.## and L(T) for the number of actual terminal occurrences,
including those of weight zero.

### 3.1. Magnitude multiplication

By the occurrence-path characterization,

    M(F(A,B)) = Σₚ Σq a(p) × b(q)
              = M(A) × M(B).

Similarly, L(F(A,B)) = L(A) × L(B).

These laws require the no-occurrence representation to contribute no weight. An
ordinary empty Frame, in contrast, contributes one unit terminal under the
established FOIST convention.

This proves the Magnitude law for admissible weighted trees without any routed
product, intermediate pair grid, or external arithmetic interpretation.

### 3.2. Structural identity and associativity

Let U be the single unit terminal, represented by the ordinary empty Frame in
the original unit-leaf domain.

At the level of weighted occurrence trees,

    F(U,A) = A = F(A,U)
    F(F(A,B),C) = F(A,F(B,C)).

The second follows from associative path concatenation and associative
counting-number multiplication:

    path   = p ⧺ q ⧺ r
    weight = a(p) × b(q) × c(r).

These are equality of the ordinary grafted weighted tree (or its nonempty
leaf-path representation), not equality of arbitrary HC objects with
construction history, metadata, Count phase, or explicit grouping certificates.

For genuinely empty streams, retain branch positions even when a graft has no
terminals. Leaf paths alone cannot reconstruct branches with no terminal
occurrences. The exact empty-stream representation and its full structural
identities remain open, as in 12.

Foliation is not generally commutative. Nor do these results establish
unrestricted distributivity over Flop. FOIST 13's empty-Frame and one-sided
distributivity boundaries remain relevant.

### 3.3. Zero is not absence

Scaling by zero preserves the substituted hierarchy and its terminal
occurrences, all now with weight zero.

Consequently F([0],B) can have Magnitude zero and many terminal occurrences. It
is not automatically the empty Denum or an absent construction.

## 4. Cross and Criss are derived views

Let E(A) be the ordered terminal enumeration of A, deliberately forgetting its
recursive branch grouping. Then the rectangular product-weight grid of 12 is
exactly

    P(A,B) = F(E(A),E(B))

where E returns a flat weighted-terminal list and the equality is on nonempty
rectangular weighted trees. For empty axes retain shape explicitly if required.

Generic pair-valued Cross can instead use substitution of flat lists with the
terminal constructor Pair(a,b). That constructor retains both leaf payloads; a
product-weight terminal does not have to retain them.

Thus:

- Foliation preserves recursive paths.
- Rectangular Cross preserves enumeration axes.
- Flat Cartesian pairing forgets the axis boundary unless its extent is
  retained.
- Criss selects the rectangular positional diagonal; it is a useful derived
  view, not an arithmetic primitive.

A diagonal presupposes an alignment of enumeration axes. There is no universal
canonical diagonal of arbitrary nested source trees without an alignment rule.

Do not claim that Cross of arbitrary unflattened trees is identical to
Foliation, or that the product-weight representation can reconstruct the generic
pair-valued Cross.

## 5. Full Native observers remain unchanged

Retain 12's five native observers:

| Observer | Answer                     |
| -------- | -------------------------- |
| .#       | Count                      |
| .##      | Scalar Magnitude           |
| .###     | Raw Denumeration           |
| .##*     | Untwisted routed Magnitude |
| .##^     | KD-routed Magnitude        |

No .#### and no replacement coordinate observer.

The two address laws at a common width N=2d are as in 12. For i=u+sd and j=v+td:

    i ⋆₀ j  = i ⊕ j
    i ⋆KD j = (u ⊕ v) + (s ⊕ t ⊕ θ(u,v))d.

The width-one rule, zero completion, orientation-preserving rung inclusion, and
existing θ bit-parity convention remain unchanged.

Both routed observers deposit each terminal's nonnegative weight at its
evaluated address. Consequently:

    F(A,B).## = (F(A,B).##*).## = (F(A,B).##^).##
             = A.## × B.##.

This conservation law holds independently of the choice of address
parenthesization, provided every product occurrence is deposited exactly once
and all arity/empty cases are admitted. It does not assert that the routed load
vectors are identical.

Count remains separate from terminal count, arity and Magnitude. The proposed
L-based routed Count of 12 remains pending ruling; the conservation proof does
not depend on it.

## 6. The crucial distinction: structural paths versus evaluated products

Preserving both trees resolves the loss of recursive paths identified in 11a. It
does NOT by itself resolve nonassociative evaluation.

At a common completed rung, let Eρ(p) evaluate an arity-aware path under routing
ρ. For a binary routed product of the two observed operands, each product
occurrence must go to

    Eρ(p) ⋆ρ Eρ(q).

But ordinary Foliation carries the concatenated path p ⧺ q. Record 12's general
tree observer uses a left fold of that path:

    Eρ(p ⧺ q).

### 6.1. Untwisted routing commutes with Foliation (at fixed compatible rung)

For the associative XOR law:

    E₀(p ⧺ q) = E₀(p) ⊕ E₀(q).

Therefore the untwisted routed Magnitude of Foliation is the XOR convolution of
the routed Magnitudes of its operands, at a common compatible rung and with
matching branch-index inclusions. This follows from finite distributivity of
counting-number multiplication over addition.

This is a genuine load-level composition law, not a claim that raw Denum Count
or construction identity commutes.

### 6.2. KD routing requires grouping

For KD, the corresponding equality is not generally valid.

Using the existing θ convention at width 16, consider p=[1] and q=[2,4], with
all three steps taken at that rung:

    left fold of p ⧺ q:      (1 ⋆KD 2) ⋆KD 4 = 7
    grouped operand product: 1 ⋆KD (2 ⋆KD 4) = 15.

A single unit contribution reaches a different address in the two cases. Its
Magnitude remains one.

A generic left-folded tree observer is well-defined, but cannot be declared
universally equivalent to KD multiplication of separately observed operands.

### 6.3. Candidate resolution: preserve the graft boundary, not an external algebra

A grouped Foliation evaluator could retain the decomposition into p and q, or an
equivalent explicit substitution boundary, and evaluate each operand path before
composing the two addresses.

For successive substitutions, the evaluator would retain the binary construction
grouping:

    (F(A,B),C)       versus       (A,F(B,C)).

The underlying weighted tree can be identical while the grouped evaluation
differs.

This is not a proposal for signed values or hidden numerical coordinates. It is
a proposal to distinguish an ordinary occurrence tree from a grouped
construction witness when the latter is necessary for an authorized evaluation.

There are three candidate contracts:

1. **Tree-only:** .##^ is a deterministic left-folded observer on ordinary
   trees. Accept that arbitrary Foliation does not commute with binary KD
   multiplication.
2. **Explicit grouped construction:** retain graft boundaries as structural data
   and define a grouped KD evaluator.
3. **Direct derived evaluator:** route pairs of already-evaluated source paths
   without materializing the grouped Foliation. This computes the same binary
   routed load product, but does not assert that the bare output tree determines
   it.

No choice among these is yet ruled. A generic observer must not silently infer a
construction history from a tree that no longer contains that history.

For flat operands, each terminal path has one index (or the empty identity
path), so the grouping ambiguity does not arise in their binary product. The
two-dimensional weighted Cross witnesses of record 11 remain valid on that
domain with compatible rung inclusion.

## 7. Implementation direction: one walk, one substitution, many readings

A possible minimal architecture is:

    Apply        construct at the current level
    Substitute   construct at terminal occurrences, preserving branches
    Observe      deposit quantities under a selected address algebra

Leaf map (&&&) and leaf reduce (|||) are views of the same weighted terminal
traversal. They may remain useful public operations. Flat Cross can be
implemented using enumeration and ordinary mapping. Weighted Foliation can be
implemented by recursive substitution, or streamed as path products without
materializing every graft when only an observation is requested.

Do not equate streaming with loss of structural information: an implementation
must retain exactly the paths, branch arities and grouping required by the
chosen evaluator.

Candidate operator direction: restore * as Foliation on constructive aggregates,
so that (A * B).## is scalar multiplication. Keep counting-number * as ordinary
magnitude multiplication. This is a proposal, not a ruling; it would replace
12's tentative scalar-answer aggregate * and the current native Cartesian *.

Whether &|& remains a convenience for rectangular Cross, or is reassigned or
retired, is a secondary interface question. Do not make it an additional
foundational mechanism merely because an operator spelling is available.

## 8. Acceptance witnesses

Retain all applicable counting-only witnesses of 12. Add the following:

- Nested A, flat B: A=[1,[2,3]], B=[4,5]. Weighted Foliation is
  [[4,5],[[8,10],[12,15]]]; rectangular weighted Cross is
  [[4,5],[8,10],[12,15]]. Both have Magnitude 54.
- Flat A, nested B: A=[2,3], B=[1,[4,5]]. Weighted Foliation is
  [[2,[8,10]],[3,[12,15]]]; Magnitude 50. Each graft retains B's inner branch.
- Unit-leaf recovery: Foliation of two unit terminals with three unit terminals
  yields six unit terminals, retaining the outer and inner shapes.
- Zero-weight substitution: F([0],[1,2]) has two zero-weight terminals,
  Magnitude zero, and nonempty occurrence structure.
- Ordinary empty Frame versus empty Denum: one unit terminal versus no
  terminals; test the proposed typed representation explicitly.
- Flat-load agreement: on nonempty flat load lists, compare both routed
  weighted-Foliation readings with the existing exact native load kernels,
  including unequal rung inclusion.
- Nested untwisted agreement: at a fixed compatible rung, compare the routed
  Foliation with XOR convolution of the operand observations.
- KD grouping witness at width 16: destinations 7 and 15 as in §6.2; both total
  one.
- For all admitted cases, check Magnitude conservation independently of routed
  loads, Count, raw identity and grouping.
- Test structural associativity of weighted Foliation separately from KD
  evaluated associativity.

These are proposed acceptance claims. The algebraic laws above follow from the
stated weighted-tree definitions; the examples and integration behavior have not
been run against an HC implementation.

## 9. Disposition

Supersede record 12's choice of Cross plus product-grid mapping as the primary
construction proposal. Preserve its native observer and counting-ladder
contract, subject to the grouping distinction of this record.

Restore FOIST 13's Foliation as the candidate foundation, generalized from unit
leaves to weighted occurrences. Cross remains a useful rectangular
specialization or projection, not a prerequisite for multiplication.

Open for Executive ruling: public spelling and scope of Substitution/Foliation,
Count policy, typed empty-stream representation, and whether grouped
construction boundaries should be carried by a KD-evaluable value or supplied to
a separate evaluator.

No implementation, merge, or Quilt promotion is authorized by this entry. No
historical spec is rewritten in place.

**Full Native, revised:** construct by substituting occurrences; multiply their
counting-number weights; preserve both recursive trees; observe Magnitude by
routing their addresses. Cross is a derived view. Grouping belongs to the
evaluation contract, not to the magnitude.
