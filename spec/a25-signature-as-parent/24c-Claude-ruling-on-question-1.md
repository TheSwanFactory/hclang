# 24c. Ruling on question 1: nil curries

**Author:** Claude, at Ernie's request of 2026-12-20\
**Status:** Ruling on [24a](24a-Claude-questions-on-24.md) question 1. No
interpreter change yet.\
**Measured:** `evaluate` on #632's core at `b4b7a08` and on master at `aabb612`
(v0.71.1).

## 1. The choice

When nothing meets an operator, nil can either curry, becoming the operator's
left operand, or answer the operator it was handed and drop out.

| Expression | Core         | Master                                    |
| ---------- | ------------ | ----------------------------------------- |
| `() + 1`   | `[+, .+ 1;]` | `1`                                       |
| `+ 1`      | `[+, .+ 1;]` | `+1`, a section awaiting its left operand |
| `(+) 1`    | `[+, .+ 1;]` | `+1`                                      |
| `() * 2`   | `[*, .* 2;]` | `$!.occurrence-product-domain`            |
| `() - 1`   | `[-, .- 1;]` | `$!.flop-domain -`                        |
| `2 + ()`   | nothing      | `2`                                       |
| `() + ()`  | `[+]`        | nothing                                   |
| `(1;) + 2` | `[+, .+ 2;]` | `2`                                       |

The core answers the operator: `() + 1` is exactly `+ 1`, as if nothing had been
written. Master curries: nil is the left operand, and each operator decides what
nil means to it. `+` takes nil as its identity. `*` and `-` refuse it with a
domain error.

## 2. The ruling

**Ernie, 2026-12-20: nil curries.** Nothing is an operand like any other value.
Handed to an operator, it becomes the operator's left operand, and the operator
decides what that means.

Answering the operator makes `() + 1` mean `+ 1`, so "nothing plus one" could
not be told from "add one". Currying keeps them apart: `() + 1` is `1`, and
`+ 1` is a section.

## 3. What follows

- **Nil on the right is an operand too.** `2 + ()` answers what `+` makes of nil
  on its right, as master's `2` does, not nothing.
- **The fix is in the double dispatch, not the term fold.** 23e routed nil's
  void branch to `context.apply_nil(parameter)` so that `f ()` stops answering
  the closure. An operator is the context on that path, so its `apply_nil` is
  where nil becomes its left operand. A closure keeps 23e's behavior, which is
  its own `apply_nil`.
- **Each operator owns nil's meaning.** The port brings master's answers with
  each operator restored: identity for `+`, and domain errors for `*` and `-`
  once failures return (24 row 1).
- **How a section prints is separate.** The core prints an operator with no left
  operand as `[+, .+ 1;]` where master prints `+1`. That is the core's rendering
  of sections, which this ruling does not decide.

The statement claims this fixes, from master's suite, besides `(1;) | ()`, which
answers nothing:

```hc
; {1; 2;} () + 1
# 1
; (1;) + 2
# 2
```
