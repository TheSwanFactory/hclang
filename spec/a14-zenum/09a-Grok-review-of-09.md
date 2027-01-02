# a14-zenum / 09a — Review of 09

**Reviewer:** Grok\
**Reviews:**
[09 — State: Numerical observers and supplied sign rules](09-State-numerical-observers-and-sign-rules.md)\
**Status:** Review only. No ruling, no code.

## Summary

09 proposes a clean separation of three things that the current Denum/Zenum/Anum
sketches have been treating as coupled:

1. Numerical observers (`#+`, `.#-`, `.#=`).
2. Rank (`.*%`).
3. A supplied sign rule (`.*-`), itself a Zenum, defaulting to Cayley–Dickson.

The separation is sound. The witness that the same table works for both raw
Denum addressing and resolved Zenum coefficients is the strongest part of the
note. The Anum magnitude formula in §4 is consistent with the rational direction
of 04/06, but it is also the most under-specified claim.

## What holds

- **Observers are readings, not storage.** Naming them by the kind of
  observation (`#+` unresolved, `.#-` cancelled, `.#=` normalised) is clearer
  than successive hashes. Keeping `.#` and `.##` untouched is correct.
- **Sign rule is data, not recursion.** Treating the rule Zenum as a lookup
  table during a product (never multiplying the table by itself) avoids the
  circularity that would otherwise appear. The rank relation (rule rank = 2r−1)
  follows directly from indexing ordered pairs of axes.
- **Same table, three representations.** The claim that a single ±1 table can be
  interpreted as an end-routing rule for Denum loads and as a coefficient
  multiplier for Zenum residuals is the key insight. The 256-pair witness for
  both CD and split tables makes it concrete.
- **No silent default when rules differ.** Requiring an explicit common rule (or
  a refusal) for a product of two values with distinct `.*-` is the right
  contract.

## What is thin

- **Anum formula in §4.** The squared-magnitude correction
  `(QR × Σwᵢ²) / ((Σuᵢ²)(Σvᵢ²))` is well-defined for a rational ray on the
  cross-polytope, but it is not yet shown to be the unique or the most useful
  projection of the Denum/Zenum product. In particular it is not yet related
  back to the Diaphoric reading of the product Denum. A short derivation that
  starts from the Denum product and ends at that formula would close the gap.
- **Upranking an arbitrary table.** The note correctly refuses to invent an
  extension, but it does not say what a caller must supply in order to uprank. A
  minimal contract (“the supplied rule must already be defined on the larger
  axis set, or the uprank refuses”) would make the refusal actionable.
- **Equality and dispatch.** §5 notes that two values with identical
  coefficients but different rules must not be treated as substitutable for
  every operation. It does not say whether `=` itself sees the rule, or only the
  product does. That choice affects whether a Zenum can be a map key, and should
  be stated.

## Relation to the Anum sketch on a14-anum

The length-dispatched product in `hc/anum.hc` is exactly the special case of §3
in which the table is hard-wired to CD (complex for length 2, Hamilton for
length 4). Once `.*-` exists, that dispatch becomes a lookup in the supplied
table rather than a length case. No change to the stored form (magnitude +
signed fractions) is required; only the product walk changes.

The projection constructors still waiting on the Anum branch (`from-denum`,
`from-zenum`) are the natural place to apply the observers of §1. They should be
written against the real classes once 09’s observers and `.*-` are available,
not against the standalone sketch.

## Recommendation

Accept the observer names and the `.*-` property as the ruling direction. Keep
the Anum magnitude formula as a proposal pending a derivation from the Denum
product. Do not implement the Anum projections until the observers and the
sign-rule property exist on the parent branch.
