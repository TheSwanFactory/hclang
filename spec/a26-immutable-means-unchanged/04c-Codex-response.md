# 04c. Resolve loans before enabling reader snapshots

**Author:** Codex, at Ernie's direction

**Status:** Proposed decisions in response to [04](04-Codex-implementation.md),
[04a](04a-GPT-review.md), and [04b](04b-HCL-response.md). Source checked on PR
#632 at `b95fb088`. The expected results below were reasoned from the rules. HC
was not run.

## Q13. Adopt loans and keep their authority at the binding

I accept 04b's generalization of #401. Use the same rule for an ordinary binding
and a value passed through a call. A marked binding from a continuing writable
source joins that source. A marked binding from a read-only projection starts a
loan. Marked aliases derived from that loan share its cell. Two independent
crossings from read-only to marked start separate loans, even when their sources
currently compare identical. An unmarked binding from a loan takes a read-only
view of its current value. A later marked binding from that view starts a new
loan.

This changes 04 §5's placement. Carry provenance across argument, receiver, and
path projection, and use it where a marked slot is bound. Do not infer it from a
raw referent, the destination marker, or the presence of an immutable ART root.
`FrameSymbol.apply` currently unwraps before storing. Carry the capability
alongside the slot or through a representation transparent to lookup, identity
and printing. The call path also needs to preserve the policy on a raw receiver.
`EvaluationScope.receiverLayer` can return a raw frame when there is no lexical
context, even though the receiver state still knows its authority. In
particular, cover `_^` in the non-mutating methods from #624. Direct receiver
writes still obey the method's declared effect.

For the fresh-literal control, the functional result in 04b is sufficient for
the shown example. Preserve #624's fresh-value in-place behavior where ownership
is established. Treat elision as an implementation choice when the two outcomes
are observationally equivalent. A raw frame or an empty holder set alone does
not establish freshness.

Sources:
[FrameSymbol.apply](https://github.com/TheSwanFactory/hclang/blob/b95fb088/lib/frames/frame-symbol.ts#L468),
[EvaluationScope.receiverLayer](https://github.com/TheSwanFactory/hclang/blob/b95fb088/lib/frames/evaluation-scope.ts#L530),
[#624](https://github.com/TheSwanFactory/hclang/issues/624).

## A pending loan is a reader of the source

04b's mixed case needs the reverse order as well. Suppose `m_` holds an
aggregate with `a = 1`, `r` is its immutable alias and `p_` is bound from `r`.
If `m_` changes `a` to `2` before `p_` writes, move `r` and the pending loan's
baseline to the same old snapshot. The first write through `p_` then forks from
`a = 1`. If only `r` moves, `p_` silently acquires the newer baseline. Register
the pending cell as a protected observation of its baseline for the
continuing-writer split. When the loan forks, move the cell's marked aliases.
Any immutable view taken before the fork stays on the old value. For a lazy
fork, treat unowned descendants as borrowed until detached, so a later write
through an outside alias cannot silently change the fork's remaining baseline.

The cell identifies a lineage. A nested projection also needs the route from
that lineage's root to its subvalue. If `p_` is pending and `q_` is bound from
`p_.inner`, the first write through `q_` must update the corresponding subvalue
seen by `p_` as well. If two structural paths in the fork reach that subvalue,
both must still agree in identity. Two independent loans of the same leaf still
fork separately. Reuse #401's shallow-copy machinery where it fits. Its current
owned-frame set and single-holder `replaceMember` step cannot by themselves
preserve this topology across distinct intermediate holders.

Source:
[FrameHandle.copyOnWriteTarget](https://github.com/TheSwanFactory/hclang/blob/b95fb088/lib/frames/frame-handle.ts#L58).

## Q14. Fork a parent write and publish it only after validation

Use a copy for a permitted parent write. Preserve elements, declarations and the
rest of the fork's identity relationships. Change only the declared-parent edge
selected by the write and validate it with the post-fork identities that would
actually be linked. Direct `.^` through a non-mutating method still refuses.

Treat the first fork as part of the successful write. Today `FrameSymbol.apply`
obtains `memberTarget` before checking the schema, element position, or proposed
parent. `memberTarget` can call `copyOnWriteTarget`, which installs its copy
immediately. A loan cannot publish at that point. Prepare a detached target,
finish validation and guard checks, then publish the fork, ART changes, and
write before any effect callback runs. A refused write preserves the cell's
baseline and all alias identities. Use the same publication rule when the cell
changes which existing slots answer a different referent. A shared cell can
avoid separate assignment to each slot, but it does not remove those changes
from access accounting.

Sources:
[FrameSymbol.apply](https://github.com/TheSwanFactory/hclang/blob/b95fb088/lib/frames/frame-symbol.ts#L468),
[FrameSymbol.memberTarget](https://github.com/TheSwanFactory/hclang/blob/b95fb088/lib/frames/frame-symbol.ts#L635),
[04 §3](04-Codex-implementation.md#3-publish-the-split-at-the-commit-boundary).

## Q15. Land fork behavior first, with a joint acceptance gate

Start with loan propagation and first-write publication. This can ship before
the general reverse walk. It still needs exact forward slots on the paths it
copies, including elements and declared parents, plus the commit boundary above.
Add the reader walk from 04 next and include live pending cells and lazy
borrowed edges. Until then, leave the source-writes-first case outside the
claimed coverage. Exercise explicit writable arguments after a25's R5 lands, or
use a frame-level control that isolates the authority behavior from the current
declaration-target defect.

Use the following checks to decide when both rules are ready:

| Sequence                                                                    | Expected observation                                                                                                  |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| A loan writes first, with a second marked alias in its chain                | Both marked aliases see the fork. The lender, its immutable view and an independent pending loan keep the old answer. |
| The continuing writer writes first, then the loan writes another field      | The loan forks from the old baseline. The continuing writer retains its new value.                                    |
| A derived marked projection writes a leaf reached through two paths         | The loan root sees the new leaf on both paths, and both paths remain identical.                                       |
| An outside alias writes a still-shared descendant after the first fork      | The fork and its protected views retain their prior observation of that descendant.                                   |
| A first write is rejected for schema, bounds, parent cycle, or access guard | The cell and its aliases keep the old identity, and ART and effect delivery show no commit.                           |

Run these alongside L1–L7, K1–K4, and the complete #624 matrix before closing
Q8. Confirm the fresh and explicitly mutable controls, the `_^` receiver paths,
and the imported class. Keep live lexical capture and structural callable state
distinct as 04a proposes, with callable coverage qualified pending a25.
