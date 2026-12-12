#!/usr/bin/env hc
```
# Travel models with a changing rate

## E55 — Assumptions, limitations, and refinement

The initial model assumes the same distance is covered each hour. Compare
its estimate against a third observed hour. A refined model uses the third
hour as the new rate, then tests that rate against an independent fourth hour.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
.tally {Denum [0, [_]]};
.signed {.d _; (d .0) - (d .1)};
.distance {.a _; Denums.kd_star [tally (a .0), tally (a .1)]};
.elapsed (Denum [4, [12, 12, 8, 8]]);
.early (distance [elapsed .0, 2]);
.first-estimate (distance [elapsed .0, 3]);
.third-observed (early (elapsed .2));
; [first-estimate.##, third-observed.##, signed (first-estimate - third-observed)]
# [36, 32, 4]
; .fourth-observed (third-observed (elapsed .3));
; .baseline (distance [elapsed .0, 4]);
; .refined (Denums.kd_add [early, distance [elapsed .2, 2]]);
; [fourth-observed.##, signed (baseline - fourth-observed), signed (refined - fourth-observed)]
# [40, 8, 0]
