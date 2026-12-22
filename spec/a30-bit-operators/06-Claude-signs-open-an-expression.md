# 06. Proposal: a sign counts only when it opens an expression

**Author:** Claude (Claude Code), from a discussion with Ernie on 2026-12-22\
**Status:** Proposed. Not ruled, and nothing is built.\
**Measured on:** this branch, with 05 built.

## 1. The problem

Ernie's view is that unary operators were a bad idea, and that at most `(- 7)`
should evaluate to `-7`. The harm is in the middle of an expression, where a
space changes the meaning:

| Expression        | Today                                 |
| ----------------- | ------------------------------------- |
| `1 - 7`, `1-7`    | `-6`                                  |
| `1 -7`            | `-7`: it reads as `1 (-7)`, a product |
| `[1, 2] & {_ -7}` | `[-7, -14]`                           |

05 does not catch these. It refuses an operator with no prefix meaning, and `-`
in front of a number has one.

## 2. The rule

**A sign is a prefix only when it opens an expression. Anywhere else an operator
takes the value on its left, whatever the spacing.**

An expression opens at the start of a statement, a list element, a group or a
closure's body. A fold still gives a body its left operand, so `{- 1} | 5` stays
`4`.

| Expression               | Today           | Proposed   |
| ------------------------ | --------------- | ---------- |
| `(- 7)`, `-7`, `[1, -7]` | negative seven  | the same   |
| `1 -7`                   | `-7`            | `-6`       |
| `[1, 2] & {_ -7}`        | `[-7, -14]`     | `[-6, -5]` |
| `7 =7`                   | an error, by 05 | `<>`       |
| `0b1 +^0b1`              | an error, by 05 | `0b0`      |
| `--5`, `!x`, `-“a”`      | an error, by 05 | the same   |

Only `+` and `-` have a prefix meaning, and only on numbers, as now.

## 3. What it costs

- **Parentheses after an operator, a name or a value.** `2 ** -1` becomes
  `2 ** (- 1)`, `f -7` becomes `f (- 7)`, and `.x -7` becomes `.x (- 7)`. A
  rough search of `hc/` and `doc/` found six such lines: two in
  `hc/numerics.hc`, and four telephone numbers written `+1.408…`. About 73 lines
  open an expression with a sign, and those keep working.
- **The printer changes in one place.** A property holding a negative prints as
  `[.x -7;]`, which would no longer read back. It would print `[.x (- 7);]`.
- **It is a parser change.** Today an operator that touches only the value after
  it is grouped with that value before evaluation.

A program that relies on `1 -7` being a product changes its answer without an
error. None was found in the repository.

## 4. Alternatives

1. **Only `(- 7)`.** The strictest form. HC prints a negative as `-7`, so
   `[1, -7]` and a bare `-7` would stop reading back unless every negative
   printed as `(- 7)`.
2. **Postfix, `7.-`.** Taken: it is subtraction waiting for its right operand,
   so `7.- 2` is `5`.
3. **A mark of its own, `¯7`,** as APL writes it. The mark would be part of the
   number and not an operator, and `-` would only ever subtract. `“ ”` and `" "`
   are a precedent for a canonical spelling with an ASCII one beside it. But
   every printed negative would change, and text meant for other programs, such
   as an SVG coordinate, needs `-7`. It could still be added after this rule.

_Lean: the rule of §2._

## 5. To rule on

1. **The rule, or one of §4.** _Lean: the rule._
2. **Before or after v0.76.0.** This would turn two of 05's errors into answers.
   _Lean: before, so that those spellings change once and not twice._
3. **A sign after an operator, `5 - -3`.** By §2 it is an error, since the
   second `-` has an operator on its left and not a value. _Lean: an error that
   names the operator, as in 05. Write `5 - (- 3)`._
