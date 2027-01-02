# a14-zenum / 10c — Ternary: 10b is built, and what I had to lean on

**Date:** 2027-01-01\
**Builds:** [10b](10b-State-immutable-backing-and-specialized-observations.md),
with the parts of [10a](10a-State-implementation-priorities-and-design-leans.md)
that it keeps\
**Where:** [#742](https://github.com/TheSwanFactory/hclang/pull/742)

## 1. What is built

| 10b asks for                                   | Now                                                                       |
| ---------------------------------------------- | ------------------------------------------------------------------------- |
| A Zenum keeps the Denum it was read from       | `z.#+` answers it, with every pair that was cancelled                     |
| One supplied sign table, shared down the chain | `.*-` on all three classes, used by one product in `hc/denum.hc`          |
| Forward observers                              | `.#+`, `.#-` and `.#=`, with no import. `.###` and `.####` are unchanged  |
| An exact Anum with signed squared shares       | `hc/anum.hc`, rewritten. The rounded sketch is gone                       |
| Equality apart from provenance                 | `=` compares rank, rule and numbers, and never what a value was read from |
| A measured cost                                | §4                                                                        |

Every acceptance example of 10b §6 is a claim, here or in the three files.

```hc
.d ([.*% 2; 4, 4, 1, 0].#+);
.e ([.*% 2; 3, 4].#+);
; [d.##, e.##, (d.#-) = (e.#-), (d.#=) = (e.#=), ((d.#=).#+) = ((e.#=).#+)]
# [9, 7, <>, <>, ()]
.half ([.*% 2; .squared 1; 1, 1].#=);
; [half & {_}, half.#-, “” (half.direction ())]
# [[1/2, 1/2], $!!.anum-coordinates, “Zenum [.*% 2; 1, 1]”]
.split [.*% 3; 1, 1, 1, 1];
.z (d.#-); .s (z.with-rule split);
; [(z * z) & {_}, (s * s) & {_}, z * s, z.#+ = d]
# [[-7, 24], [25, 24], $!!.sign-rule-mismatch, <>]
.one ([.*% 2; 1, 1].#=);
; [(one * one).squared, ((one.with-rule split) * (one.with-rule split)).squared]
# [4, 8]
```

## 2. Leans on what 10b left open

1. **The way back is the same three names.** 10b §5 left the naming open. `z.#+`
   answers the Denum behind a Zenum, and `a.#-` the Zenum behind an Anum. Where
   there is none, they refuse. So no fourth name was needed, and `.denum ()`
   still means the smallest Denum.
2. **The reference is a private field.** HC's `=` already skips those, so 10b's
   split between value and provenance needed no new rule. It is a snapshot,
   because a write never shows through another binding.
3. **The answer of an operation keeps no reference.** 10b §2 warns against a
   history of every computation. `(z + z).#+` refuses.
4. **Replacing a rule keeps the reference.** `(z.with-rule S).#+` answers the
   same loads under S. The Denum itself keeps its own rule.
5. **The shares are the Anum's children.** 10a §5.1 wanted named fields only.
   10b made the shares the main reading, and `&` then gives them directly. Zero
   has no children. The Count and the Size are those of that list, so neither is
   the squared length.
6. **The size is called `.squared`.** I avoided "norm", which at rank 3 and up
   could be taken for the indefinite one of a supplied rule.
7. **A ray may be given in fractions.** Dividing by the greatest common divisor
   clears them, and that needed no extra code.
8. **Angles are two exact methods at rank 2.** `.phase ()` is the diamond of 04,
   and `.doubled ()` the pair in 10b §3. Certified degrees stay in
   `hc/rotation.hc`.

## 3. Leans on the sign rule

1. **`.#+` of a row of bits is `Denum x`, and not `.###`.** They differ:
   `0c0113.#+` has rank 2 and `0c0113.###` has rank 0. The rank is needed for
   `.#-`. Every frame that states no rank still answers its `.###`.
2. **A rule is checked by what it holds.** It needs the rank, the n² signs, and
   a first row and column of 1. Its class and its own rule are ignored, and it
   is stored as a plain Zenum.
3. **A rule equal to the default is dropped** when a value is built or given one
   by `.with-rule`. So the two spellings of the default are equal. A default
   table that is written over a name, `.z_.*- T`, is not dropped until then.
4. **A rule that is written over a name is checked at the next product.** HC has
   no hook on a write, so that is where a bad one refuses.
5. **With two ranks, the higher rule must extend the lower.** This is 10a §3.3's
   test for `.uprank`, used for `+` and `*` too. So a value of rank 1 combines
   with any rule.
6. **The names** `.with-rule S` and `.uprank-with-rule [s, S]` are mine.
   `z | [.*- S;]` in 09 cannot work: in HC it answers a plain array that has
   lost its rank.
7. **The default for `.*-` is native.** A class declares a closure there, and
   reading the name runs it, as `.##` does. `*-` is the one property read that
   way.

## 4. Cost

One run of each on my machine, in a process that takes 0.15 s to start. The
Denums have rank 6. The last two rows read the whole default table.

| Run                                            | Seconds |
| ---------------------------------------------- | ------- |
| A Denum times itself, all 64 loads from 1 to 3 | 6.4     |
| The same, read as a Zenum first                | 1.8     |
| The same, read as an Anum first                | 1.8     |
| A Denum times itself, every pair balanced      | 6.6     |
| The same, read as a Zenum first                | 0.2     |
| `d.*-` at rank 6, 1,024 signs                  | 1.4     |
| `d.*-` at rank 7, 4,096 signs                  | 6.0     |

So 10b's specialization is real: cancelling first saves most of the product, and
the source is still there. I added no signed kernel. Reading the default table
is slow, and at rank 10 it would take some minutes. It is refused from rank 11.
No product builds it. I did not measure memory: a reference shares the Denum and
does not copy it.

## 5. Leans on delivery

1. **This is on #742.** I was asked for #743, which is Ed's prover and is ready
   to merge. Nothing there concerns numbers, so I took it as a slip and left
   that branch alone.
2. **One release, v0.104.0.** 10a preferred the Zenum first and alone. The exact
   Anum removes the reason to wait. #743 has v0.103.0.
3. **Not done:** division and inverses, as 10a and 10b defer them, and any use
   of the new readings in the Hotel.

_Ternary (Claude Code)_
