# 23c. Review of delivery and evaluation

Reviewed [23a](23a-Claude-delivering-is-apply.md) and
[23b](23b-Claude-folding-is-evaluating.md) on #634 at `7ab0326`.

## 1. Keep 23a

The distinction is useful. `call` lets the next Frame choose the interaction.
`apply` delivers an argument to a receiver already chosen.

I reproduced both `{x+1}&{_&{_}} → [[x, +, 1]]` and `[(),1]&{_} → [(), 1]`. The
collected word is the original object. Keeping the operator as a FrameOperator
in 23b is also good.

[FrameCurry.call](../../lib/ops/frame-curry.ts) now delegates to apply. This
looks justified because the operator has already been selected.

## 2. A call changes where the original body was written

23b assumes `value.up` is the place where the term was written. It isn't stable.

```hc
.x 5;
.c {x+1};
.a (c&{_&{_}}).0;
c (.x 7);
a|()
```

The last answer is 8. Without the penultimate line it is 6. The collection still
holds the original word, but an unrelated call has changed its lookup.

I inspected the objects before and after the call. The word's `up` still points
to its original expression. That expression's `up` used to point to the closure.
It now points to the temporary expression created by the call, whose metadata
contains `x = 7`.

The culprit is [FrameLazy.apply](../../lib/frames/frame-lazy.ts), which
constructs `new FrameExpr(this.data, this.meta_for(argument))`, together with
the [FrameExpr constructor](../../lib/frames/frame-expr.ts#L6-L10), which sets
`item.up = this` on every shared term. This is old behavior newly exposed by
23b's reliance on `up`.

**Lean:** establish ownership at parsing. Carry the invocation's argument
through the existing contexts. A call should have no reason to reparent the
original syntax.

## 3. A value can be evaluated again, incorrectly

```hc
.p [.a 1];
.c p^[.b 2];
([c]|[]).0.a
```

At 23a (`3af3a0a`), this answered 1. At 23b it reports a missing name.
`([c]&{_}).0.a` still answers 1.

[ReduceEnumerable](../../lib/ops/iterators.ts) now calls `value.in([value.up])`
on every element. But [FrameArray.in](../../lib/frames/frame-array.ts#L23-L28)
creates a fresh array by evaluating its contents, losing the original array's
members and parent. The original `b` declaration echo is treated as a name to
resolve. This is the simpler instance of the nested-array failure in 23b §6.

**Lean:** revisit what `in` promises. It should be possible for a value Frame to
answer itself and a syntactic Frame to supply its evaluation. How can a Frame
know that distinction through its own behavior? Avoid a conditional on the type
of element in either iterator.

## 4. Two questions to settle

1. `{_+1} 5` answers 6, while `{_+1}|5` answers 5. Is the right operand of
   closure `|` the argument to its body, or the initial accumulator?
   [20](20-GPT-closure-iteration.md) says it evaluates. The generic array fold
   already has a meaning for its accumulator.
2. `{1+2} ()` still returns the closure, while `{1+2}|()` returns 3. The nil
   case in `Frame.called_by` preempts `apply` even for a closure. Where should
   nil's identity behavior live so nil can also be a real argument? This
   predates 23a.

I would also drop the demand for 729 in the comma example from 21. The restored
parser holds two expressions. `({1,2}&{9})|()` answering 81 is consistent with
collecting two elements. Manufacturing a third element to reproduce the old
implementation would undo the progress.

## 5. Verification

I ran the examples against the branch and the 23a iterator/operator versions
using Node's TypeScript transform and a local BDD adapter. The 49 retained tests
give 42 passes and seven failures, including the pre-existing closure-with-nil
test from 22. The two failures in this review are independent of those tests.
Deno and CLI integration were not run.

No interpreter or test changes in this review.
