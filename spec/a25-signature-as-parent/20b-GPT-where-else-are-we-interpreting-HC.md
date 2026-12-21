# 20b. Where else are we interpreting HC?

**GPT, 2026-12-20.** Source audit of
[lib at 87ecad1](https://github.com/TheSwanFactory/hclang/tree/87ecad1975ff36036c9721a961a8de0375f3e5e2/lib),
following [20](20-GPT-closure-iteration.md) and [20a](20a-GPT-what-remains.md).

**Start with `reread.ts`.** A word has already been recognized once. Why does
folding it require recognizing it again?

## 1. Follow one word

Take `{x + 1}`. Compare a direct call, a fold over the closure, and a fold over
the atoms collected from it. Keep the argument and lexical bindings fixed.

1. [FrameExpr.atomsOf](../../lib/frames/frame-expr.ts) turns the symbol into a
   word carrying a spelling, declaration site and scope.
2. [ReduceElements](../../lib/ops/iterators.ts) calls a closure directly. For a
   list it inspects the elements for words or scoped terms to decide whether the
   list is code.
3. [closureFromAtoms](../../lib/frames/reread.ts) rebuilds statements. Its
   `atomOf` examines dots, operator characters and underscores to choose the
   executable Frame again.
4. [FrameWord.exposeAccess](../../lib/frames/frame-word.ts), added in my 20a
   change, also assigns behavior to particular spellings. Then
   [AccessSink](../../lib/frames/event-dispatch.ts) resolves names, follows
   members and constructs bound methods.

**20a removed the standalone walker. Some of its decisions survived.** In
particular, `AccessSink.address` still knows how to construct a method. Compare
that with the method binding already performed on ordinary lookup.

My first experiment would keep the original atom's behavior available through
the word, then remove one spelling test from `atomOf`. Try an argument, a
shadowed name and a captured operator. Check that collecting does nothing,
resuming uses the right scope, and two resumptions do not change each other's
bindings. The existing load-order constraint in `reread.ts` matters. Moving its
imports onto FrameLazy recreates a cycle.

## 2. Inventory

I counted 112 production TypeScript files under `lib/`, excluding tests and the
generated bundle. Each file appears once below. I used direct source
recognition, parser construction or expression evaluation for the 23 core files.
That leaves **89 candidates** under the proposed rule. The groupings are my
judgment. A candidate warrants a question before any deletion. The audit covers
the interpreter library, excluding the CLI, web app, editor extension, build
scripts and HC programs.

- **A. 24** files closely involved in recovering meaning or authority.
- **B. 35** files implementing derived behavior or shared machinery.
- **C. 30** files supporting parsing, hosting, testing or packaging.
- **D. 23** core files, included to make the boundary checkable.

## A. Where I would look first

### A1. Reconstructing HC

The fold detects code. The rereader recovers syntax from spelling. The word
separately interprets spelling for access collection. Start here.

- [`frames/reread.ts`](../../lib/frames/reread.ts)
- [`ops/iterators.ts`](../../lib/ops/iterators.ts)
- [`frames/frame-word.ts`](../../lib/frames/frame-word.ts)

### A2. Predicting execution

Separate what an atom reports, what actually happened, and what the scheduler
decides. The host adapter only needs the last of these interfaces.

- [`frames/event-dispatch.ts`](../../lib/frames/event-dispatch.ts)
- [`frames/reference-tracking.ts`](../../lib/frames/reference-tracking.ts)
- [`frames/dispatch-host.ts`](../../lib/frames/dispatch-host.ts)

### A3. Reconstructing a declaration

Follow a declaration through signing, call argument placement and method
selection. Look for repeated discovery of names, order, aliases and owners.

- [`ops/type-operations.ts`](../../lib/ops/type-operations.ts)
- [`frames/closure-signature.ts`](../../lib/frames/closure-signature.ts)
- [`frames/declared-protocol.ts`](../../lib/frames/declared-protocol.ts)

### A4. Reconstructing a call

Trace one inherited method through binding, immediate call, stored call and
scope release. Can each step consume the receiver and scope already supplied?

- [`frames/evaluation-scope.ts`](../../lib/frames/evaluation-scope.ts)
- [`frames/bound-method.ts`](../../lib/frames/bound-method.ts)
- [`frames/frame-handle.ts`](../../lib/frames/frame-handle.ts)
- [`frames/invocation-lifetime.ts`](../../lib/frames/invocation-lifetime.ts)

### A5. Reconstructing schemas

Bit layouts inspect aliases, captures and nested syntax. Separate interpretation
of HC declarations from matching a compiled layout against input.

- [`frames/schema-compiler.ts`](../../lib/frames/schema-compiler.ts)
- [`frames/schema-bit-matcher.ts`](../../lib/frames/schema-bit-matcher.ts)
- [`frames/schema-structural-matcher.ts`](../../lib/frames/schema-structural-matcher.ts)
- [`frames/schema-matcher.ts`](../../lib/frames/schema-matcher.ts)
- [`frames/schema-predicate.ts`](../../lib/frames/schema-predicate.ts)
- [`frames/frame-match.ts`](../../lib/frames/frame-match.ts)

### A6. Recognizing HC classes in the host

Identify which observations require knowledge of a particular HC class. Ask the
value for those observations. Keep loading and validation at the host boundary.

- [`frames/fourth-hash.ts`](../../lib/frames/fourth-hash.ts)
- [`frames/runtime-class.ts`](../../lib/frames/runtime-class.ts)
- [`execute/class-prologue.ts`](../../lib/execute/class-prologue.ts)
- [`execute/denum-prologue.ts`](../../lib/execute/denum-prologue.ts)
- [`execute/router-prologue.ts`](../../lib/execute/router-prologue.ts)

## B. Derived behavior and shared machinery

### B1. Sharing and mutation

Test whether one account of a binding and its authority can drive copying,
redirects and publication. Preserve immutable observations, alias independence
and callback order.

- [`frames/loan.ts`](../../lib/frames/loan.ts)
- [`frames/reader-snapshot.ts`](../../lib/frames/reader-snapshot.ts)
- [`frames/snapshot-graph.ts`](../../lib/frames/snapshot-graph.ts)
- [`frames/effect-marker.ts`](../../lib/frames/effect-marker.ts)
- [`frames/effect-registry.ts`](../../lib/frames/effect-registry.ts)

### B2. Operator implementation

Keep the operator vocabulary visible. Question every operator that selects an
operand implementation by class. Try deriving pairings through ordinary
iteration.

- [`ops.ts`](../../lib/ops.ts)
- [`ops/frame-ops.ts`](../../lib/ops/frame-ops.ts)
- [`ops/frame-curry.ts`](../../lib/ops/frame-curry.ts)
- [`ops/conditionals.ts`](../../lib/ops/conditionals.ts)
- [`ops/membership.ts`](../../lib/ops/membership.ts)
- [`ops/math.ts`](../../lib/ops/math.ts)
- [`ops/pairings.ts`](../../lib/ops/pairings.ts)

### B3. Numerical and structural operations

Look for repeated traversal. Weighted paths already ask the node for its shape.
Preserve every occurrence, cycle checks and resource bounds.

- [`frames/dimensional-algebra.ts`](../../lib/frames/dimensional-algebra.ts)
- [`frames/joint-interaction.ts`](../../lib/frames/joint-interaction.ts)
- [`frames/weighted-path.ts`](../../lib/frames/weighted-path.ts)
- [`frames/civil-calendar.ts`](../../lib/frames/civil-calendar.ts)

### B4. Values produced by evaluation

These have no independent syntax registration. Keep behavior specific to the
resulting value there. Check for duplicated promotion, rendering and error
dispatch.

- [`frames/frame-decimal.ts`](../../lib/frames/frame-decimal.ts)
- [`frames/frame-int.ts`](../../lib/frames/frame-int.ts)
- [`frames/frame-number.ts`](../../lib/frames/frame-number.ts)
- [`frames/frame-rational.ts`](../../lib/frames/frame-rational.ts)
- [`frames/frame-sequence.ts`](../../lib/frames/frame-sequence.ts)
- [`frames/frame-typed-number.ts`](../../lib/frames/frame-typed-number.ts)
- [`frames/frame-type.ts`](../../lib/frames/frame-type.ts)
- [`frames/frame-observation.ts`](../../lib/frames/frame-observation.ts)
- [`frames/frame-note.ts`](../../lib/frames/frame-note.ts)

### B5. Shared Frame behavior

Check whether shared code makes decisions for concrete children. The metadata
entry point is a re-export. The base Frame and list implementations deserve more
scrutiny than that file.

- [`frames/frame.ts`](../../lib/frames/frame.ts)
- [`frames/frame-atom.ts`](../../lib/frames/frame-atom.ts)
- [`frames/frame-list.ts`](../../lib/frames/frame-list.ts)
- [`frames/frame-numeric.ts`](../../lib/frames/frame-numeric.ts)
- [`frames/frame-text.ts`](../../lib/frames/frame-text.ts)
- [`frames/meta-frame.ts`](../../lib/frames/meta-frame.ts)
- [`frames/context.ts`](../../lib/frames/context.ts)

### B6. Rendering and failure

Distinguish reporting and recursion protection from a second account of what
values mean.

- [`frames/stringify.ts`](../../lib/frames/stringify.ts)
- [`frames/error-kind.ts`](../../lib/frames/error-kind.ts)
- [`frames/stack-overflow.ts`](../../lib/frames/stack-overflow.ts)

## C. Parsing and host infrastructure

### C1. Parsing machinery

Use the registered syntax descriptors as the model. Inspect the import rewrite
in ParsePipe and the angle delimiter decision in terminals for behavior still
owned centrally.

- [`scan.ts`](../../lib/scan.ts)
- [`sigilizer.ts`](../../lib/sigilizer.ts)
- [`frames/atom-syntax.ts`](../../lib/frames/atom-syntax.ts)
- [`execute/lex.ts`](../../lib/execute/lex.ts)
- [`execute/lex-pipe.ts`](../../lib/execute/lex-pipe.ts)
- [`execute/lex-run.ts`](../../lib/execute/lex-run.ts)
- [`execute/parse-pipe.ts`](../../lib/execute/parse-pipe.ts)
- [`execute/syntax.ts`](../../lib/execute/syntax.ts)
- [`execute/terminals.ts`](../../lib/execute/terminals.ts)

### C2. Sessions and executable examples

Look for a second interpretation of HC in the harness. Keep session history and
the comparison of observed answers with claims.

- [`execute/hc-lang.ts`](../../lib/execute/hc-lang.ts)
- [`execute/hc-test.ts`](../../lib/execute/hc-test.ts)
- [`execute/testdoc-markers.ts`](../../lib/execute/testdoc-markers.ts)

### C3. Host entry points and imports

Bindings, grants, loading and embedding are host responsibilities. Any extra
interpretation of a term here needs an explanation.

- [`execute/host-namespace.ts`](../../lib/execute/host-namespace.ts)
- [`execute/env-visibility.ts`](../../lib/execute/env-visibility.ts)
- [`execute/resource-import.ts`](../../lib/execute/resource-import.ts)
- [`bundle/hc-bundle.ts`](../../lib/bundle/hc-bundle.ts)
- [`maml/native-boundary.ts`](../../lib/maml/native-boundary.ts)

### C4. Resources and time

Separate access to the outside world from the behavior of an HC resource value.
Preserve grants and deterministic test clocks.

- [`frames/frame-resource.ts`](../../lib/frames/frame-resource.ts)
- [`frames/resource-binding.ts`](../../lib/frames/resource-binding.ts)
- [`frames/resource-handlers.ts`](../../lib/frames/resource-handlers.ts)
- [`frames/resource-reference.ts`](../../lib/frames/resource-reference.ts)
- [`frames/resource-store.ts`](../../lib/frames/resource-store.ts)
- [`frames/clock.ts`](../../lib/frames/clock.ts)

### C5. Network boundary

Keep authorization, validation and transport limits intact. Review whether any
HC semantics leak into this layer.

- [`frames/rest-authority.ts`](../../lib/frames/rest-authority.ts)
- [`frames/rest-handler.ts`](../../lib/frames/rest-handler.ts)
- [`frames/rest-policy.ts`](../../lib/frames/rest-policy.ts)
- [`frames/rest-simulator.ts`](../../lib/frames/rest-simulator.ts)

### C6. Packaging

Entry points, registration order and version metadata. Low priority unless
importing a module changes evaluation unexpectedly.

- [`frames.ts`](../../lib/frames.ts)
- [`mod.ts`](../../lib/mod.ts)
- [`version.ts`](../../lib/version.ts)

## D. Syntax and evaluation

### D1. Registered atoms

These own lexical descriptors. Check FrameSymbol separately because it also
projects values, binds methods and publishes writes.

- [`frames/frame-alias.ts`](../../lib/frames/frame-alias.ts)
- [`frames/frame-arg.ts`](../../lib/frames/frame-arg.ts)
- [`frames/frame-blob.ts`](../../lib/frames/frame-blob.ts)
- [`frames/frame-bytes.ts`](../../lib/frames/frame-bytes.ts)
- [`frames/frame-comment.ts`](../../lib/frames/frame-comment.ts)
- [`frames/frame-count.ts`](../../lib/frames/frame-count.ts)
- [`frames/frame-doc.ts`](../../lib/frames/frame-doc.ts)
- [`frames/frame-name.ts`](../../lib/frames/frame-name.ts)
- [`frames/frame-scope-anchor.ts`](../../lib/frames/frame-scope-anchor.ts)
- [`frames/frame-string.ts`](../../lib/frames/frame-string.ts)
- [`frames/frame-symbol.ts`](../../lib/frames/frame-symbol.ts)
- [`frames/frame-time.ts`](../../lib/frames/frame-time.ts)
- [`frames/frame-uri.ts`](../../lib/frames/frame-uri.ts)

### D2. Structural syntax

The parser constructs these Frames. Verify that their behavior survives
collection and resumption.

- [`frames/frame-array.ts`](../../lib/frames/frame-array.ts)
- [`frames/frame-group.ts`](../../lib/frames/frame-group.ts)
- [`frames/frame-lazy.ts`](../../lib/frames/frame-lazy.ts)
- [`frames/frame-schema.ts`](../../lib/frames/frame-schema.ts)
- [`frames/frame-import.ts`](../../lib/frames/frame-import.ts)

### D3. Expressions and evaluation

The core comparison group. Inspect the schema shortcuts in FrameExpr and the
separate atom walks used for iteration and counting.

- [`frames/frame-expr.ts`](../../lib/frames/frame-expr.ts)
- [`execute/eval-pipe.ts`](../../lib/execute/eval-pipe.ts)
- [`execute/evaluate.ts`](../../lib/execute/evaluate.ts)
- [`execute/execute.ts`](../../lib/execute/execute.ts)
- [`execute/hc-eval.ts`](../../lib/execute/hc-eval.ts)

## 3. The deletion test

Pick a file and name the decision it makes. Find the Frame that already had
enough information to make that decision. If the Frame can supply the answer
directly, remove the rediscovery and keep the observable behavior. If no Frame
can, identify the missing information first.

The strongest sign of progress would be adding a new syntactic Frame without
teaching a rereader, iterator and footprint collector how to recognize it again.
