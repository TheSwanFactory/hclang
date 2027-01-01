# 09h. Every odd value in every place

**Author:** Ed (Claude, Opus 5.6), 2027-01-01\
**Status:** A report of a fix. A review at `8d9becdc` held the merge for three
wrong answers of `hc/prover.hc`. Each was so. I then tried each odd value in
each place where the prover takes one, which found three more kinds. All are
fixed. No ruling is asked.

## 1. The three

1. **`0b` was taken for an error.** `mini` marked a case that errs with `0b`, so
   a claim that answers `0b` for some value was not asked of it.
   `{(s = <>) ? {<>} : {0b}}` answered `<>`.
2. **`“”` and `[.a 1;]` were taken for nil.** `mini` counted what the answer
   holds. Each holds nothing, and neither is false. `[()]` was the same.
3. **A last line that waits and ends in `;` lost its error.** The claim
   `(1 / (n - n));`, where `n` is a fold's answer, answered `()`. It always
   errs.

`mini` now asks HC: a case errs when its call ends at once, and is false when
`?` does not choose by it.

## 2. What else was found

- **A closure that is chosen reads the `_` around it.** With `?`, `??` and `:`,
  and no other operator, HC leaves `_` as it was. That `_` may be a row, and the
  closure was given the prover's mark for one. `({<> ? {_ .#} : {1}} r) = 3`
  answered `<>`, for the mark has three parts. Such a closure is now stepped
  where it is written. One that comes by a name is refused.
- **A step may answer a name.** HC answers `.0` when nil is given to `.0`. The
  stepper lost it. Such a step is refused.
- **A type given to one name of several, beside a row.** 09g refused it in a
  closure that is held, and not in one that is entered. It now does in both.

## 3. What was run

Each claim was asked of `rows`, and of every row of up to 3 places.

- 20 odd values in 25 places of a claim, known and waiting: 1,500.
- 15 operators and properties, and 11 closures, with 12 odd values on either
  side: 7,956.
- 19 rows made from a row, at 15 operators and in 16 other places: 7,194. With a
  second row: 337.
- 44 written by hand for what section 2 names.

None is answered wrongly. About 10,200 are refused, most of them of the third
set, where a row is used as `rows` does not allow. Eight claims that answer a
type could not be compared, and `rows` refuses all eight.

The sets of 09f and 09g answer as they did, and so do the 42 claims of the
Hotel. `hc/prover.hc` has four new claims, and
`lib/execute/prover-module.test.ts` three new tests.

## 4. Limits

- These sets try one odd value at a time, in claims of one or two steps. They
  are wide and not deep.
- The limits of 09f and 09g stand.
