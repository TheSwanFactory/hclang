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

## 2. Dispatch goes, and the guard is "not created here"

Applying 24h removes `$$.dispatch` with `event-dispatch.ts` and
`dispatch-host.ts`, the footprint walker `access-footprint.ts`, and all of
`reference-tracking.ts`: holdings, versions, lookup probes and read guards. The
statement stepping that only the dispatcher used (`FrameExpr.stepBody`,
`FrameLazy.steps`, `BoundMethod.steps`) goes with them.

What remains is `write-guard.ts`. While a guard is active, every frame made
notes itself as created, and every commit refuses a frame the guarded work did
not create. Master's guard refused only writes to what it called state
(`isState`, a test of frame type); this one refuses every write it did not
create, as 24h §3 asked. Nothing in the suite depended on the difference.

The build-time check asks each collected atom, not a walker
(`Frame.writesAmong`, `writesIn`). A dotted word that begins its statement
declares; an alias given a value writes unless declared; a marked member given a
value writes its receiver unless the statement begins with a declared name; a
list written in the body writes what its terms write; a closure written in the
body writes nothing. `.p {bump _}` therefore builds, and its match is refused
when `bump` writes: the one claim that changed.

`hc/art-dispatch-vact.hc` was the dispatcher's witness throughout: even its
arrow sections, W11, W14 and W15, test how dispatch policies schedule arrows.
24h §2 keeps the arrow's facts, so they move, as plain calls, to a new testdoc,
`hc/effect-arrow.hc`, and the witness is removed. Writing the same closure
literal twice registers two callbacks; registration is idempotent per callback,
so the testdoc names one.
