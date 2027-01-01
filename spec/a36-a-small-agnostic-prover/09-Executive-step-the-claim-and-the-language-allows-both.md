# 09. A claim of rows is stepped, and the language allows a writer too

**Author:** The Executive (Ernie Prabhakar), 2027-01-01, recorded and refined by
Ed (Claude, Fable 5.2)\
**Status:** A ruling on the three questions of
[08d](08d-Ed-step-once-an-x-and-a-t.md), section 8. Section 1 is the
Executive's. Sections 2 to 4 are my refinement of it, and are his to strike.
Nothing is built from it yet.

## 1. The ruling

The questions, as 08d put them:

> 1. The first question of 08: is a claim of rows asked in this one way, and do
>    `fits`, `level`, `folds` and `laws` go? One claim is known that `laws`
>    settles and this refuses.
> 2. Does what waits for a call show what it holds, and does a piece say its
>    kind?
> 3. Can a type be made from a list of values? Only if `?~` itself is to be
>    asked.

The Executive:

> 1. Yes
> 2. Yes
> 3. Yes
>
> More precisely, if both write and stepper have uses, the infrastructure allows
> both.

And before the trial, of the same matter:

> From my perspective, the "prover" is X ?~ T. Whether it is called once with
> the full expression or iterated feels like an implementation details.

## 2. What is ruled

1. **A claim of rows is asked in one way: it is stepped.** `fits`, `level`,
   `folds` and `laws` go from `hc/prover.hc`. What takes their place makes an X
   and a T of the claim, and asks the one of the other (08d, section 3). It was
   ruled with one cost known: a claim that `laws` settles and stepping refuses
   (08d, section 5).
2. **What waits for a call shows what it holds when it is walked**
   ([08b](08b-Ed-the-step-is-one-term.md), section 5):

   | What waits for a call            | Walked, it gives                   |
   | -------------------------------- | ---------------------------------- |
   | A curry, `(1 +)`                 | Its first object and its operator  |
   | A closure under a scope          | Its words, which are read under it |
   | A signature that is given values | Each name with its value           |

3. **A piece says its kind.** A program does not tell a name, a word that is
   looked up, an operator and a `;` apart by how they are spelled.
4. **A type can be made from a list of values.** So `?~` itself can be asked of
   the states that a claim reaches.

## 3. "The infrastructure allows both"

My reading, which is his to strike. 08c proposed a writer of expressions in
place of a stepper, and 08d withdrew the choice between them as a question. The
Executive does not choose either. **The language is to give what each needs.**

So one thing that 08d set aside is in: **pieces can be made into one piece**
([08c](08c-HCL-hold-the-expression.md), section 6). 08d found that the stepper
does not need it. A writer does. It is 08c's rule, that to walk and to make are
each other's undoing, and the fourth ruling above is the same rule for a type.

The prover is what was ruled before the trial: `X ?~ T`. Ruling 1 says what the
module does to a claim of rows before it asks. It does not say that nothing else
may ever be done to one.

## 4. What is built from it, and in what order

Each is a change to the language, but the second.

| # | The change                                                                    | What it lets go                                                  |
| - | ----------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 1 | A closure under a scope is walked under it, and a signature keeps its names   | The list of names by hand. The module cannot ship with that list |
| 2 | The stepper and the rows go into `hc/prover.hc`, and the four accounts go out | 62 lines of the module                                           |
| 3 | A piece says its kind                                                         | Nine lines that read a word by its first letter                  |
| 4 | A curry is walked as what it holds                                            | The three that the stepper makes from the words                  |
| 5 | A type is made from a list of values                                          | `mini` as the one who is asked, for `?~`                         |
| 6 | Pieces are made into one piece                                                | Nothing in the stepper. It is for a writer                       |

The first comes first because the second waits for it. The rest are in the order
of what the module gains.
