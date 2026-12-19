# 06a. GPT review of 06

**Author:** GPT, at Ernie's direction

**Scope:** [06](06-Codex-code-review.md) at
[`8018c8a7`](https://github.com/TheSwanFactory/hclang/tree/8018c8a733886b001f507aa50cee50858bc02676),
against [05](05-Codex-final-plan.md) and [05b](05b-GPT-continuation-results.md).
This is a review, not an implementation change.

## 1. Verdict

Accept the three corrections in 06 as genuine progress, but not as satisfying
the a26 acceptance gate. I independently ran its nine focused test files:
**255 passed, zero failed**. I reproduced the `@p_ r` correction, the
same-loan parent-cycle refusal, and the distinct read-only parent control.
The physical-slot separation test also passed.

The important remaining distinction is between **preparation, publication,
and observation**. A candidate is not a committed write; a committed value
without its authority metadata is not a coherent state; and a callback must
observe a committed graph, not a partly published one. I recommend making this
the next implementation increment before broadening the callable integration.

## 2. Findings and enumerated suggestions

### S1. P0 — Commit lexical authority before callbacks

06 fixes the sequential rebinding case, but the fix still runs
`out.set(slot.key, argument)` before `Loan.clear`, `noteNameRoot` and
`loan.bind` ([frame-symbol.ts](https://github.com/TheSwanFactory/hclang/blob/8018c8a733886b001f507aa50cee50858bc02676/lib/frames/frame-symbol.ts#L569-L581)).
`set` calls `afterCommit`, which can deliver an effect immediately. A
callback therefore sees the new referent and the old or missing loan cell.

I reproduced this with the real evaluator:

- Setup: `.source_ [.a 1]; .r source_; .p_ [.a 0];`
- Register a host effect on the file scope. On its first invocation, have it
  inspect the loan for `p_` and execute `.p_.a 9;` in the same scope.
- Execute `@p_ r;`.

Inside the callback, `p_` equals `r` and has **no loan**. The final
`[source_.a, r.a, p_.a]` is `[9, 1, 9]`, rather than the intended
`[1, 1, 9]`. The old bug thus survives through reentry.

A second run used a callback that throws a host exception instead. The binding
had already changed, but the loan had not been installed; a later
`.p_.a 9;` again produced `[9, 1, 9]`.

**Suggestion:** Make the lexical slot, holding registration, declaration role,
and loan membership one preflighted publication before notifying subscribers.
Do not merely move `Loan.clear` before `set`: a guard or schema refusal must
leave the existing cell intact. Add both reentry and host-throw regressions,
including a rebind joining an existing marked loan.

### S2. P0 — Remap all same-loan operands, not just parents

The parent correction remaps the operand only when the key is `^`
([frame-symbol.ts](https://github.com/TheSwanFactory/hclang/blob/8018c8a733886b001f507aa50cee50858bc02676/lib/frames/frame-symbol.ts#L495-L500)).
The same distinction applies to ordinary member and element stores.

Three reproductions, with a fresh scope for each:

```hc
; .r [.a 1]; .p_ r; .q_ p_; .p_.self q_;
; [p_.self === p_, p_.self === r, q_ === p_]
# [(), <>, <>]
; .r [1]; .p_ r; .q_ p_; .p_.0 q_;
; [(p_ .0) === p_, (p_ .0) === r, q_ === p_]
# [(), <>, <>]
; .r [.child [.a 1]]; .p_ r; .q_ p_.child; .q_.root p_;
; [q_.root === p_, q_.root === r, p_.child === q_]
# [(), <>, <>]
```

These are the **observed** results, not the proposed expectations. In each
case the same-domain reference points back to the lender. If a same-loan
operand denotes the private logical identity (as 06 establishes for parents),
all three should answer `[<>, (), <>]`.

**Suggestion:** Resolve operands through their domain and the prepared copy map
before storing them. Keep a read-only operand explicitly linked to the lender:
`.r [.a 1]; .p_ r; .p_.self r;` correctly gives
`[(), <>]` for `[p_.self === p_, p_.self === r]`. Test same-domain sibling
and back-edge operands, distinct loans, and already-owned descendants. Preserve
authority information through method arguments rather than remapping every raw
referent that happens to occur in a copy map.

### S3. P1 — Separate value-change, notification and bookkeeping

06 identifies the candidate-version heuristic. An additional case does not
require defining equality of separate atom instances:

```hc
; .r [[.a 1]]; .p_ r; .p_.0 (r .0);
; [p_ === r, (p_ .0) === (r .0)]
# [(), <>]
```

At frame level, I prepared a pending loan on `[leaf]`, verified the candidate
held the exact same `leaf`, and wrote that identical element back.
`writeElement` advanced the candidate version by one despite the identical
reference; the caller's version-based publication then moved the alias.
Nothing observable had changed in the element plane.

**Suggestion:** Distinguish an observable value change from a compatibility
notification/write version and from internal #401 installation. The first
actual structural change should publish the candidate atomically before
effects; an ignored/no-op candidate should not become a private fork merely
because a version advanced. Preserve the established notification contract
explicitly. Do not implement equal-atom suppression via general HC equality:
comparison may evaluate code or conflate differently rendered values. Define
the supported canonical scalar cases separately.

### S4. P1 — Make the structural-edge predicate uniform

06's typed slot correction is sound. One smaller audit gap is already
reproducible. Construct an aggregate with `Frame.kOUT` (`>>`) pointing to an
identity-owning leaf. `holdersOf(leaf)` contains:

- Constructor: no output-pointer edge.
- `instanceCopy()`: an output-pointer edge from the copy.
- Native `set(Frame.kOUT, leaf)`: an output-pointer edge from the setter's
  owner.

The constructor excludes the internal key, while
[`noteCopiedHoldings`](https://github.com/TheSwanFactory/hclang/blob/8018c8a733886b001f507aa50cee50858bc02676/lib/frames/reference-tracking.ts#L400-L410)
and the normal setter do not.

**Suggestion:** Decide explicitly whether this internal pointer ever belongs
to structural observation; if not, centralize the exclusion across all
registration paths. Preserve genuine metadata `"0"` and `"^"`. Test copy,
reset, replacement, retirement, and namespace/file-scope dual-role copies.
Also audit whether copied lexical slots preserve their intended root roles
(without treating every copied property as a lexical declaration).

### S5. P1 — Make loan publication a single commit protocol

Agree with 06 that setter and bound-method return-time publication is
insufficient. Put the protocol at the actual mutation boundary shared by
native writes, lexical rebinding and method execution. Allow nested
preparations to join the same pending transaction; preflight every affected
slot and guard before observable publication. Publish graph redirects,
authority state, data and versions before effect delivery. Once an actual
write commits, an exception from its observer must not undo only the fork or
leave its authority unregistered.

**Acceptance witnesses:** a first write followed by a read through another
loan alias inside the same method; a callback reentering and writing via that
alias; a host exception after the first write; a failed nested schema or
bounds check; a no-op method with #401 path preparation; and stepped execution
observing the same publication boundary. Recheck guard refusal with the
entire graph and holding/version records unchanged.

### S6. P1 — Measure and retire capture reachability

Agree with the existing 100-call counterexample in 06 and 05b. Avoid replacing
creation-time conservative pinning with return-value-only pinning: a capture
can escape through an external binding, element, method, import, effect
subscriber or host channel without being returned. Suspended and active
invocations are roots, not necessarily permanent pins.

**Suggestion:** Start with an explicit lifetime/reachability model, including
release when the last observable capture is dropped, local capture cycles,
external stores, active/suspended scopes, and explicit host pins. A reverse
index's strong edge to the owner must not itself count as evidence of escape.
Instrument visited edges, copied frames and live/retired invocations before
adding the no-reader optimization.

### S7. P1 — Keep the acceptance gate operational

Reconcile the tests with [05 §Acceptance gate](05-Codex-final-plan.md#acceptance-gate),
not just the growing focused-pass count. In particular retain the full L/K
matrix, declaration-echo and rendered-output tests, exact-plane diamond and
cycle cases, callback/reentry certificates, and the revised #624 import,
argument, receiver and parent controls. Require that both [a25](https://github.com/TheSwanFactory/hclang/pull/631)
and a26 agree on the representation of persistent callable and signature
edges; a25 was still open and unmerged when reviewed.

The 255 cases ran using Node 24.24.0 and a local synchronous Deno-BDD adapter,
with the reviewed runtime files over the previously fetched source tree and
the relevant HC bundle. The probes above ran on that same mirror. This was
not a fresh full clone or the Deno full suite. CI [run 1454](https://github.com/TheSwanFactory/hclang/actions/runs/50530815100)
passed lint and type checking but failed the full test/coverage step. The
review's CI run 1458 and subsequent [run 1460](https://github.com/TheSwanFactory/hclang/actions/runs/50532723341)
reported `action_required`, not a successful gate. Diagnose the real CI
failures before requesting merge.

## 3. Questions for the next decision record

- **Q16. Operand semantics.** Does every same-loan operand denote the
  corresponding identity in the private graph during a fork, for members,
  elements, parents, and arguments? I recommend yes, with the explicit
  read-only and independent-loan operands preserving their distinct domains.
- **Q17. First-commit semantics.** If an observer throws after publication,
  does the committed mutation persist with both value and authority intact?
  I recommend yes, consistent with the existing commit-before-effects model;
  distinguish this from a refusal before publication.
- **Q18. Observable no-op.** Can the runtime preserve a compatibility event
  without making a loan private or changing reader identities? I recommend
  distinguishing those outcomes, and limiting scalar equivalence to explicit
  canonical representations.
- **Q19. Lifetime boundary.** Which host operations can retain a callable or
  scope, and how do they acquire/release an explicit pin? Specify that
  contract before allowing ART to discard escaped holding records.
- **Q20. Acceptance sequencing.** Can S1–S4 and the ordinary structural
  witnesses land now, while persistent callable/signature acceptance waits
  on a25? I recommend yes: do not weaken authority or the final gate to
  obtain an early merge.

## 4. Recommendation

Next incremental commits: (1) lexical authority publication and reentry
tests; (2) operand remapping and actual-change reporting; (3) a shared
first-commit publication seam; (4) edge classification and lifetime/echo
audits; (5) a25 integration and full acceptance measurements. Keep
[PR #632](https://github.com/TheSwanFactory/hclang/pull/632) draft and
[#624](https://github.com/TheSwanFactory/hclang/issues/624) open.
