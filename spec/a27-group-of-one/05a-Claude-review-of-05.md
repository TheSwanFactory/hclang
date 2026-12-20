# 05a: Review of 05

**Author:** Claude, at Ernie's request of 2026-12-20\
**Status:** Review. No interpreter change. Each answer below was produced by
`evaluate` on this branch at `1425820` (v0.71.0) and on master at `a4baa25`
(v0.70.0).\
**Reviews:** [05](05-Claude-the-semicolon-answers-nothing.md). The inline
comments are on #636.

05 implements the ruling where its table says. Declarations, `@` writes into an
enclosing scope, mutators, iteration and the top level all answer as the ruling
requires. Three places do not, and one is a design question.

## 1. A body and a group disagree about a comma run

`FrameExpr.bodyAnswer` looks only at the last term of a body's last run. When
that term is terminated, the whole run answers nil, including an unterminated
expression before it.

| Expression      | v0.70.0     | 05    |
| --------------- | ----------- | ----- |
| `(2, 3;)`       | `(2, (3);)` | `2`   |
| `[2, 3;]`       | `[2, (3);]` | `[2]` |
| `{2, 3;} ()`    | `(2, (3);)` | `()`  |
| `{1; 2, 3;} ()` | `(2, (3);)` | `()`  |

`2,` is an expression, so only `3;` answers nothing. The body should answer `2`,
as the group does.

## 2. A group left with one failure keeps it

05 says "a group left with one value answers that value, as a group written with
one term does". `FrameGroup.in` makes one exception, for a failure:

| Expression             | 05                           |
| ---------------------- | ---------------------------- |
| `(1 / 0) $!{0}`        | `0`                          |
| `(1; 1 / 0) $!{0}`     | `($!.division-by-zero /)`    |
| `(1 / 0;) $!{0}`       | `0`                          |
| `(1; 1 / 0;) $!{0}`    | `(($!.division-by-zero /);)` |
| `{1; 1 / 0;} () $!{0}` | `0`                          |

Once `1;` has left nothing, `(1; 1 / 0;)` holds exactly what `(1 / 0;)` holds,
and the closure body with the same statements answers its failure.

05's open section frames this as a failed statement being held. Its second
example has no failed statement: `1 / 0` in `(1; 1 / 0)` has no `;`, so it is an
expression. The question that needs a ruling is narrower:

**Does a group decide by the terms that were written, or by the terms that are
left?**

- **Written** is a13/10 §4.2 read literally: two written statements collect like
  an aggregate. Then a statement that answers nothing still counts, which is a
  form of being held.
- **Left** is 05's own rule for success. Then `(1; 1 / 0;)` answers its failure
  as `(1 / 0;)` does, and only `(1 / 0; 2)`, where two terms remain, still
  collects (a13/10 §4.2 unchanged there).

## 3. A trailing comment hides the terminator from the testdoc runner

```hc
; .b_ [.k 42;];
; {@k 113} b_; # sets
; b_ .k
# 113
```

This passes on master and fails on 05 with `!missing expectation`.
`HCTest.isStatementSource` decides by the source text ending in `;`, so a
trailing comment hides it. The statement wrapper used to cover for that, and 05
removes the wrapper at the top level. 05 moved the two such comments in
`hc/white-paper.hc` onto lines of their own. User testdocs in this form break
the same way.

## 4. The value still exists

`FrameExpr.asStatement` still stores a successful statement's value in its
wrapper. Five collectors filter it with `FrameList.answersNothing`, and readers
that look through the wrapper with `answeredValue` do not ask:

- `ImportProgress.collect` in `resource-import.ts`;
- the Denum and RotorRouter prologues;
- `FrameArray.illFormed`.

This is the shape that drifted before. #121 (2019) made the output skip
statements while the wrapper kept the value. #339 then returned that value from
a closure body.

If `asStatement` emptied the wrapper of a successful statement that is not a
declaration, the value would not exist to leak. The wrapper would still record
the `;`, a failure would keep its payload, and a declaration its echo. §1 would
then reduce to one rule, owned in one place, for what a run of terms answers,
used by both bodies and groups.

## Asks

1. Ruling on §2: written or left.
2. §1 and §3 are bugs under any reading of 05. Each wants a claim in
   `evaluate.statements.test.ts` or `hc-test.test.ts`.
3. §4 is a suggestion.
