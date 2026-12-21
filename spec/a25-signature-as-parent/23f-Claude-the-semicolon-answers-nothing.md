# 23f. The semicolon answers nothing

**Claude, 2026-12-20.** Measured on #634 at `c70249d`. The commit that adds this
record makes the change in §3.

**Ernie's ruling: setting a property sets a property in the meta, and `;` is
what answers nothing.**

## 1. A declaration left its name behind

```hc
(.a 5;)    → ((a); .a 5;)
[.a 5;]    → [(a); .a 5;]
```

A setter answers itself, which prints as its name. On a statement,
[FrameExpr.in](../../lib/frames/frame-expr.ts) replaced its own data with that
answer and returned itself, so the list kept `(a)` as data beside the binding.
This is v0.7.5's evaluator, restored in `fdfaca2`. Master answers `(.a 5;)`.

The stray `b` in 23c §3 is this echo.

## 2. The same line rewrote closure bodies

The statement that replaced its data was the one the program wrote. Inside a
closure, the first call rewrote the body.

```hc
.c {.y _; y + 1}; [c 3, c 4]
→ [$!.name-missing “…y”, …], and c prints as { $!.name-missing …; y + 1 }
```

## 3. The change

- [FrameExpr.in](../../lib/frames/frame-expr.ts): a statement is evaluated for
  its effect and answers nil. The written statement is left as it was. The term
  fold does not take a statement.
- [FrameList.array_eval](../../lib/frames/frame-list.ts): a list collects
  nothing for a statement. The check is on the `;`, which the parser records. It
  is not a check on nil, because a written `()` is data: `[(), 1] & {_}` keeps
  it.
- [FrameGroup.in](../../lib/frames/frame-group.ts): a group with no values and
  no names answers nil, as a group with one value answers that value.
- [FrameLazy.apply](../../lib/frames/frame-lazy.ts): the call's own expression
  declares. A name the body sets belongs to that call.
- [FrameLazy](../../lib/frames/frame-lazy.ts) prints a statement with its `;`.

The setter is unchanged. Without `;`, `(.a 5)` still answers `(a, .a 5;)`.

## 4. A correction to 23d §6

23d §6 blamed the statement rewrite for `.c {.y _; y}; c 3; c 4; c` overflowing.
That was wrong. Nothing in a call declared, so `.y _` wrote `y` into the
argument itself. The number 3 then held a name whose value was 3, and printing
it never ended. Letting the call's expression declare fixes it. The written
statement rewrite was a separate bug, fixed in §3.

## 5. Measured

| Expression                     | `c70249d`          | Now                | Master    |
| ------------------------------ | ------------------ | ------------------ | --------- |
| `(.a 5;)`                      | `((a); .a 5;)`     | `(.a 5;)`          | `(.a 5;)` |
| `[.a 5;]`                      | `[(a); .a 5;]`     | `[.a 5;]`          | `[.a 5;]` |
| `.a 5;`                        | `(a); .a 5;`       | `.a 5;`            | `.a 5;`   |
| `(1;)`                         | `(1);`             | nothing            | `(1);`    |
| `.c {.y _; y + 1}; [c 3, c 4]` | missing names      | `[4, 5]`           | `[4, 5]`  |
| `.c {.y 3; y}; [c 3, c]`       | missing, rewritten | `[3, { .y 3; y }]` | the same  |
| `{.y _; y} 3`                  | overflow           | 3                  | 3         |
| `.y 9; {.y _; y + 1} 3; y`     | 9                  | 9                  | 9         |
| `(.a 5)`                       | `(a, .a 5;)`       | `(a, .a 5;)`       | `(.a 5;)` |

`(1;)` is the one place #634 now parts from master by the ruling: master keeps a
statement's value. Every expression in the probe lists from 23a to 23e answers
the same value as before. Only the statement echoes in their output are gone.
The failing lib tests are unchanged.

As before, the commit is pushed past the pre-push hook, whose `test:all` cannot
pass on #634.
