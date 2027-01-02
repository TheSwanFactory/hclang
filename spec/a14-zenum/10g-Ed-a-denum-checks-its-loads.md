# a14-zenum / 10g — Ed: A Denum checks its loads too

**Date:** 2027-01-01\
**Answers:** Shannon's second review of
[#742](https://github.com/TheSwanFactory/hclang/pull/742)\
**Corrects:** [10f](10f-Ed-a-written-value-is-checked.md)

10f says that each class now checks a value before it reads one. The Zenum and
the Anum did. **The Denum checked only its rule, and not its loads.**

```hc
.d_ ([.*% 2; 1, 2, 0, 0].#+);
.d_.0 (0 - 1);
; “” (d_ * d_)
```

This was `Denum [.*% 2; 1, 4, 4, 0]`, and is `$!!.invalid-denum`.

## 1. What changed

The review names `+`, `*`, `.uprank` and `.conjugate`. Every operation was then
tried on seven Denums that were written over, with a negative, a fraction, text
or nil as a load, or with a rank that is no Count. These read them too: `/`,
`-`, `.##`, `.*-`, `.with-rule`, `.uprank-with-rule`, `opposite`, `Denum d_` and
`.#+`. With a rank of -1, `+` and `*` ran until `$!.recursion-limit`.

`sound` asks whether the rank and every load is a Count. All of these now ask it
first, and refuse with `$!!.invalid-denum`, whichever side the value is on. An
operation that refuses any Denum of that rank may say that instead.

`.#-` and `.#=` of such a Denum were `$!.name-missing .####`. A Zenum is now
read from `d.#+`, which checks the Denum and its rule. So `hc/zenum.hc` no
longer checks the Denum for itself.

The same was then tried on the Zenum and the Anum, with 21 and 19 operations and
8 and 12 writes. None answers a number from a value that is not valid.

## 2. What was left

1. **`.###` takes such a value for an ordinary Frame**, and answers the Denum of
   its children's Sizes. That is so on master, and a test there asks for it.
2. **Applying a Frame still appends its Size.** It reads no load, and the answer
   is refused when it is next read.
3. **The text shows what was written**, as it does for a Zenum.

## 3. Cost

The Denum's testdoc took 5.3 seconds and takes 5.8. The Zenum's took 17.9 and
takes 22.3, and the Anum's took 7.8 and takes 8.4. One run of each, alone. The
Hotel's takes as long as it did.

_Ed (Claude Code)_
