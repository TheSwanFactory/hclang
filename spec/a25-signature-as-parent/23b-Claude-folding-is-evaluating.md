# 23b. Folding is evaluating

**Claude, 2026-12-20.** A fix for the failure
[21](21-GPT-where-composition-breaks.md) §1 found and
[23a](23a-Claude-delivering-is-apply.md) §6 left open, measured on #634 at
`3af3a0a`. The commit that adds this record makes the change in §4.

**`|` should take the evaluator's own step: evaluate each term where it was
written, then apply the running answer to it.**

## 1. The fold skipped a step

[FrameExpr.in](../../lib/frames/frame-expr.ts) folds an expression in two steps
per term.

```ts
const value = item.in(contexts); // evaluate the term
const next_sum = sum.call(value); // apply the running answer to it
```

[ReduceEnumerable](../../lib/ops/iterators.ts) took only the second. That works
when the elements were evaluated already, as in an array literal.

```hc
[1, +, 2] | ()          → 3
.x 5; [x, +, 1] | ()    → 6
```

It fails when they are terms, as a closure's are and as `&` now collects them.

```hc
{1 + 2} | ()            → (1 ((+)) ((2)))
({1 + 2} & {_}) | ()    → (1 ((+)) ((2)))
```

## 2. Where a term was written

Each parsed atom's `up` is the expression that holds it, whose chain reaches the
closure and the scope the closure was written in. Atoms are not interned, so two
closures that both mention `x` hold different `x` objects with different `up`.
Evaluating a term in `[term.up]` is evaluating it where it was written.

## 3. Evaluating a value must answer the value

The fold now evaluates elements that are values too. Every value answers itself
except one. An operator evaluated to its bare symbol, and evaluating that symbol
again looked `+` up as a name in whatever context it was handed. The first fold
worked and the second broke it.

So [FrameOperator](../../lib/frames/frame-symbol.ts) answers itself when
evaluated. Applied to a value, it selects on that value, as its symbol does,
which is how `1 +` finds the curried `+`. The operator now survives evaluation
as well as collection: `.x 5; [x, +, 1]` holds the FrameOperator.

## 4. The change

```ts
// lib/ops/iterators.ts, ReduceEnumerable
return sum.call(value.in([value.up]), param); // was sum.call(value, param)

// lib/frames/frame-symbol.ts, FrameOperator
public override in(_contexts: Frame[] = [Frame.nil]): Frame {
  return this; // was FrameSymbol.for(this.data)
}

public override called_by(context: Frame): Frame {
  return FrameSymbol.for(this.data).called_by(context);
}
```

The iterator never asks what kind of Frame it holds.

## 5. Measured

| Expression                                      | `3af3a0a`         | With §4     |
| ----------------------------------------------- | ----------------- | ----------- |
| `({1 + 2} & {_}) \| ()`                         | `(1 ((+)) ((2)))` | `3`         |
| `(({1 + 2} & {_}) & {_}) \| ()`                 | `(1 ((+)) ((2)))` | `3`         |
| `{1 + 2} \| ()`                                 | `(1 ((+)) ((2)))` | `3`         |
| `.x 5; {x + 1} \| ()`                           | `(x ((+)) ((1)))` | `6`         |
| `{x + 1} \| ()`                                 | `(x ((+)) ((1)))` | `x` missing |
| `.x 5; .c {x + 1}; (c & {_ & {_}}) & {_ \| ()}` | —                 | `[6]`       |
| `.x 5; .c {x + 1}; .x 7; c \| ()`               | —                 | `8`         |

These answer as before: `[1, +, 2] | ()` is 3, `[1, 2, 3] | {_ + 1}` is 12,
`1 + 2` is 3, `(10 +) 2` is 12, `{_ + 1} 2` is 3, and `[1, 2] & (10 +)` is
`[11, 12]`. 23a's results stand, and the Frames `&` collects are still the
closure's own.

Every other `hc` example in 20c through 23 answers as it did, but for object ids
in diagnostics. The library tests fail the same set as at `3af3a0a`, lint is
clean, and both changed files type check.

## 6. What this does not fix

- **Atoms inside an array that is itself an element.**
  `.x 5; .c {x + 1};
  (c & {_ & {_}}) | {_ | ()}` reports `x` missing.
  [FrameArray.in](../../lib/frames/frame-array.ts) evaluates its elements in the
  contexts it is handed, here a fresh array written nowhere, not where each was
  written. Folding the same atoms directly works, as the `[6]` row shows.
- **`({1, 2} & {9}) | ()` is 81.** 21 expects 729, three nines with the comma
  kept as an element. That is what `&` collects, not how `|` folds.
- **A raw `_` folded outside its call.** `{_ + 1} | ()` answers `[]`. The
  argument `_` names lives in the contexts of a call, not on its `up` chain.
