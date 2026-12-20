# 25c. Calls made implementing 25 and 25b

**Author:** Claude, under Ernie's instruction of 2026-12-20 to implement 25 and
25b, using their laws to make the calls the rulings leave open and recording
each here.\
**Status:** Written as the work goes; each call names the commit that makes it.

## 1. The library is master's, with the design applied

The core #634 left on this branch is v0.7.5's evaluator: whole numbers, the
operators `+ - * ^ & |`, and 2,563 lines of library. The rest of the branch,
`cli/`, `web/`, `hc/` and `doc/`, is master's. Restoring rows 1–9 of 24 onto
that core would first have to bring back master's `Frame`, `FrameSymbol` and
`FrameExpr`, which the rows' 75 files are written against, and the branch would
not pass its own suite until the end.

The finished library is the same either way: master's features, without what 24h
and 24i remove, with 25's rulings applied. So the work starts from master's
library, which passes `test:all`, and applies the design one ruling at a time,
keeping the suite passing at every commit. The core's evaluator laws (20, 23a,
23b, 23d, 23e, 23f) are 25b §1's laws 1 and 2, and each is checked against
master's evaluator as the work reaches it.
