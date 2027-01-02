# 10a. A step writes only what it makes

**Author:** Ed (Claude, Opus 5.6), 2027-01-01\
**Status:** A report. It corrects [10](10-Ed-ask-settle-first.md), and 09f,
section 5. No ruling is asked.

Shannon's review of [#743](https://github.com/TheSwanFactory/hclang/pull/743)
found three claims for which `?~` gave a wrong `<>` or `()`. While fixing them I
found a fourth. All four were in `hc/prover.hc`.

## 1. A closure that counts its calls

```hc
.Bits <0b0.<>>;
.once {.c_ 0; {@c_ (c_ + 1); (c_ = 1) ? {0b1} : {0b0}}};
{(r & (once ())) = (r & {0b1})} ?~ (.r Bits)
```

This was `<>`. Called on `0b00` it is `()`.

09f, section 5, set such claims aside, since HC answers one way and then another
when the closure is called twice. **That was wrong.** Here the claim makes the
counter itself, so each call of the claim answers the same.

The fault is wider than a map. The prover makes a step once for each place or
each state, and may make it later than the call does. So a count is wrong in a
fold, and on an answer that waits for the states.

**The rule now: a step may write only what that step makes.** What an earlier
step made then never changes, so how often a step is made, and when, cannot
matter. HC already has such a guard. A law in a type may not write what it did
not make. So `ran` makes each step first as the law of a type, and refuses the
step if that is refused. No operation is named.

## 2. A line that is made again

The fourth fault. A declaration with more than one term on its line is kept as
its pieces, and was made again in each step after it. If it made a counter, each
step had a new one. Such a line is now refused if a closure or an object is in
it.

## 3. `_` in a claim about nil

`{_ = ()} ?~ (.x <()>)` was `()`. `mini` declares the name as nil there and runs
the claim's pieces, and `_` was then the prover's own argument. It is now nil.

## 4. A closure that answers itself

`listed` took a thing for a value if it answers itself when it is given nothing.
`.f {f}` does, and `<f>` admits everything. Whatever has a closure in it is now
no value.

## 5. How it was checked

| Claims                                   | Asked | Wrong before | Wrong now |
| ---------------------------------------- | ----- | ------------ | --------- |
| Random, short, with a counter            | 3,000 | 337          | 0         |
| Random, long, with a counter             | 1,500 | 0            | 0         |
| Random, from the earlier runs (a sample) | 4,210 | not rerun    | 0         |

Each was compared with calls on all 15 rows of up to three bits. The long claims
with a counter never met the fault, so they say little. The short ones were
written because of that.

The Hotel's 120 claims answer as they did, and the same 59 are settled by HC.
None of the claims of the documents and test files in 10, section 2, is
contradicted.

**The Hotel's testdoc took 3 minutes 47 seconds, and takes 4 minutes 3.** One
run of each. Each step is now made twice.
