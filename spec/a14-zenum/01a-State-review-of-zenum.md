# a14-zenum / 01a — State: Review of Zenum

**Date:** 2027-01-01\
**Reviewer:** State\
**Reviews:**
[01 — Proposed design](https://github.com/TheSwanFactory/hclang/blob/88e371081bf40a6afc300fb8ad33520e3bbe1a80/spec/a14-zenum/01-proposed-design.md)\
**Follow-up:** [03 — Lossy projections](03-zenum-anum-as-lossy-projections.md),
[03b](03b-anum-magnitude-source.md),
[03c](03c-angles-require-signed-residuals.md).

## 1. Verdict

**Yes to Zenum. No to merely changing Denum's Counts to Integers.** A Denum
stores the two ends of every axis. A Zenum should store the signed difference of
those ends. Record 03 has since made exactly this distinction. It is both a
smaller representation and a different algebra of values. The useful news is
that the signed product of the residuals is _already earned_ by Denum's existing
product; the compact representation does not require a second, unrelated
multiplication.

Do not retrofit signed loads into Denum or change the native Frame product, the
Natural reading, or the earned observers. Introduce the projected class
separately.

## 2. Which thing is signed?

01 describes two incompatible meanings of “collapse”:

- A full signed array of length 2ʳ permits independent signed weights at _both_
  ends of every axis. Opposite (swapping ends) is different from negation
  (negating weights). This is a legitimate extension of the raw algebra but does
  not collapse anything.
- A resolved signed array of length 2ʳ⁻¹ has _one_ signed coefficient per axis.
  Opposite and negation coincide. This is the Zenum of 03 and the one
  recommended here.

Keep the source rank r: at rank 1 a Zenum is a single Integer; at rank 2 it has
two coordinates; at rank 3 four; at rank 4 eight. This preserves the grain from
which the coordinates were earned. A compact array cannot also have the same
address period 2ʳ as the raw Denum. Use 2ʳ⁻¹ for compact addressing. Specify the
rank-zero case separately (a Denum tally has no antipodes); initially refuse it
rather than pretend it is a signed axis.

Let a index the axes, h = 2ʳ⁻¹, and d be the addressed Denum loads. Define P(d)ₐ
= dₐ − dₐ₊ₕ. This is exactly the existing fourth-hash reading. For example:

- Rank 1: Denum [1, 1] and Denum [0, 0] both project to [0], but their Natural
  readings are 2 and 0.
- Rank 2: Denum [1, 0, 1, 0] and Denum [0, 1, 0, 1] both project to [0, 0], even
  though the occupied addresses differ and both have count 2.

There is a simple canonical _lift_ of a Zenum back to a Denum: place max(zₐ, 0)
at the positive end and max(−zₐ, 0) at the negative end. Every other lift adds
the same nonnegative load to both ends of one or more pairs. This is a section
of P, not an inverse or an additive conversion: the lifts of 1 and −1 sum to [1,
1], whereas the lift of their sum is [0, 0]. Name that operation explicitly; do
not present a lossy projection as an equality-preserving cast under
[a34](../a34-a-value-applied-to-a-type-is-cast.md).

## 3. The product is already there

The existing
[Denum kernel](https://github.com/TheSwanFactory/hclang/blob/88e371081bf40a6afc300fb8ad33520e3bbe1a80/hc/denum.hc#L62-L89)
splits an address into its end bit s and its axis a. Write its unit as e(s,a);
let τ(a,b) be `cd_sign [a,b]`. Its multiplication sends the unit pair to

    e(s,a) ⋆ e(t,b) = e(s ⊕ t ⊕ τ(a,b), a ⊕ b).

Under P, e(s,a) maps to (−1)ˢ Eₐ. Define the compact product by

    Eₐ Eᵦ = (−1)^τ(a,b) Eₐ⊕ᵦ.

Then P(e(s,a) ⋆ e(t,b)) equals P(e(s,a)) P(e(t,b)). By distributivity this
extends to all Denum load arrays. Thus P(d+f) = P(d)+P(f), P(d*f) = P(d)*P(f).
This does not assume associativity at higher ranks. Opposite becomes coefficient
negation; conjugate keeps the home coefficient and negates each later
coefficient. Uprank from r to s moves axis a to a × 2^(s−r), filling intervening
axes with zero (not just appending a tail). The existing positive-rank mixed
operation upranks both before combining.

**Apply the sign once.** The raw Denum product already routes i*i to the
negative home address: [0, 0, 1, 0], read as [−1, 0]. Multiplying the raw load
by −1 _as well_ would send −1 to the negative address and project to +1. At full
signed width, retain the raw routing without another sign factor; at compact
width, route by axis XOR and apply the sign to the coefficient instead.

An HC probe checked the latter formula against the existing Denum product's
`.####` for every ordered pair of units at ranks 1–4 (4 + 16 + 64 + 256 = 340
pairs, both ends included). Zero mismatches. The probe shares `cd_sign` and
`xor`; it tests the projection and signed accumulation, not the independent
correctness of the CD sign law.

## 4. Changes required in HC

1. **Admission.**
   [Denum's constructor](https://github.com/TheSwanFactory/hclang/blob/88e371081bf40a6afc300fb8ad33520e3bbe1a80/hc/denum.hc#L222-L234)
   calls `all-counts`. Do not relax that guard. The Zenum constructor needs its
   own exact-whole-integer admission (positive Counts as well as signed
   Integers; no fractions or unrelated values). Rank and phase/index are still
   Counts. All other structural/rank/budget checks apply.
2. **Aggregation.**
   [`gather`](https://github.com/TheSwanFactory/hclang/blob/88e371081bf40a6afc300fb8ad33520e3bbe1a80/hc/denum.hc#L72-L78)
   uses `.##` at the leaf. That is Size, not signed summation: gathering −1 and
   1 into one address answers [2], not [0]. The existing
   [`load_sum`](https://github.com/TheSwanFactory/hclang/blob/88e371081bf40a6afc300fb8ad33520e3bbe1a80/hc/denum.hc#L125-L129)
   answers 0 on the same values. Share the sparse routing/sign law and a
   genuinely arithmetic accumulator, or provide a separate signed gather. Keep
   Denum's Count-only behavior intact. Signed cancellation and all-zero results
   must stay zero.
3. **Construction and Apply.**
   [Denum Apply](https://github.com/TheSwanFactory/hclang/blob/88e371081bf40a6afc300fb8ad33520e3bbe1a80/hc/denum.hc#L185-L191)
   takes Size. Applying −1 to an empty positive-rank Denum appends +1, not −1. A
   signed coefficient constructor/Apply must receive the admitted integer
   itself, not its Size. Specify whether occurrence-style, Size-weighted Apply
   is even supported. Preserve the language-level distinction between value
   application and type casting/refusal.
4. **Value and phase.** Normalize excess coefficients by signed addition at the
   compact address. Specify whether equality compares addressed coefficients,
   raw children, or phase too. Two representations with identical coefficients
   need not have the same future Apply phase. A canonical vector with no
   historical phase is the simplest mathematical Zenum; if incremental Apply
   requires phase, keep it as explicit observable state. Do not silently change
   HC's raw equality rules or treat projection equality as structural identity.
5. **Operators.** In the compact algebra negative coefficients are admitted, so
   implement unary minus and binary subtraction via coefficient negation and
   addition; there is no reason to inherit Denum's ranked subtraction refusal.
   Conjugate is distinct from negation: only the later axes change sign. A
   Xorridor can be projected by counting signed ends of each entry directly,
   preserving its grain. Share `cd_sign`, `xor`, and the axis-lift rule, not the
   full raw-address product unchanged.

No new native operator seems necessary for the algebraic kernel, which the probe
expresses in HC. The exact integer type admission, dispatch and observer
contracts require decisions before a class is implemented.

## 5. Size and observations

A Zenum cannot answer the original Denum's Natural reading. The balanced-pair
counterexample in §2 proves it. Two reasonable _new_ readings are Σ|zₐ| (the
count of the minimal lift) and Σzₐ² (squared Euclidean length). Neither is the
original count; Σzₐ² is not Euclidean length itself.

With an indefinite quadratic form the result may even be negative, so one cannot
make that result a nonnegative Size. Keep `.#` structural and `.##` within HC's
Size contract. Name the algebraic sum, magnitude and quadratic observation
separately, rather than making `.##` mean different things silently. This also
qualifies 03 and 03b: a parent-dependent Anum magnitude is possible, but
distinguish Natural count, squared Euclidean length, Euclidean length and an
indefinite form; do not treat them as one type of scale.

The
[Figure errata](https://app.quilt.bio/b/protology/packages/occurrence/figure/tree/891d474facc629cd6bc7c2d15a67b8b34ad07c35164083d2d25990cdbe007ce3/issues/007-dial-theory/007.43h-Errata-Ladder-Order-and-Correct-CD-Observer.md)
preserve one native multiplication and the distinct SSL, KPSL and KDSL
observations. The paired-difference readings factor through P wherever their
pairing agrees with P. The centered-simplex SSL reading need not: a balanced
pair on one axis can have nonzero centered simplex residual despite zero
antipodal differences. So it is incorrect to promise that _all_ observers read
the compact Zenum just as they read a Denum. Preserve those that factor through
it; require the full Denum for the others.

Keep Denum `.####` answering its existing signed vector. An explicit `Zenum`
constructor/projection can wrap that vector with the source rank; changing the
old observer's result type would break clients. If Zenum exposes a fourth-hash
reading, it can return the already resolved vector, but that is an explicit new
contract.

## 6. Geometry: distinguish the coefficient array from the multiplication

The same array can support different quadratic forms and different products. It
cannot determine either by its signed load type alone.

Let e be the non-home axis of a rank-2 Zenum. The same two arrays [1, 1] and [1,
−1] stand for (1+e) and (1−e):

- With e² = −1 (CD), their product is [2, 0].
- With e² = +1 (split), their product is [0, 0].

The two answers are verified by HC below. A compact Zenum has not earned the
split ladder merely by admitting negatives. Keep the existing product as the
default; express a split multiplication only with a specified different sign
law, or express a different quadratic form as an explicitly named observation of
the same coordinates.

Likewise [1, −1, −1, −1] is a vector, not the Minkowski metric. With quaternion
multiplication, its square is [−2, −2, −2, −2] and its product with its
conjugate is [4, 0, 0, 0]. Taking the scalar part of a square gives t²−x²−y²−z²
in the quaternion case, whereas conjugating gives the positive sum of squares. A
signature specifies a quadratic form, not the whole multiplication.

This agrees with the distinction in
[math/state 005.08g — One box, two geometries](https://app.quilt.bio/b/protology/packages/math/state/tree/2fbe705b01bd75fcdbda40ddc4bfa0540bbf635b96ebc9f96a99cca6ef0fe7f5/issues/005-video-review-of-todays-recording/005.08g-Ed-one-box-two-geometries.md)
and
[005.08f — Minkowski is weak conjugation](https://app.quilt.bio/b/protology/packages/math/state/tree/2fbe705b01bd75fcdbda40ddc4bfa0540bbf635b96ebc9f96a99cca6ef0fe7f5/issues/005-video-review-of-todays-recording/005.08f-HCL-minkowski-is-weak-conjugation.md).
The rank-4 home-plus-three-single-steps slice has four coordinates out of eight
and need not be closed under product. Do not confuse a 3+1 quadratic observation
with a complete multiplication or derive a physical Lorentz transformation
solely from its signature.

## 7. Executable evidence

Ran three disposable HC marked Markdown files against the runtime at the
reviewed source revision (embedded HC regenerated). The 12 claims pass,
including the 340 ordered unit products. The following are the substantive
claims (one identical compact example was run twice in the three files). The
combined listing below was also executed as one marked Markdown file: 11/11
pass. Run from repository root so the module import resolves; these are probes,
not a Zenum implementation.

```hc
KD <- './hc/denum.hc';
.Denum (KD.Denum);
; [((0 - 1).##), [(0 - 1), 1].##, KD.gather [[[0, (0 - 1)], [0, 1]], 0, 1], KD.load_sum [(0 - 1), 1]]
# [1, 2, [2], 0]
; [((Denum 0b01).####), (Denum 0b01).##, (Denum 0b).####, (Denum 0b).##]
# [[0], 2, [0], 0]
; [((Denum 0c02).####), ((Denum 0c13).####), (Denum 0c02).##, (Denum 0c13).##]
# [[0, 0], [0, 0], 2, 2]
; .i (Denum 0c1);
; [KD.loads-of (i * i), (i * i).####, KD.cd_sign [1, 1], KD.gather [[[0, (0 - 2)]], 0, 1]]
# [[0, 0, 1, 0], [-1, 0], 1, [2]]
; [((Denum 0b) (0 - 1)) & {_}, (0 - 1).##]
# [[0, 0, 1], 1]
; [[.## {0 - 1}].##, Denum [.*% 1; (0 - 1), 1]]
# [$!.declared-observation .##, $!!.invalid-denum]
```

```hc
.pick (.xs, .i)^{xs (.0 + i)};
.upto {.n _; (n = 0) ? {[]} : {(upto ((n - 1).#)) + [(n - 1).#]}};
.compact (.x, .y)^{
  .n x.#;
  .pairs ((n &|& n) & {
    .a (_ .0); .b (_ .1);
    .v ((pick [x, a]) * (pick [y, b]));
    [KD.xor [a, b], ((KD.cd_sign [a, b]) = 0) ? {v} : {0 - v}]
  });
  (upto n) & {.j _; KD.load_sum ((pairs |& {(_ .0) = j}) & {_ .1})}
};
; [compact [[1, 1], [1, (0 - 1)]], compact [[0, 1], [0, 1]], compact [[1, 2], [3, 4]]]
# [[2, 0], [-1, 0], [-5, 10]]
.units {.r _; (2 ** r) & {KD.ranked [r, ((_ [0]) + [1])]}};
.failures {.us (units _); (us &|& us) |& (.a, .b)^{((a * b).#### = (compact [a.####, b.####])).!} .#};
; [1, 2, 3, 4] & {failures _}
# [0, 0, 0, 0]
; .p (Denum 0c0011123); .q (Denum 0c0123);
; [p.####, q.####, (p * q).####, compact [p.####, q.####]]
# [[1, 2], [0, 0], [0, 0], [0, 0]]
.split2 (.x, .y)^{[((x .0) * (y .0)) + ((x .1) * (y .1)), ((x .0) * (y .1)) + ((x .1) * (y .0))]};
; [compact [[1, 1], [1, (0 - 1)]], split2 [[1, 1], [1, (0 - 1)]]]
# [[2, 0], [0, 0]]
; .v [1, (0 - 1), (0 - 1), (0 - 1)];
; [compact [v, v], compact [v, [1, 1, 1, 1]]]
# [[-2, -2, -2, -2], [4, 0, 0, 0]]
```

## 8. Recommendation for the next design

Accept the compact, standalone Zenum of 03, initially for positive ranks. Define
its canonical addressed value, exact signed load domain, product, subtraction,
conjugate, uprank and explicit Denum projection/lift. Decide whether the
constructor/application phase belongs to the value at all. Keep the Denum Count
algebra untouched, and defer new hash bindings, split multiplication and mixed
Denum/Zenum arithmetic until their contracts are specified. A separate quadratic
observer is enough if the immediate Hotel goal is to read a metric rather than
to multiply in a different ladder.

The experiments establish the compact product as a viable derived algebra, not
the performance of an implementation. No production code was changed and the
full regression suite was not run.
