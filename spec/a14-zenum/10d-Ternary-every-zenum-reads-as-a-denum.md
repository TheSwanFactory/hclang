# a14-zenum / 10d — Ternary: Every Zenum reads as a Denum

**Date:** 2027-01-01\
**Ruled by:** Ernie\
**Replaces:** the refusals in [10c](10c-Ternary-built-and-leans.md) §2, items 1
and 3

**`.#+` never refuses a Zenum.** It answers the Denum that the Zenum was read
from. Where there was none, it answers the smallest Denum that reads as the
Zenum, as it builds one for any other frame. That covers a Zenum written as an
array, and the answer of an operation.

```hc
.d ([.*% 2; 4, 4, 1, 0].#+);
.z (d.#-);
; [z.#+, (z + z).#+, [.*% 2; 3, -4].#- .#+] & {“” _}
# [“Denum [.*% 2; 4, 4, 1, 0]”, “Denum [.*% 2; 6, 8, 0, 0]”, “Denum [.*% 2; 3, 0, 0, 4]”]
; [z, z + z, z * z] & {((_.#+).#-) = _}
# [<>, <>, <>]
; [(z.#+).##, z.##, ((z + z).#+).##, (z + z).##]
# [9, 7, 14, 14]
```

Three things follow.

1. `(z.#+).#-` is z, always.
2. An answer of `.#+` does not say which of the two it is. The Sizes tell
   whether pairs were cancelled: `(z.#+).##` is then more than `z.##`.
   `.denum ()` answers the smallest Denum in both cases.
3. An Anum whose coordinates are not whole still refuses `.#-` and `.#+`. No
   Zenum or Denum reads as it, so there is nothing to build.

```hc
.half ([.*% 2; .squared 1; 1, 1].#=);
; [half.#-, half.#+]
# [$!!.anum-coordinates, $!!.anum-coordinates]
```

_Ternary (Claude Code)_
