# lib/frames: rules for editing

These are invariants that the code relies on but cannot enforce on its own. Each
links to the design it protects in
[doc/extra/ARCHITECTURE.md](../../doc/extra/ARCHITECTURE.md).

## One owner per decision

Each of these questions is answered in exactly one place. Extend the owner
rather than answering the question again somewhere else.

- **Numeric rank:** `NUMERIC_RANK` in `frame-numeric.ts` is the only ordering of
  the rungs. To add a rung, renumber that table and nothing else
  ([Numeric Ladder](../../doc/extra/ARCHITECTURE.md#numeric-ladder)).
- **The effect marker:** `effect-marker.ts` is the only code that reads a
  trailing underscore. Everything else receives a graded `MethodEffect` or calls
  `touchesIdentity`
  ([Effect Marker](../../doc/extra/ARCHITECTURE.md#effect-marker)).
- **Visibility:** `Frame.resolve_here` answers it, and it walks the declared
  `parent` chain, never the lexical `up` pointer
  ([Visibility](../../doc/extra/ARCHITECTURE.md#visibility)).
- **Declared parents:** `setParent` is the only path that attaches a parent, and
  it rejects cycles; a copy (`FrameArray.in`, `Frame.copy()`) carries the
  source's existing link
  ([Declared Parents](../../doc/extra/ARCHITECTURE.md#declared-parents)).
- **Lookup traversal:** the private `MetaFrame.traverse`, with `walk`, owns the
  traversal and its cycle guard; `get` and `resolve` go through it. A
  specialization customizes `lookup_here`, `lookup_links` or `lookup_result`. It
  never recurses through the public `get`. The footprint walk reads a bare name
  through `FrameSymbol.lookupIn` under `withLookupProbe`; never copy the
  traversal, and keep lookup free of commits under a probe.
- **Closure signatures:** `ClosureSignature` in `closure-signature.ts` decides
  which names a `^` signature declares and how a call's argument supplies them.
  A closure's signature is its declared parent: `FrameLazy` reads one from it at
  each call and asks it ([Context](../../doc/extra/ARCHITECTURE.md#context)).
- **Names and values:** `foo` is a value and `.foo` is a name, and
  `FrameSymbol.called_by` decides by dispatch what one applied to the other
  does: bind, select, path or call. Never decide it in `FrameExpr`'s term fold
  or from how a term was written, and add no further kind of name. The footprint
  walk must read the same forms (`memberWriteEnd`), or a certified event's write
  is refused
  ([Walking a Closure](../../doc/extra/ARCHITECTURE.md#walking-a-closure)).
- **Resource refusals:** `resource-reference.ts` decides every reference
  refusal, and it stays free of `Frame`; the stores decide their own refusals
  ([Resources](../../doc/extra/ARCHITECTURE.md#resources)).

## Boundaries

- **No `Deno` in `lib/`.** Host access goes through the `resource-store.ts`
  seam, and the filesystem store lives in `cli/`.
- **No parser in `lib/frames` or `lib/ops`.** Behavior that needs the parser or
  the evaluator is installed late-bound from `lib/execute`, as `FrameLazy.quote`
  and `installDenumConstructor` are.
- **Recognition is class-side and stateless.** The lexer never constructs a
  value to ask a question about syntax. Construction happens only in a `SYNTAX`
  descriptor's `fromSource`.
- **Authority is never metadata.** A resource's store is a private field, so no
  iteration can reach it. `asArray()` performs no access: reads go only through
  `elements()`.

## Copying, writing and tracking

- **No type tests for authority.** Whether a write lands in place or on a copy
  is answered by the handle a value was reached through, and by nothing else.
  Never branch on `instanceof`, `isClosure()` or `ownsIdentity()` to read,
  write, copy or walk. The footprint walk follows the same rule: it visits the
  names in a body and records a read or a write by the marker on the handle each
  name reaches
  ([a25/17](../../spec/a25-signature-as-parent/17-Claude-no-special-cases-applied.md)).
  Existing type tests are debt to remove, never a pattern to copy.
- **Every copy call site picks one kind.** Each one is either a plumbing
  `copy()` or an object-semantic `instanceCopy()`, never a mix. Bodies are never
  copied ([Copy Contract](../../doc/extra/ARCHITECTURE.md#copy-contract)).
- **Write only what the operation created.** What an operation is handed is
  read-only (#419). A walk never copies and never writes.
- **Handles are transparent.** Rendering, equality and application delegate to
  the target ([Handles](../../doc/extra/ARCHITECTURE.md#handles)).
- **New commit paths must be tracked.** A new path that commits a binding has to
  update the ART holder index and the version, and call `guardAccess`. Otherwise
  dispatch certificates silently go unsound
  ([Reference Tracking](../../doc/extra/ARCHITECTURE.md#reference-tracking-art)).
- **The printer never asks `toText`,** so a printed value always reads back. A
  document's `.body` is computed, not stored metadata, so fences still
  round-trip.
