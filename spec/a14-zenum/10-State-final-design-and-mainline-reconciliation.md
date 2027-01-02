# a14-zenum / 10 — State: Final design record and mainline reconciliation

**Date:** 2027-01-01\
**Reviewer:** State\
**Status:** Design closeout; implementation not yet merged.\
**Master checked:**
[85dbc22b](https://github.com/TheSwanFactory/hclang/commit/85dbc22bce0f2c3e7c33294cca960d8f2bd0c157)
(v0.102.0).\
**Implementation checked:**
[PR #742](https://github.com/TheSwanFactory/hclang/pull/742), head
[9cb01886](https://github.com/TheSwanFactory/hclang/commit/9cb018860e622c0205ea40a4d0eaa9c050e06cb7).\
**Design checked:** [09](09-State-numerical-observers-and-sign-rules.md) and
[09a](09a-Grok-review-of-09.md).

## 1. What actually shipped

The default branch of HCLang is `master` (there is no branch named `main`). At
the above master commit, v0.102.0 is the
[HC prover release, #739](https://github.com/TheSwanFactory/hclang/pull/739),
not the Zenum/Anum release. The
[master changelog](https://github.com/TheSwanFactory/hclang/blob/85dbc22bce0f2c3e7c33294cca960d8f2bd0c157/CHANGELOG.md)
confirms the distinction.

At that revision:

- [`hc/denum.hc`](https://github.com/TheSwanFactory/hclang/blob/85dbc22bce0f2c3e7c33294cca960d8f2bd0c157/hc/denum.hc)
  is present and unchanged from the previously reviewed implementation (blob
  `bf0e0ce027d8d4bf5d8586a54706428246b31a3b`). The existing Count/Size, ranked
  CD product and Denum/Diaphoric observation are the shipped numerical
  foundation.
- `hc/zenum.hc`, `hc/anum.hc` and `spec/a14-zenum/` are absent from master.
- PR #742 is **open, not merged, and reported nonmergeable** at the checked
  head. Its own CI
  [run 53204929010](https://github.com/TheSwanFactory/hclang/actions/runs/53204929010)
  was successful, but that is not a merge or release verification.
- Both the PR and master name their version v0.102.0. The PR needs
  reconciliation with master and a version decision before a subsequent release
  (its description already recognizes the collision).

The design branch `a14-zenum` and the implementation branch `feat/zenum` have
diverged. Records 06 (the Zenum ruling), 07–07d and 08 are on the implementation
head; 09 and Grok's 09a are on the design branch. This final entry is appended
to the latter, not to master or the open implementation PR. It reconciles the
records without silently merging code or rewriting either history.

**Verdict:** there is a solid Zenum implementation candidate and a
still-incomplete Anum candidate. There is no evidence at these pinned revisions
that either has shipped in the mainline release.

## 2. What the implementation actually built

### 2.1 Zenum — the substantial result

Read
[06 — the executive rulings and implementation](https://github.com/TheSwanFactory/hclang/blob/9cb018860e622c0205ea40a4d0eaa9c050e06cb7/spec/a14-zenum/06-Ternary-zenum-ruled-and-built.md),
[the source and testdoc](https://github.com/TheSwanFactory/hclang/blob/9cb018860e622c0205ea40a4d0eaa9c050e06cb7/hc/zenum.hc),
and
[FRAME-DENUM](https://github.com/TheSwanFactory/hclang/blob/9cb018860e622c0205ea40a4d0eaa9c050e06cb7/doc/extra/FRAME-DENUM.md).

- One signed Integer per axis at positive ranks 1–19; rank zero, fractions and
  oversized ranks refuse. All address placement follows the full Denum period,
  subtracting at negative ends.
- A Zenum stores no Apply history and refuses Apply. Its constructor can read
  Bits, a ranked Denum or an admitted signed array.
- `+`, binary `-`, `*`, `.negate ()`, `.conjugate ()` and `.uprank` are
  implemented. Mixed classes refuse instead of implicitly casting. Positive
  mixed ranks lift before combining according to the Denum rule.
- `.denum ()` constructs the minimal nonnegative lift. `.##` is the sum of
  absolute coefficients, the Size of that lift; it is not the quadratic norm or
  the lost source Denum's Natural count.
- No separate signed product engine was needed: each operation lifts to minimal
  Denums, uses the Denum operation, and resolves again. This is a useful
  simplification of 01a's proposed direct signed gather and is justified by its
  projection proof. Storage is compact, but multiplication is not claimed
  faster, since full-address Denums are allocated on the way.
- There is no new Zenum fourth-hash observer and no sign-rule property; the
  product deliberately inherits the old hard-wired CD Denum kernel.

The Zenum is a convincing implementation of the earlier 01a/01b and 06
decisions, not the whole later 09 design.

### 2.2 Anum — the experimental sketch, not yet the rational design

Read
[07](https://github.com/TheSwanFactory/hclang/blob/9cb018860e622c0205ea40a4d0eaa9c050e06cb7/spec/a14-zenum/07-anum-implementation-sketch.md),
[07d](https://github.com/TheSwanFactory/hclang/blob/9cb018860e622c0205ea40a4d0eaa9c050e06cb7/spec/a14-zenum/07d-anum-length-4-quaternion.md),
[08 — Joint status](https://github.com/TheSwanFactory/hclang/blob/9cb018860e622c0205ea40a4d0eaa9c050e06cb7/spec/a14-zenum/08-Ternary-joint-status.md),
and
[the source](https://github.com/TheSwanFactory/hclang/blob/9cb018860e622c0205ea40a4d0eaa9c050e06cb7/hc/anum.hc).

The sketch stores named magnitude and direction fields and multiplies direction
by hand-written complex (length 2) or Hamilton quaternion (length 4) formulas.
There is a demonstrative argument reading in eighth-turn bins and opposite. It
has no construction from Denum/Zenum, no exact normalized rational ray
representation, no supplied table lookup, and no canonical zero with absent
direction. Normalization uses a numerical square root and a 1000-scale
direction; non-axis/non-square cases introduce approximation.

Ternary repaired the initial failing tests after combining the branches. The
current 10 tests are valuable, but their success does not make the sketch the
rational Anum of 04 or 09. For example, (3,4) and (1,1) have distinct rays but
the same octant reading; a negative magnitude is accepted (then refuses Size),
and a zero magnitude with a nonzero direction has a floored Size of 1, while the
zero direction itself is refused.

This is the right **shape** of the proposed representation—scale plus complete
direction, rather than disconnected plane angles—but not its final arithmetic
contract. The PR description explicitly says not to merge the sketch yet,
because the HC module would ship with the package.

## 3. Reconciliation with the final observer/sign-rule ruling

The proposed family remains:

```text
.#    Count
.##   Size
.#+   Denum
.#-   Zenum
.#=   Anum

.*%   Rank
.*-   Sign-rule Zenum (default CD)
```

The original `.###` and `.####` are not silently superseded by the new names.
The new three observers and `.*-` are **not implemented** in the checked master
or PR candidate. A concrete control in §5 supplies a split sign table in a Zenum
constructor: the property is ignored (the resulting value has no such rule) and
the product is still CD. This is a gap against the later ruling, not a fault in
the earlier narrower 06 implementation.

The existing Zenum via its minimal Denum lift means there is an even simpler
migration than initially predicted:

1. Supply the sign-rule Zenum at the one Denum product boundary, with CD as the
   default.
2. Propagate the rule through Zenum's lift/read and through the new observers. A
   direct signed kernel is an optional performance improvement, not required for
   semantic correctness.
3. Build Anum on the shared signed kernel, with exact normalized rational
   direction (or a primitive signed Zenum ray) and squared magnitude, instead of
   two hard-coded product formulas.
4. Preserve `.#+`, `.#-`, `.#=` as projections independent of which law is
   supplied; rank and law are orthogonal properties. Rule changes must not alter
   stored loads or coordinates. Do not silently mix incompatible rules.

This keeps the genuinely shipped Denum contract intact while recognizing the
observer names and supplied-sign-law design as unimplemented work. No claim of
completion is based merely on the name of a release or a passing testdoc.

## 4. Answers to 09a

Grok's three remaining questions in [09a](09a-Grok-review-of-09.md) have
straightforward proposed resolutions.

### 4.1 Why the Anum correction is the projected Denum product

Let P be the signed cancellation projection from a Denum, and let M be the
bilinear product defined by the supplied sign table. For any table of ±1 signs,
the end-routing law of 09 gives

    P(d*f) = M(P(d), P(f)).

For nonzero projections z=P(d)=αu and y=P(f)=βv, take u,v as their exact
normalized rational rays, α,β positive, and let Q=Σzᵢ², R=Σyᵢ². Then

    α² = Q/(Σuᵢ²),  β² = R/(Σvᵢ²).

Bilinearity gives P(d*f)=αβw, where w=M(u,v). The squared magnitude of this
projected Denum product is therefore precisely

    Qout = QR × (Σwᵢ²)/((Σuᵢ²)(Σvᵢ²)).

The output direction is the normalization of w, or absent if w=0. The result is
forced by the chosen squared Euclidean observer and exact ray normalization, not
by CD or by a norm-multiplicativity assumption. It reduces to QR when the
supplied law preserves that norm. This directly connects the 09 Anum formula to
the unresolved Denum product, closes the derivation requested in 09a, and
extends the definition to zero-divisor ranks. It does not assert that arbitrary
such states are closed under Cartesian addition or admit well-behaved division.

### 4.2 Uprank

If rank r is embedded in higher rank s, the existing addressed embedding is
ι(a)=a×2^(s−r). A new table T′ extends the old table T when

    T′[ι(a),ι(b)] = T[a,b]

for every old axis pair. Default CD supplies its compatible extension; for a
custom table, require the caller to supply a compatible larger table or refuse.
Do not infer a larger multiplication law from the smaller one alone.

### 4.3 Equality

Recommend treating the effective rule as part of algebraic value equality for a
rule-bearing number: otherwise equal values can produce unequal results under
the same operation. Compare the signed coefficients or normalized measurements
explicitly when ignoring law is intended. An implicit CD default and an explicit
table with identical effective signs should be equivalent as laws. The exact HC
equality/identity, hash-key and dispatch behavior is still a design decision,
not implemented in #742; settle it before advertising substitutability.

## 5. Independent verification

On a disposable local runtime, the PR Denum, frame, evaluator, test harness and
source-runner blob hashes were checked against the pinned PR head. The PR Zenum
and Anum source files were installed in that copy, and embedded HC sources
regenerated. Ran their marked testdocs:

- `hc/zenum.hc`: **32/32** pass, including 333 constructor input arrays at each
  of ranks 1–3, 256 rank-2 arithmetic pairs and 256 rank-4 unit products with
  added balanced pairs.
- `hc/anum.hc`: **10/10** pass.
- Four additional controls below: **4/4** pass, documenting the outstanding
  sign-rule, observer and Anum-domain gaps. The expected answers are
  deliberately the current behavior, not aspirational requirements.

```hc
KD <- './hc/denum.hc';
ZM <- './hc/zenum.hc';
AN <- './hc/anum.hc';
; .z (ZM.Zenum [.*% 2; .*- [1, 1, 1, 1]; 1, 1]);
; [z & {_}, (z.*- $! {“missing”}), (z * z) & {_}]
# [[1, 1], “missing”, [0, 2]]
; .a (AN.Anum [5, [3, 4]]); .b (AN.Anum [1, [1, 1]]);
; [a.argument (), b.argument (), ((a.argument ()) = (b.argument ())), (AN.Anum [-3, [1, 0]]).magnitude, (AN.Anum [-3, [1, 0]]).##, (AN.Anum [0, [1, 0]]).magnitude, (AN.Anum [0, [1, 0]]).##]
# [1, 1, <>, -3, $!.declared-observation .##, 0, 1]
; AN.Anum [0, [0, 0]]
# $!!.invalid-anum
; .d (KD.Denum 0c01);
; [(d.#+ $! {“missing”}), (d.#- $! {“missing”}), (d.#= $! {“missing”}), (d.####)]
# [“missing”, “missing”, “missing”, [1, 1]]
```

The tests above used the PR runtime, not the newer master runtime. The PR's own
Deno integration CI was green at its head; no fresh full regression suite or
merged-master verification was claimed or performed. No production code was
modified.

## 6. Final disposition

**The design question is answered:** Denum is unresolved counts; Zenum is
resolved signed coordinates; Anum is squared scale plus exact oriented
direction. The same independently supplied signed XOR multiplication law can
serve all three. CD remains the default, never a consequence of the choice of
representation.

**The delivery question remains open at the pinned mainline state.** The earlier
Zenum module is the implementation candidate worth preserving. Before declaring
the joint Anum/observer/sign-rule work shipped:

- Reconcile #742 with #739/master, resolve its version collision, and run the
  suite on the actual rebased/merged runtime.
- Do not ship the rounded Anum as an exact class. Either keep it out of the
  release or complete the exact representation and projection contracts.
- Implement and verify the later observer names and `.*-` with a shared law;
  test custom and default laws, mixed-rule refusal, compatible rank extension,
  and Anum magnitude correction/zero cases.
- Bring the two sets of design documents together without erasing the records of
  what was proposed versus what was built.

This is the final entry of this design review, not a declaration that the
pending code has merged. A later release or merge can be verified against these
explicit acceptance boundaries without reopening the mathematical design.
