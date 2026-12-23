# 05. Ruling on grain, and prefix operators are refused

**Author:** Claude (Claude Code), recording Ernie's rulings of 2026-12-22\
**Status:** Ruled and built, for v0.76.0.

## 1. Question 1 of 03 is ruled

Ernie approved the lean: a single bit applied to every bit of the other side
leaves that side's grain alone, so `0x5 +^ 0b1` is `0xa`. 04 had built it that
way.

## 2. An operator with no left operand is an error

It used to be dropped. An expression starts from nil, nil applied to an operator
answers the operator, and an operator applied to a value answered the value.

| Expression  | v0.75.0 | Now                              |
| ----------- | ------- | -------------------------------- |
| `--5`       | `5`     | `$!.operator-operand-missing --` |
| `7 =7`      | `49`    | `$!.operator-operand-missing =`  |
| `0b1 +^0b1` | `0b11`  | `$!.operator-operand-missing +^` |
| `-“a”`      | `“a”`   | `$!.operator-operand-missing -`  |

It belongs with this spec because of the third row. With a space before `+^` and
none after, the operator is a prefix of the second operand, so the two values
were joined, and defining `+^` did not change that.

- **`+` and `-` keep their prefix meaning** on numbers.
- **An operator alone is still a value.** `(++)` is `++`, and walking `{a + 1}`
  still hands out `+`.
- **A fold gives a leading operator its left operand.** `{* 2} | 5` is `10`.
  Calling that closure, `{* 2} 5`, gives it none and is now refused.

`FrameOperator.apply` decides it, in one place.

## 3. What relied on it

No testdoc did, `hc/hotel.hc` of #652 included. Two unit tests pinned `- [1, 2]`
as `[1, 2]`, to show that a prefix `-` does not negate a Denum. They now show
that it is refused.

## 4. Not changed

`1 +7` is still `7`: it reads as `1 (+7)`, one copy of 7. The sign is a real
prefix there, so nothing is dropped, though `1 + 7` may have been meant.
