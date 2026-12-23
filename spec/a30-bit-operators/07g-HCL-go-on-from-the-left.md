# 07g. Terms that touch go on from the value on their left

**Author:** HCL (Claude), after Ernie asked whether there was really no better
option than 07e\
**Status:** Proposed instead of 07e. It withdraws my recommendation in 07f. The
code is not changed.\
**Measured on:** this branch at `80e116f`, against a scratch copy.

## 1. The idea

HC already reads a sign by what is on its left. `{-3+2} | 5` is `4`, because a
fold goes on from its left operand, and `{-3+2} ()` is `-1`, because a call has
none. **Read terms that touch the same way.**

> Terms that touch and begin with an operator go on from the value on their
> left. If the left is still waiting for a value, they are that value.

Nothing is ambiguous then, so nothing needs refusing:

| Expression                | v0.75.0 | This branch | 07e     | Proposed |
| ------------------------- | ------- | ----------- | ------- | -------- |
| `.y -3+2`                 | `-1`    | `-5`        | refused | `-1`     |
| `.y -3-2`                 | `-5`    | `-1`        | refused | `-5`     |
| `.y -2**2`                | `4`     | `-4`        | refused | `4`      |
| `5 - -3+2`                | `6`     | `10`        | refused | `6`      |
| `2 ** -1+3`               | `4`     | `1/16`      | refused | `4`      |
| `<> ? -3+2 : 1`           | `-1`    | `-5`        | refused | `-1`     |
| `5 -3+2`                  | `-5`    | `0`         | refused | `4`      |
| `5 -3-2`                  | `-25`   | `4`         | refused | `0`      |
| `5 -o.n+1`, `o.n` being 3 | `20`    | `1`         | refused | `3`      |

- **After a name or an operator, these answers are those of v0.75.0.** Only a
  value on the left changes them, which is what 06 set out to do.
- **After a value, it is left to right:** `5 -3+2` is `5 - 3 + 2`. Of these,
  that is the reading most people would expect.
- **`*` and `/` need no exemption.**

## 2. Why 07e §3 did not find it

It says evaluation would have to look inside an expression before running it.
Evaluation already does this for a fold: `FrameExpr.evaluateTerms` takes a
starting value. What is new is one question, whether the terms begin with an
operator, and `awaitsValue` (07 §3) already answers the other.

It decides when the value is known, so a fold and a computed path come out
right: `{.n -3+2} | o` goes on from `o .n`, and `.a_ (.0 + i) -3+2` writes `-1`.

## 3. What it takes

| File            | Change                                                       |
| --------------- | ------------------------------------------------------------ |
| `parse-pipe.ts` | The 16 lines that split an operator from its operand (07) go |
| `frame-expr.ts` | One condition where terms are reduced, and a small helper    |
| `frame-list.ts` | Such terms print as they touched, `{ a -3+2 }`               |

07d's grouping stays, since it makes `-o.n` mean `-(o.n)`. The third change is
needed: printed as `a (- 3 + 2)`, the closure would not read back the same.

**Tested in the scratch copy:**

- **Unit tests:** two pinned answers change. 07d's `5 -3+2` becomes `4`, and the
  lexer test goes back to what it said on v0.75.0. Twenty-eight others fail with
  and without it on my local stand-in, so CI has to confirm those.
- **Testdocs:** nothing new fails in `hc/` and `doc/`, leaving out REST and
  `cd-elevator.hc`.
- **The Hotel of #652:** 55 of 55.

## 4. What it costs

- **The operators that are not signs follow it too.** `5 *3+2` is `17`, and was
  `25`. `[1, 2, 3] +3+2` appends 3 and then 2, where it appended 5.
- **A space after the operator still counts,** since terms that touch go first
  (a16): `5 - 3+2` is `0`, as on v0.75.0, and `5 -3+2` is `4`. So 07 §1's
  "spacing does not matter" holds for one operand and not for `3+2`. 07e has the
  same limit.

Both change without an error, so the CHANGELOG should show `5 -3+2` and
`5 *3+2`.

## 5. To rule on

1. **This instead of 07e, in v0.76.0?** _Lean: yes._
