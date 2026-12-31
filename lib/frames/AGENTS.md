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
- **Visibility:** `Frame.resolve_here` answers it, and it walks the `parent`
  chain that `.^` writes, never the lexical `up` pointer
  ([Visibility](../../doc/extra/ARCHITECTURE.md#visibility)).
- **Next frame:** `setParent` is the only path that writes `.^`, and it rejects
  cycles; a plumbing copy (`FrameArray.in`, `Frame.copy()`) carries the source's
  existing link, and `.^` shares its value like any binding
  ([Next Frame](../../doc/extra/ARCHITECTURE.md#next-frame)).
- **Lookup traversal:** the private `MetaFrame.traverse`, with `walk`, owns the
  traversal and its cycle guard; `get` and `resolve` go through it. A
  specialization customizes `lookup_here`, `lookup_start`, `lookup_links`,
  `lookup_result` or `lookup_passes`. It never recurses through the public
  `get`; never copy the traversal. A new site that binds a found closure counts
  the place it was found at, or `..` names nothing inside it
  ([Looking Further](../../doc/extra/ARCHITECTURE.md#looking-further)).
- **Closure signatures:** `ClosureSignature` in `closure-signature.ts` decides
  which names a `^` signature declares and how a call's argument supplies them.
  A closure's signature is its `.^`: `FrameLazy` reads one from it at each call
  and asks it ([Context](../../doc/extra/ARCHITECTURE.md#context)).
- **Names and values:** `foo` is a value and `.foo` is a name, and
  `FrameSymbol.called_by` decides by dispatch what one applied to the other
  does: bind, select, path or call. Never decide it in `FrameExpr`'s term fold
  or from how a term was written, and add no further kind of name
  ([Walking a Closure](../../doc/extra/ARCHITECTURE.md#walking-a-closure)). The
  fold asks a term only whether it `operatesOn` the value on its left, which a
  bare operator and its dotted name answer alike (#674).
- **Invariants:** `invariants.ts` is the only code that reads `.?+` and `.?-`. A
  new way to use an object as a schema asks `brokenInvariant`
  ([Invariants](../../spec/a31-comparator/06-Claude-invariants.md)).
- **Claims:** `claim.ts` decides what a name with no value answers inside
  `{…} ?~ (…)`. Never answer for a stand-in anywhere else: what has no rule
  there throws `Unsettled`, and never an error frame. Values that were tried
  never settle a claim: `claim-examples.ts` may only show that it is so of some
  and not of others. A new rule needs a case in `evaluate.claims.sweep.test.ts`.
  Run `deno task test:sweep` by hand when you change a rule: only a release
  build runs it for you ([Claims](../../doc/extra/ARCHITECTURE.md#claims)).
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

- **Every copy call site picks one kind.** Each one is a plumbing `copy()` or
  the object-semantic `instanceCopy()` a write takes, never a mix. Binding never
  copies; it counts (`noteBound`). A new path that stores a value counts it, or
  a write elsewhere shows through it. Bodies are never copied
  ([Copy Contract](../../doc/extra/ARCHITECTURE.md#copy-contract)).
- **Write only what the operation created.** What an operation is handed is
  read-only (#419). A walk never copies and never writes.
- **Handles are transparent.** Rendering, equality and application delegate to
  the target ([Handles](../../doc/extra/ARCHITECTURE.md#handles)).
- **New commit paths are guarded.** A new path that commits a binding calls
  `guardWrite` before the write lands. Otherwise the write guard misses it
  ([The Write Guard](../../doc/extra/ARCHITECTURE.md#the-write-guard)).
- **The printer never asks `toText`,** so a printed value always reads back. A
  document's `.body` is computed, not stored metadata, so fences still
  round-trip.
