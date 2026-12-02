#!/usr/bin/env hc
```
KD opposition-stop experiment (occurrence/figure 017.06d).

Four nonnegative load slots: Right, Up, Left, Down. At fixed D2 rank
the KD product with [N,1,0,0] specializes to step below. We use that
specialization for the sweep; the accompanying executable document
compares it with the production Denum Star. No signed or complex
coordinates, pi, e or floating-point arithmetic enter the stop.

This experiment works on load arrays, not a proposal for Denum Count
or phase. Each sweep is deliberately limited to 1 <= N <= 256.
```
.step (.n, .w) ^ {
  .r (w .0); .u (w .1); .l (w .2); .d (w .3);
  [(n * r) + d, (n * u) + r, (n * l) + u, (n * d) + l]
};
.crossed {.w _; ((w .2) .> (w .0)) ? {(w .3) .>= (w .1)}};
.stop {.n _;
  (((n ~ (0.<>)) ? {n .> 0}) ? {n .<= 256}) ? {
    .runner [.resolution n; .k 0; .previous [1,0,0,0]; .w [1,0,0,0];
      .apply_ {
        .old (_^ .w); .prior (_^ .previous); .j (_^ .k);
        .nn (_^ .resolution); .frozen (crossed old);
        @previous (frozen ? {prior} : {old});
        @w (frozen ? {old} : {step [nn, old]});
        @k (frozen ? {j} : {j + 1});
      }];
    .result (((5 * n) [0]) | runner);
    (crossed result.w) ? {
      [.k result.k; .previous result.previous; .w result.w]
    } : {$!!.opposition-not-reached}
  } : {$!!.opposition-resolution}
};
```
The first crossing is retained; the finite guard is 5N (017.06d,
Theorem A, including the N=1 case). Repetition of the two bracketing
products is separate from multiplication. Differences below count
unmatched excess on the known larger side and convert to Count.
```
.balance {.s _; .p s.previous; .q s.w;
  .a (((p .1) - (p .3)).##);
  .b (((q .3) - (q .1)).##);
  .mixed [
    ((p .0) * b) + ((q .0) * a),
    ((p .1) * b) + ((q .1) * a),
    ((p .2) * b) + ((q .2) * a),
    ((p .3) * b) + ((q .3) * a)
  ];
  .g (((mixed .2) - (mixed .0)).##);
  [.g g; .h mixed; .e [(mixed .0) + g, mixed .1, mixed .2, mixed .3]]
};
```
Round nonnegative ratios to eight decimal places, half up, in integer
arithmetic. Store the scaled integer until the final text projection.
No huge integer is converted to a floating-point number.
```
.scale 100000000;
.round8 (.numerator, .denominator) ^ {
  .top ((2 * numerator * scale) + denominator);
  .bottom (2 * denominator);
  (((top - (top %% bottom)) / bottom).##)
};
.decimal8 {.v _; .rem (v %% scale);
  .whole (((v - rem) / scale).##); .digits (“” rem);
  “” whole “.” (((8 - digits.##).##) “0”) digits
};
.row {.n _; .s (stop n); .m (balance s); .k s.k;
  [n, k, round8 [k,n],
    round8 [s.w.##, n ** k],
    round8 [m.e.##, m.g]]
};
.resolutions [1,2,4,8,16,32,64,128,256];
.rows {resolutions & {row _}};
.header “.n, .k, .k-over-n, .stopped-natural, .balanced-natural”;
.row-line {.r _;
  “” (r .0) “, ” (r .1) “, ” (decimal8 (r .2)) “, ” (decimal8 (r .3)) “, ” (decimal8 (r .4))
};
.lf “
”;
.hcsv {.rs _; ((rs & { “” (row-line _) lf }) | (header lf))};
