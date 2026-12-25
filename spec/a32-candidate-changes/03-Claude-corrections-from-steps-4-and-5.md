# 03. Corrections to 01, found by building steps 4 and 5

**Author:** Claude (Fable 5.2), 2026-12-25\
**Follows:** [01](01-Claude-candidate-changes.md),
[02](02-HCL-rulings-and-sequence.md)\
**Status:** Steps 4 (#668) and 5 of 02's sequence are built. Each change of 01
they cover is built as ruled, but for one limit (§1). Four things 01 says about
the code are false (§2 to §5), and this record says what was built in their
place. Every answer below was measured, on the branch of step 4 for "before" and
of step 5 for "now".

## 1. 5.1: the joint product keeps a lower limit

01 asks for "one limit on the elements an operator may answer, and one error".
The error is one: `$!.size-budget`, followed by the operator. The limit is
1,000,000 for every operator but the joint product of `*`, which still stops at
262,144 records.

The limits do not count the same thing. A joint record holds both participants,
both paths and both tallies:

| What                                                         | Heap                                 |
| ------------------------------------------------------------ | ------------------------------------ |
| `&\|&`, 1,000,000 pairs                                      | 376 MB                               |
| joint product, 250,000 flat records                          | 575 MB                               |
| joint product of nested rows of 400, allowed 1,000,000 nodes | the host died, out of memory at 4 GB |

A limit that lets the host die has not done its work, so the lower bound stayed.
The other way to have one number is to lower the limit to 262,144 for every
operator, which would refuse a repeated list that v0.80.0 answers.

## 2. 2.1: five of the ten class tests went

01: "Code that goes: the ten `instanceof FrameCount` tests in `lib/`, for one
question asked of the value."

Five asked whether a value may be used as a count, and those went: the offset of
a key, the divisor of a deal, a declared size, and two in the array's reading of
its own declared size. They ask `Frame.countValue()` now.

The other five ask a different question, and stayed. Four are in
`fourth-hash.ts`: a Denum's loads are of the Count type, which a08 ruled is the
rung and not the value. One is in `joint-interaction.ts`, and asks whether a
value is a leaf.

The table of 01, as it now answers:

| Asked with                    | `2` | `3 - 1` | `4 / 2` | `2.0` | `2.5`   | `0 - 2` |
| ----------------------------- | --- | ------- | ------- | ----- | ------- | ------- |
| repeat, `n “ab”`              | yes | yes     | yes     | yes   | refused | refused |
| read, `n & {_}`               | yes | yes     | yes     | yes   | as 2    | as 2    |
| deal, `[1, 2, 3, 4] / n`      | yes | yes     | yes     | yes   | refused | refused |
| key offset, `xs (.0 + n)`     | yes | yes     | yes     | yes   | refused | refused |
| declared size, `.# {n}`       | yes | yes     | yes     | yes   | refused | refused |
| the Count type, `n ~ <2 .<>>` | yes | no      | no      | no    | no      | no      |

Two refusals changed their reason, since the value is now read before it is
refused:

| Program            | Before                      | Now                        |
| ------------------ | --------------------------- | -------------------------- |
| `[1, 2] / (1 - 1)` | `$!.division-domain /`      | `$!.division-by-zero /`    |
| `(0 - 2.0) “ab”`   | `$!.repetition-domain -2.0` | `$!.repetition-count -2.0` |

## 3. 3.1: one exception in `Frame.call` went, and one stayed

01: "Code that goes: the two exceptions in `Frame.call`, with
`Frame.isBooleanNegation`, which exists only to recognize `.!` there."

The exception for the size operators was dead code and went. The one for `.!`
stayed. `!` is not an operator: the global table has no `!`, and only nil and
`<>` answer `.!`, each by itself. So there is nothing for nil to look up, and
`isBooleanNegation` is still how nil answers it.

What nil looks up is every name in the global operator table, and the size
operators. That is more than the six arithmetic operators a dot may prefix on
other receivers, so it covers the rows of 01 that are not arithmetic:

| Program     | Before                  | Now                            |
| ----------- | ----------------------- | ------------------------------ |
| `() .+ 1`   | binds `.+ 1;`, then `1` | `1`                            |
| `() .- 1`   | binds `.- 1;`, then `1` | `$!.flop-domain -`             |
| `() .* 2`   | binds `.* 2;`, then `2` | `$!.occurrence-product-domain` |
| `() .& {_}` | binds `.& { _ };`       | `[()]`                         |
| `() .< 1`   | binds `.< 1;`, then `1` | `$!.numeric-domain < () 1`     |
| `() .= ()`  | binds `.= ();`          | `<>`                           |
| `() .^`     | `.^`                    | nil: nil has no parent         |
| `() .x`     | `.x`                    | `.x`                           |
| `() .<>`    | `.<>`                   | `.<>`                          |

A name that opens a statement is not applied to nil, so `[.+ {_ + 1}; .a 1]`
still declares `+`.

## 4. 6.1: the lexer bound pattern names

01: "Nothing shipped binds such a name: no `lib/` source, no `hc/` file, no
document."

The lexer's syntax table does. Its keys are patterns such as `/[1-9]/`, and the
lexer finds the reader for a character by the lookup 01 proposed to remove. So
the lookup was not deleted. It moved to the one frame that uses it,
`LexPipe.get_here`, and `MetaFrame.match_here` and `patternOf` are gone from
every other frame.

01 also found no program that the change reaches. One row does:

| Program        | Before | Now                    |
| -------------- | ------ | ---------------------- |
| `./\|/ 5; foo` | `5`    | `$!.name-missing .foo` |

`/|/` is spelled with operator characters, so it is one name, and it answered
for every unbound name in its scope.

## 5. 6.2: the written spelling stays, and only an integer's print changed

01: "Code that goes: the written spelling `FrameInt` carries, the sign test on
it in `FrameCount`, and `plusSpelling` and `minusSpelling`."

None of it could go. A decimal and a sequence are built from the integers
written next to them, and 01 leaves their spelling alone:

| Program             | Answers             | Reads the integer's written form for   |
| ------------------- | ------------------- | -------------------------------------- |
| `[-0.5, (-0).5]`    | `[-0.5, -0.5]`      | the sign of a zero                     |
| `[007.5, 01.02.03]` | `[007.5, 01.02.03]` | the leading zeros                      |
| `[+ 1.5, + 1/2]`    | `[+1.5, +1/2]`      | the sign `+` writes (`hc/numerics.hc`) |

So the integer keeps what it was written with, and no longer prints it:

| Program          | Before           | Now           |
| ---------------- | ---------------- | ------------- |
| `[0123, +5, -0]` | `[0123, +5, -0]` | `[123, 5, 0]` |
| `[+ 5, - 0]`     | `[+5, -0]`       | `[5, 0]`      |

Two consequences 01 does not name. A sign shows on a decimal and not on an
integer: `[+5, +1.5]` is `[5, +1.5]`. And an integer a host hands in as digits
of another script prints in ASCII digits: `١٢٣` prints `123`. No source spelling
reaches that, since such digits are not read as a number.
