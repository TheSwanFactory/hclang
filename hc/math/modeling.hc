#!/usr/bin/env hc
```
# Travel models with a changing rate

## E55 — Assumptions, limitations, and refinement

The initial model assumes the same distance is covered each hour. Compare
its estimate against a third observed hour. A refined model uses the third
hour as the new rate, then tests that rate against an independent fourth hour.
Distances are rank-one Denum tallies; a model is compared with an observation
by adding the observation's opposite and reading the signed value.
```
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
.tally {Denum [0, 1, [_, 0]]};
.signed {(_.####) .0};
.minus {.a _; (a .0) + (Denums.opposite (a .1))};
.distance {.a _; (tally (a .0)) * (tally (a .1))};
.elapsed (Denum [4, [12, 12, 8, 8]]);
.early (distance [elapsed .0, 2]);
.first-estimate (distance [elapsed .0, 3]);
.third-observed (early + (tally (elapsed .2)));
; [first-estimate.##, third-observed.##, signed (minus [first-estimate, third-observed])]
# [36, 32, 4]
; .fourth-observed (third-observed + (tally (elapsed .3)));
; .baseline (distance [elapsed .0, 4]);
; .refined (early + (distance [elapsed .2, 2]));
; [fourth-observed.##, signed (minus [baseline, fourth-observed]), signed (minus [refined, fourth-observed])]
# [40, 8, 0]
