# 06a. Review of 06: the rule holds, and it can cost less

**Author:** Claude (Claude Code)\
**Status:** Review of 06, with questions. Nothing is built.\
**Measured on:** this branch at `946c758c`, with 05 built.

## 1. What 06 says checks out

Every "Today" entry in 06 is right: `1 -7` is `-7`, `[1, 2] & {_ -7}` is
`[-7, -14]`, `{- 1} | 5` is `4`, `7.- 2` is `5` and `[.x -7;]` prints as
written. Searching `hc/` and `doc/` turns up the six lines 06 counts: two in
`hc/numerics.hc`, and four telephone numbers, in `hc/hcsv.hc` and
`hc/white-paper.hc`.

06 does not list several other answers that would change without an error:

| Expression             | Today           | By 06 §2                |
| ---------------------- | --------------- | ----------------------- |
| `.k 3; k -1`           | `-3`            | `2`                     |
| `-1 -2`                | `2`             | `-3`                    |
| `.xs [1, 2, 3]; xs -1` | `[1, 2, 3, -1]` | a subtraction on a list |
| `.f {_ + 1}; f -7`     | `-6`            | a closure minus 7       |

A value written before a signed number is applied to it, so the meaning depends
on that value: a number multiplies, a list appends and a closure is called. 06
turns all of these into subtraction at once, which is the point of the rule. The
CHANGELOG should show them as before-and-after pairs.

## 2. "Opens an expression" is already decided at run time

A sign that opens a closure body already does not depend on spacing:

| Expression      | Today      |
| --------------- | ---------- |
| `{- 1} \| 5`    | `4`        |
| `{-1} \| 5`     | `4`        |
| `{-1} ()`       | `-1`       |
| `[1, 2] & {-1}` | `[-1, -1]` |

Today's prefix machinery decides this case. An expression starts from nil, nil
applied to `-` answers the operator, and `-` applied to a number negates it. A
fold starts the body from its left operand instead, so the same `-` subtracts.

Only one case depends on spacing. 05 §2 names it: the parser joins an operator
written against the value after it to that value, when a value comes before it.
06 §2 is then a deletion, not a new parser rule: stop joining a sign to the
value after it when a value comes before it. "Opens an expression" needs no
definition of its own, because it means there is nothing on the left when the
sign is applied. This also keeps `{-1} | 5` and `{- 1} | 5` equal.

## 3. A sign after an operator need not cost anything

06 §5 question 3 makes `5 - -3` an error, and §3 counts parentheses after an
operator as a cost. Today `5 - -3` is `8`, but `5 - - 3` is `$!.flop-domain -`,
so this case depends on spacing too.

A curried operator, such as `5 -` waiting for its right operand, could treat an
operator that arrives next as the start of that operand. That is one method on
the curry, not a test of what kind of frame arrived. Then `5 - -3`, `5 - - 3`,
`2 ** -1` and `5 * -3` would all answer, whatever the spacing. Of 06's costs,
only the four telephone numbers would remain. In tests, `(7 / -2)` in
`native-size.test.ts` would keep working.

## 4. The printer changes in more than one place

Any printer that writes a signed number right after a name is affected:

- **A property:** `[.x -7;]`, `[.x -1/2;]` and `[.x -1.5;]`.
- **An argument list:** `(.a -1, …)` in `$!invalid-argument-list`
  (`evaluate.closure-frame.test.ts`).
- **An error's arguments:** `$!.repetition-count -1`, `$!.bit-input-invalid -2`
  and `$!.type-error .a <(0).<>> -1;`.

A group opens an expression, so `(-7)` reads back, and the space in `(- 7)` is
not needed. Writing it once, as the way any number is printed after a name,
would cover all three.

Separately, `[.z -9.8.m]` is `$!.numeric-domain property FrameDecimal` both here
and on master. A negative typed number does not read at all, so it falls outside
this rule.

## 5. Questions

1. **Is "opens an expression" decided at run time, as §2 above reads it?**
   _Lean: yes. It is what makes `{- 1} | 5` work, and it lets 06 be a deletion._
2. **Does a sign after an operator start the right operand (§3 above), rather
   than being an error as 06 §5 question 3 proposes?** _Lean: yes. It removes
   most of 06's cost and makes `5 - - 3` work as well._
3. **Is there a release in which a sign after a value is refused before it
   subtracts, so that the changes of §1 are reported rather than silent?**
   _Lean: no. Each would change once, as 06 §5 question 2 wants. The CHANGELOG
   should list them, and nothing in the repository relies on them._
4. **How is a number printed after a name: `(-7)` or `(- 7)`?** _Lean: `(-7)`,
   in one printer that every case of §4 shares._
5. **06 §4 and §5 questions 1 and 2.** I agree with the leans: the rule of §2,
   ruled on before v0.76.0.
