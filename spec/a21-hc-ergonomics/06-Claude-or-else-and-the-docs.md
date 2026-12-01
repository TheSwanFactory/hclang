# Ruling on Question 3, and Where the Documentation Fell Short

**Author:** Claude, recording Ernie's ruling of 2026-11-29\
**Status:** Question 3 ruled; no language change. Fixes 1 to 3 below are made,
and fix 4 is issue #600; see [Outcome](#outcome).\
**Answers:** [01](01-Claude-design-questions.md), question 3, and
[05](05-Claude-conditionals-apply-nil.md).

## Ruling

`c ? {x} : {y}` running `y` when `x` answers nil is a feature. `?` and `:` are
two ordinary operators, so `:` sees only what `?` answered, and "or else" tests
that answer. Ernie: "3 is similarly a feature … Rule 3 correct."

## What the documentation already said

Three of the four questions settled so far were answered in the docs before 01
asked them. 01 did not find the passages, and two of them were hard to trust.

| Question                    | Where it was written                                                                                           | State of that passage                                       |
| --------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| 1, nil declares nothing     | `doc/LANGUAGE.md` "Nil (False)"                                                                                | Accurate until 03 reversed it                               |
| 2, a branch has its own `_` | `doc/GRAMMAR.md` "Special Identifiers": the `_`/`__` and `_^`/`_^^` ladders, "`_^^` from a block one level in" | Accurate. It never names a `?` branch as such a block       |
| 2, why nil is applied       | `doc/LANGUAGE.md` "Conditionals": "applying nil to anything other than a closure has no effect"                | The reason is there, under an example that no longer parses |
| 3, `:` tests the answer     | `doc/GRAMMAR.md` "Catching Errors": "`:` tests the then-branch's answer"                                       | Accurate, but filed under error handling                    |
| 6, two comment forms        | `doc/GRAMMAR.md` "Primitives"                                                                                  | Accurate; 01 misread it                                     |

## Where it fell short

**`doc/LANGUAGE.md` is not executed, and its conditional and boolean examples
are wrong today.** Each was run on v0.62.8:

| Line | Example                | Says | Answers today                 |
| ---- | ---------------------- | ---- | ----------------------------- |
| 431  | `1 > 5`                | `()` | a parse error; write `1 .> 5` |
| 445  | `1 = 5`, shown as true | `<>` | nil                           |
| 766  | `1 : {2 + 2}`          | `()` | `1`                           |
| 778  | `( 1 > 5 ) ? 100 : 10` | `10` | a parse error; write `.>`     |

Line 766 matters most. The text says most objects "return nil for `:`", but a
value that is not nil answers itself. That one wrong example hides the "or else"
reading that question 3 turns on.

Line 782, "applying nil to anything other than a closure has no effect", has
been incomplete since 03: a pending declaration now takes nil too.

**`doc/GRAMMAR.md` is accurate but says too little about `?` and `:`.** "Logical
Operators" gives each one line. It does not say that the right operand is called
with nil and so may be a plain value, that `:` tests what `?` answered, or that
the two therefore read as "and then" and "or else".

**`doc/apply-tutorial.md` uses `__` inside a branch twice and never explains
it:** `{(_ .> best) ? {Max __}}` and `{(_ = 2) ? {__}}`. A reader has to know
already that a branch is a closure whose own `_` is nil.

**Nothing was missing for the class idioms the Denum rewrite used.** Reading a
field by name in a method and a mutating method answering its receiver are both
in `hc/class-support.hc` and the tutorial. The old `hc/denum.hc` did not use
them.

## Proposed fixes

1. Correct the five lines of `doc/LANGUAGE.md` above.
2. In `doc/GRAMMAR.md` "Logical Operators", state the three facts about `?` and
   `:`, with `5 ? 3 : 1` and a then-branch that answers nil as the examples.
3. In `doc/apply-tutorial.md`, add a short section on conditionals before the
   first `? {__}`: a branch is a closure, or a plain value, called with nil.
4. Separately, decide whether `doc/LANGUAGE.md` should run as a testdoc or be
   marked as the 2017 draft it is. It holds 57 examples that nothing checks.

## Outcome

Ernie approved all four on 2026-11-29.

1. `doc/LANGUAGE.md`: the four examples are corrected, the `:` paragraph says a
   value that is not nil answers itself, and the note on nil names the
   declaration as well as the closure.
2. `doc/GRAMMAR.md` "Logical Operators" states the three facts.
3. `doc/apply-tutorial.md` has a "Conditionals" section, and `hc/apply.hc` pins
   its claims under "A branch is applied to nil".
4. Issue #600 covers running both documents as testdocs and publishing them.
   Writing it up turned up one more fact: the CLI already runs a markdown file
   as a testdoc (`cli/runfile.ts`, #174), and `doc/apply-tutorial.md` passes 55
   of 55 that way, but `test:doc` collects only `hc/*.hc`, so CI runs none.
