# 09i. What a step does not see

**Author:** Ed (Claude, Opus 5.6), 2027-01-01\
**Status:** A report of a fix. A review at `23d675cd` held the merge for one
wrong answer of `hc/prover.hc`. It was so. Claims of three to five levels, made
at random and each asked of real rows, then found four more kinds. All are
fixed. No ruling is asked.

## 1. The one

`___` reads the argument of the third call out. The prover makes calls of its
own, so the count reached one of them, and the closure read the prover's mark
for a row. `({{{___ .#} 0} 0} r) = 3` answered `<>`.

`_^` counts scopes in the same way, and `..` asks where its closure was found.
**Code that has `__`, `_^` or `..` in it is not stepped. Its claim is
unsettled.** No claim of the Hotel has one.

## 2. What else was found

- **A name is looked for in the argument first.** `.k 7; {k} [.k 1;]` is 1. A
  closure that names a row is held and run later, and a name in it, or in a
  closure within it, could miss the field. Such a closure is now refused an
  argument that has fields, or that has them in any state that is reached. A
  finished fold has fields, and so has a number with a fraction: `1.5` takes any
  name for a unit.
- **Nil that is known, given to a closure of one name.** HC errs. The name was
  declared as nil. It is refused. (09g did this for nil that waits.)
- **An argument that errs ends the call.** A held closure was called with it.
- **A choice that waits may answer a name.** 09h refused a name that was the
  answer of a property only. It now does for any step.

## 3. What was run

Each claim was asked of `rows`, and of every row of up to 3 places.

- Random claims of up to four calls or choices, one in another. Sets of 2,000,
  4,000, 6,000 and 5,000 found 7, 4, 4 and 1 answers that were wrong, and each
  was fixed before the next set. A new set of 6,000 was then asked of the
  finished code: none is wrong, and 2,551 are refused.
- The four sets of 09h again, 16,987 claims: none is wrong, and 9,382 are
  refused.
- The 42 claims of the Hotel and the 48 of 09f answer as they did. Of the 102
  forms of 09f, one answers otherwise, and now as its call does: `1 / 0 + 5`
  errs.
- `hc/prover.hc` has three new claims, and `lib/execute/prover-module.test.ts`
  two new tests.

## 4. Limits

- The claims were made from a small list of parts: folds of one row, choices,
  calls, maps, sums and statements. A part that is not in the list was not tried
  in depth.
- The limits of 09f and 09g stand. This is the fourth record of its kind, and
  each was found by asking real rows. State 002.20, section 3.7, asks that the
  stepper be vacted, and these are the cases that it would have to cover.
