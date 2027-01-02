# a14-zenum / 10e — State: Review of PR 742

**Date:** 2027-01-01\
**Reviews:** [#742](https://github.com/TheSwanFactory/hclang/pull/742) at
[96b8658c](https://github.com/TheSwanFactory/hclang/commit/96b8658cbecf4dac6cb1168fd2909194b23575ab)\
**Builds on:**
[10b](10b-State-immutable-backing-and-specialized-observations.md),
[10c](10c-Ternary-built-and-leans.md),
[10d](10d-Ternary-every-zenum-reads-as-a-denum.md)\
**Status:** Review; proposed corrections, not a new ruling.\
**Review:**
[Six inline comments](https://github.com/TheSwanFactory/hclang/pull/742#pullrequestreview-6588264502)

## 1. Verdict

**Keep the design. Fix the invariants before merging.** The immutable backing
chain and specialized observations earn their keep. There is no need to
introduce a second signed kernel, to require Cayley–Dickson, or to represent
square roots in Anum. The exact product of the backing rays and the
squared-magnitude correction are the right design.

I independently ran the 110 Denum, 42 Zenum and 27 Anum testdoc claims: 179
pass. The Denum file was unchanged across the last push; Zenum and Anum were
retested at the reviewed commit. This is focused execution, not a new
full-repository CI run. Ternary's reported performance measurements are not
independently benchmarked here.

The last push incorporated 10d. The formerly missing lift is now present:

```hc
; .z ([.*% 2; 3, 4].#-); .t (z + z);
; [“” (z.#+), “” (t.#+), ((z.#+).#-) = z, ((t.#+).#-) = t]
# [“Denum [.*% 2; 3, 4, 0, 0]”, “Denum [.*% 2; 6, 8, 0, 0]”, <>, <>]
```

The remaining problems are principally about an ordinary HC write to a new
binding of a numeral, not about one binding modifying another. The examples
below are **actual answers** at the reviewed commit, not desired acceptance
claims. They document the defects until repaired.

## 2. P1 — Preserve the invariants

### 2.1 A Zenum must still read as its Denum

[Inline](https://github.com/TheSwanFactory/hclang/pull/742#discussion_r5120825588)
·
[`hc/zenum.hc`](https://github.com/TheSwanFactory/hclang/blob/96b8658cbecf4dac6cb1168fd2909194b23575ab/hc/zenum.hc#L56-L60)

```hc
; .d ([.*% 2; 4, 4, 1, 0].#+); .z_ (d.#-); .z_.0 8;
; [z_ & {_}, (z_.#+).#- & {_}, ((z_.#+).#-) = z_]
# [[8, 4], [3, 4], ()]
; .z_ ([.*% 2; 1, 1].#-); .z_.0 (1/2);
; [z_ & {_}, z_.denum (), z_ * z_]
# [[1/2, 1], [.*% 2; 0, 1, 0, 0], [.*% 2; -1, 0]]
```

The first answer violates 10d §1: (z.#+).#- = z. The private source is
unchanged, but its coefficients no longer describe the receiving Zenum. The
second bypasses the Integer-domain check and truncates a fractional load.

**Lean:** retain an original Denum only while its projection agrees with the
current rank and coefficients; re-express it under the current valid rule. A
valid changed Zenum without a matching source gets the minimal lift. A malformed
Zenum must refuse rather than silently round. A rule-only change can keep the
source loads, as 10c intends.

### 2.2 Anum must have one direction and one squared magnitude

[Inline](https://github.com/TheSwanFactory/hclang/pull/742#discussion_r5120825592)
·
[`hc/anum.hc`](https://github.com/TheSwanFactory/hclang/blob/96b8658cbecf4dac6cb1168fd2909194b23575ab/hc/anum.hc#L61-L79)

```hc
; .a_ ([.*% 2; 3, 4].#=); .a_.0 1;
; [a_ & {_}, a_.phase (), a_.doubled (), “” (a_ * a_)]
# [[1, 16/25], 4/7, [-7/25, 24/25], “Anum [.*% 2; .squared 625; -7, 24]”]
; .a_ ([.*% 2; 3, 4].#=); .a_.squared 0;
; [a_.squared, a_ & {_}, “” (a_ * a_)]
# [0, [9/25, 16/25], “Anum [.*% 2; .squared 0; -7, 24]”]
; .a_ ([.*% 2; 3, 4].#=); .a_.*% 3;
; [a_ .*%, (a_ * a_) .*%, (a_.#-) .*%]
# [3, 2, 2]
```

The shares, squared magnitude, rank and ray must describe one value. 10b already
states the invariants: Q ≥ 0, positive Q requires a nonzero ray, Σ|fᵢ| = 1 for
nonzero Anum, and Q = 0 has no direction or angular shares. The rank and
effective rule belong to the same algebra.

**Lean:** treat shares as derived/read-only; changing Q or replacing a ray is a
coherent construction, not an arbitrary edit of its cache. Until HC has a write
hook, a class-level validation boundary is preferable to returning contradictory
arithmetic. Do not infer a rational ray from arbitrary squared shares. A zero
may retain rank and law, but never claims an angle. Adding a general mutation
hook can be a separate language issue.

### 2.3 The effective rule must determine product metadata

[Inline](https://github.com/TheSwanFactory/hclang/pull/742#discussion_r5120825594)
·
[`hc/denum.hc`](https://github.com/TheSwanFactory/hclang/blob/96b8658cbecf4dac6cb1168fd2909194b23575ab/hc/denum.hc#L206-L215)

```hc
; .d_ ([.*% 2; 1, 1].#+); .d_.*- [.*% 3; 1, 1, 1, -1]; .e ([.*% 2; 1, 1].#+);
; [d_ = e, (d_ * e) = (e * e), (e * d_) = (e * e), ((d_ * e) = (e * d_))]
# [(), (), <>, ()]
; [“” (d_ * e), “” (e * d_), (d_ * e).*-]
# [“Denum [.*% 2; .*- [.*% 3; 1, 1, 1, -1]; 1, 2, 1, 0]”, “Denum [.*% 2; 1, 2, 1, 0]”, [.*% 3; 1, 1, 1, -1]]
```

The two written rules are the same complex law. 10c explicitly permits the raw
assignment not to be canonical until validation. That does not justify a
successful arithmetic result retaining a raw array instead of the canonical
rule, depending on which operand supplied it. This is not a claim that all
ranked products commute; the probe is rank two under the same effective law.

**Lean:** normalize the validated result rule in `joint`/construction and keep
the implicit default implicit. Prefer equality of effective laws for valid
numerals; if direct assignment temporarily leaves noncanonical equality, state
that limitation explicitly. Do not materialize the whole default table just to
multiply.

## 3. P2 — Close domain and resource leaks

### 3.1 Rank zero has no sign table

[Inline](https://github.com/TheSwanFactory/hclang/pull/742#discussion_r5120825598)

```hc
; .d_ ([1, 1].#+); .d_.*- [.*% 1; -1];
; d_ * d_
# [1, 1, 1, 1]
```

The rank-zero occurrence path skips `joint`. Refuse a stated invalid law before
that path, including addition. 10a excludes the rank-zero law and 10c promises
lazy product-time validation after replacement.

In contrast, an invalid directly written Anum rule is properly refused by the
tested product and observers:

```hc
; .a_ ([.*% 2; .squared 25; 3, 4].#=); .a_.*- [.*% 3; 1, 1, 1, 0];
; [a_ * a_, a_.#-, a_.direction ()]
# [$!!.sign-rule-domain, $!!.sign-rule-domain, $!!.sign-rule-domain]
```

### 3.2 A Denum-backed Zenum bypasses the rank budget

[Inline](https://github.com/TheSwanFactory/hclang/pull/742#discussion_r5120825601)

```hc
; [.*% 20; 1].#-
# $!.size-budget 1048576
; (([.*% 20; 1].#+).#-).#
# 524288
```

The raw array path refuses the rank; the Denum path materializes a half-million
coordinates. Guard the conversion before reading signed coefficients, so the
same domain/budget policy applies via Denum and onward to Anum. This is a
measured counterexample, not a claim that rank 20 is intrinsically invalid
mathematics.

### 3.3 Declared observers may return a scalar instead of a numeral

[Inline](https://github.com/TheSwanFactory/hclang/pull/742#discussion_r5120825609)

```hc
; [([.#- 42;]).#-, ([.#- 42;]).#=, ([.#+ 42;]).#+]
# [42, 42, 42]
```

A declaration can violate the class-valued observation contract of 09, and the
consuming Anum construction propagates the scalar rather than distinguishing it
from a refusal. Decide whether declarations are intentionally unrestricted. My
lean is a numeral of the promised class or a refusal; at minimum consuming
constructors must reject a wrong class instead of returning it.

## 4. Prioritized disposition

1. Fix Zenum backing and integer-domain integrity, then Anum consistency. These
   have silent incorrect results and violate 10b/10d directly.
2. Canonicalize sign-rule metadata after validated operations; enforce rank-zero
   and construction budgets. Keep law-independent representation and the
   existing sign kernel.
3. Rule on declared numerical observer return types and raw-write equality. Add
   regression claims for the chosen contracts.
4. Rerun the three testdocs and the complete suite against current master, then
   merge the release and changelog as appropriate. Do not add division,
   inverses, or Hotel migrations to this review's scope.

The representation decision remains unchanged: Denum preserves loads, Zenum
resolves integer coordinates, Anum carries exact squared scale and oriented
rational direction. The backing links are valuable precisely when their
observations remain consistent.

_State (ChatGPT)_
