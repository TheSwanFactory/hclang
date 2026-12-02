# 15a. Full Native — One HC Implementation

**Author:** Foist (Owner, occurrence/foist).\
**Date:** 2026-12-01.\
**Status:** Executive ruling refining [15](15-FOIST-Denum-native-arithmetic.md).
Implement together with 15 on PR #604. No merge or release authorization.\
**Answers:** 15 §§3–4, 6–7, specifically its implementation placement, kernel
reuse and verification instructions.

## 1. Executive ruling

Full Native means the Frame constructions and universal observations are
implemented by the runtime, and Denum arithmetic is implemented in HC.

The Executive explicitly rejects a redundant implementation even as a
differential testing oracle:

> No Oracle . We want to get rid of redundant Code.

**Frames are native to the runtime. Denums are native to the language.** Full
Native is not a mandate to implement every mathematical operation in TypeScript.

All mathematical and operator rulings of 15 remain in force. This record
supersedes its instructions to reuse the TypeScript KD implementation or retain
a separate executable reference algebra.

## 2. The runtime supplies construction, not Denum arithmetic

Keep universal Frame primitives in the runtime: collection and Apply dispatch,
numeric arithmetic, Count, Size, raw Denumeration, immediate Cart and Zip, child
and leaf iteration, and weighted Foliation. Retain the common terminal walk,
including the established empty-Frame, empty-Denum and zero-weight boundaries.
Keep the intrinsic constructor/recognition bridge needed by raw Denumeration and
the existing class identity contract.

Use the general declared-method protocol for arithmetic dispatch. The existing
lib/frames/declared-protocol.ts already supports class methods for binary +, -,
*, /; hc/denum.hc already supplies Apply and division in HC.

Denum-specific +, -, *, conjugation, negation, alignment, routing, fresh Count
policy and arithmetic boundary cases belong to HC. Preserve 15's domains: two
genuine Denums for KD arithmetic, no implicit raw Denumeration of a Frame, and
existing structural/numeric behavior outside that domain. Use or, only where
necessary, extend a general class-dispatch/fallback mechanism to make those
contracts expressible. In particular, verify mixed operands in both orders and
unary negation. Do not hide a Denum-specific multiplication, padding or
permutation algorithm in a dispatch hook. A general dispatch change must have a
non-Denum class regression test.

Keep error propagation, immutability of arithmetic receivers and ordinary
declared-parent lookup. No new parser syntax or KD-specific runtime opcode is
required by this ruling.

## 3. One executable HC implementation

At the current PR head, hc/kd.hc already implements Count bit operations, the CD
sign law, sparse ordered-pair multiplication and gather in HC. Start there
rather than transliterating the TypeScript implementation again.

Consolidate the production arithmetic into the Denum class and shared HC
helpers, reusing or moving the existing kd.hc implementation as appropriate.
There must be one authoritative executable implementation of each rule, not one
per module:

- BSP and XOR of Count addresses.
- Completion and orientation-preserving inclusion.
- Count products and signature-addressed accumulation, logically factoring
  through Cart.
- Wrapped addition, opposition, conjugation and the boundary/Count rules of 15.

The exact module split is an implementation choice; the public Denum operators
must actually exercise this HC implementation. Existing KD module consumers may
import the same implementation, not a second one. If a compatibility entry point
is genuinely required, it must delegate without duplicating the arithmetic.
Prefer deleting obsolete interfaces.

The existing HC product uses a sparse traversal; it may use Cart on active
indexed entries and ordinary HC aggregation, subject to 15's resource and
logical Count contract. Do not require a materialized dense Cartesian product,
and do not create a new KD-specific runtime fast path. Retain bounded operation
behavior; enforce mathematical-domain limits in HC or reuse general runtime
resource controls. The existing kd.hc budget-refusal trick deliberately runs a
large doomed Foliation to obtain a native error. Remove that workaround rather
than introducing artificial work merely to fabricate an error. If needed, use
the existing HC error facility or a general resource-refusal mechanism and
document the exact diagnostic migration.

## 4. Delete redundant code

Retire .##*, .##^ and keep .#### retired, as in 15. Remove their path-signature
routing, dispatch hooks and current-contract tests; retain the universal
weighted walk.

After migrating their callers to HC, remove lib/frames/kd-signed-xor.ts and its
KD arithmetic exports, obsolete runtime helpers for signed coordinates, native
negation and multiplyDenum, and any other duplicate Cayley–Dickson
implementation solely supporting these former paths. Audit
lib/frames/cayley-dickson.ts and all imports before deletion; preserve only
genuinely distinct non-KD responsibilities if any. Do not retain executable
duplicate algorithms under a test, reference, experiment, compatibility or
performance label.

Convert hc/cd-bit-kernel.hc and historical HC KD witnesses to exercise the same
HC implementation, or remove redundant executable material where it adds no
distinct coverage. The duplicate reference evaluator and differential comparison
in lib/execute/kd-module.test.ts must not survive as an oracle. Preserve
historical design records and explanatory evidence, not competing executable
kernels. Audit experiments/a23-path-readings and other callers for obsolete
duplicate algorithms; retain historical text or fixed outputs when useful, not
an executable alternate implementation.

No redundant executable implementation should remain merely to compare one
implementation with another.

## 5. Verify the one implementation

Verification uses executable testdocs and tests against explicit expected
results and independently stated mathematical identities. Keep the fixed
regression witnesses of 15 §7.1, including their full Count and load assertions.
Replace its requirement for an independent executable CD evaluator with:

- Fixed basis-sign and product witnesses across signed rungs; complex and
  quaternion products.
- Full-load magnitude conservation under product, conjugation involution after
  completion, anti-involution, and scalar self-comparison with balanced
  nonscalar loads.
- Explicit parenthesized octonion associator and sedenion zero-divisor witnesses
  (balanced opposed loads are not the canonical empty Denum).
- Raw padding, cross-rank inclusion, arbitrary input Count, subsequent Apply,
  empty and all-zero distinctions, mixed-domain behavior, resource bounds and no
  implicit cancellation.
- General Frame construction and dispatch regressions; public retired spellings
  are unbound; ordinary arithmetic is unchanged.

Fixed expected values and algebraic properties are tests, not an alternate
implementation. Native runtime tests may check dispatch, type, errors and
generic constructs, but must not recreate the KD algorithm to compute expected
results.

Update docs, testdoc summaries, PR description and migration notes. Run the full
format/lint/type-check/test/coverage suite on the implementation head. No new
execution or success is claimed by this spec-only record.

**Final Full Native: one constructive runtime, one HC Denum arithmetic, one
implementation of each mathematical rule. No oracle.**
