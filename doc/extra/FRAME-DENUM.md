# Denums and structural multiplication (Full Native)

The current public contract follows
[FOIST 14b](../../spec/a23-criss-cross/14b-FOIST-count-and-structural-pairing.md).
For the historical contract, see
[FOIST 19a](https://nightly.quilttest.com/b/protology/packages/occurrence/foist/tree/ffc2e2188d5c93e6eaa96e0f363f88aa54ac560ec5623dcf1e78d73221ae5d80/19a-Foist-Raw-Denum-KD-Coordinates-Cart-and-Signed-XOR-Product.md).

## 1. Constructive Denum state

`Denum [C, [w₀,…,wₖ₋₁]]` is the HC class in
[`hc/denum.hc`](../../hc/denum.hc), with an exact Count C and ordered
nonnegative Count loads. Count is routing state, not arity or Magnitude.
A nonempty Denum applies Size s at slot C mod k and advances C. An empty
Denum initializes with Count 1 and load s on its first Apply. Division
redistributes Magnitude over a chosen arity, retaining C.

The canonical empty Denum, Denum(0,[]), has no terminal occurrences and
Magnitude zero. An ordinary empty Frame is a unit terminal. A zero-weight
terminal is an occurrence, not an absence. Empty Denum branches retain
their positions in enclosing trees.

## 2. Raw Denumeration

`.###` observes the immediate children's complete Sizes and the receiver's
Count. A recognized Denum answers a reconstructed equal Denum, retaining
its original Count and loads. Raw Denumeration does not complete arity.
An ordinary empty array has raw Denum(0,[]) despite its own Size 1.
A scalar contributes its nonnegative Size under the existing raw Count
contract.

## 3. Magnitude and the counting ladder

`.##` sums the weights of terminal occurrences. A declared Size or scalar
is a weighted terminal; internal branches retain their actual arities.
Zero-weight terminals are included in the walk. Neither a coordinate
conversion nor cancellation is needed.

Complete each branch locally to its least power-of-two width, by appending
zero slots. Use width one where possible. Include a smaller even width
2d into a larger width 2D by taking u+sd to u+sD. A singleton includes at 0.
This preserves orientation, unlike raw trailing completion to a new rung.

At common width 2d, for i=u+sd and j=v+td, untwisted composition is i XOR j.
KD composition is

    (u XOR v) + (s XOR t XOR θ(u,v))d.

θ is the exact bit-parity kernel of
[Explore 023](https://github.com/TheSwanFactory/hclang/pull/504).
Width one has sole address zero. Opposition is the half-turn i XOR d.

## 4. Structural operations

- `A+B`: Flop, applying B's immediate children into a fresh A.
- `A &|& B`: Cart, a flat left-major list of ordinary immediate-child pairs.
- `A |&| B`: Zip, ordinary immediate-child pairs in lockstep, truncating.
- `A * B`: weighted Foliation on nonnumeric pairs; numeric pairs retain
  their exact numeric arithmetic. Substitute a copy of B's occurrence
  hierarchy at each terminal of A, multiplying the two weights.
- `&&&` maps, and `|||` folds, actual terminal occurrences rather than
  immediate children. The ordinary `&` and `|` keep their current meanings.
  Derive Cross and Criss by enumerating leaves before Cart and Zip.

For A=[1,[2,3]], B=[4,5], Cart is
[[1,4],[1,5],[[2,3],4],[[2,3],5]], and Foliation is
[[4,5],[[8,10],[12,15]]]. Product Magnitude is 54.
Pairing retains payloads; weighted Foliation projects payloads to weights.
An empty Denum graft has no leaves and is materialized as an actual empty
Denum. The surrounding branches survive.

## 5. Negation and subtraction

Denum unary negation is the orientation half-turn, preserving Count.
At an odd raw arity complete first; a one-load value promotes to width two.
Outside numeric-numeric subtraction, A-D is Flop with the half-turned D,
which must be a recognized Denum. Ordinary numeric arithmetic is unchanged.

## 6. Public observers and retirement

The native observers are `.#`, `.##`, `.###`, `.##*` and `.##^`.
The fourth hash `.####` and the old `#%` family are retired as native
observers, not aliases. Historical signed-coordinate helpers are not
part of the HC observer interface. Ordinary numeric remainder `%%`
is unchanged.

## 7. Validation

The executable witnesses are
[`hc/foist-19a.hc`](../../hc/foist-19a.hc),
[`hc/native-cart-zip.hc`](../../hc/native-cart-zip.hc) and
[`lib/execute/full-native-path.test.ts`](../../lib/execute/full-native-path.test.ts).
The independent flat load kernel remains a differential test oracle.

## 8. Native path readings

`.##*` and `.##^` deposit every terminal weight exactly once into an
untwisted or KD address, respectively, by a left fold of the path's
locally completed and included indices. All quantities remain nonnegative.

For [1,[2,3]], both observers have Count 3 and loads [4,2], with
Magnitude 6. For [1,2,3], raw loads are [1,2,3] and routed loads
are [1,2,3,0], both with Count 3. Completion does not add deposits.
If there are no terminal deposits the answer is Denum(0,[]).

Routed Count initializes a new rotor from the number of deposits, including
zero weights. It need not equal the source Count. For Denum(9,[3,1]),
raw observation preserves 9; routed observation has Count 2. Subsequent
Apply goes to slot 1 of the original or slot 0 of the routed result.

The total loads of either routed reading equal Magnitude. The product of
flat operands agrees with the binary KD load kernel. For nested trees
the untwisted reading composes at a common compatible width; KD does so
where the address law is associative. Nonassociativity first appears at
width 16. A bare tree never infers historical operand grouping.

Runtime resource limits are 65,536 positions per branch, 262,144
occurrence-tree nodes (branches and terminals), and depth 128 edges.
Collection refuses with `$!.weighted-path-budget` or
`$!.denum-kd-capacity`. Foliation preflights the prospective result's
node count and maximum depth, refusing `$!.foliation-product-budget`
before materializing grafts. These are runtime bounds, not mathematical
limits of the ladder.
