# 07e. Refuse a sign whose operand is ambiguous

**Author:** Claude (Claude Code), from Ernie's question of 2026-12-22: could we
error more cheaply than fixing?\
**Status:** Proposed. Not built on this branch. Tried in a scratch copy.\
**Measured on:** this branch at `f5a27951`.

## 1. The problem

07d §3 left a silent change. Terms that touch go first, so a sign after a name
or an operator now applies to all of `3+2`:

| Expression | v0.75.0 | This branch |
| ---------- | ------- | ----------- |
| `.y -3+2`  | `-1`    | `-5`        |
| `.y -3-2`  | `-5`    | `-1`        |
| `.y -2**2` | `4`     | `-4`        |
| `5 - -3+2` | `6`     | `10`        |
| `5 -3+2`   | `-5`    | `0`         |

Alone, `-3+2` is `-1` on both.

## 2. The proposal

**A sign with a space before it and none after is refused when another operator
touches its operand.** The answer is `$!.sign-ambiguous -3+2`, with the terms as
written. The writer groups what was meant: `.y (-3+2)`.

| Expression                | Proposed     |
| ------------------------- | ------------ |
| every row of §1           | refused      |
| `.y (-3+2)`               | `-1`         |
| `.y - 3+2`                | `-5`         |
| `5 -3 + 2`                | `4`          |
| `-3+2`, `[1, -3+2]`       | `-1`         |
| `5 -o.n`, with `o.n` as 3 | `2`          |
| `.y -1/2`, `.y -3*2`      | `-1/2`, `-6` |

**`*` and `/` are exempt.** The answer is the same whichever goes first, and
`[.x -1/2;]` must read back, since that is how a negative rational prints.

## 3. Why not fix it instead

- **In the parser.** 07d §3 says the parser cannot tell a name from a value on
  the left. That is too strong: it can see that `.y` is written as a name. But
  it would still guess wrong in a fold, where `{.n -3+2} | o` reads a value, and
  would miss a computed path, `.a_ (.0 + i) -3+2`.
- **In evaluation.** It would be right every time, but evaluation would have to
  look inside an expression before running it, which HC does not do. Printing
  and walking a closure would change too.

The refusal needs neither. It depends only on how the expression is written, so
what is on the left does not matter.

## 4. What it costs

- **Code:** about ten lines in `ParsePipe.finish`, where the operator is already
  split from what follows it.
- **Spacing matters here:** `.y -3+2` is refused and `.y - 3+2` is `-5`. That
  bends 07 §1, but with an error and not a different answer.
- **It can be relaxed later** without changing any answer.
- **Programs:** in the scratch copy all 49 testdocs pass, and so does the Hotel
  of PR 652 (55 of 55). One `lib` test fails, the one 07d added to pin §1's
  answers.

## 5. To rule on

1. **Is an ambiguous sign refused, in v0.76.0?** _Lean: yes. No release then
   answers §1 silently._
2. **The name.** _Lean: `$!.sign-ambiguous`._
