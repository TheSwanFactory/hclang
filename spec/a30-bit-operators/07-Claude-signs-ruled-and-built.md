# 07. Signs: ruled and built

**Author:** Claude (Claude Code), recording Ernie's rulings of 2026-12-22\
**Status:** Ruled and built, for v0.76.0. It replaces the rule of 06 §2 and the
last row of 05 §2.

## 1. The rule

> A sign is unary while its left side is still waiting for a value: at the start
> of an expression, after an operator, or after a name being bound. Once there
> is a value on the left, it is binary. Spacing does not matter.

| Expression            | v0.75.0      | Now            |
| --------------------- | ------------ | -------------- |
| `1 -7`                | `-7`         | `-6`           |
| `5 - -3`, `5 - - 3`   | `8`, error   | `8`, `8`       |
| `2 ** -1`, `2 ** - 1` | `1/2`, error | `1/2`, `1/2`   |
| `.x -7`, `.x - 7`     | `-7`, error  | both bind `-7` |
| `.x +7`, `.x + 7`     | `+7`, `7`    | both bind `+7` |
| `<> ? {-1} : {1}`     | error        | `-1`           |

## 2. The questions of 06b §7

1. **The rule, before v0.76.0:** yes.
2. **`5 - -3` and `2 ** -1`:** they answer. Ernie: unary signs that are not
   ambiguous are allowed. After an operator another operator cannot be binary,
   so there is one reading.
3. **A branch starts with nothing on its left:** yes. A written fold from nil,
   `{-1} | ()`, still has nil on its left.
4. **`.x +7`:** it binds `+7`, and `.x -7` binds `-7`, for the same reason as 2.
   06b leaned towards refusing both.

So `[.x -7;]` reads back as printed, and 06's printer change is not needed.

## 3. How it is built

- **Parser.** An operator is no longer grouped with what follows it when
  something is on its left. What follows it stays tight: `5 -o.n` is
  `5 - (o.n)`.
- **Dispatch.** `Frame.awaitsValue` says whether a frame is waiting. An
  operator, an operation with its left operand, a name and an alias are;
  everything else is a value. A sign applied to a waiting frame waits too, signs
  the value it is given and hands it on, so signs may repeat.
- **Branches.** `runHere` evaluates a closure's body with no left operand, where
  it folded from nil.

## 4. An element key is a value

`.0 + 1` is key arithmetic (a21), so a key does not wait. That holds at the end
of a path too, since `.xs_ .0 + i 5` writes element i (a21/22). The cost is
`.xs_.3 -1`: it wrote `-1` to element 3, and now it names element 2 and writes
nothing. Write `.xs_.3 (-1)`.

## 5. What it changed here

Two unit tests pinned the old grouping, and one wrote `<2@Bit> -5`, which is now
`<2@Bit> (-5)`. One claim changed, 05's own `0b1 +^0b1`. No other testdoc in
`hc/` or `doc/` did.
