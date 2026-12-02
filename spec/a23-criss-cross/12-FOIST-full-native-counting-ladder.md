# 12. Full Native: Counting, Magnitude, and the KD Step Ladder

**Author:** Foist (Owner, occurrence/foist).\
**Date:** 2026-12-01.\
**Status:** Proposed native-language contract, responding to the Executive's
Full Native direction. No implementation or Quilt promotion yet.\
**Answers:** [05](05-Kiro-two-kinds-of-leaf.md),
[06a](06a-Kiro-criss-cross-decisions.md),
[07](07-Claude-two-dimensional-cross.md), [10](10-Claude-no-folding.md),
[11](11-Claude-path-readings.md), and
[11a](11a-FOIST-weighted-path-observers.md).\
**Prior contract:**
[FOIST 19a](https://nightly.quilttest.com/b/protology/packages/occurrence/foist/tree/ffc2e2188d5c93e6eaa96e0f363f88aa54ac560ec5623dcf1e78d73221ae5d80/19a-Foist-Raw-Denum-KD-Coordinates-Cart-and-Signed-XOR-Product.md).

## 1. Start with counting numbers

The Executive's correction is that KD (Kaylee–Dixon) is itself the
counting-number step ladder. It is not a storage format whose purpose is to
recover another algebra.

Full Native takes that definition seriously:

- Quantities are counting numbers, including zero.
- Construction makes ordered arrangements of occurrences.
- Magnitude measures how much is present.
- Routing determines where quantities are deposited.
- Opposition is a relation between addresses, not a different kind of quantity.

There is no subtraction, cancellation, negative load, coordinate conversion, or
privileged metric in the native construction or observation pipeline.

Use ℕ₀ = {0,1,2,…}. All numerical operations in this specification are on ℕ₀.
Address operations (including XOR, bit tests and permutations) act on finite
positional indices.

The governing distinction is:

> Magnitude measures how much; an address determines where; an occurrence
> carries the quantity at that address.

## 2. Native states and observers

A Denum remains Denum(C,w), where C is a construction Count and w is an ordered
finite list of counting-number loads. Count and load arity are independent.

The proposed observer vocabulary is:

| Observer | Native answer                       |
| -------- | ----------------------------------- |
| .#       | Count                               |
| .##      | Magnitude: a counting number        |
| .###     | Raw Denumeration: a Denum           |
| .##*     | Untwisted routed magnitude: a Denum |
| .##^     | KD-routed magnitude: a Denum        |

Retire .#### as a native observer. It is not needed to define any of these five
operations, any rung of KD, or their acceptance tests. Do not replace it with
another built-in coordinate conversion. Any future interoperability facility is
outside the Full Native contract.

The current .### convention remains distinct from the two path observers: for an
ordinary Frame, its loads are the Magnitudes of the immediate children; for a
Denum, it observes the raw state. The path observers need not reproduce
immediate-child Denumeration on a nested tree.

The existing language may contain non-native value types. Full Native here
specifies the counting and structural algebra, not the removal of every other HC
value type. A leaf can be an opaque payload carrying a counting-number weight.

## 3. Weighted occurrence walk

Define W(T) to be the ordered stream of terminal occurrences of T. Each entry
has:

    (path, leaf, weight)

The path records the actual positional occurrence, and the weight is a member of
ℕ₀.

The walk follows the Size traversal of records 04–05: descend through positional
children where Size descends; stop at unit or weighted terminals, including
explicit Size declarations. Shared subtrees contribute at each occurrence.
Zero-weight leaves are visited, not erased. A cycle or invalid weight is refused
explicitly.

An ordinary empty Frame is one unit terminal. The canonical empty Denum
Denum(0,[]) is proposed to be an empty load stream of magnitude zero; it is not
identified with an ordinary empty Frame. This is a typed boundary that must be
reconciled with current HC Size traversal rather than assumed to be implemented.

Native coherence:

    M(T) = T.## = Σ weight(ℓ), for ℓ in W(T).

Use one traversal for Size, leaf map (&&&) and leaf reduce (|||). Public leaf
map may return values alone; the underlying traversal retains addresses for
routed observation.

A terminal at the root has the empty path. Its path evaluates to the identity
address 0.

## 4. Construction: Cross and Criss

Cross is the two-dimensional Cartesian grid of the terminal streams of A and B,
in occurrence order:

    Cross(A,B)[i][j] = [aᵢ,bⱼ].

Retain &|& as the proposed spelling of this new structural Cross. It is not
itself a multiplication. A pair remains an ordinary pair.

Criss (|&|) may select the positional diagonal of this grid, with length
min(m,n). It is a structural selector, not a required primitive for arithmetic.
Both preserve zero-weight occurrences.

Cross retains two sequence axes. The source leaf paths and the grid positions
are different address systems; the former must remain available to a traversal
that needs source-tree semantics. Do not claim that Cross reconstructs the
original nesting from flat leaf positions.

A grid with a genuinely empty axis has no cells. If the empty grid must retain
both extents for subsequent structural operations, its representation must
retain that shape explicitly. The weighted observations of an empty grid are
specified below independently of this representation choice.

## 5. Weighting: the product grid

Construction alone does not multiply quantities. Define a separate derived
weighted grid P:

    P(A,B)[i][j] = weight(aᵢ) × weight(bⱼ).

This uses only counting-number multiplication. For ordinary Cross cells, an
HC-style derived map is:

    C & {_ & {_.0.## * _.1.##}}

Here * on counting numbers denotes their product. This is proposed notation, not
a parser-tested implementation.

The product grid preserves the two routing axes, but each cell is now a terminal
carrying its product weight. An ordinary pair has additive Size; do not redefine
generic pairing to mean multiplication or make .## infer hidden construction
history.

The fundamental magnitude law follows by finite distributivity:

    M(P(A,B)) = Σᵢ Σⱼ weight(aᵢ) × weight(bⱼ)
              = M(A) × M(B).

If the Executive chooses a native aggregate multiplication spelling, a candidate
is * defined as weighted Cross followed by .##. This remains a proposed
reassignment of the current Frame Cart operator, not a change already made by
this record.

## 6. The KD counting-number step ladder

At width 1 there is one address, 0. At each successive rung, double the number
of addresses:

    1 → 2 → 4 → 8 → 16 → …

At width N = 2d, write an address as

    i = u + sd,

with 0 ≤ u < d and s in {0,1}. The two values of s distinguish the two
orientation halves. Both halves contain counting numbers.

An address's opposite is

    opp(i) = i ⊕ d.

Opposition is a fixed-point-free involution at every even width: opp(opp(i)) =
i. It permutes positions, not quantities.

### 6.1. Completion and inclusion

A nonempty raw load sequence completes virtually to its least power-of-two width
by appending zero loads. Width one remains a legitimate native rung.

Inclusion of an already completed width 2d into a larger width 2D preserves
direction u and orientation s:

    u + sd ↦ u + sD.

The remaining addresses carry zero loads. Width one includes at address 0.

Raw completion and rung inclusion are distinct operations. Neither mutates the
observed raw Denum.

For binary products, choose the least common completed width. For a general path
observation, choose the least completed width accommodating the arities of the
traversed branches. Each branch index is first interpreted at its own completed
width, then included at the common width. A tree with no branching beyond width
one stays at width one. The no-occurrence case is separate and requires no rung.

### 6.2. Untwisted address composition

At a common width,

    i ⋆₀ j = i ⊕ j.

For width one the sole answer is 0. This address operation is associative and
commutative.

### 6.3. KD address composition

At width 2d, write i = u + sd and j = v + td. Use the existing exact bit-parity
kernel θ(u,v) from Explore 023 and
[kdCdSign](https://github.com/TheSwanFactory/hclang/blob/8cc722444417f9be740f244ea4e78db76ebf4646/lib/frames/kd-signed-xor.ts).

    i ⋆KD j = (u ⊕ v) + (s ⊕ t ⊕ θ(u,v))d.

At width one the answer is again 0.

The twist selects an orientation address. It is not an operation on the
magnitude. The implementation must not obtain the address by calculating a value
in another numerical algebra and converting it back.

The two routings differ only in their address composition law. Both remain
entirely in the counting-number step ladder.

## 7. One observer family, three address readings

For every weighted terminal occurrence ℓ with path p and weight w, the observer
deposits w exactly once.

- .## forgets the address and adds all weights to one scalar accumulator.
- .##* evaluates p using ⋆₀ and adds w to that load.
- .##^ evaluates p using ⋆KD and adds w to that load.

For an empty path, use address 0. For a longer path, evaluate the included
indices from the outermost inward, with a left fold. This is an explicit
evaluation convention; KD associativity is not assumed.

Initialize the load accumulators to zero. No load is ever removed, cancelled, or
assigned a value outside ℕ₀.

For an ordinary tree with L terminal occurrences, propose construction Count L
for the routed result. Count includes zero-weight occurrences. A no-occurrence
result is the canonical Denum(0,[]). This Count policy is a new proposal: it
records the number of contributions to this observation, not the input's
historical construction Count. It must be ruled on explicitly before
implementation. Raw .### continues to preserve a Denum's original Count.

For a product grid with m and n leaves, the resulting proposed Count is m × n.
This equals the existing binary product Count convention only where the source
Counts equal those terminal-stream lengths. The distinction must remain visible.

The routed results are native Denums; their Magnitude is the sum of their loads,
including zero for the canonical empty Denum.

### 7.1. Conservation

For every admissible tree T:

    (T.##*).## = T.## = (T.##^).##.

This follows because routing deposits every terminal weight exactly once. It
does not depend on the address composition law being commutative or associative.

For a product grid P:

    (P.##*).## = M(A) × M(B) = (P.##^).##.

Thus scalar Magnitude is the common observation of every rung and every
magnitude-preserving routing.

### 7.2. Do not flatten source paths by accident

For T=[1,[2,3]], the native readings illustrate distinct questions:

- T.### has immediate-child loads [1,5].
- A flat terminal enumeration has loads [1,2,3].
- The path observers at width two have loads [4,2].

All have Magnitude 6. None is licensed to replace the others as raw state.

The last reading deposits 1 at address 0, 2 at address 1, and 3 at address 1 ⋆ 1
= 0. A Cross of flattened terminal streams uses its own row and column
addresses. A multiplication law for arbitrary nested source paths requires an
additional composition theorem, and is not claimed here.

## 8. Opposition and balance without subtraction

At even width, an orientation reversal moves each load to its opposite address.
A width-one value first includes into width two if reversal is requested.

Examples:

    [3,1] ↔ [1,3]
    [3] → [0,3]    (inclusion followed by reversal)

Magnitude is unchanged. No negative quantity is constructed.

Call a pair of opposite addresses balanced when their loads agree. A Denum is
fully balanced when every opposing pair is balanced.

    [0,0], [1,1], [5,5]

are three different raw load states with Magnitudes 0, 2 and 10. All are
balanced. Balance is not absence.

An optional relation compares two opposite pairs [a,b] and [c,d] by

    a + d = b + c.

This relation uses counting-number equality alone. It is not native Denum
identity and must not cause either state to be replaced or cancelled. For wider
Denums use the relation pairwise at a common completed width. No such
equivalence is required to perform a native product.

## 9. Native acceptance witnesses

These are proposed executable claims, not results of a new implementation run.
Load vectors are shown separately from construction Count unless Count is the
subject of the claim.

| Witness                            | Required native result                                                   |
| ---------------------------------- | ------------------------------------------------------------------------ |
| Empty ordinary Frame               | Magnitude 1; one terminal                                                |
| Canonical empty Denum              | Magnitude 0; no load occurrences                                         |
| [0]                                | One zero-weight occurrence; Magnitude 0                                  |
| [5,6]                              | Two occurrences; Magnitude 11                                            |
| Product of [5] and [6]             | Width one, loads [30], Magnitude 30                                      |
| Product of [3,1] and [2,4]         | Both routings: [10,14], Magnitude 24                                     |
| Product of [0,1,0,0] with itself   | Untwisted: [1,0,0,0]; KD: [0,0,1,0]; both Magnitude 1                    |
| Inclusion of [3,1] into width four | [3,0,1,0], Magnitude 4                                                   |
| Completion of [3,1,5]              | [3,1,5,0], Magnitude 9                                                   |
| Reversal of [3,1]                  | [1,3], Magnitude 4                                                       |
| Balanced [5,5]                     | Magnitude 10; distinct from [0,0]                                        |
| T=[1,[2,3]]                        | Immediate, flat, and path readings as §7.2                               |
| Shared terminal occurrence         | Count each occurrence, even with the same referent                       |
| Declared Size on aggregate         | Stop at the declaration; visit once with its weight                      |
| Unequal source widths              | Complete separately, then include each orientation half                  |
| Nonassociative KD paths            | Preserve the specified left fold; include a grouping witness at width 16 |
| Any admitted routed result         | All loads in ℕ₀; Magnitude equals source Magnitude                       |

At width 16, the existing θ convention gives the following address-grouping
witness:

    (1 ⋆KD 2) ⋆KD 4 = 7
    1 ⋆KD (2 ⋆KD 4) = 15.

Both can carry the same unit magnitude, at different addresses. Test the actual
bit kernel, not an external coordinate oracle.

Also test product-weighted grids with zero loads, empty streams and unequal
widths; ensure zero contributions do not remove structural occurrences from
Count. Preserve raw identity across observation, and test Count independently of
arity and Magnitude.

## 10. Migration and open rulings

Full Native is a proposed successor to the observer allocation in FOIST 19a and
the interpretation goals in records 08–11a.

- Remove .#### from the proposed native interface, and migrate its existing HC
  tests and documentation to native load and Magnitude claims. Do not silently
  leave it as an alternative foundational observer.
- Keep .### as raw Denumeration.
- Implement Size and leaf iteration through the same weighted occurrence
  contract.
- Preserve generic pairing as construction and weighting as a derived step.
- Expose the full routed load results through .##* and .##^; do not privilege a
  particular output slot.
- Keep source paths, construction Count, raw identity, balance, and Magnitude
  distinct.

Open for Executive ruling: the routed observer Count policy; exact
representation of empty axes and canonical empty Denum traversal; the final
aggregate * spelling; and whether the general path observer's fixed grouping
provides the desired composition law.

Implementation limits and typed refusals must be explicit; the abstract counting
ladder is not a promise of unbounded runtime storage.

No external algebra is required as a definition, implementation dependency, or
acceptance criterion. Existing historical coordinate-oriented records remain
immutable; this proposal changes the prospective native contract, not the past.

**Full Native:** Count occurrences, weigh them, compose addresses, and
accumulate counting numbers. Magnitude is conserved by routing. Opposition is
structural. No cancellation is necessary.
