# 20a — Iterator Termination and POST Encoding

**Author:** ChatGPT, following Ernie's end-note direction.\
**Status:** Design refinement; not yet implemented.\
**Answers:** [20-Ernie-basic-write-support.md](20-Ernie-basic-write-support.md).

## Existing iterator semantics

[iterators.ts](../../lib/ops/iterators.ts) already distinguishes two planes:

- `|` folds enumerable elements into a receiver.
- `||` folds keyed member tuples into a receiver: visible properties first,
  then indexed elements, in their existing order.
- `&` and `&&` map the respective streams rather than sharing one accumulator.

[Frame.reduceInto](../../lib/frames/frame.ts) currently threads each element
through the accumulator and returns the final accumulator. It does not send an
end-of-stream note.

## Proposed write semantics

```hc
Writer | resource
Writer || resource
```

- The single pipe sends enumerable body content. The resource accumulates
  the content using the existing character-content conventions.
- The doubled pipe sends keyed member tuples. The resource can accumulate
  them as fields for form encoding, with the encoding and content type
  configured by the harness. It must not silently discard indexed members:
  whether decimal index keys are accepted as form fields or refused is an
  explicit encoding choice.
- An iterator sends an end note to the receiver at successful exhaustion.
  The resource accumulates input without dispatching HTTP requests, then
  emits exactly one authorized POST when it receives the end note, including
  for an empty stream if the grant permits it.
- An end note is a control notification, not body data or a form field.
  An interrupted or failed stream must not be mistaken for successful
  completion and cause a partial POST.
- Return the ordinary write result or refusal on completion. Preserve
  authorization, budgets, evidence and uncertain-effect behavior from 20.

## General iterator contract

Termination belongs to the iterator protocol, not to an HTTP-specific
operator or a new HC syntax. Ordinary receivers must retain their current
results, including empty folds. Completion-aware receivers can finalize
their accumulated state. Define the precise end-note representation and
interaction with partial-fold composition before implementation; mapping
operators' independent receivers also need explicit termination semantics
rather than accidentally issuing one POST per input.

## Acceptance

- Single-pipe writing sends one complete body, not a POST per element.
- Doubled-pipe writing preserves member names and values and encodes an
  authorized form through the same resource interface.
- End is emitted exactly once on successful completion, including an empty
  fold, and is not serialized into the body.
- Aborted accumulation does not dispatch a partial POST.
- Existing non-resource iterator behavior remains compatible.
- Simulated and live adapters use the same HC expressions and obey the same
  authority limits.

No new HC grammar is proposed. The specific end-note representation, form
encoding policy for mixed members, and compatibility with the existing
REST exchange interface remain design choices to resolve explicitly.
