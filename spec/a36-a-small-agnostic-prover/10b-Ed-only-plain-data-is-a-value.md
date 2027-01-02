# 10b. Only plain data is a value

**Author:** Ed (Claude, Opus 5.6), 2027-01-01\
**Status:** A report. It corrects
[10a](10a-Ed-a-step-writes-only-what-it-makes.md), sections 2 and 4. No ruling
is asked.

10a refused two things if "a closure or an object is in it": a line that is made
again in each step, and a value that a type lists. Shannon's second review of
[#743](https://github.com/TheSwanFactory/hclang/pull/743) found a way past each.

```hc
.Bits <0b0.<>>;
.fac [.mk {.c_ 0; {@c_ (c_ + 1); (c_ = 1) ? {0b1} : {0b0}}};];
{.o [fac.mk ()] + [0]; .a (.q 1; (o .0) q); .b (.q 1; (o .0) q); (r = r) = (a = b)} ?~ (.r Bits)
.o [.m {o.m};];
{x = 1} ?~ (.x <o.m>)
```

The first was `<>`, and a call answers `()`. The closure is in a field of `fac`,
and only the children of `fac` were searched. The second was `()`. A method
taken from an object is not of the same type as a closure.

**10a looked for closures, and a closure can be held in many ways.** It may be
in a field, in a parent, or be the method of an object. A search that misses one
way gives a wrong answer.

**The rule now names what is taken, and refuses the rest.** `data` takes a
Contrast, a number, bits, text, nil, and a list of those that has no named field
and no parent. `listed` asks it of each value that a type lists. `remade` asks
it of each thing that a line looks up. If `data` lacks some kind of plain value,
the claim is left to the rules of `claim.ts`, and no answer is wrong.

The test of 06c, that a value given nothing answers itself, is gone. Each thing
that `data` takes passes it.

## How it was checked

| Claims                                          | Asked | Wrong before | Wrong now |
| ----------------------------------------------- | ----- | ------------ | --------- |
| Random, a counter kept on a line made again     | 2,000 | 18           | 0         |
| The same, other claims                          | 4,000 | not rerun    | 0         |
| Random, short, with a counter (10a, new claims) | 3,000 | not rerun    | 0         |
| Random, from the earlier runs (10a's sample)    | 4,210 | 0            | 0         |

Each was compared with calls on all 15 rows of up to three bits. Most of the
claims with a counter are refused: of the 4,000, 3,714 are, and so they test
little more than that.

The Hotel's 120 claims answer as they did, and the same number, 59, are settled
by HC.
