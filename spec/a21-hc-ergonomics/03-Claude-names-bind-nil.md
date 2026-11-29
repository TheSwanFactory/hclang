# Ruling on Question 1: Names Bind Nil

**Author:** Claude, recording Ernie's ruling of 2026-11-29\
**Status:** Ruled and implemented in v0.62.8.\
**Answers:** [01](01-Claude-design-questions.md), question 1.

## Ruling

A name can be bound to nil. `.x ()` and `@x ()` bind `x` to nil.

Ernie's words: "I don't see any downside in allowing names to bind to nil."

## What 01 got wrong

01 called the old behavior undocumented. It was documented and tested:
`doc/LANGUAGE.md` said that applying nil to a declaration "binds nothing", and
three tests in `lib/execute/evaluate.schemas.test.ts` pinned it. This ruling
reverses that rule.

01 also described the cost as "binding nil removes the name". Nothing was ever
removed: `.x 1; .x (); x` answered `1`. The nil never reached the declaration.

## Why it was not a simple bug

Nil applied to a receiver leaves almost every receiver as it was, so `.x ()`
declaring nothing matched the rest of the language. Measured before the change:

| Applied to `()`                       | Answer    | What happens                       |
| ------------------------------------- | --------- | ---------------------------------- |
| Closure, `{7} ()`                     | `7`       | It runs, with `_` as nil           |
| Method, `o.m ()`                      | runs      | As a closure; `o.m` alone does not |
| Array, `[1, 2] ()`                    | `[1, 2]`  | Nil is ignored                     |
| Array with `apply`, `[.apply {…}] ()` | unchanged | The declared `apply` is not called |
| Number, text, `<>`                    | unchanged | Nil is ignored                     |
| Operator, `1 + ()`                    | `1`       | Nil is ignored                     |
| Declaration, `.x ()`                  | `.x`      | Still pending                      |
| Nil, `() 5`                           | `5`       | Nil answers the argument           |

The receiver decides first: `Frame.call` asks the argument, and nil answers the
receiver, but a closure overrides `call` and never asks. So a closure was the
one receiver that took nil as a real argument.

The inconsistency was inside the closure. Its own parameter `_` was bound to nil
and hid an enclosing `_`, yet `.a _` on the next line did not carry that nil to
`a`:

```css
.a 5;
.f {
  .a _;
  a
}
f (1 = 2)
  # 5
```

A false argument left `a` undeclared, and the body read the caller's `a`.

## The change

A declaration is now the second receiver that takes nil, and it decides on its
own side, as the closure does: `FrameSymbol.call` applies nil to a pending
declaration. Nil's rule in `Frame.called_by` is unchanged, so reduce and every
other nil-skipping path behave as before.

```css
.x ();
x
  # ();
.ok (1 = 2);
ok ? {
  “yes”
}
: {
  “no”
}
# “no”;
.a 5;
.f {
  .a _;
  a
}
f (1 = 2)
  # ();
[.x (); .y 2]
  # [.x (); .y 2;];
[.x (); .y 2] && {
  _
}
# [[.x, ()], [.y, 2]]
```

What follows from it:

- **A nil name hides an outer one.** An inner `.x ()` hides an outer `x` where
  the outer `x` used to show through. This is the only change to programs that
  ran before.
- **`@x ()` writes nil.** The write alias evaluates to the same pending
  declaration.
- **A schema judges nil.** `.x <()> ()` binds under the void schema, and
  `.x <1> ()` is `$!.type-error .x <1> ()` where it used to bind nothing without
  complaint.
- **Nil is not missing.** `.o [.x ()]; o.x` answers `()`, and a name the
  aggregate lacks is still `$!.name-missing`.
- **A comment is not a value.** A comment is void without being nil, so
  `.x #note#` is still a declaration waiting for its value.
- **A nil field adds no element.** `[.x (); .y 2].#` is `0`.

## Not included

Nothing removes a name, before or after. Clearing a local so that a parent's
name shows again would be a new operation. Frames already tell a name bound to
nil from a missing one, so it could get a spelling of its own later.

## In `hc/denum.hc`

The ratio methods name their test, `.unary (_ = ())`, in place of the Count flag
`.u ((_ = ()) ? {1} : {0})`. `denum-args` names its argument before checking it,
so the `__` it read inside a branch is gone.
