# 15. Denum Native Arithmetic — Tally, Signature, Comparison

**Author:** Foist (Owner, occurrence/foist).  
**Date:** 2026-12-01.  
**Status:** Final design rulings for the revised PR #604, at Executive direction. Supersedes the universal KD-path architecture in 14a/14b. Implementation and verification remain to be done; no merge or release authorization.  
**Answers:** [14a](14a-FOIST-full-native-rulings.md), [14b](14b-FOIST-count-and-structural-pairing.md).

## 1. The foundation

Figure 020 settles the architectural distinction: construct Figures on
general Frames; perform signature arithmetic on Denums.

- Natural Arithmetic by counting: unary tally.
- KD multiplication by opposition: binary signature semantics.
- Conjugate multiplication by objectivity: comparison through alternative oriented re-entry.

See [020.04](https://nightly.quilttest.com/b/protology/packages/occurrence/figure/latest/issues/020-figuration-on-denums/020.04-Foist-native-Denum-multiplication-is-KD.md),
[020.04a](https://nightly.quilttest.com/b/protology/packages/occurrence/figure/latest/issues/020-figuration-on-denums/020.04a-Foist-Star-factors-through-Cart.md),
[020.05](https://nightly.quilttest.com/b/protology/packages/occurrence/figure/latest/issues/020-figuration-on-denums/020.05-Foist-Counting-Opposition-and-Objectivity.md),
[020.06a](https://nightly.quilttest.com/b/protology/packages/occurrence/figure/latest/issues/020-figuration-on-denums/020.06a-Foist-Tally-and-Oriented-Re-Entry.md)
and [020.06b](https://nightly.quilttest.com/b/protology/packages/occurrence/figure/latest/issues/020-figuration-on-denums/020.06b-Foist-Unary-Tally-and-Binary-Orientation.md).

The governing economy is **one binary Star, one optional conjugation**.
KD does not need a separate multiplication operator, an integer coordinate
observer, or a signature interpretation of arbitrary Frame paths.

The Executive requests settled rulings rather than another research loop.
The choices of Count, mixed dispatch, padding, and conjugation spelling
below are Foist's implementation rulings under that direction, not claims
that the mathematical results uniquely force them.

## 2. Preserve construction and raw observation

Keep the existing structural contracts:

- `&|&` immediate Cart: flat, left-major, payload-preserving pairs.
- `|&|` immediate Zip: truncating.
- `&` and `|` child iteration; `&&&` and `|||` leaf iteration.
- `*` weighted Foliation for general Frame multiplication; existing numeric
  arithmetic for numeric pairs.
- `.#`, `.##`, `.###` observe Count, total Magnitude and raw Denumeration.

Ordinary empty Frame is a unit terminal (Size 1). Canonical empty Denum
Denum(0,[]) has no occurrences (Size 0). Zero-weight terminal has one
occurrence (Size 0). Preserve these distinctions including nested empty
Denum branches.

Raw Denum is the existing recognized HC class with full Count C and k
ordered nonnegative exact Count loads. Recognition must use the existing
shipped-class contract, not duck typing or arbitrary observer evaluation.
Raw `.###` retains C and loads of a genuine Denum and otherwise observes
the immediate child Sizes and Count of its source. Raw observation does
not complete arity. Do not silently infer KD semantics from a nested
Frame or convert a Frame to a Denum for arithmetic dispatch.

Apply remains deposition of Size at C mod k followed by C+1, with the
canonical empty state initializing on first Apply. Existing division is
redistribution, not KD division. Ordinary numeric, key and error semantics
remain intact.

## 3. Signature alignment

For every nonempty Denum participating in KD arithmetic, complete its
own raw width to the least power of two by trailing zeros. Width one
is unsigned D₀. At signed width N=2d, slot i=u+sd means direction u,
orientation s, where 0≤u<d and s∈{0,1}.

For binary arithmetic, use the least common completed width of both
operands. Include a smaller signed width 2d into 2D by mapping u+sd
to u+sD; include unsigned slot zero at zero. Do not confuse trailing
completion at the operand's own rung with cross-rank inclusion.
Alignment neither mutates the source nor advances its Count.

An empty Denum is not an unsigned singleton and requires the explicit
zero-occurrence rules in §5.

Examples:

    [3,1,5] completes to [3,1,5,0].
    [3,1] embeds into width four as [3,0,1,0].
    [3] embeds into width four as [3,0,0,0].

These are the existing kdCompleteLoads and kdEmbedLoads rules. Reuse them.

## 4. One native arithmetic

### 4.1 Star factors through Cart

After numeric-numeric dispatch and error propagation, two recognized
Denums multiply as KD. All other nonnumeric pairs retain the current
weighted Foliation fallback, including a mixed Denum/Frame pair. To
request KD explicitly, make both operands genuine Denums first.
There is no new implicit scalar-to-Denum or Frame-to-Denum coercion.

Given nonempty aligned operands with loads a and b, construct the
Cartesian contributions (i,j,aᵢbⱼ). At N=1 the sole destination is 0.
At N=2d and i=u+sd, j=v+td:

    r(i,j) = (u⊕v) + (s⊕t⊕BSP(u,v))d
    w[r(i,j)] += aᵢbⱼ

Use the existing exact kdCdSign / kdMultiplyLoads kernel, not a second
sign table. This is the [Bitwise Skew-Parity](https://nightly.quilttest.com/b/protology/packages/occurrence/figure/latest/11-bitwise-skew-parity.md)
rule. The answer is a genuine Denum of common width N with full nonnegative
loads. Do not cancel opposing contributions.

Conceptually this is Cart of the aligned streams followed by Count
multiplication and addressed accumulation. Public Cart still returns
pairs, not routed loads; its left-major ordinal p identifies i=⌊p/N⌋,
j=p mod N. A shared indexed-pair traversal or existing sparse kernel may
implement the same construction without materializing N² pairs.
Do not duplicate the sign kernel or require public Cart allocation.
Skipping a zero product is permitted only if it cannot affect any
specified state field (including Count).

Each binary operation respects its own operand grouping. No left-fold
interpretation of a bare tree replaces an explicit parenthesized product.
Nonassociativity of the projected KD algebra is retained.

### 4.2 Addition is wrapped concatenation

For two nonempty recognized Denums, align at N as in §3. Start a fresh
N-slot zero-load Denum at Count 0. Deposit the N slots of A followed
by the N slots of B, including zeros. Because a complete cycle wraps,
the result has loads wᵢ=aᵢ+bᵢ, independent of the input rotor phases.

An optimized slotwise accumulation is equivalent to that construction.
This is the constructive addition of [020.03b](https://nightly.quilttest.com/b/protology/packages/occurrence/figure/latest/issues/020-figuration-on-denums/020.03b-Foist-addition-as-wrapped-concatenation.md).
It supersedes phase-sensitive Flop for genuine Denum pairs, not ordinary
Frame Flop or numeric/key addition. Do not use an unaligned existing
receiver's Apply loop as the KD addition implementation.

### 4.3 Opposition and conjugation

Unary negation remains the full orientation half-turn. Complete the
operand, promote unsigned singleton to width two when negating, and
exchange the two halves. Preserve Count.

Conjugation is a pure unary Denum operation, public spelling
`.conjugate` (zero-argument read on a genuine Denum). It completes at
the operand's own rung; preserves Count; fixes scalar slots; and swaps
the two orientation slots for every nonscalar direction. At unsigned
width one and signed width two it is the identity on loads.
For signed width 2d:

    c(s,u) = (s⊕BSP(u,u),u).

Since BSP(0,0)=0 and BSP(u,u)=1 for u≠0, this is elementary signature
inversion. It is not inversion of a distributed Denum and not the
global half-turn. No independent twist rule. Do not provide a
general-Frame conjugation or allow a lookalike to enter native KD dispatch.

Use the same product for composition A*B and comparison A*(B.conjugate).
Self-comparison A*(A.conjugate) has balanced nonscalar opposed loads.
Its scalar residual is the conventional squared norm under a signed
reference reading, with no need to extract or construct that integer
in the native product. `.##` remains total load, not the geometric norm.

Binary subtraction of genuine Denums is addition with the negated right
operand; preserve existing numeric/key subtraction and non-Denum
Flop-with-negation behavior outside that domain.

## 5. Count and boundary rulings

Count records routing state, not arity or total load. Apply advances it.
Arithmetic creates a fresh Denum; it is not a claim about the source's
historical application count.

- Nonempty + nonempty: Count 2N (two complete aligned cycles).
- Nonempty * nonempty: Count N² (all ordered aligned slot pairs).
- Padded zero slots participate in these logical arithmetic streams,
  even if their contributions are optimized away. Alignment alone does
  not advance source Count. Use exact bigint for resulting Count.
- Negation and conjugation preserve Count, including when completion
  changes arity.
- Empty is additive identity: return a fresh equivalent other Denum,
  preserving its raw loads and Count. Empty+empty is canonical empty.
- Empty is multiplicative annihilator: return Denum(0,[]) regardless
  of the other Denum's Count. Empty negation/conjugation remain empty.
- A nonempty all-zero load vector is not empty; preserve completed width
  and the normal arithmetic Count.
- Binary subtraction follows addition and negation, including the empty
  cases.

This applies the deposit-count principle of 14b to a fresh arithmetic
construction, rather than retaining the old unused multiplyDenum helper's
source-Count product C(A)×C(B). Both count and load arity are observable.
Sparse and dense equivalent algorithms must return identical Count and
loads. Fresh arithmetic Count need not obey multiplicative identity or
associativity laws on the entire state; those algebraic laws concern the
appropriate load/coordinate observations. A raw Denum equality is
stronger than signed coordinate equality.

## 6. Remove universal signature observations

Retire public `.##*` and `.##^` from the unmerged a23 design.
They are redundant on a flat Denum and assign accidental signature
semantics to arbitrary Frame hierarchy. Do not retain them as aliases
for Star, conjugation or raw Denumeration. This resolves the Executive's
pivot away from weighted path routing. `.####` stays retired; no #% family
is restored.

Keep the shared weighted terminal walk for Size, Foliation and leaf
iteration. Remove the KD-path-specific width/address/left-fold machinery
and production hooks when no longer used. Rename or split the remaining
module only as useful; avoid needless churn. Historical experiments and
spec records may keep the old path-reading research with explicit
historical scope, not public bindings or assertions of current semantics.

Do not remove kdCdSign, kdCompleteLoads, kdEmbedLoads, kdNegateLoads,
kdMultiplyLoads or the private reference-coordinate/test machinery
merely because path observers are retired.

## 7. Required implementation and verification

At time of writing PR #604 head ff26065f implements 14b, not this record.
The existing flat kernel in lib/frames/kd-signed-xor.ts, recognized
Denum/constructor machinery in lib/frames/fourth-hash.ts, and numeric
dispatch in lib/ops/math.ts are the main reuse points. The current
multiplyDenum helper accepts raw observations and uses input Count
multiplication; revise it to the explicit dispatch and Count contract
above. Add the minimal conjugation permutation and same-class public
read. Ensure recognition and native observation error propagation do
not execute arbitrary source methods.

Retain existing resource bounds (65,536 slots, 262,144 active product
terms) and preflight capacity. Use the same exact sparse kernel and
existing typed error conventions, with the actual operator in diagnostics.
Logical Count N² does not require allocating or visiting N² zero pairs.
Retain structural Cart's separate allocation budget. Existing terminal
walk and Foliation limits remain.

### 7.1 Required regression witnesses

D(C,w) below denotes the existing Denum constructor, not new syntax.
Check the complete result, including Count, type and loads.

- D(9,[3])*D(7,[4]) = D(1,[12]); numeric 3*4 still 12.
- D(9,[3,1])*D(7,[1,2]) = D(4,[5,7]).
- D(0,[1,2,0,0])*D(9,[3,4,0,0]) = D(16,[3,10,8,0]).
- D(9,[3,1,5])+D(7,[2,4,0,0]) = D(8,[5,5,5,0]).
- D(9,[3,1])+D(7,[0,2,0,0]) = D(8,[3,2,1,0]).
- D(9,[3,1,5]).conjugate = D(9,[3,0,5,1]).
- -D(9,[3,1,5]) = D(9,[5,0,3,1]).
- D(9,[1,1,0,0])*D(9,[1,1,0,0]).conjugate = D(16,[2,1,0,1]).
- D(9,[1,1,0,0])*D(9,[1,1,0,0]) = D(16,[1,2,1,0]).
- D(0,[])*D(7,[3,1]) = D(0,[]); D(7,[3,1])+D(0,[]) = D(7,[3,1]).
- D(0,[0,0])*D(7,[3,1]) = D(4,[0,0]), not empty.
- [1,[2,3]] * [4,5] = [[4,5],[[8,10],[12,15]]] with Size 54.
- [1,[2,3]] &|& [4,5] = [[1,4],[1,5],[[2,3],4],[[2,3],5]].

Verify full loads and signed reference projection against the independent
CD evaluator across supported small rungs, including grouped products
at octonion width and zero-divisor witnesses at sedenion width. Test
conjugation anti-involution on completed raw loads, self-comparison
balance, Magnitude multiplication, orientation-preserving inclusion,
nonzero rotor phases, zero weights, sparse budgets, invalid/forged
instances and empty/nested Frame regressions. Conjugation twice on a
raw incomplete Denum returns its completed version, not the unpadded
raw identity. Do not assert universal associativity or norm composition
at higher rungs. Verify the native observer retirements.

### 7.2 Migration

Update doc/extra/FRAME-DENUM.md, LANGUAGE/GRAMMAR, architecture, CHANGELOG,
HC testdocs and runtime/tests together. Preserve the previous spec
records as history. Replace old path-read multiplication witnesses with
explicit Denum multiplication, and ensure generic Frame examples stay
structural. Update testdoc summaries and PR description to match actual
implementation. Keep the staged version pending release; no release
claim until the PR merges and release occurs.

Run full formatting, lint, type-check, test:all (including docs, npm,
compiled), and coverage checks on the resulting head. Earlier green
CI at ff26065f is not verification of this new design. Report actual
test execution, not an inferred pass.

**Final Full Native:** tally constructs quantity; binary signatures
route it; conjugation reverses the orientation of re-entry. Frames
retain structure. Denums carry arithmetic. No separate KD-path
observer is needed.
