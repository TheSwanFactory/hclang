#!/usr/bin/env hc
```
# Shannon's Hotel: Pull before arithmetic

Explore 024.31 extracts **Pull** from the ordered comparison geometry of
Shannon's Hotel. Pull is a lossless, descending decomposition of a pair of
Xorridors. Merge is a support-preserving quotient of its trace; Cliff and CD
are two separately specified one-bit readings of the *same* trace.

https://nightly.quilttest.com/b/protology/packages/occurrence/explore/tree/latest/issues/024-denum-elevator/024.31-KD-Pull-and-Three-Alternative-Readings.md

This testdoc constructs Pull directly in HC using finite comparison labels,
XOR, newest occupied Refinement, and retained remainders. It does **not** use
the Denum's multiplication to construct Pull or supply its twist. Only the
last test uses the shipped rank-five Denum product `*` as an **independent comparison** for
the resulting CD bit. There is no new interpreter primitive, material Figure
history, or Denum-native Pull claim.

An n-Floor comparison is encoded by n Identity/Contrast bits, with the oldest
Refinement at bit 0. Bit labels are a presentation of comparisons, not
signed integers or a numerical multiplication of Rooms.

# 1. Lossless constructive Pull

The returned trace is a nested record
`[h, alpha, beta, u, v, rest]`: the newest occupied Refinement h
(counted from 1), the two Contrast bits, the two remainders after cancelling
the single-Contrast comparison e_h, and the remaining Pull trace. Empty
`[]` terminates the trace. This representation retains the *remainder* at
each step, not just the final observation.

`replay` reconstructs both inputs from the retained trace. `descending`
checks that every step removes the newest occupied Refinement. Neither
construction asks for Merge's stopping threshold or a sign convention.
```
.range {.n _; (n = 0) ? {[]} : {(range ((n - 1).#)) + [((n - 1).#)]}};
.half {.n _; ((n - (n %% 2)) / 2).#};
.bitxor {.a _; .u (a .0); .v (a .1);
  ((u + v) = 0) ? {0} : {(((u %% 2) + (v %% 2)) %% 2) + (2 * (bitxor [half u, half v]))}};
.pow2 {.n _; (n = 0) ? {1} : {2 * (pow2 ((n - 1).#))}};
.high {.x _; (x = 0) ? {0} : {1 + (high (half x))}};
.has {.p _; .x (p .0); .unit (p .1);
  ((x %% (2 * unit)) .>= unit) ? {1} : {0}};
.parity {.x _; (x = 0) ? {0} : {(((x %% 2) + (parity (half x))) %% 2)}};
.nz {.x _; (x = 0) ? {0} : {1}};
.ordinary {.p _; .a (p .0); .b (p .1);
  (a = 0) ? {0} : {(b = 0) ? {0} : {(a = b) ? {0} : {1}}}};
.support {.p _; .a (p .0); .b (p .1);
  ((a + b) = 0) ? {1} : {((ordinary p) = 1) ? {4} : {2}}};
.pull {.p _; .a (p .0); .b (p .1);
  ((a + b) = 0) ? {[]} : {
    .h (((high a) .>= (high b)) ? {high a} : {high b});
    .unit (pow2 ((h - 1).#));
    .alpha (has [a, unit]); .beta (has [b, unit]);
    .u (bitxor [a, (alpha * unit)]); .v (bitxor [b, (beta * unit)]);
    [h, alpha, beta, u, v, (pull [u, v])]
  }};
.replay {.tr _;
  (tr.# = 0) ? {[0, 0]} : {
    .r (replay (tr .5)); .unit (pow2 (((tr .0) - 1).#));
    [bitxor [(r .0), ((tr .1) * unit)], bitxor [(r .1), ((tr .2) * unit)]]
  }};
.steps {.tr _; (tr.# = 0) ? {0} : {1 + (steps (tr .5))}};
.descending {.tr _;
  (tr.# = 0) ? {1} : {
    .h (tr .0); .u (tr .3); .v (tr .4);
    ((high u) .< h) ? {((high v) .< h) ? {descending (tr .5)} : {0}} : {0}
  }};
.valid {.tr _;
  (tr.# = 0) ? {1} : {
    .r (replay (tr .5));
    ((r .0) = (tr .3)) ? {((r .1) = (tr .4)) ? {valid (tr .5)} : {0}} : {0}
  }};
```
A two-Contrast example has two reversible extractions: first the second
comparison has the newest Contrast, then the first comparison.
```
; pull [1, 2]
# [2, 0, 1, 1, 0, [1, 1, 0, 0, 0, []]]
; replay (pull [1, 2])
# [1, 2]
```
Exhaustively check **every** ordered pair on Floors 1–4, including Zero
and repeated inputs. The Floor-4 census has 256 pairs and 768 Pull steps.
```
.pairs ((range 16) &| {.a _; (range 16) & {.b _; [a, b]}});
; (pairs &| {.p _; ((replay (pull p)) = p) ? {[]} : {[p]}}).#
# 0
; (pairs &| {.p _; ((descending (pull p)) = 1) ? {[]} : {[p]}}).#
# 0
; (pairs &| {.p _; ((valid (pull p)) = 1) ? {[]} : {[p]}}).#
# 0
; (pairs &| {.p _; range (steps (pull p))}).#
# 768
```
# 2. Merge is a reading of the retained trace

The full Suite support is 1, 2, or 4. Starting at the newest Pull step,
accumulate the extracted comparisons until their Suite has the original
support. Then keep `[h, kept-a, kept-b]`, with lower indices forgotten.
For a singleton the convention is `[0,0,0]`.

This is the Merge-selected *suffix quotient*, not the complete provenance.
```
.mergeWalk {.q _; .tr (q .0); .aa (q .1); .bb (q .2); .target (q .3);
  (tr.# = 0) ? {[0, 0, 0]} : {
    .h (tr .0); .unit (pow2 ((h - 1).#));
    .a2 (bitxor [aa, ((tr .1) * unit)]);
    .b2 (bitxor [bb, ((tr .2) * unit)]);
    ((support [a2, b2]) = target) ? {[h, a2, b2]} : {
      mergeWalk [(tr .5), a2, b2, target]
    }
  }};
.merge {.p _; .s (support p);
  (s = 1) ? {[0, 0, 0]} : {mergeWalk [(pull p), 0, 0, s]}};
```
# 3. Cliff and CD read the same Pull, differently

For a Pull step `[h,alpha,beta,u,v,...]`, Cliff adds
`alpha * parity(v) + alpha * beta * q_h` modulo 2. The set Q of
coincidence indices is *supplied*: it is not inferred from Pull.

CD instead adds
`beta * ordinary(u,v) + alpha * nz(v) + alpha * beta` modulo 2.
The use of presence and ordinary-Suite divergence is a specified BSP
convention; Pull by itself does not force that convention. The faithfulness
conditions checked in `hc/bsp-select.hc` select this law up to reference
choice through Floor 4 (Explore 024.34).
```
.cliff {.z _; .tr (z .0); .Q (z .1);
  (tr.# = 0) ? {0} : {
    .a (tr .1); .b (tr .2); .v (tr .4);
    .unit (pow2 (((tr .0) - 1).#));
    .twist ((a * (parity v)) + ((a * b) * (has [Q, unit])));
    (twist + (cliff [(tr .5), Q])) %% 2
  }};
.cd {.tr _;
  (tr.# = 0) ? {0} : {
    .a (tr .1); .b (tr .2); .u (tr .3); .v (tr .4);
    .twist (((b * (ordinary [u, v])) + (a * (nz v))) + (a * b));
    (twist + (cd (tr .5))) %% 2
  }};
```
As an independent check for Cliff, `cliffDirect` counts every reversed
index pair and selected coincidence from the **original comparison inputs**,
rather than walking Pull. Check both Q=empty and Q=all on Floor 4.
```
.cliffDirect {.z _; .n (z .0); .a (z .1); .b (z .2); .Q (z .3);
  .cross ((range n) &| {.i _; (range n) &| {.j _;
    (i .> j) ? {(((has [a, (pow2 i)]) * (has [b, (pow2 j)])) = 1) ? {[1]} : {[]}} : {[]}
  }});
  .coin ((range n) &| {.i _; .unit (pow2 i);
    ((((has [a, unit]) * (has [b, unit])) * (has [Q, unit])) = 1) ? {[1]} : {[]}
  });
  ((cross.# + coin.#) %% 2)};
; (pairs &| {.p _; ((cliff [(pull p), 0]) = (cliffDirect [4, (p .0), (p .1), 0])) ? {[]} : {[p]}}).#
# 0
; (pairs &| {.p _; ((cliff [(pull p), 15]) = (cliffDirect [4, (p .0), (p .1), 15])) ? {[]} : {[p]}}).#
# 0
```
As an independent check for CD, `sgn` observes the negative slot of the
**shipped Denum product** on each basis pair, not the Pull recursion.
The rank-five (32-slot) Denums below represent the sixteen directions of Floor 4.
```
.e {.a _; .n (a .0); .i (a .1);
  ((i [0]) + [1]) + ((((n - i) - 1).#) [0])};
KD <- './hc/denum.hc';
.rank-of {.n _; (n .<= 2) ? {1} : {1 + (rank-of ((n / 2).#))}};
.product {.p _; .d (p .0); .r (rank-of (2 * d));
  (KD.Denum ((e [(2 * d), (p .1)]) | [.~ r;])) * (KD.Denum ((e [(2 * d), (p .2)]) | [.~ r;]))};
.sgn {.p _; .d (p .0); .a (p .1); .b (p .2);
  ((product [d, a, b]) & {_}) (.0 + ((bitxor [a, b]) + d))};
; (pairs &| {.p _; ((cd (pull p)) = (sgn [16, (p .0), (p .1)])) ? {[]} : {[p]}}).#
# 0
```
# 4. The Floor-5 forgotten-provenance witness

Explore 024.30b/31 supplies two pairs of comparisons, written oldest to
newest: `a=01010`, `b=10001`, `b'=10101`. With the oldest index
as the least significant bit they are `a=10`, `b=17`, `b'=21`.
Floor 5 is beyond the shipped Denum product, so only the constructive
Pull/reader functions above are used here.

Both Merge quotients keep exactly the same indices 4 and 5, yet Cliff
and CD distinguish the pairs. No Cliff or CD reading can therefore factor
through this Merge quotient on all input pairs. For Cliff, the distinction
holds for every Floor-5 coincidence selection Q: the added index 3 has no
Contrast in a, so it changes only the cross count, not the coincidence term.
```
; [steps (pull [10, 17]), steps (pull [10, 21])]
# [4, 5]
; [replay (pull [10, 17]), replay (pull [10, 21])]
# [[10, 17], [10, 21]]
; [merge [10, 17], merge [10, 21]]
# [[4, 8, 16], [4, 8, 16]]
; [cliff [(pull [10, 17]), 0], cliff [(pull [10, 21]), 0]]
# [0, 1]
; [cliff [(pull [10, 17]), 31], cliff [(pull [10, 21]), 31]]
# [0, 1]
; ((range 32) &| {.q _; ((cliff [(pull [10, 17]), q]) = (cliff [(pull [10, 21]), q])) ? {[q]} : {[]}}).#
# 0
; [cd (pull [10, 17]), cd (pull [10, 21])]
# [1, 0]
```

# Scope and provenance

- This is an **HC implementation of Pull on finite Hotel comparison labels**,
  not an HC runtime primitive or a proof that arbitrary FOIST Figures/Denums
  implement source-native Pull with their full identity and construction history.
- Pull's replay is lossless only relative to its ordered comparison pair.
  Merge's quotient preserves Suite support; neither Cliff nor CD can be
  reconstructed from that quotient in general.
- `cliff` and `cd` remain separately specified observational contracts.
  The independent CD oracle uses the shipped ranked Denum product and does not
  construct the sign law from bare counts.
- Finite claims cover comparison labels through Floor 4 exhaustively and
  the documented Floor-5 counterexample. The general mathematical
  derivation and all-Floor status belong to the linked Explore entries.
- This testdoc is bundled with HC and discovered by the standard
  shebang/claim-pair mechanism. It adds no interpreter operator.
```
