# 04. Implementation decisions for reader snapshots

**Author:** Codex, at Ernie's direction
**Status:** Proposed implementation resolutions from source inspection at
`45c9d911` on [PR #632](https://github.com/TheSwanFactory/hclang/pull/632).
The regression cases below are acceptance criteria. HC was not run for this record.
**Builds on:** [01](01-HCL-audit.md), [02](02-HCL-design.md),
[03](03-HCL-open-questions.md), and [03a](03a-GPT-review.md).

At a successful write, preserve the pre-write graph reachable through
immutable names and keep mutable aliases on the originals. Use one snapshot
per original in each split. Run #401's receiver copy before choosing the
actual write target. Treat the split as part of that one write.

## 1. Track binding roles and exact storage slots

`beforeCommit(frame)` receives the destination frame. That suffices to find
incoming edges once they carry the right information. Authorization still
belongs to the path, receiver or operation that chose that destination.
`FrameSymbol.projectRead` and `memberTarget` already distinguish a name
from a path and resolve #401's copy before the write. Preserve that order.
Splitting readers grants no write authority.

ART currently infers a holding's kind from the key's spelling and indexes
the result of `referent()`, even when the stored value is a handle. Its array
index is the physical slot in `data`. `writeElement` receives a logical
position and skips declaration echoes to find that slot. `replaceMember`
compares raw values and changes every match across metadata and elements.
An ART lookup therefore cannot safely be replayed through either API as it
stands.

Record the binding role at the source of the edge. Lexical declarations
create name roots graded by the existing marker rule. Aggregate members,
elements and declared parents inherit reachability from their containers,
as in Q1–Q3. Give each edge a typed physical slot and carry the stored
reference as well as its referent. Use exact-slot replacement, preserving any
handle, private slot, or declaration echo representation that lookup and
rendering need. For truly internal references, distinguish bookkeeping from
HC-observable edges. Validate old values against the slot before publishing
a split and remove stale entries. A handle that can change its target while
stored must either update ART on retarget or be represented by a stable
per-slot reference.

Record scope roles explicitly. `evaluate` passes the same `FrameArray` as
both output and file scope, and the active call's write target can itself
be a mutable argument. A frame's class, `declares`, and lack of incoming
edges are insufficient to identify a lexical root. A file namespace slot
can act as a live name and also be read through a module aggregate. In that
case the split must account for both uses. The live name slot may be
redirected, while an immutable view of its enclosing aggregate must see a
coherent snapshot. Include the holder of such a root redirect in the
preflight and close the plan over any immutable observations of that holder.
Never edit a shared aggregate slot in place merely because one lookup
reached it lexically.

Sources: [reference-tracking.ts](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/frames/reference-tracking.ts#L329),
[frame-symbol.ts](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/frames/frame-symbol.ts#L347),
[frame-array.ts](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/frames/frame-array.ts#L245),
[evaluate.ts](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/execute/evaluate.ts#L21),
[evaluation-scope.ts](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/frames/evaluation-scope.ts#L242).

## 2. Plan the snapshot as a graph operation

Walk incoming structural edges from the final mutation target over a stable
view of the index. Collect all reachable immutable root slots, including
those reached above a marked alias. A direct marked holder does not end
the search through other incoming edges. Use a visited set for discovery,
then mark the subgraph lying on paths between protected roots and the
target. This retains both arms of a diamond and all relevant edges in a
cycle. If discovery finds no protected root, commit the original write
without allocating copies.

Allocate a detached shallow shell for each marked original before rewiring
any shell. Keep a single original-to-copy map for the entire write and
rewrite every structural edge between copied frames through that map,
including back-edges and declared parents. Edges to untouched frames keep
their identities. Only protected root slots move to the copied versions;
mutable roots and their original edges stay in place. This preserves
identity comparisons among reader paths and between mutable aliases, while
allowing comparisons across the split to change (Q7, Q11, Q12).

Reuse the representation work in `FrameArray.copy` and `FrameList.itemsFor`
where applicable. Add a detached construction path: the current copying
methods register holdings immediately, and the base `instanceCopy()` can
return its input. Reissue declaration echoes against the new owner and
remap any echoed value that follows a redirected edge. A supported
snapshot type must produce a distinct shell and account for each piece of
its observable state. Keep the declared-parent cycle invariant; ordinary
member and element cycles are allowed in the graph algorithm. Keep lexical
`up` separate from declared inheritance.

Bound methods and closure environments require explicit modeling. A stored
`BoundMethod` captures a receiver directly and is an observation route.
An immutable receiver projection retained in a stored bound method needs
to follow the snapshot. A mutable bound method keeps its receiver and
authority. For Q5, integrate persistent closure/signature edges with a25
and preserve capture side tables when making a closure copy. A bare
`Frame.copy()` does not preserve those tables. Ordinary lexical capture
must retain its live lexical behavior, so adding every `up` edge to the
snapshot graph would change closure semantics. Land aggregate/declared-parent
coverage separately if needed, and qualify the guarantee until the callable
paths are covered.

Sources: [frame.ts](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/frames/frame.ts#L1509),
[frame-list.ts](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/frames/frame-list.ts#L374),
[bound-method.ts](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/frames/bound-method.ts#L80),
[frame-lazy.ts](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/frames/frame-lazy.ts#L58).

## 3. Publish the split at the commit boundary

Prepare the write after authority, schema, bounds and parent validation.
Reject it under a lookup probe or an access guard before moving any reader.
Use a detached plan to preflight every existing frame whose slot changes.
The writer and those slot owners participate in footprint inference and
certification. If the planner cannot account for a dynamic redirect,
classify the operation as opaque and use the dispatch policy for opaque
work. Guarded execution must refuse an uncertified change before publishing
any part of the split. A reader slot can subsequently answer a different
frame, so its owner must advance its version and appear in the access
record even though the move does not deliver a user effect.

Publish the slot edits, inverse-index changes and original data write
without running HC code in between. Record the affected versions and deliver
the original write's effects after publication. Internal redirects never
run normal commit hooks or subscribers. If a callback performs another
write, it plans against the now-current graph as a separate commit. A
callback error retains the already committed graph, matching the effect
registry's delivery contract. Move all fallible preparation ahead of
publication, or roll the whole write back before invoking any callback.

Keep effect subscriptions on the continuing managed identity. A reader
snapshot carries no live registrations or delivery queue, consistent with
the existing receiver copy. A repeated registration of the same callback
is a no-op and must not split readers. Changing the subscriber list alone
still requires its existing guard and version update; it changes identity
bookkeeping rather than the HC value graph.

Three existing paths need attention before using the seam:

- `FrameArray.replaceMember` calls the committing superclass method before
  editing elements. A subscriber can observe the intermediate state. Keep
  normal #401 replacement coherent across both planes and use a separate,
  exact-slot install path for the snapshot.
- `MetaFrame.match_here` charges a write to the lookup owner but mutates
  `result.source` on the shared result. A snapshot of the owner can still
  share that result. Materialize the matched spelling on a per-answer
  projection, with a compatibility test for pattern lookup and effect
  delivery. Keep probe lookups free of writes.
- Same-reference writes have inconsistent semantics. `set` and
  `setParent` skip notification for the existing value; element writes
  and reset can report a write without changing contents. Preserve their
  established version and effect semantics, and split only when the
  reader's observable graph changes. Audit direct native storage edits
  and distinguish detached construction from a rewrite of a live frame.

Sources: [effect-registry.ts](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/frames/effect-registry.ts#L110),
[frame.ts](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/frames/frame.ts#L542),
[frame-array.ts](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/frames/frame-array.ts#L245),
[access-footprint.ts](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/frames/access-footprint.ts#L281).

## 4. Bound the lifetime of call holdings

Finished calls can affect later behavior as well as cost: a dead unmarked
local can incorrectly trigger copying or pull more holders into a split.
Track outgoing registrations by owner so retirement can remove all three
planes without scanning the reverse index. Register the activity of both
`FrameLazy.call` and `steps`, and release it on normal return, HC error,
host throw and generator close. A suspended generator stays active until
resumed or closed. Include signature bindings and early exits in the
ownership bookkeeping.

Retire an invocation only when neither active execution nor a surviving
capture, receiver, returned object or host reference can observe its slots.
A closure or method can escape via an outer store or a nested aggregate
even if the call returns a scalar. Conservatively pin an invocation when a
persistent capture or an opaque host escape is created, including indirect
captures through the enclosing scope. Release registrations immediately
for calls proven private. Measure retained invocations with and without
captures. If capture churn still retains scopes indefinitely, trace from
explicit evaluator roots and host pins at safe points to reclaim them.
A weak reverse holder can help across jobs but cannot substitute for
release within a long synchronous evaluation.

Sources: [frame-lazy.ts](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/frames/frame-lazy.ts#L165),
[call and steps](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/frames/frame-lazy.ts#L250),
[evaluation-scope.ts](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/frames/evaluation-scope.ts#L446),
[01's WeakRef measurement](01-HCL-audit.md#why-the-index-does-not-hold-weak-references).

## 5. Resolve Q8 at both seams

The split protects the caller's immutable names in the named #624 examples.
The issue's #419 ruling also covers a read-only argument or receiver with
no indexed immutable root. `EvaluationScope.argumentRead` supplies a
read-only projection for a raw aggregate, but `FrameSymbol.apply` unwraps
a handle before storing it. A marked local can then acquire authority from
its spelling alone. A reverse walk cannot recover a capability that the
binder discarded.

Retain the capability of an incoming read-only argument or receiver
when a marked local binds it. Choose #624's functional-update option:
the first attempted authorized local write forks a call-local value and
redirects its writable aliases, leaving the original projection in place.
Reuse the #401 path-copy behavior for nested writes and preserve metadata,
elements and declared parent for `.^`. Keep existing refusals for directly
writing through an immutable name or a non-mutating method's receiver.
Explicit mutable arguments retain their shared-writer behavior. Preserve
ownership of fresh literal arguments through the call boundary so #624's
fresh-literal control still writes in place. Determine freshness from
construction provenance, since a raw value can be shared through an
element, a host reference or an earlier call. This is the #419 call
contract; Q6 can still leave ordinary unnamed expression values outside
a26's name guarantee.

The distinction is observable when a value has both a marked alias and a
read-only argument projection. An ordinary authorized write through the
marked alias uses the reader snapshot rule. Binding the read-only
projection to a marked local cannot turn that projection into another
writer of the marked alias. Test that combination alongside the controls
in #624. Close the issue when both seams pass its regression cases,
including the imported class and inherited lookup examples.

Sources: [#624 and its author ruling](https://github.com/TheSwanFactory/hclang/issues/624),
[evaluation-scope.ts](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/frames/evaluation-scope.ts#L473),
[frame-symbol.ts](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/frames/frame-symbol.ts#L468),
[frame-handle.ts](https://github.com/TheSwanFactory/hclang/blob/45c9d911/lib/frames/frame-handle.ts#L58).

## Acceptance and landing order

1. Add exact-slot and lifetime checks for ART first. Exercise records
   with declaration echoes interleaved with data, handle-valued elements,
   physical slots distinct from logical indexes, declared parents, and
   a frame used as both file scope and aggregate. Check that a dead call
   leaves no holdings and that an escaped capture can still read its local.
2. Land the aggregate split with L1–L7 and K1–K4. Add a diamond whose
   two reader paths still compare identical after the write, with one
   path crossing a declared parent. Add a self-member cycle at the frame
   API, two immutable names sharing a single snapshot, two mutable names
   sharing the original, and a second write after a new reader binds.
   Check unchanged sibling identity, renders and declaration echoes.
3. Before enabling the split in dispatch, test a guard that allows the
   destination but refuses a redirect, a rejected schema/parent/bounds
   write, a duplicate effect registration and an idempotent member write.
   Assert both identity and ART state after refusal. Test one callback
   after a multi-plane commit and a nested callback write that creates
   its own split. Check versions on the writer and redirected slot owners.
4. Verify the complete #624 matrix, including unnamed borrowed values,
   explicit marked arguments and a fresh literal. Add capture/signature
   coverage with a25 and a stored bound-method case. Check that finished,
   thrown and cancelled stepped calls retire, with suspended calls and
   escaped captures still live.
5. Run the existing suite and time writes with no readers, a shared leaf,
   and long call loops with and without captures. Count examined edges and
   copied frames. Index holdings by exact slot where linear duplicate
   checks dominate. Consider Q9's fast path after measurement, with
   invalidation on any edge or root that changes reverse reachability.
   Keep Q10's concurrency work outside a26 while preserving compatibility
   with the existing interleaved and certified execution policies.
