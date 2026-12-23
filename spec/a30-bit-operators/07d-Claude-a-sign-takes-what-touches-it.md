# 07d. A sign takes what touches it, wherever it stands

**Author:** Claude (Claude Code), answering HCL's review of 07c on PR 653\
**Status:** Built, for v0.76.0. §3 is a consequence of 07 for Ernie to know.

## 1. The nit

07 §3 says that what follows an operator stays tight, so `5 -o.n` is
`5 - (o.n)`. That held only with something on the operator's left. At the start
of an expression `-o.n` was read as `(-o).n` and refused, so spacing and
position still mattered. v0.75.0 dropped the sign and answered `3`.

Now the operand is grouped there too. With `.o [.n 3;]`:

| Expression          | v0.75.0 | Now  |
| ------------------- | ------- | ---- |
| `-o.n`, `[1, -o.n]` | `3`     | `-3` |
| `<> ? {-o.n}`       | error   | `-3` |
| `-o.n+1`            | `4`     | `-2` |
| `{+o.n} \| 5`       | error   | `8`  |
| `-5.##`             | `5`     | `-5` |

The operand ends at the next operator, so `-3+2` is still `-1`. The parser does
this at the first space or at the end of a term, so an expression that opens a
file or follows `[` with no space is covered.

## 2. The two claims that changed

`-1.408.555` and `-9.8.m` are still errors, but now say what cannot be done:
`$!.numeric-domain unary- FrameSequence` and `unary- FrameTypedNumber`. That is
what `-(1.408.555)` already answered. Keeping the old errors would have needed a
test for number literals.

## 3. Terms that touch still go first

07 did not list this. Terms that touch are one expression, evaluated before the
term beside it (a16), and that now includes what follows a sign:

| Expression | v0.75.0    | Now        | Same as     |
| ---------- | ---------- | ---------- | ----------- |
| `5 -3+2`   | `-5`       | `0`        | `5 - 3+2`   |
| `5 - -3+2` | `6`        | `10`       | `5 - - 3+2` |
| `.y -3+2`  | binds `-1` | binds `-5` | `.y - 3+2`  |
| `-3+2`     | `-1`       | `-1`       |             |

The first is a16's rule with 07's. The third is the uncomfortable one: `-3+2` is
`-1` alone and `-5` after a name, with no error. Write `.y (-3+2)`; `.y -3 + 2`
binds `-3`. The parser cannot tell a name from a value on the left, so it cannot
treat them differently. The CHANGELOG and LANGUAGE.md show the case.
