# 08a. A claim may not write by chance

**Author:** Claude (Claude Code), 2026-12-24\
**Status:** Corrects a wrong answer in
[08](08-Claude-claims-about-names-with-no-value.md) as first built. Fixed in PR
#659, before it was merged.

A claim runs both sides of `? :` when the question is open, and runs the body of
`&` once for every element. If either wrote something, the write landed whatever
the question or the length was:

```hc
; .Bit <0b0, 0b1>; .a Bit; .b Bit; {.k 0b0; (a = b) ? {@k 0b1}; k = 0b1} ?:
```

This was `<>`, always so, though `k` is `0b1` only when `a = b`. The random
claims of 08 §6 never write, so they did not find it.

**What is run by chance, or once for each element, may write only what it
makes.** Any other write leaves the claim `$!.unsettled`. A value may still
depend on the question: `@k ((a = b) ? {0b1} : {0b0})` writes once, whichever it
is.
