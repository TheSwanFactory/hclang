# 02. What the review found

**Author:** Claude (Claude Code), 2026-12-23\
**Status:** Corrections and additions to
[01](01-Claude-define-declare-and-compare.md), from HCL's review of PR #659
(State 002.10b).

## 1. Before its first value, `a` reads as its type

01 §1 says a reader of types cannot tell the two forms apart. A reader of values
can.

| After            | `a`      | `{a = a} ()` | `.a 0` later |
| ---------------- | -------- | ------------ | ------------ |
| `.a <?:>;`       | the type | `<>`         | refused      |
| `.T <?:>; .a T;` | no value | an error     | refused      |

Each form has a cost:

- **A written type defines,** as built. The locked line stays one line, but a
  question asked before anything occurs answers, and it answers about the type.
- **A named type declares.** `a` is undefined until its first value, but that
  takes two lines.

`hc/contrast.hc` now claims the first form's answers.

## 2. `<?:>` says pairs, not two

It admits `1`, `-1`, `2`, `-2`, `2.5` and `1 / 3`: each has an opposite that is
not itself. Nothing in the test says there are only two sides. State 002.09c §6
shows that a two-sided and a four-sided model both pass it, and answer
`(b = a) = (b = -a)` differently. The README's "either way" is therefore more
than this test states (State 002.10, B7).

## 3. A type's test admits `.<>`

01 §3 says only numbers are Contrasts. There is an exception, and it is not
particular to `?:`. Every type written as a test has it, before this PR too:

| Expression       | Answer |
| ---------------- | ------ |
| `(.<>) ~ <?:>`   | `<>`   |
| `(.<>) ~ <{()}>` | `<>`   |
| `(.+) ~ <{()}>`  | `<>`   |
| `(.x) ~ <{()}>`  | `()`   |

**The cause is a rule meeting another rule.** A name applied to a closure reads
it: `f.<>` is the type of `f` (spec a25/11, R1-1). Matching applies the test to
the value, so when the value is a name the test is read and its body never runs.
The answer is not nil, so it counts as a match. `.x` fails only because the test
has no member `x`.

So after `.a <?:>;`, the line `.a.<>` gives `a` the value `.<>` with no error. A
type written as a list, such as `<0b0, 0b1>`, refuses it.

The repair belongs in matching, which should pass the value as an argument
whatever it is. It would change every type written as a test, so it is not part
of this PR.

## 4. After an operator, the comparator is called

An operator calls a closure on its right with nil. So `<> ? ?: : 2` answers
minus's error, and `<> ? {?:}` answers the test. This holds for any closure, and
the language guide now says it.
