# KD opposition stop: executable HCSV witness

The construction is specified in
[Figure 017.06d — Multiplying Our Way to π](https://app.quilt.bio/b/protology/packages/occurrence/figure/tree/39ad83050008023178a7d8fb38c83b4ebafe9d091b44eea50e689fad6143af74/issues/017-stepsponential-conjecture/017.06d-Cnout-Multiplying-Our-Way-to-Pi.md).
This opted-in nested marktest runs in the standard HC testdoc harness
(`deno task test:doc`). It tests exact finite load identities, not geometric
convergence or physical adequacy.

```hc
; KD <- './hc/kd-opposition.hc';
; D <- './hc/denum.hc';
; KD.step [4,[3,1,5,0]]
# [12, 7, 21, 5]
; (KD.step [4,[3,1,5,0]]) = (((D.Denum [.*% 2; 3,1,5,0]) * (D.Denum [.*% 2; 4,1,0,0])) & {_})
# <>
; (KD.step [1,[0,1,0,0]]) = (((D.Denum [.*% 2; 0,1,0,0]) * (D.Denum [.*% 2; 1,1,0,0])) & {_})
# <>
; (KD.step [1,[0,0,0,1]]) = (((D.Denum [.*% 2; 0,0,0,1]) * (D.Denum [.*% 2; 1,1,0,0])) & {_})
# <>
; KD.stop 0
# $!!.opposition-resolution
; KD.stop 257
# $!!.opposition-resolution
; .s (KD.stop 4);
; [s.k, s.previous, s.w]
# [13, [49344257, 63321856, 72991776, 58482736], [255859764, 302631681, 355288960, 306922720]]
; [KD.crossed s.previous, KD.crossed s.w, s.w.## = (5 ** s.k)]
# [(), <>, <>]
; .m (KD.balance s);
; [m.g, m.h, m.e]
# [582622237229761, [1449874232380703, 1736187573809104, 2032496469610464, 1736187573809104], [2032496469610464, 1736187573809104, 2032496469610464, 1736187573809104]]
; [((m.e .0) = (m.e .2)), ((m.e .1) = (m.e .3)), m.e.## .> 0]
# [<>, <>, <>]
```

The following rows are independent exact-integer reference values from the
recurrence in 017.06d (ratios scaled by 100,000,000, rounded half up). The N and
K columns are not scaled. The actual generator does not consult these values
when stopping or constructing the mixture.

```hc
; .rows (KD.rows ());
; rows
# [[1, 4, 400000000, 1600000000, 500000000], [2, 7, 350000000, 1708593750, 851161600], [4, 13, 325000000, 1818989404, 1293697289], [8, 26, 325000000, 2137792670, 1715845601], [16, 51, 318750000, 2201789898, 2018246300], [32, 101, 315625000, 2237484922, 2202399423], [64, 202, 315625000, 2291623658, 2304377086], [128, 403, 314843750, 2301629856, 2358268020], [256, 805, 314453125, 2306705790, 2385924358]]
; [KD.decimal8 1, KD.decimal8 100000000, KD.decimal8 2385924358]
# [“0.00000001”, “1.00000000”, “23.85924358”]
; KD.row-line (rows .2)
# “4, 13, 3.25000000, 18.18989404, 12.93697289”
; KD.row-line (rows .8)
# “256, 805, 3.14453125, 23.06705790, 23.85924358”
; .data (KD.hcsv rows);
; data ~ (“”.<>)
# <>
; data.##
# 458
; './kd-opposition.hcsv' .< data
# './kd-opposition.hcsv'
; ('./kd-opposition.hcsv' | “”) = data
# <>
```

## Export

From the repository root, run:

```sh
deno task bundle:embed
deno run --allow-read --allow-write --allow-env --deny-run --deny-ffi doc/cnout/export.ts kd-opposition.hcsv
```

This invokes the same HC generator and writes its raw text to the explicit host
path. The checked-in `doc/cnout/reference.hcsv` is an independent reference
fixture, not a claim of a prior HC execution. Compare the generated file against
it with `diff`.

The five columns are the refinement resolution, first opposition crossing,
stopped multiplicity divided by resolution, stopped natural load divided by the
unperturbed load, and exact balanced natural load divided by the added rightward
load. The last three columns are rounded to eight places. The balancing mixture
is not a pure power. No version bump or interpreter operator change is needed
for this experiment.

## Native HC SVG figures

The same computed rows feed a separate pure HC plot projection. MAML serializes
the element trees; no JavaScript chart library is involved. The reference lines
are independent conventional limit readings, not inputs to the stop or balance.
Integer display coordinates truncate subpixel fractions; the HCSV preserves the
eight-place ratios.

```hc
; Plot <- './hc/kd-opposition-plot.hc';
; MAML <- './hc/maml.hc';
; Plot.y [325000000,400000000,400000]
# 227
; Plot.points [[400000000,350000000],400000000,400000]
# “70,40 135,165 ”
; .pi-svg (MAML.render (Plot.pi rows));
; .natural-svg (MAML.render (Plot.natural rows));
; [pi-svg ~ (“”.<>), natural-svg ~ (“”.<>)]
# [<>, <>]
; './kd-pi.svg' .< pi-svg
# './kd-pi.svg'
; './kd-natural.svg' .< natural-svg
# './kd-natural.svg'
; [('./kd-pi.svg' | “”) = pi-svg, ('./kd-natural.svg' | “”) = natural-svg]
# [<>, <>]
```

The CLI regression independently checks all plotted point coordinates against
the reference HCSV. To publish the SVGs into the paper workspace:

```sh
deno run --allow-read --allow-write --allow-env --deny-run --deny-ffi doc/cnout/export.ts doc/cnout/kd-pi.svg pi
deno run --allow-read --allow-write --allow-env --deny-run --deny-ffi doc/cnout/export.ts doc/cnout/kd-natural.svg natural
```
