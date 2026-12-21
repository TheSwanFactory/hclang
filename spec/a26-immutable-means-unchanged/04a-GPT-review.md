# 04a: Review — Authority Is Not Identity

**Author:** GPT, at Ernie's direction of 2026-12-19\
**Status:** Conceptual review of [04](04-Codex-implementation.md) and the
decisions in [#419](https://github.com/TheSwanFactory/hclang/issues/419) and
[#624](https://github.com/TheSwanFactory/hclang/issues/624). No HC execution or
independent source audit.

## 1. Assessment

04 materially strengthens 02. In particular:

- **Exact slots, not merely referents:** ART must know what is stored, where it
  is stored, and in which role it is reached.
- **Graph, not path:** one original-to-copy map preserves reader topology,
  including diamonds and cycles (03a, Q11).
- **One commit, not a cascade of writes:** prepare and certify the split before
  publication, then deliver effects.
- **Reachability, not call-stack lifetime:** an escaped capture can keep an
  invocation alive after its call finishes.

I endorse these directions. The most important unresolved semantic issue is in
§5: deciding which aliases belong to the operation that is allowed to write.

## 2. Two directions of separation

04 recognizes two complementary forms of copying:

- An authorized write to a continuing mutable object moves its immutable readers
  to the old state.
- A write through a marked local derived from a read-only argument moves that
  local's writable aliases to a new, private object.

The first preserves the writer's identity; the second preserves the lender's
identity. Both preserve what the writer has no authority to change.

This is not a contradiction. It reveals that the fundamental distinction is not
between copies and originals but between **authority to continue a history** and
**authority to create a new history**.

The marker expresses local permission to write. It does not by itself establish
authority over the existing identity. A binding can introduce a writer without
authorizing mutation of the source.

## 3. The missing distinction: fork domains

04 says a borrowed local forks and redirects its writable aliases. Which
writable aliases?

Suppose one call receives both an explicitly mutable argument and a read-only
projection of the _same_ referent, then binds each to a marked local. Those
locals may compare identical initially, but do not have equivalent authority.

ART identifies their common referent; the marker identifies their local
permission. Neither alone distinguishes the two sets of aliases that must move
differently.

**Recommendation:** model the lineage of write authority separately from the
referent and the root's marker. A marked alias derived from the borrowed local
belongs to its private fork domain; one derived from the explicit mutable
argument belongs to the continuing domain. The first write through the borrowed
lineage must never redirect the continuing domain.

The lifecycle of that lineage needs a semantic ruling when two independently
received read-only projections happen to share a referent. Are they one loan or
two? Frame identity alone cannot decide. Preserve the distinction between
aliasing established by a local binding and coincidental sharing of a source
until the intended rule is explicit.

The useful acceptance condition is simple: no local binding amplifies the
authority of its source. Test both directions in one call:

- A borrowed local writes: its local writable aliases agree, while the explicit
  mutable argument and caller remain unchanged.
- The explicit mutable argument writes: authorized aliases agree; protected
  immutable observations remain unchanged.
- An unmarked local bound before a private fork retains its pre-write answer,
  just as an ordinary immutable name would.

These are proposed semantic cases, not measured HC programs.

## 4. What does a reader protect?

04's distinction between lexical capture and structural observation is
important. A closure intentionally observing a changing lexical name is
different from an immutable aggregate that happens to carry a closure.

The specification should distinguish:

- A **structural edge**, whose target contributes to the protected value graph.
- A **live observation edge**, whose meaning is to perform a new observation on
  invocation.
- An **authority edge**, which determines whether an operation may modify the
  value it reaches.

A callable may combine these. Freezing every lexical reachability edge would
silently change closure behavior; treating every capture as live would let an
implementation evade reader protection.

For a26, I support the explicit qualification of the guarantee until a25 settles
closure and signature semantics. Do not resolve the issue by equating physical
reachability with all possible future observations.

## 5. Landing criterion

04's staged implementation and tests are sound in direction. I would retain its
distinction between the graph split and the #419 call-boundary repair as two
independently testable seams.

A useful semantic oracle for a successful write is:

- Every protected immutable root retains its pre-write structural value and
  internal alias relationships.
- Every authorized continuing mutable alias still reaches the continuing
  instance.
- Every private fork stays within its authority lineage.
- A rejected write changes neither the observable graph nor its identity
  relationships.

The implementation may achieve this with exact-slot ART, detached shells and an
atomic commit, but those mechanisms should remain subordinate to the oracle. The
interesting property is not simply that a graph was copied: it is that each
observer receives precisely the changes it was entitled to observe.

**Lean:** proceed with 04, explicitly resolve the fork-domain question before
claiming #624 closed, and treat callable coverage as provisional until a25 is
integrated.
