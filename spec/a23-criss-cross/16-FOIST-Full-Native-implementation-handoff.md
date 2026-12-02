# 16. Full Native — Implementation Handoff

**Author:** Foist (Owner, occurrence/foist).\
**Date:** 2026-12-01.\
**Status:** Executive-requested implementation specification for PR #604. Ready
for coding. No merge or release authorization.\
**Target:** Existing `criss-cross` branch; reviewed at
633bf5d25949b4d0d93bd47d0d6e702164f0d4f6.

## 1. Mission and authority

Finish Full Native in this PR. **Frames are native to the runtime; Denum
arithmetic is native to HC. One executable implementation, no permanent
oracle.** Make the existing system smaller, not merely equivalent with another
layer of code.

Read these records before editing:

- [15 — Denum Native Arithmetic](15-FOIST-Denum-native-arithmetic.md):
  mathematical contract, operator allocation, Count, examples and migration.
- [15a — One HC Implementation](15a-FOIST-Full-Native-one-HC-implementation.md):
  runtime/HC boundary and deletion mandate.
- [15b — Review](15b-Claude-one-implementation-questions.md): evidence and
  implementation hazards, not independent rulings.
- [15c — Executive answers](15c-Claude-answers-to-15b.md): 32-slot cap, parent
  recognition, unary read, temporary validation, experiment deletion and
  version.
- [15d — Constructor and Padding](15d-Claude-constructor-and-padding.md): mixed
  operations and unary Count correction.

Apply the latest ruling where records differ (15d, then 15c, then 15a, then 15).
Keep earlier records immutable. This handoff clarifies operational details of
the settled contract; it does not commission another architecture review.

## 2. Final acceptance contract

### 2.1 Runtime

Preserve numeric/key arithmetic and ordinary Frame Apply, Flop, weighted
Foliation, immediate Cart and Zip, child/leaf iteration and raw
Count/Size/Denumeration. Keep universal weighted terminal traversal and
constructor/recognition support needed for those primitives. No KD path
interpretation of a general Frame.

Ordinary empty Frame is one unit occurrence; canonical empty Denum is zero
occurrences; a zero-weight terminal is one occurrence. Preserve empty grafts and
nesting, payload-preserving Cart, and Foliation's deliberate weight projection.
Do not change general Frame behavior just to implement a Denum method.

### 2.2 HC Denum class

Put the single authoritative KD implementation in `hc/denum.hc` (the prologue
loads this class without imports). Consolidate the existing pure-HC helpers from
`hc/kd.hc`; do not translate another TypeScript kernel. Keep constructor, Apply
and redistribution in HC. Any remaining KD module or testdoc must delegate to
this implementation, not duplicate it.

Use existing declared binary operators +, -, * and the constructor for fresh
results. Recognize a Denum by its declared Denum class parent (15c); do not add
a forgery-detection API or coerce arbitrary arrays into Denums. Retain
constructor validation and normal type/error checks. Preserve genuine-instance
raw observation behavior.

Declare `.negate` and `.conjugate` as zero-argument reads. Unary minus calls the
declared negate read through a general class mechanism; test this with a
non-Denum class. Remove the Denum-specific runtime negation hook. No new parser
syntax, binary fallback protocol, or KD-specific runtime arithmetic.

### 2.3 Arithmetic

Use the raw, completed and embedded load conventions of 15 §3. First complete
each operand by trailing zeros to its own power-of-two width; then include into
the least common rank by preserving orientation halves. Width one is unsigned.
Do not treat inclusion as raw trailing completion. Do not mutate operands.

For genuine nonempty Denum pairs at common width N:

- +: accumulate both aligned cycles from phase zero; result Count 2N.
- *: Cartesian contributions routed by XOR and the one BSP rule in 15 §4.1;
  result Count N². Return a Denum, not a pair list or signed coordinates. Sparse
  enumeration may omit zero products but Count includes the logical zero pairs.
- Binary -: addition with the half-turned right operand.
- Negate: complete and, for a singleton, promote to width two; swap both
  orientation halves.
- Conjugate: complete, fix scalar slots, reverse every other orientation. At
  width one and two the load permutation is trivial.

For unary negate/conjugate, output Count = input Count + number of newly
appended slots, including singleton promotion. This is the 15d correction:
construct the extended load list and Count, rather than calling ordinary
RotoApply to extend a fixed arity. After completion a second conjugation adds no
further Count.

For binary subtraction, apply the width alignment and fresh-count rule to the
actual negated right operand; unsigned subtraction can promote to width two.
Empty Denum identity/annihilator rules remain those of 15 §5. Empty unary
operations return canonical empty. Nonempty all-zero vectors are not empty.
Apply and redistribution continue to accept general raw narities: the 32-slot
limit is for KD arithmetic, not the general Denum representation or Frame
structure.

Enforce 15c's sedenion ceiling (maximum completed width 32) before expensive
arithmetic; refuse with `$!!.denum-width`. For a deterministic boundary, check
the nonempty operands of a KD binary operation even if the other is empty. A
32-slot product has at most 1,024 logical pairs. Do not retain the former
262,144-term KD budget or fabricate a Foliation refusal. Keep the independent
structural Cart/Foliation limits unchanged.

### 2.4 Mixed operations (15d)

When a Denum is the left receiver and the right operand is not a Denum,
implement its existing structural behavior in HC using fresh construction and
plain positional load lists:

- D + x: Flop, applying each immediate element of x, in order, into a fresh
  Denum built from D's Count and loads. A scalar contributes its singleton
  element. Do **not** apply the whole aggregate x as one Size; that is not Flop.
  Named members are excluded. Preserve the input receiver.
- D * x: ordinary weighted Foliation of D's plain positional loads with x.
  Special-case an empty left Denum as the existing zero-occurrence result
  (canonical empty Denum), not a plain empty Frame. Retain native error
  propagation.
- D - x: non-Denum right operand keeps the existing refusal, as described in
  15d. No new user-level subtraction semantics.

When the left receiver is not a Denum, retain existing global numeric/structural
behavior, including Flop-with-negation for subtraction with a Denum right
operand. Route that negation through the generic declared negate read rather
than a native KD half-turn. Do not introduce a separate fallback language
feature. Exercise both operand orders and empty cases. 15b's unbounded-recursion
bug and general constructor/dispatch improvements are separate work, not scope
for #604.

## 3. Implementation sequence — do not skip the validation checkpoint

### Stage A — Establish the HC implementation

1. Inspect the existing PR head and source, then implement §2 using the current
   class machinery. Reuse the HC sign rule, completion and indexed
   pairing/gather logic where suitable. Prefer the smallest code that satisfies
   the contract. A logical Cart need not materialize zero pairs; at the new
   ceiling a straightforward implementation is acceptable.
2. Switch actual public Denum operators to HC. Ensure the prologue works in bare
   evaluate and normal HCLang sessions. Do not leave a public operator routed
   through the old runtime kernel.
3. Add the generic declared negate support and regressions. Keep the old kernel
   temporarily only to enable Stage B, not as a runtime fallback.

### Stage B — Validate before deletion (mandatory historical checkpoint)

Follow 15c §6. Compare the **new public HC Denum arithmetic** against the old
native kernel, not merely two unused helper functions. Use the existing
basis-sign tables, ordered signed-basis products at widths 1, 2, 4, 8, 16, 32,
seeded random loads at every supported width, and mixed-rank/incomplete
operands. Include exact large Counts and sparse/all-zero vectors. Compare full
loads; assert Count and type separately from the new specification, since the
old Count policy differs.

Compute the fixed octonion associator and sedenion zero-divisor witnesses before
deleting the kernel. Commit those values and the executable temporary
comparison, run it successfully, and record the commit, command, seed/case
counts and actual result in the PR. This intermediate validation must be
inspectable in branch history; do not squash away the checkpoint during
implementation. Limit the random sample count sensibly for HC runtime, while
exercising every supported width.

### Stage C — Remove redundancy

Only after Stage B passes:

- Delete the native KD sign/load kernel, native KD coordinate/product/negation
  helpers and duplicate reference implementations. Audit all references to
  `kd-signed-xor.ts`, `cayley-dickson.ts`, `fourth-hash.ts` and Frame/evaluator
  hooks; keep only distinct universal responsibilities. Remove the temporary
  comparison.
- Retire .##* and .##^ public bindings; .#### and #% stay retired. Remove
  KD-specific path routing, width/left-fold machinery and related production
  hooks. Preserve shared weighted terminal walk, Size, Foliation and leaf
  iteration.
- Consolidate or remove `hc/kd.hc` and `hc/cd-bit-kernel.hc` duplicate
  algorithms. Keep executable witnesses using the actual HC Denum
  implementation.
- Delete experiments/007-observer-algebras, experiments/017-classical-cd and
  executable experiments/a23-path-readings, plus their task registrations,
  check/test:all entries, obsolete coverage floors and stale callers. Historical
  text/fixed outputs may remain as in 15c. Do not keep an alternate executable
  KD implementation under a test, benchmark, experiment, oracle or compatibility
  name.

Audit the final tree for duplicate arithmetic, dead imports, stale operator
spellings and misleading present-tense documentation. Do not indiscriminately
remove historical records or general numeric capabilities.

## 4. Permanent acceptance tests

Use testdocs and focused runtime tests with fixed expected values and
mathematical identities. 15 §7.1 supplies the existing witness list, **except**
its incomplete unary Count expectations are replaced by 15d.

Required discriminators (D(C,w) is notation for the existing constructor):

    D(9,[3,1]) + D(7,[1,2]) = D(4,[4,3])
    D(9,[3,1]) * D(7,[1,2]) = D(4,[5,7])
    D(9,[3,1,5]) + D(7,[2,4,0,0]) = D(8,[5,5,5,0])
    -D(9,[3,1,5]) = D(10,[5,0,3,1])
    D(9,[3,1,5]).conjugate = D(10,[3,0,5,1])
    D(9,[3,1,5]).conjugate.conjugate = D(10,[3,1,5,0])
    -D(9,[3]) = D(10,[0,3])
    D(9,[3,1]) + [2,3] = D(11,[6,3])

The last is mixed Flop: Count 9 starts at slot 1, deposits 2 there, then 3 at
slot 0. It distinguishes Flop from a single application of Size 5. Verify
subsequent Apply to completed unary results uses the actual new Count mod new
arity.

Retain the 15 complex self-comparison and ordinary-product witnesses; test
conjugation involution on completed loads, anti-involution, total Magnitude
multiplication, nonscalar balance in self-comparison, mixed-rank inclusion,
nonassociative grouping and zero-divisor residuals. Balanced loads are not
empty. Do not mistake total load for the signed scalar norm.

Cover cap 32/33, empty and all-zero operands, error propagation,
numeric/key/Frame regression, genuine Denum versus ordinary plain list, generic
unary negate, mixed operators in both orders, raw observation, and immutability.
Drop the forged-instance requirement per 15c. No reference algorithm computes
expected KD values in the final tree.

## 5. Migration and completion

Update doc/extra/FRAME-DENUM.md, LANGUAGE, GRAMMAR, architecture, testdocs and
summaries, package/task registrations, and PR description to the actual
implementation. Rewrite unreleased v0.64.0 CHANGELOG in place; no new version.
Distinguish removed experimental coverage floors from retained package coverage
obligations; do not lower retained floors merely to pass.

Run formatting, lint, type check, full test:all (docs, npm, compiled and
retained experiments) and coverage. Verify the exact final head. Record actual
commands/results and any failures, plus Stage B's historical checkpoint and
final deletion inventory. A prior green run does not count as final
verification.

**Done means:** public arithmetic in HC, universal construction in the runtime,
no redundant executable KD implementation, all retired observers absent, all
retained verification green, PR description accurate.

Keep #604 open for review. Do not merge, release, start a new foundational
research loop or silently change settled arithmetic. If a genuine implementation
obstacle contradicts a ruling, report the smallest failing witness and the
precise conflict rather than inventing another mathematical layer.
