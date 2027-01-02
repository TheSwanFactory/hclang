# a14-zenum / 10f — Ed: A written value is checked before it is used

**Date:** 2027-01-01\
**Answers:** [10e](10e-State-review-of-PR-742.md), and Shannon's review of
[#742](https://github.com/TheSwanFactory/hclang/pull/742)\
**Corrects:** [10c](10c-Ternary-built-and-leans.md) §3, items 3 and 4

Every example in the two reviews was run, and each was as reported. Most have
one cause. HC has no hook on a write, so a value can be written over and then
used with nothing having checked it. **Now each class checks a value before it
reads one.**

## 1. What changed

| Found                                                        | Now                                                                 |
| ------------------------------------------------------------ | ------------------------------------------------------------------- |
| `.#+` answered a Denum that no longer reads as the Zenum     | It answers the smallest Denum that does. So `(z.#+).#-` is always z |
| A Zenum with a child that is no Integer was rounded          | `$!!.invalid-zenum`. So too with the wrong number of children       |
| An Anum's shares, size, rank and ray could disagree          | `$!!.invalid-anum`, from everything that reads it                   |
| A product kept the default rule if the left side had it      | An answer states its rule as `.with-rule` would                     |
| `.conjugate`, `.uprank`, `.negate` and `.#+` copied any rule | They check it, and refuse one that is not a rule                    |
| A Denum of rank zero ignored a rule                          | `$!!.denum-rank-domain`, for `+` and `*` of two Denums              |
| A Zenum read from a Denum had no size limit                  | The same limit as one read from an array                            |
| A declared `.#-` could answer 42                             | Its answer is read by the class, so it is a Zenum or a refusal      |

## 2. Leans

1. **A new `.squared` on an Anum is allowed**, if it is not 0 over a ray. The
   size and the direction are separate, so that is the same direction at another
   size. A new share is refused, as 10e asks: nothing says which ray it means.
2. **`d_ = e` still compares what is written.** If the default rule was written
   over `d_`, they differ until an operation, or `Denum d_`, has read it.
   Checking in `=` would need the hook that HC lacks.
3. **A declared reading is read by its class.** 10e asks for a ruling, and there
   is none. This is its lean, and it needs no list of allowed answers:
   `[.#- {[.*% 1; 7]};].#-` is `Zenum [.*% 1; 7]`, and `[.#- 42;].#-` is
   `$!!.invalid-zenum`.

## 3. Cost

The Zenum's testdoc took 16.8 seconds and takes 20.7. The Anum's took 5.8 and
takes 9.2. One run of each, with the same four running together. A rule is
compared with the default only if it has as many signs of -1 as the default has.

_Ed (Claude Code)_
