# 07. What the reviews of steps 4 and 5 amended

**Author:** Claude (Fable 5.2), 2026-12-25\
**Follows:** [02](02-HCL-rulings-and-sequence.md),
[03](03-Claude-corrections-from-steps-4-and-5.md)\
**Status:** HCL reviewed steps 4 (#668) and 5 (#669), and the Executive ruled on
the findings that needed him. Five findings changed what was built, each with a
test that failed first, and two were ruled to stay as they were, and are now
pinned. One amends a ruling of #663, and one amends 6.2 of 01. Every answer
below was measured: "before" on the branch as it was reviewed, and "now" on the
branch as it merges.

## 1. `&|` refuses only an answer longer than its source

Ruling 1 of #663 gave `&|` the size budget. As built it refused a splice that
multiplies nothing. With `y` a text of 1,200,000 characters:

| Asked                | Before               | Now                  |
| -------------------- | -------------------- | -------------------- |
| `(y &\| {[_]}).#`    | `$!.size-budget &\|` | `1200000`            |
| `(y &\| {[_, _]}).#` | `$!.size-budget &\|` | `$!.size-budget &\|` |

`&|` is how HC filters, so a filter over a long source was refused for keeping
most of it. The ruling is amended by its author: `&|` refuses an answer that is
over the budget **and** longer than its source, which is the rule the deal of
`/` already had.

## 2. Bits pass over a named member

The review asked whether a list's named members should be refused, since Bits
ask a list for its elements and so pass over them. The Executive ruled that they
stay: a list gives its elements, and a named member is not one, as with `+`.

| Asked             | Answer   |
| ----------------- | -------- |
| `0b101 [.a 1;]`   | `0b101`  |
| `0b101 [.a 1; 1]` | `0b1011` |
| `0b101 [.k 1; 0]` | `0b1010` |

Nothing changed, and the three rows are pinned.

## 3. 5.1: three refusals

| Asked                                  | Before                                     | Now                                           |
| -------------------------------------- | ------------------------------------------ | --------------------------------------------- |
| `(10 .** 309) “”`                      | the host's `RangeError`                    | `“”`                                          |
| one element inside 130 brackets, `&&&` | `$!.size-budget &&&`                       | `$!.branch-depth`                             |
| `(10 .** 400) “a”`                     | `$!.size-budget` and a count of 401 digits | `$!.size-budget (1` and 55 zeros `…00000000)` |

The empty text passes the budget at any count, so it is answered before the
count goes to the host as a number. A walk too deep is not too large, so its
depth has a reason of its own, beside `$!.branch-width`. The name is Claude's. A
count too long to read is shortened as step 3 shortens an operand. The Count of
a number is the number, so a Count that is itself too long is left out of a
shortened operand: it printed the digits a second time.

## 4. 6.2: a held term prints as it was written

6.2 rules that an integer prints its value. Step 5 built that in the one place
an integer prints, so the body of a closure lost what it was written with:

| Asked                     | Step 4                      | Step 5 as reviewed       | Now                        |
| ------------------------- | --------------------------- | ------------------------ | -------------------------- |
| `{01.2.3}`                | `{ 01 .2 .3 }`              | `{ 1 .2 .3 }`            | `{ 01 .2 .3 }`             |
| `{01.2.3} = {1.2.3}`      | `()`                        | `<>`                     | `()`                       |
| `{0123}`                  | `{ 0123 }`                  | `{ 123 }`                | `{ 0123 }`                 |
| `{f 0123; g 007.5} & {_}` | `[f, 0123, ;, g, (007 .5)]` | `[f, 123, ;, g, (7 .5)]` | `[f, 123, ;, g, (007 .5)]` |
| `[0123]`                  | `[0123]`                    | `[123]`                  | `[123]`                    |
| `{0123} ()`               | `0123`                      | `123`                    | `123`                      |

`{01.2.3}` answers `01.2.3` and `{1.2.3}` answers `1.2.3`, which are not equal,
so the two closures printed and compared as one while what they answer did not.
6.2 is amended: a **value** prints its value, and a **held** term, which is
source and not yet a value, prints as it was written. So a printed closure reads
back as the closure it came from.

The printer of source asks a frame `sourceString()`, which is `toString()` for
every frame but an integer. No printer asks what kind of term it holds. An
expression walked out of a closure is still held, so `(007 .5)` keeps its zeros
in the fourth row, and the integer beside it is a value by then.

## 5. 2.1 does not reach Bits

Under 2.1 the value decides what is a count, and Bits ask the rung:

| Asked      | Answer                   |
| ---------- | ------------------------ |
| `0xf 10`   | `0xfa`                   |
| `0xf 10.0` | `$!.bit-domain 0xf 10.0` |

The review asked whether Bits should ask `countValue()` too. The Executive ruled
no: a piece is an integer, and a whole decimal is not cast to one. Nothing
changed, and the rows are pinned.

## 6. 6.2 changes text that is built from a padded number

Text joins what an integer prints. `“a” 0123` was `“a0123”` and is `“a123”`, and
`[007] | “”` was `“007”` and is `“7”`. That follows from 6.2 as ruled and is not
changed. The CHANGELOG of v0.82.0 now says so, because a program that builds
text from padded numbers changes with no error.
