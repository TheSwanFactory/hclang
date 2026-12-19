# 06b. a26 — Open design questions

My leans following [06a](06a-GPT-review.md):

## 1. Identity and mutation

- **Q16. Same-loan operands:** Should references within a loan follow its
  private fork, even when used as assignment operands?\
  **Lean: Yes.** A loan represents a coherent domain of identity, not merely
  permission to mutate.

- **Q17. Commit versus effect:** If an observer throws after a mutation, should
  the mutation persist?\
  **Lean: Yes.** Publish value, identity, and authority atomically before
  delivering effects.

- **Q18. Observable no-ops:** Should writing an unchanged value cause a fork?\
  **Lean: No.** An execution event can occur without an observable state
  transition. Distinguish notification from mutation.

## 2. Lifetime and implementation

- **Q19. Capture reachability:** When should a closure retain an invocation's
  bindings?\
  **Lean:** Only while reachable from active execution, surviving values, or
  explicit host pins. Creating a closure alone should not permanently retain its
  environment.

- **Q20. Acceptance sequencing:** Should a26's structural implementation proceed
  independently of [a25](https://github.com/TheSwanFactory/hclang/pull/631)?\
  **Lean: Yes for development; no for final acceptance.** Complete the
  structural semantics now, then verify persistent callable authority jointly.

## 3. Unifying principle

**Authority and identity travel together; effects follow committed changes;
retention follows reachability.**

These three distinctions would resolve most of the remaining design ambiguities
without requiring additional surface-language constructs.
