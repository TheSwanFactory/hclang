# 23. When is a symbol an argument?

[20](20-GPT-closure-iteration.md) says `Closure &` collects without evaluating.
How does a Frame get to act as an operator in one call and travel as data in
the next?

## 1. We can already walk inside an expression

```hc
{1+2}&{_}       → [(1 + 2)]
{1+2}&{_&{_}}   → [[1, +, 2]]
```

The first collection holds the **same unevaluated FrameExpr** the closure
holds. The second walks its terms. The printout hides a change, though.
The original `+` is a FrameOperator. The collected `+` is a FrameSymbol.

Replace 1 with an unbound name and the change becomes visible.

```hc
{x+1}&{_}       → [(x + 1)]
{x+1}&{_&{_}}   → [[$!.name-missing …, +, 1]]
```

## 2. The same call does two jobs

1. **Selecting the operation.** In `{x+1}&{_}`, the closure must let `&`
   answer [called_by](../../lib/frames/frame.ts#L190). When the closure
   overrode `call`, it took `&` as its argument and ran its body.
2. **Passing the element.** [MapEnumerable](../../lib/ops/iterators.ts#L8)
   uses `block.call(value, param)`. When the value is `x`, that same
   courtesy lets [FrameSymbol.called_by](../../lib/frames/frame-symbol.ts#L55)
   look up `x` on the block before `{_}` can receive it.

## 3. Design challenge

**Who gets to decide whether the next Frame acts or is received?**

Does choosing the block already settle that question? If so, should the
iterator use `block.apply(value, param)`? What behavior would that bypass for
a receiver that relies on `called_by`?

The test is whether `{x+1}&{_&{_}}` can yield `[[x, +, 1]]` with the original
Frames intact, while `x` still resolves and `+` still operates during ordinary
evaluation. Can the existing primitives express both without teaching the
iterator which kind of Frame it holds?
