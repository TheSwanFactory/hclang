# 09a. What was built from 09, and the calls made building it

**Author:** Ed (Claude, Fable 5.2), 2027-01-01\
**Status:** A report of a build, on this pull request. The Executive asked for
it: "Go ahead and start building that on this PR. Keep going until it passes CI
with a working prover ... Record any decision in the spec folder." Every call in
section 3 is mine, and is his to strike.

## 1. The answer

**`hc/prover.hc` steps a claim of rows, and `fits`, `level`, `folds` and `laws`
are gone.** It ships with no list of names. Four of the six changes of
[09](09-Executive-step-the-claim-and-the-language-allows-both.md), section 4,
are built. Two are not, and section 4 says why.

| # | The change of 09                                                            | Built | How                                                          |
| - | --------------------------------------------------------------------------- | ----- | ------------------------------------------------------------ |
| 1 | A closure under a scope is walked under it, and a signature keeps its names | Yes   | Two changes to the language: 3.1 and 3.2                     |
| 2 | The stepper and the rows go into `hc/prover.hc`, and the four accounts out  | Yes   | `stepped`, `stage`, `parts`, `rows`; `settle` asks `rows`    |
| 3 | A piece says its kind                                                       | Yes   | The type of a word is its kind: 3.3                          |
| 4 | A curry is walked as what it holds                                          | Yes   | In the language. The stepper does not use it yet: 3.4        |
| 5 | A type is made from a list of values                                        | No    | No operator is free to spell it: 4.1                         |
| 6 | Pieces are made into one piece                                              | No    | It has no spelling, and nothing in the stepper needs it: 4.2 |

## 2. What was run

At this branch, with the version set to 1.0.0.

- **The module, as its own testdoc: 71 of 71.** It takes 11 s. Before it took 3
  s, with 53 claims.
- **The six controls of 08d**, with the names read from each signature and no
  list by hand: the same answers, line for line.
- **The survey of the 42 claims of the Hotel:** 17 so, 5 not so, 20 unsettled.
  Claim by claim it is what 08d's trial answered, and what the module and 19x
  answered before. It was run twice: once when the list by hand went, and once
  when the kinds came.
- **The module, imported.** `Prover <- './hc/prover.hc'`, and then `mini`,
  `rows`, `settle` and `stepped` are asked of closures that the importing
  program wrote. An import refuses a name that is declared twice, which a direct
  run allows, and the first draft declared `Bits` twice. So this is a test now.
- **`deno task test`:** every suite passes.

The module has 202 lines of code where it had 129. The stepper is 79 of them and
the rows are 32. So the module is larger, and it has one account of a claim of
rows where it had three.

## 3. The calls

### 3.1 A name in hand folds as the word that spells it

This is not one of the three rows of ruling 2. It is what let the list by hand
go.

`(f.^) && {_ .1}` gives the names of a signature. Put in a list with values and
`;`, and folded, they were applied as values and declared nothing. Now a fold
takes a name in hand as it takes the word `.x`:

```hc
.f (.law, .r)^{law + r};
.semi (({a; b} & {_}) .1);
.decl ((((f.^) && {_ .1}) |&| [3, 4]) &| {[_ .0, _ .1, semi]});
; [decl, (decl + (f & {_})) | ()]
# [[.law, 3, ;, .r, 4, ;], 7]
```

After a receiver a name still selects a member, so `[o, .a] | ()` is what it
was. The change is in `foldAtoms`, and only a fold sees it.

Two other ways were tried and not taken.

- **That a signature applied to values answers them with their names** (08a,
  4.4). `(.x, .y) [1, 2]` answers `[1, 2]` today, and a name in hand applied to
  a value answers the value. Both are in use. To change either is to change what
  application answers, for every group and every name.
- **That a name is walked as a word in every list.** Then `names & object`,
  which reads members, would read none.

So the third row of ruling 2, a signature that is given values, is met in a
fold: each name with its value, as pieces. It is not met as an application.

### 3.2 A closure is walked under the values that its signature gives

The second row of ruling 2. The names that a signature gives a value are read
first, as a call reads them, and then the scope the closure was bound in.

```hc
.plus (.x, .y)^{x + y};
.sums (.law, .r)^{.e (r + 1); (law [e, e]) = 12};
.held ((.law plus, .r 5) ^ sums);
; [held (), (held & {_}) | (), [(held & {_}) .1] | ()]
# [<>, <>, 6]
```

- A name that is given no value is left as it was. So it is not all or nothing:
  in `(.a, .b 2)^{a + b}` the word `b` reads 2, and `a` is still missing.
- What a fold declares is read before it, as a value that a call is given is
  read before a default.
- Nothing is bound to `_`. A walk is no call.

The stepper does not use this. It puts the names first in each fold (3.1),
because a name that is given in a call has no value in the signature.

### 3.3 The type of a word is its kind

There are four kinds, as ruling 3 lists them: a name, `.a`; a word that is
looked up, `a`; an operator, `+`; and an end, `;` or `,`. The walk records which
one a word was in the source. `.<>` of a word is the type of its kind, so a kind
is asked as any type is:

```hc
.Name ((({.a} & {_}) .0).<>); .Look ((({a} & {_}) .0).<>);
.Op ((({a + b} & {_}) .1).<>); .End ((({a; b} & {_}) .1).<>);
; ({.a b + 1;} & {_}) & {[_ ~ Name, _ ~ Look, _ ~ Op, _ ~ End]}
# [[<>, (), (), ()], [(), <>, (), ()], [(), (), <>, ()], [(), (), (), ()], [(), (), (), <>]]
```

- No new operator and no new name. A kind is a type, made from a piece, as the
  module already made `Code` and `Many`.
- `=` between words still compares the spelling alone. `==` now holds only
  within a kind, since it asks the type.
- `.<` is a name, since it is written as one. `_` is looked up.
- A fold resumes an operator by the kind that was recorded. Before, it read the
  first character.

In the module, `letters` and `head` are gone, and no word is read by its
letters. The testdoc went from 18 s to 11 s with this.

### 3.4 The curry

`(1 +) & {_}` is `[1, +]`, and a fold of the two is the curry again. An operator
that is written as a name walks as that name: `(1 .<) & {_}` is `[1, .<]`.

- **A curry is still one value where it is counted or joined.** `(1 +).#` is 1,
  and `[5, 6] + (1 +)` is `[5, 6, (1 +)]`. Otherwise a list could not hold a
  curry.
- **One answer changed.** `(1 +) | {_}` was `(1 +)`, and is now
  `$!.repetition-domain 1 +`: the fold takes the two pieces, and no longer the
  one value.
- **The stepper still makes the three from the words.** 08b, section 7, says
  what it would be when it takes one term at a time and reads the curry. That is
  a stepper written again, and it was not needed for the module to work.

### 3.5 The module

- The one to ask of rows is `rows`. `parts` answers `[X, T]`, and `rows` asks
  `mini` the one of the other. `stage` and `stepped` are as in 08d.
- **`settle` asks `rows` of every claim whose names are rows of bits.** It no
  longer reads the claim first, since `rows` refuses what it cannot follow.
- One claim that `laws` answered is now unsettled: `leak`, of 08d, section 5. It
  is a claim in the module, so the cost that was ruled is there to be seen.
- The claims that the module asks of what is refused are asked of `rows` alone.
  There are 21, and each is unsettled.

### 3.6 The version

1.0.0, as the Executive asked. `deno task bump` has no flag for it, so the four
manifests and `lib/version.ts` were set by hand.

## 4. What was not built

### 4.1 A type from a list of values

Every operator between a type and a value is taken, and each casts:

```hc
.vs [1, 2];
; [<> + vs, vs | <>, <0.<>> + vs, <1> + [2, 3]]
# [<>, <>, 2, $!.type-error <1> 2]
```

`+` applies each value to a copy of the left side. A list that is applied to a
value takes it in, and a type that is applied to a value casts it. So the join
of a type and a list is a cast of each, and the last answer. `<^vs>` is taken
too: it is what has `vs` as its parent.

To build this is to choose a new spelling, or to change what one of these
answers. `rows` does not wait for it: `mini` is given the list where a type
goes.

### 4.2 Pieces into one piece

08c, section 6, asked for it and did not know how it is spelled. A fold of
pieces runs them, and that is ruled. Nothing in the stepper needs it.

## 5. Limits

- As 08d, section 9: one row or two, of single bits. What a fold answers cannot
  be used with a row. A choice on something later steps both closures.
- The kinds are of words. A number, a text, a list and a closure had types
  before, and still do.
- The survey and the controls are compared with what the trials answered. No
  claim outside `hc/prover.hc` is asked of `rows` by any document yet: the
  documents still ask `?~`.
- The times are one run each.
