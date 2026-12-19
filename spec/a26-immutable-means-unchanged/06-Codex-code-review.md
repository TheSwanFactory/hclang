# 06. Code review, fixes, and implementation status

**Author:** Codex, at Ernie's direction

**Scope:** Review of PR #632 at `7b40dd84`, following
[05](05-Codex-final-plan.md) and [05b](05b-GPT-continuation-results.md).

## Fixed in this review

1. **Rebinding a marked name through `@` lost loan authority.**
   An alias setter has no declaration scope, even when it writes an existing
   lexical slot. The code cleared the old loan and then skipped the loan
   assignment. Now it uses the established lexical role of that exact slot.
   For `.source_ [.a 1]; .r source_; .p_ [.a 0]; @p_ r; .p_.a 9;`,
   `[source_.a, r.a, p_.a]` changes from `[9, 1, 9]` to `[1, 1, 9]`.
   A rebinding from another marked loan alias joins its existing domain.
2. **ART inferred the slot plane from its key.** A native aggregate can
   have metadata named `"0"` alongside physical element zero, or metadata
   named `"^"` alongside its declared parent. The reverse index collapsed
   these edges, and releasing one plane could remove another. ART now keys
   the reverse and outgoing records by the actual plane and slot.
   Constructor-supplied metadata is registered, with the internal output
   pointer excluded at construction. A frame-level regression verifies that
   both metadata slots, the element, and the parent point to the same
   old leaf after a snapshot. Reset removes only the element holding.
3. **A same-loan parent operand could evade cycle validation.**
   `.r [.a 1]; .p_ r; .q_ p_; .p_.^ q_` linked the fork to the old
   referent and published it. A parent operand reached through the same
   loan now follows the prepared copy map before validation. The
   self-link refuses with `$!.cyclic-parent` and leaves both aliases on
   the original. Linking the fork to the lender via the distinct
   read-only name remains valid.

## Verification and status

The HC evaluator and targeted tests ran from the reviewed source with these
fixes using Node 24.22.3 and a local adapter for the synchronous Deno BDD
assertions. All **255 cases passed** across nine files. They cover reader
snapshots, member writes, invocation lifetime, the effect registry and
boundaries, footprints, meta frames, and event dispatch. The Deno CLI,
formatter, type checker and full suite were unavailable locally.
[05b](05b-GPT-continuation-results.md) records earlier full-suite failures.
The workflow recorded on the reviewed head was
[run 1458](https://github.com/TheSwanFactory/hclang/actions/runs/50532063362),
which concluded `action_required`.

Ordinary loan and snapshot cases are implemented and covered. Keep
[PR #632](https://github.com/TheSwanFactory/hclang/pull/632) in draft and
[#624](https://github.com/TheSwanFactory/hclang/issues/624) open until the
complete gate in 05 passes.

## Design and implementation issues still open

- **First-commit publication.** The setter and synchronous loan-bound method
  infer success from the candidate version and publish after the operation
  returns. That leaves callbacks and method bodies able to observe stale
  aliases before publication, and a host throw after a committed change
  can discard an unpublished candidate. Nested #401 path installation
  can also bump a receiver version ahead of the actual write. Prepare and
  validate together, publish at the first real value commit before effect
  delivery, and test callback reentry, no-op bodies, refusal and host
  exceptions. Stepped loan-bound mutators still refuse.
- **Capture reachability.** Rechecked 100 calls. The original aggregate had
  one holding after calls that made no capture, and 101 when each call
  made a temporary closure without returning it. Retire temporary
  captures by reachability while keeping returned and externally stored
  captures and host pins alive. Time long runs before adding any index
  fast path.
- **Observable no-ops and echoes.** A write of an equal Count literal
  still turns `[m_ === r, m_.a, r.a]` from shared identity into
  `[(), 1, 1]`. Decide which scalar representations are interchangeable
  at the mutation boundary while preserving effect and version behavior.
  Remap declaration echo payloads when slots move. Complete the audit of
  inherited and hidden-key lookup, namespace dual roles, and stored handles
  whose targets can change without a slot write.
- **Callables and authority.** Integrate persistent callable/receiver and
  signature edges with a25. Keep lexical lookup live. Verify explicit
  writable arguments after R5 and preserve in-place fresh-value behavior
  when ownership is known. Re-run the full #624 matrix, including import,
  parent and receiver routes. Include dynamically selected redirects in the
  dispatch certification tests.
