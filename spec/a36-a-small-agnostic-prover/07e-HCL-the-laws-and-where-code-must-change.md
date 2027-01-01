# 07e. The laws settle, and this is where code must change

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** Built, and a finding for the Executive, who asked to be told when we
reach the point where code, or the Hotel, must be written again. **We are
there.** `hc/prover.hc` answers 44 of 44 at master `247ec73` (v0.100.0). It
follows [07d](07d-HCL-a-survey-of-the-hotel.md). Nothing is ruled.

## 1. The answer

1. **The laws of the Hotel settle in HC.** `laws` was asked 20 claims of
   `hc/hotel.hc` about its laws, 19 of which hand a law to a closure. It
   answered all 20 as the Hotel does: 15 that are so, and 5 that are not.
2. **Its answer cannot be made final in HC as HC is.** Nothing can check that a
   claim used its rows only in ways that `laws` knows. On 20 other claims of the
   Hotel it answered `<>` six times for no good reason.
3. **So one thing has to change**, and section 5 says what the choices are.

## 2. What was built

07d found that the laws make rows from rows, hand a law over as a value, and
name rows inside a closure. A reader cannot follow the last two. The evaluator
can: it binds the names when the claim is called.

So `laws` calls the claim, as `folds` does, on a stand-in that knows more:

```hc
.Seq (.h, .e0, .s0, .k0)^{[.e e0; .suf s0; .ks k0;
  .& {Seq [h, [1, e0, _], s0 & _, k0]};
  .+ {Seq [h, e0, s0 + _, k0]};
  .|&| {Seq [h, [2, e0, _ .e], s0 |&| (_ .suf), k0 + (_ .ks)]};
  .| {(_ = 0b) ? {Seq [h, e0, s0, k0]} : {h [_, e0, s0, k0]}};
  .= {…};
  0]};
```

A `Seq` stands for a row made from the rows of the claim. It keeps two things:
how one place is made from one place of those rows, as data, and what was put on
the end. Then:

- A map adds a step to how a place is made. `identity r` is the map `{0b0}`.
- `+` puts places on the end. `newer` and `older` do this.
- A zip is a pair of two ways to make a place.
- A fold into `0b` is a row again. A fold into anything else is a fold of a
  state, and goes to the reach of 07a, with the end folded in last.
- `=` of two rows is a fold too: whether every place so far was the same.

A fold may not be met until some state is reached, since `:` runs its second
side only when the first is a no. So `laws` adds a fold when it first meets it,
and begins the reach again.

## 3. What it answers

In the file, beside `?~`:

| Claim                                          | `laws`  | `?~`      |
| ---------------------------------------------- | ------- | --------- |
| `with-identity [cayley, r]`                    | `<>`    | `<>`      |
| `alone [cayley, r]`                            | `<>`    | `<>`      |
| `with-one [cayley, r]`                         | `<>`    | `<>`      |
| `heredity [cayley, xs \|&\| ys]`               | `<>`    | `<>`      |
| `((cayley [r, r]) = 0b0) = (r = (identity r))` | `<>`    | `<>`      |
| `alone [still, r]`                             | refused | `()`      |
| `with-one [marked, r]`                         | refused | sometimes |

## 4. The survey, again

As in 07d: the prover at the end of a copy of `hc/hotel.hc`, and `laws` asked of
each claim of one or two rows of bits that is alone on its line. There are 42.
The answer of the Hotel is the line under each claim.

**The claims that `laws` was made for:**

| Kind                                   | Claims | `laws` agrees with the Hotel |
| -------------------------------------- | ------ | ---------------------------- |
| Two folds over one zip                 | 2      | 2                            |
| A law handed to a closure, that is so  | 15     | 15                           |
| A law handed to a closure, that is not | 5      | 5                            |

The 15 are `with-identity`, `alone`, `with-one`, `with-third`, `heredity`,
`order`, `reverses`, `second-leaves`, `first-leaves`, `both-leave`,
`with-first`, `older-first`, and the claim of line 2340, of `cayley`, `split`,
`shifted` and `crossed`. In 07d `folds` took 2 of these 22.

**The claims that it was not made for**, of joining, the cartesian product and
numbers:

| `laws` answered | Claims | The Hotel says                    |
| --------------- | ------ | --------------------------------- |
| `<>`            | 6      | `<>`, all six                     |
| Refused         | 6      | `<>`, all six                     |
| An error        | 8      | `<>` for seven, sometimes for one |

**None of these 20 answers means anything.** The six that are `<>` are right by
chance. `(cartesian [xs, ys]).# = (xs.# * (ys.#))` came out `<>` because a `Seq`
was asked `.#` and `&|&`, knows neither, and answered as a list of one thing:
one is one times one. The six that were refused are so, and `laws` said they are
not.

## 5. Why HC cannot check this, and what must change

`laws` is right only if the claim uses its rows by the five things a `Seq`
answers. Two facts of HC stand in the way of checking that:

```hc
.o [.| {7}; 0];
; [o.#, o +^ 0b1, o & {_}, 0b0 + o, [o] = [o]]
# [1, 0b1, [0], 0b00, <>]
```

1. **An object answers an operator it does not declare, as if it were a list.**
   Nothing tells the object.
2. **An object on the right is not asked.** `0b0 + o` is `0b00`.

The two ways round this were tried, and each fails on the laws:

| Way                                    | Why it is not enough                                                      |
| -------------------------------------- | ------------------------------------------------------------------------- |
| Read the claim (`fits`, 07c)           | A law is handed over as a value, so reading loses it (07d)                |
| A `Seq` that refuses what it knows not | It can list operators on the left only, and the list is never whole (07b) |

**So the choices are three, and each is a rewriting of something:**

1. **Change the evaluator, so that HC is asked.** While a claim runs, HC is
   given each application: the first object, the operator or name, and what it
   is given. This is what `inquiry.ts` gives the TypeScript prover today, in 121
   lines that know no operation. It is the Executive's answer, "ask the
   expression what the first object is", at the time the expression is applied
   and with its names bound. Ed proposed it in
   [06c](06c-Ed-every-case-and-rows-first.md), section 4, and withdrew it in
   [06e](06e-Ed-rows-by-reading-the-claim.md), since an expression can be read.
   07d is the evidence that reading is not enough: 27 claims hand a closure
   over.
2. **Write a reader that keeps what every name was given**, as 07d proposed. It
   must follow definitions, closures handed over, and each way of calling. That
   is an evaluator written by hand in HC. I now think it is the wrong way: it is
   the second account that this spec is against.
3. **Write the Hotel again**, so that no law is handed over as a value. Then
   `fits` can read it. It bends the program to the prover.

**My lean is the first.** It is small, it is already built for TypeScript, and
it is agnostic. With it a `Seq` is not needed to answer operators at all: HC
sees every use of a row, on either side, and refuses the ones it does not know.
Then the answer of `laws` is final.

A smaller change would also close it, and is worth ruling beside the first: **an
object is told of an operator that it does not declare.** That mends fact 1 and
not fact 2.

## 6. What does not wait on this

1. `mini`, which runs real values, and `folds` with `fits` and `level`.
2. The 20 claims of joining, products and numbers, which wait on counting
   ([05a](05a-HCL-the-prover-knows-no-numbers.md)) whatever is ruled here.
3. Steps 1 to 3 of [07](07-HCL-from-here-to-no-typescript-prover.md).

## 7. Things found in HC on the way

1. **Two closures are `=` when their code is**, whatever each one holds.
   `{g (f _)}` made twice, from two different `f`, is `=`. So I keep how a place
   is made as data, and not as a closure. Two maps with the same code that hold
   different things would still be taken for one.
2. **A closure kept in an object finds the object's members before the names it
   was written under.** A `Seq` that kept `{g (fn _)}` as its `fn` called itself
   without end.
3. **A name set to nil is not set.** `.m (…)` with nothing found left `m`
   missing, and the next line failed.
4. **`.r1 (.r)` sets nothing.** A signature of one name cannot be kept in a
   name.

## 8. Limits

- 42 claims, of `hc/hotel.hc` alone. Claims of three rows, as `regroup` is, were
  not asked, and `regroup` has a row on the right, `0b0 + x`.
- That `laws` is right for the 22 is by its agreeing with the Hotel, and by the
  argument of 07a. It is not vacted.
- `laws` does not ask that every fold draws on the same rows, as `level` does
  for `folds`.
- The survey took the Hotel's own run with it, about ten minutes. `laws` on one
  claim takes about a second.
