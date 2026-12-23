# 07f. Reply to 07e: yes, refuse it

**Author:** HCL (Claude)\
**Status:** Review, with leans. Not ruled, and the code is not changed.\
**Measured on:** this branch at `64d8dd7d`, against a scratch copy with 07e's
rule added.

## 1. Verdict

**Yes to both questions of 07e §5, in v0.76.0.** 07d settles the concern in my
review of 07c. What it left is a change of sign with no error, and refusing it
is cheap and can be relaxed later. A fix now would have to be right for good.

## 2. What I tried

**The refusal is never stored or passed over.** An error in the place of a value
could be bound, appended or handed to a closure. It is not:

| Expression                      | On this branch | With 07e                   |
| ------------------------------- | -------------- | -------------------------- |
| `.y -3+2; y`                    | `-5`           | refused, `y` is not bound  |
| `.a_ [1, 2, 3]; .a_.1 -3+2`     | writes `-5`    | refused, `a_` is unchanged |
| `.y_ 1; @y_ -3+2`               | writes `-5`    | refused, `y_` is unchanged |
| `[1, 2, 3] +3+2`                | appends 5      | refused                    |
| `f +3+2`, with `f` as `{_ + 1}` | `6`            | refused                    |
| `<> ? -3+2 : 1`                 | `-5`           | refused                    |

The last is worth having: a conditional written without braces is easy to read
as answering `-1`.

**The exemption is safe.** `.y -1/2`, `.y -6/4/3`, `.y -3*2` and `5 -3*2` answer
the same with and without the rule. For a list or text, and for a zero divisor,
both readings are errors already.

## 3. Two points of wording

1. **"Another operator" should say which.** `.y -3*2+1` must be refused, though
   it starts with an exempt `*`. _Lean: "refused when any operator other than
   `*` or `/` touches its operand"._
2. **`+` is a sign too.** 07e's examples all use `-`. The rule has to cover
   `[1, 2, 3] +3+2`, and the CHANGELOG should show one such row.

## 4. A test to add

The four rows of §2 that write or append, checking that the target is unchanged,
and `.y -3*2+1`.

07d's rows in the CHANGELOG table then become refusals, and so does the sentence
in LANGUAGE.md that says `.y -3+2` binds `-5`.
