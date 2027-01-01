# 09g. What waits may be nil, an error or a type

**Author:** Ed (Claude, Opus 5.6), 2027-01-01\
**Status:** A report of a fix. A review at `b25a63eb` held the merge for two
wrong answers of `hc/prover.hc`. Each was so. Looking for more of the same kind
found three others, and they are fixed with them. No ruling is asked.

## 1. The two

1. **A third row.** `stage` marks two rows at most, and a third name was left
   unbound. `.zs 1; rows [{zs = 1}, (.xs, .ys, .zs), [Bit, Bit, Bit]]` read the
   `zs` outside the claim and answered `<>`. It is never so of `0b`.
2. **Nil that is chosen by `?`.** HC's `?` answers `[]` for a branch that
   answers nil. Where the choice was known and the branch waited for a fold, the
   nil was kept, and a `:` after it ran the other branch. So
   `(<> ? {(the fold) = 0b0} : {<>}) = <>` answered `<>`, and it is so of some
   rows only.

## 2. The cause, and the rule

The second is one of a kind. An answer that waits for the states was taken to be
an ordinary value, but when the states are known it may be nil, an error or a
type, and HC treats each of those in its own way.

**So each thing that HC does for nil, an error or a type is now done when the
answer is known.** Three more were wrong:

- **An error that nothing uses.** HC ends a call at a line that errs, and `mini`
  sets that case aside. `.y (1 / n); n = 1`, where `n` is a fold's answer, was
  said to be sometimes so. It is so wherever it does not err. The same was true
  of an argument that is not used, and of nil given to a closure of one name.
- **A type that is given to a name.** HC declares the name and leaves it unset.
  Whether a waiting answer is a type is asked of every state that is reached,
  and if it is one in any, the claim is refused.
- **A claim that is no test.** `mini [{b}, (.b), [<0b0, 0b1>]]` was said to be
  sometimes so. `?~` answers a type error. `mini` is now unsettled, and so are
  `rows` and `settle`.

`rows` refuses more than two rows. It does not follow three.

## 3. What was run

- 174 claims written about answers that wait, beside every row of up to 3
  places, or every two rows of up to 3. Of these 158 are of one row and 16 of
  two. None is answered wrongly, and 30 are refused.
- The sets of 09f again. The 102 forms, the 48 claims, and the 42 claims of the
  Hotel each answer as they did.
- `hc/prover.hc` as its own testdoc, with five new claims, and four new tests in
  `lib/execute/prover-module.test.ts`.

## 4. Limits

- A line whose answer waits, in a closure that then answers a row, is refused.
  The row cannot wait, so the error could not be raised.
- A name that is given a type in a branch that no state takes is refused too.
- The limits of 09f, section 5, stand. That no use is missed is still argued,
  and not vacted.
