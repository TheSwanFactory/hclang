# 01. Define, declare, and the comparator

**Author:** Claude (Claude Code), 2026-12-23\
**Status:** Built on leans. Ernie asked for the leans of State 002.10a to be
implemented. The comparator's meaning is his to change.\
**From:** State 002.10, rows B4 and B5, which are one decision about what
`; .a <?:>;` means.

## 1. Define or declare (B4)

**The rule stays, and is now in the language guide.** Spec 9 already has half of
it: a schema definition is a name whose value is itself a schema.

| Line                | `a`             | `a.<^>`  |
| ------------------- | --------------- | -------- |
| `.a <0b0, 0b1>`     | the type        | the type |
| `.a Bit`            | a missing value | the type |
| `.a <0b0, 0b1> 0b1` | `0b1`           | the type |

The two forms differ only in what `a` answers. **`a.<^>` answers the declared
type in every row.** So the locked line `.a <?:>;` already declares what a
reader of types needs, and neither the line nor the rule has to change.

Making a written type declare instead would leave no way to name a type.

## 2. The comparator (B5)

**`?:` is a test, and `<?:>` is the type of what passes it.**

```hc
; [1, -1, 2.5, 0] & {_ ~ <?:>}
# [<>, <>, <>, ()]
; .a <?:>; ((a.<^> & {_}) .0) & {_}
# [(_ = -(- _)), ?, { (_ = -_) = () }]
```

The test is that of State 002.09d: the opposite of the opposite is the thing,
and the opposite never is. It is written in HC, in `hc/contrast.hc`, and read
through `class-prologue.ts` as the Denum class is. So its laws are words that a
program can read, and the evaluator knows nothing about them.

**`?:` is a value only while its left side waits for one,** the rule signs
follow (a30/07). After a value it is still an operation that does not exist, so
`x ?: 7` stays an error.

`Frame.asOpening` asks a term what it is when it opens an expression. Every
frame is itself, and an operator whose spelling has a value answers the value.
Other operators are unchanged: `<+> & {_}` is `[+]`.

## 3. What this leaves

- **Only numbers are Contrasts,** because unary minus applies only to numbers.
  `0b1` is refused. That waits on State 002.10, B6.
- **The type prints as its test,** not as `<?:>`, as any type named by a word
  does.
