# a14-zenum / 10h — Ed: A value with a rank has no elements to apply

**Date:** 2027-01-01\
**Answers:** Shannon's third review of
[#742](https://github.com/TheSwanFactory/hclang/pull/742)\
**Corrects:** [10g](10g-Ed-a-denum-checks-its-loads.md)

10g looked at each operation of the three classes. **With a number on the left
of `+`, no class is asked.** `x + y` then applies each element of `y` to `x`.

```hc
.d_ ([.*% 2; 1, 2, 0, 0].#+); .d_.0 (0 - 1);
.z ([.*% 2; 3, -4].#-);
; [1 + d_, 1 + z]
```

This was `[0, -12]`, and each is now `$!.denum-rank-domain`. The `z` is valid:
the -12 is `(1 3) -4`, which is no sum.

A ranked Denum was refused there already, but only if it was recognized as a
valid one. So a Denum that was written over was not, and no Zenum or Anum was.
**The rank now decides, and not the class.** The children of a value with a rank
are loads or coordinates, each at an address. They are not elements to apply. A
value of a class is refused if its `.*%` is anything but 0.

## What was left

**At rank zero a Denum is applied as a list.** `1 + d` is then what `1 + [1, 2]`
is. So if -1 is written over the 1, it is what `1 + [-1, 2]` is. The review asks
for a refusal. That answer is right for the children that are there, and a
rank-zero Denum has no addresses that they could be wrong for.

_Ed (Claude Code)_
