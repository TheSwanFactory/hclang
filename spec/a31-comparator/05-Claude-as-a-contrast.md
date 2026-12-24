# 05. As a contrast

**Author:** Claude (Claude Code), 2026-12-24\
**Status:** Ruled by Ernie. Built in PR #659. Replaces 04 §3's account of `?:`
outside a type, and 04 §5.

## 1. The rulings

- "I read it as meaning "as a contrast"."
- "It feels like zero and empty should convert to nil. This actually makes it
  more useful, since it differs from `:`."
- He then approved three leans: the conversion of §2, that it holds wherever
  `?:` is written outside a type, and that `<?:>` checks and does not convert.

## 2. Outside a type, `?:` converts

`x ?:` and `?: x` are both `x` as a contrast: `()` when nothing is there, and
`<>` otherwise.

| Value                                  | `x ?:` | `x ? <> : ()` |
| -------------------------------------- | ------ | ------------- |
| `()`                                   | `()`   | `()`          |
| `0`, `0.0`, `0.0.m`                    | `()`   | `<>`          |
| `“”`, `[]`, `\0\`, `{}`                | `()`   | `<>`          |
| `7`, `0.5`, `“a”`, `[0]`, `[()]`, `<>` | `<>`   | `<>`          |
| `0b0`, `0b1`                           | `<>`   | `<>`          |

`0b0` is one bit, so it is something, and both sides of the Hotel stay `<>`.

`04` built a second meaning by mistake: before a value `?:` ran the type's test,
so `?: 0` and `0 ?:` disagreed, and `.x ?: 7` bound `x` to the test.

## 3. What counts as nothing

**A value whose Count, `.#`, is 0 is empty.** Two kinds of value answer
differently, each for itself:

- **A number compares with zero.** The lean Ernie approved used the Count for
  numbers too. That was wrong: `0.5.#` and `(1 / 3).#` are 0. A quantity asks
  its magnitude.
- **`<>` is `<>`,** though it lists no terms.

Two results follow from the Count. An aggregate with members and no elements,
`[.k 1;]`, is empty. A duration has a Count of 1, so `%PT0S%` is `<>`.

## 4. In a type, `?:` checks

| Line         | `x`                        |
| ------------ | -------------------------- |
| `.x ?: 7;`   | `<>`: 7 as a contrast      |
| `.x <?:> 7;` | `7`: checked, and kept     |
| `.x <?:>;`   | unset: declared a Contrast |

The type holds the test of `hc/contrast.hc`, and not the conversion. A type made
from the conversion would refuse `()`, and would state no law for a program to
read. Converting a value it admits would make `0b0` and `0b1` one value.

## 5. `x ?: 7`

`?:` takes one value, so `7` is applied to the answer: `7` when `x` is nothing,
and `<>` when it is not. A default is `x : 7`.
