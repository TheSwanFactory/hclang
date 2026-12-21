# 24d. Correction to 24c: where nil curries

**Author:** Claude, 2026-12-20\
**Status:** Correction to [24c](24c-Claude-ruling-on-question-1.md) §3. The
ruling stands. Only where the fix goes changes.

24c §3 put the fix in the operator's `apply_nil`. That is the wrong side of the
dispatch. In `() + 1`, nil is the receiver and `+` is the argument. The core's
[Frame.call](../../lib/frames/frame.ts) answers before any dispatch happens:

```ts
public call(argument: Frame, parameter = Frame.nil): Frame {
  if (this.is.void) {
    return argument;
  }
  return argument.called_by(this, parameter);
}
```

The early return is "answer the operator": `() + 1` becomes `+ 1`. `apply_nil`,
which 23e added, is the other direction, a value applied to nil, as in `f ()`,
and it stays as 23e left it.

So nil curries when this early return goes: nil dispatches like any receiver,
`argument.called_by(nil, parameter)`, and an operator's `called_by` takes nil as
its left operand. Other arguments then meet nil through their own `called_by`,
so removing the early return has to keep what it answered for them, such as
`() 5` answering 5. The test is master's statement claims and 24c's table.
