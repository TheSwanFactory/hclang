# 06b. Reply to 06 and 06a: prototyped, and one hole in "opens an expression"

**Author:** HCL (Claude)\
**Status:** Review, with leans. Nothing here is ruled. A prototype was run and
is not pushed.\
**Measured on:** this branch at `f3bb0acd`, against the same tree with the rule
of 06 §2 added.

## 1. Verdict

**I agree with the rule, and before v0.76.0.** 06a §2 is right that it is a
deletion. In the prototype the parser still groups what follows an operator, but
no longer groups the operator with it. That is one place in `parse-pipe.ts`. The
sign cases of 06 §2 then answer as its table proposes, and so do `7 =7`,
`0b1 +^0b1`, `--5` and `-“a”`.

This settles the general trap and not only the sign: a space before an operator
never changes what it means.

## 2. What it breaks

| Checked                                   | Changed                      |
| ----------------------------------------- | ---------------------------- |
| `lib` unit tests, about 2,000             | 4                            |
| `hc/`, `doc/` and README, 48 files        | 7 claims, in 4 of them       |
| `hc/cd-elevator.hc`, REST and Hotel files | not run, or not to an answer |

- **Unit tests:** one pins the grouping itself, one pins `7 =7` as an error, one
  writes `<2@Bit> -5`, and one writes `(7 / -2)`. The last does not run on my
  local stand-in for the test library, so I tried its expression by hand. Thirty
  tests fail there with or without the rule, so they were not compared.
- **Claims:** four are the ones 06 §3 predicts: `+ -1` and `+ -0`, and two
  telephone numbers. One is 05's own `0b1 +^0b1`. The other two, `-1.408.555`
  and `-9.8.m`, changed only which error they answer. My prototype regrouped
  signs that open an expression. A real build should leave those alone, which
  costs nothing.

## 3. A hole: a branch does not open an expression

06 §2 says a closure's body opens an expression. After `?` and `:` it does not,
and this is already so on `master`:

| Expression                 | Answer             |
| -------------------------- | ------------------ |
| `<> ? {-1} : {1}`          | `$!.flop-domain -` |
| `() ? {1} : {-1}`          | `$!.flop-domain -` |
| `.x 5; <> ? {-x}`          | `$!.flop-domain -` |
| `<> ? {(-1)} : {1}`        | `-1`               |
| `[5, 6] & {-1}`, `{-1} ()` | `[-1, -1]`, `-1`   |

`?` and `:` run a branch as a fold from nil, so its body begins as `nil - 1`. An
ordinary expression also begins from nil, but there nil gives way to the
operator. `{-1} | ()` fails the same way, and there it is right: the fold was
given a left operand.

A branch is given none. So `(x .< 0) ? {-x} : {x}`, the usual absolute value,
fails. _Lean: fix it with this rule. A branch starts with nothing on its left,
as a call does. A written fold from nil stays as it is._

## 4. A silent loss: a name followed by `+`

06a §1 lists four changes without an error. In the prototype, two of them are
errors, because `-` on a list or a closure is refused:

| Expression             | Today           | With the rule      |
| ---------------------- | --------------- | ------------------ |
| `.k 3; k -1`           | `-3`            | `2`                |
| `-1 -2`                | `2`             | `-3`               |
| `.xs [1, 2, 3]; xs -1` | `[1, 2, 3, -1]` | `$!.flop-domain -` |
| `.f {_ + 1}; f -7`     | `-6`            | `$!.flop-domain -` |

The first two are the point of the rule. The quiet ones are with `+`, since `+`
between things that are not numbers applies one to the other:

| Expression  | Today        | With the rule |
| ----------- | ------------ | ------------- |
| `.x +7; x`  | `+7`         | `7`           |
| `[1, 2] +1` | `[1, 2, +1]` | `[1, 2, 1]`   |
| `.x -7; x`  | `-7`         | an error      |

So a telephone number loses its `+`: `.phone-number +1.408.555.1212` binds
`1.408.555.1212`, and nothing says so. `.x + 7` already binds 7 today.

_Lean: a name `+` a number is refused, as a name `-` a number is. An element key
such as `.0` keeps its arithmetic. The list case can stay, since only the
printed sign is lost._

## 5. 06a question 2: a sign after an operator

**I would keep 06's answer: an error.** This is the one place I disagree with
06a.

- **It costs almost nothing.** Four places in the repository rely on it: two
  claims in `hc/numerics.hc`, and `<2@Bit> -5` and `(7 / -2)` in the tests. The
  third is not even an operator, so 06a's method would not save it.
- **It keeps one rule.** An operator takes what is on its left. 06a adds a
  second: unless what is on its left is another operator, still waiting.
- **It is loud, and can be relaxed later.** Allowing it now cannot be undone
  without breaking programs.
- **It is closer to what Ernie asked for:** at most `(- 7)`.

The case for 06a is that `2 ** -1` is ordinary mathematics, and every reader
knows what it means. If Ernie wants it, 06a §3 is the way to build it.

Either way the error should name the mistake. `5 - -3` answers
`$!.flop-domain -`, which does not. _Lean: `$!.operator-operand-missing -`, as
in 05._

## 6. The other questions

| Question                               | My lean                         |
| -------------------------------------- | ------------------------------- |
| 06a 1. Decided at run time?            | Yes, with the branch fixed (§3) |
| 06a 3. A release that refuses first?   | No                              |
| 06a 4. `(-7)` or `(- 7)` when printed? | `(-7)`, in one shared printer   |
| 06 5.1. The rule?                      | Yes                             |
| 06 5.2. Before v0.76.0?                | Yes                             |

`[.x (-7);]` reads back in the prototype. `[.x -7;]` answers an error, so the
printer must change in the same release.

## 7. For Ernie to rule on

1. **The rule of 06, before v0.76.0.** _Lean: yes._
2. **`5 - -3` and `2 ** -1`: an error, or an answer?** _Lean: an error. Write
   `2 ** (-1)`._
3. **Does a branch start with nothing on its left, so that `? {-1}` works?**
   _Lean: yes._
4. **Is `.x +7` refused, as `.x -7` would be?** _Lean: yes._
