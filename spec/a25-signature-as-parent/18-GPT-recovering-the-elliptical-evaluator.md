# 18. Recovering the Elliptical Evaluator

**Author** GPT, 2026-12-20  
**Status** Design proposal for a25 after [17](17-Claude-no-special-cases-applied.md).
Source review at `ce34b12`. The experiments below are proposed, unrun.
Existing rulings stand.

## 1. Hofstadter's flute

How much music can we play with the holes we already have?

The [white paper](../../hc/white-paper.hc) gives HC one expression rule.
Evaluate each term in context and apply the running answer to the next
value, from left to right. The answer is itself a Frame. It can take
the next term.

That last sentence gives us a test. **Stop an expression between any two
terms. What must its answer carry for evaluation to continue?**

Hold the remaining terms, context and observable state fixed. If the
same answer can lead to different behavior depending on how the prefix
was written, we have found a missing distinction. Either the answer
must express it, or we owe the language another rule.

This test allows state, identity, lexical scope and effects. It does
not license replaying an effectful prefix. It asks whether we can
continue from the result we already have.

## 2. A candidate basis

The seven [primitive operators](../../doc/shannon/14-Axiomatic.md) are
one inventory. Here is a different question. Which interactions does
the evaluator itself have to know?

1. **Evaluate** a Frame in a context. It answers a Frame.
2. **Apply** a Frame to a Frame. It answers a Frame.
3. **Resolve** a name in a context. Keep the access the path grants.
4. **Bind** a value at a place. Specify what becomes visible and what
   the binding answers.
5. **Collect** answers into a Frame. Preserve their order and bindings.
6. **Defer** an expression with its lexical context for later application.
7. **Inherit** by continuing a lookup through a declared parent.

Seven is a conjecture. Try to shrink it. If inheritance is resolution
continued in another Frame, remove it as an independent operation. If a
closure is a Frame whose evaluation preserves its body and whose
application evaluates that body, what work remains for defer? Conversely,
if binding needs two different answers, give a witness before adding one.

For a nonempty run of ordinary terms the proposed reference description is

```text
answer ← evaluate(first, context)
for term in rest
    operand ← evaluate(term, context)
    answer  ← apply(answer, operand)
return answer
```

Each step sees effects of earlier steps. The empty expression answers
nil. Seeding every run with nil would silently assume that applying nil
is equivalent to starting a run. [FrameExpr](../../lib/frames/frame-expr.ts)
already distinguishes an explicit nil receiver from the initial
accumulator for Size. Starting with the first answer removes the need
for that distinction in the fold. Check leading addresses and explicit
nil before claiming equivalence. Failure handling, schema forms and
operator dispatch still need derivations.

## 3. Where the music stops

### 3A. Two ways to write a parent

[09](09-HCL-no-more-special-cases.md) R4 and
[13](13-Claude-ruling-r4-and-the-remaining-gaps.md) give us a precise
comparison. Start each run with a fresh `.f_ {a}`.

```hc
; .f_ {a}; .s ((.a 1) ^ f_); [f_ (), s ()]
; .f_ {a}; .f_.^ (.a 1); f_ ()
```

[17](17-Claude-no-special-cases-applied.md) measured a missing name
and 1 in the first run, and 1 in the second. We want both calls in
the first run to answer 1. The operator and the member setter must
agree on which Frame acquired the parent. They may have different
return conventions.

Trace the first loss of information. In
[projectRead](../../lib/frames/frame-symbol.ts) a closure can arrive
without the authority of its name. By the time
[BindType](../../lib/ops/type-operations.ts) receives it, the operator
cannot reconstruct that authority. A different decision inside the
operator cannot recover a distinction already lost.

**Lean.** Preserve the access obtained by resolution until application.
Have both spellings perform the same parent write. Keep a26's guarantees
for readers and aliases, including the [copy ruling](../a26-immutable-means-unchanged/09-Claude-ruling-lineage-through-copying.md).
The evaluator need not know how the runtime maintains them.

### 3B. What did the declaration answer?

The more revealing case is F9, which 09's C4 allowed us to keep.

```hc
; .f (.a, .b) ^ {a + b}
; .f ((.a, .b) ^ {a + b})
```

Read each line in a fresh context. In the first, stop just before
`^`. The fold has already applied `.f` to the group. In the second,
the parent write happens inside the group before the outer binding.

Today `BindType` recognizes a declaration echo, checks whether its
bound value looks like a signature, signs the closure and writes back
to the declaration's target. The echo carries real information. Its
existence alone does not violate composition. The question is why
**this operator** gets to reinterpret a completed binding.

Compare the two traces, including a subscriber on the destination and
a right operand that fails. Does anyone see `f` hold the signature
before it holds the closure? What remains bound on failure? Can a
callback reenter between the two writes? Equal final printouts cannot
settle those questions.

If a declaration commits immediately, a subsequent operator cannot
make an already observed write disappear. If the first spelling
promises one publication, something must defer that binding. Such a
rule would affect every declaration and needs an account of when a
standalone declaration becomes visible.

**Lean.** Use the grouped form as the reference derivation. Preserve
the accepted short spelling while testing it. Reopen C4 if its behavior
requires a private convention in `^`. Do not infer that parentheses
are universally transparent. [a27/03](../a27-group-of-one/03-Claude-rulings-on-02.md)
explains when a group acquires properties of its own.

## 4. How far the same interactions take us

- **Signatures.** Bind the parent once. Resolve defaults through the
  ordinary lookup order. At application, place positions and validate
  requirements before running the body. A required but unused name
  tests that last obligation. Lookup alone would miss it.
- **Methods.** Resolve a member and apply the answer. Compare immediate
  application with holding the bound method and applying it later.
  Both must retain the receiver and its granted access while preserving
  the body's lexical scope.
- **Calls.** Evaluate the deferred body in a fresh expression context.
  A plain declaration binds there. Reassignment resolves an existing
  place. Changing the argument's marker cannot redirect a local
  declaration ([11](11-Claude-rulings-on-10.md), R5-1).
- **Mutation.** A path supplies authority to a write. Two handles can
  reach the same Frame today and legitimately diverge tomorrow. Use
  [a26/07](../a26-immutable-means-unchanged/07-HCL-lineage-and-reference-commits.md)'s
  two independent loans in one container to challenge any smaller model.

These are partial derivations. They identify what an answer must
preserve, without making each implementation mechanism a primitive.

## 5. Can the same fold walk a body?

[17](17-Claude-no-special-cases-applied.md) proposes visiting names
and reading their markers. A marker tells us what a path permits.
A scheduler also needs to know what resolving that path depended on.

Suppose a body reads `a` from its parent because its own Frame has no
`a`. Another event supplies a local `a`. The original parent and its
marker are unchanged, yet the answer changes. The unsuccessful lookup
was a dependency. The [current walk](../../lib/frames/access-footprint.ts)
already accounts for it. A simpler walk has to preserve that fact.

Try interpreting the same expression twice on paper. Ordinary evaluation
produces values and effects. A conservative interpretation carries
possible answers and dependencies through the same composition steps.
It must never run a user callback to discover what the callback might
do. When it cannot bound the answer, keep the existing opaque fallback.

The check is inclusion. Every actual shared read and write must be
covered by the prediction for a certified event. An always-opaque walk
passes that check vacuously, so also compare how many previously
independent events can still run independently.

## 6. The smallest useful experiment

Start with the two pairs in §3. Trace each prefix through the existing
evaluator. Record the answer available to the next application, the
place it can affect, and each publication visible outside the expression.

1. Derive the two parent writes from one operation. Check a marked name,
   an immutable name and a fresh literal, with a reader already present
   where possible.
2. Compare the two declarations under success, failure and reentry.
   Identify the first observable difference, if any.
3. Replay the derivation as a conservative walk. Include the inherited
   lookup from §5 and one computed target whose identity is unknown.

For each exception we propose removing, name the interaction that now
does its work and the witness that could disprove the replacement.
Keep the working implementation as a comparison throughout.

**My first question for a ruling is when a declaration becomes visible.**
If we answer that, we can tell whether the short spelling follows from
ordinary application, whether it has observably different semantics, or
whether HC needs a general account of deferred binding. That decision
reaches further than the implementation of signatures.
