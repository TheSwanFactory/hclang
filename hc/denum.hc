#!/usr/bin/env hc
```
A Denum is a nonnegative receiving state D(Count; rank; loads).
Rank zero is natural; positive rank fixes a binary receiving width.
The third hash answers a raw Denum (Shtuka 002.11).
```

.is-count {_ ~ (0.<>)};
.is-array {_ ~ ([].<>)};
.all-counts {((_ &| {(is-count _) ? [1]}).#) = (_.#)};
```
`spread` deals a Size as evenly as it can over `ways` loads, the larger loads
first. `-` and `/` answer an Integer and a load is a Count, so `.##` turns the
whole quotient back into a Count. Use .# (not Size) for numerical zero.
```
.spread (.s, .ways) ^ {.r (s %% ways); .q (((s - r) / ways).#);
  ((ways - r) [q]) | (r [(q + 1)])};

```
## Signed load arithmetic (spec 15–16)

Counts and positional loads are separate. Completion is trailing padding at
the source's own rung; inclusion preserves orientation halves. The sparse
product below is the sole HC BSP/XOR walk. The public
Denum methods bound its domain to 32 completed slots.
```
.half {.n _; ((n - (n %% 2)) / 2).#};
.xor {.a _; .u (a .0); .v (a .1);
  ((u + v) = 0) ? {0} : {(((u %% 2) + (v %% 2)) %% 2) + (2 * (xor [half u, half v]))}};
.width {.n _; (n = 0) ? {0} : {1 + (width (half n))}};
.bit {.a _; .x (a .0); .p (2 ** (a .1)); ((x %% (2 * p)) .>= p) ? {1} : {0}};
.low {.a _; .x (a .0); .k (a .1); ((x %% (2 ** k)) .> 0) ? {1} : {0}};
.cd_walk {.a _; .u (a .0); .v (a .1); .k (a .2); .parity (a .3); .swapped (a .4);
  (k = 0) ? {parity} : {
    .i ((k - 1).#);
    .x ((swapped = 0) ? {u} : {v});
    .y ((swapped = 0) ? {v} : {u});
    .xb (bit [x, i]);
    .yb (bit [y, i]);
    .flip ((parity = 0) ? {1} : {0});
    .turn ((swapped = 0) ? {1} : {0});
    (xb = 0) ? {
      (yb = 0) ? {cd_walk [u, v, i, parity, swapped]} : {
        ((low [x, i]) = 0) ? {parity} : {cd_walk [u, v, i, parity, turn]}}
    } : {
      (yb = 0) ? {
        ((low [y, i]) = 0) ? {parity} : {cd_walk [u, v, i, flip, swapped]}
      } : {
        ((low [y, i]) = 0) ? {flip} : {cd_walk [u, v, i, parity, turn]}}
    }
  }};
.cd_sign {.a _; .u (a .0); .v (a .1); .wu (width u); .wv (width v);
  (((u = 0) ? {1} : {(v = 0) ? {1} : {0}}) = 1) ? {0} : {
    cd_walk [u, v, ((wu .>= wv) ? {wu} : {wv}), 0, 0]}};
.pow2 {.n _; 2 ** (width ((n - 1).#))};
.active {.a _; .loads (a .0); .h (a .1);
  .cursor [.index 0; .size h; .out [];
    .apply_ {.m _; .i (_^ .index); .z (_^ .size); .o (_^ .out);
      @out ((m = 0) ? {o} : {o + [[(i %% z), ((i .>= z) ? {1} : {0}), m]]});
      @index (i + 1);}];
  (loads | cursor) .out};
.gather {.a _; .cs (a .0); .lo (a .1); .n (a .2);
  (cs.# = 0) ? {n [0]} : {(n = 1) ? {[(cs & {_ .1}).##]} : {
    .h ((n / 2).#);
    .mid (lo + h);
    .below (cs &| {.c _; ((c .0) .< mid) ? {[c]} : {[]}});
    .above (cs &| {.c _; ((c .0) .< mid) ? {[]} : {[c]}});
    (gather [below, lo, h]) + (gather [above, mid, h])}}};
.kd_slots {.a _; .l (a .0); .r (a .1);
  .ml (pow2 (l.#)); .mr (pow2 (r.#));
  (ml .>= mr) ? {ml} : {mr}};
.kd_multiply {.a _; .left (a .0); .right (a .1);
  .slots (kd_slots [left, right]);
  (slots = 1) ? {[(left .0) * (right .0)]} : {
    .ml (pow2 (left.#)); .mr (pow2 (right.#)); .d ((slots / 2).#);
    .xs (active [left, ((ml = 1) ? {1} : {(ml / 2).#})]);
    .ys (active [right, ((mr = 1) ? {1} : {(mr / 2).#})]);
    gather [xs &| {.p _; ys & {.q _; .u (p .0); .v (q .0);
      [(xor [u, v]) + (d * ((((p .1) + (q .1)) + (cd_sign [u, v])) %% 2)), (p .2) * (q .2)]}}, 0, slots]}};
.kd_embed {.a _; .w (a .0); .n (a .1); .m (pow2 (w.#));
  (m = n) ? {w + (((n - (w.#)).#) [0])} : {
    .h ((m = 1) ? {1} : {(m / 2).#});
    .d ((n / 2).#);
    gather [(active [w, h]) & { [(_ .0) + (d * (_ .1)), _ .2] }, 0, n]}};
.is-denum {.x _; (is-array x) ? {(x .^) == denum-class}};
.kd_overwidth {.a _; (((a .0).#) .> 32) ? {<>} : {((a .1).#) .> 32}};
.kd_add {.a _; .left (a .0); .right (a .1);
  .l (left & {_}); .r (right & {_});
  (kd_overwidth [l, r]) ? {$!!.denum-width} : {
    (l.# = 0) ? {Denum [(right.#), r]} : {
      (r.# = 0) ? {Denum [(left.#), l]} : {
        .n (kd_slots [l, r]);
        Denum [(2 * n), (((kd_embed [l, n]) |&| (kd_embed [r, n])) & {(_ .0) + (_ .1)})]}}}};
.kd_star {.a _; .l ((a .0) & {_}); .r ((a .1) & {_});
  (kd_overwidth [l, r]) ? {$!!.denum-width} : {
    (l.# = 0) ? {Denum [0, []]} : {
      (r.# = 0) ? {Denum [0, []]} : {
        .n (kd_slots [l, r]); Denum [(n * n), kd_multiply [l, r]]}}}};
.kd_orientation {.a _; .d (a .0); .opposition (a .1);
  .w (d & {_}); .k (w.#);
  (k .> 32) ? {$!!.denum-width} : {
    (k = 0) ? {Denum [0, []]} : {
      .n ((k = 1) ? {(opposition = 1) ? {2} : {1}} : {pow2 k});
      .count ((d.#) + ((n - k).#));
      (n = 1) ? {Denum [count, w]} : {
        .h ((n / 2).#);
        .loads (w + (((n - k).#) [0]));
        .cs ((active [loads, h]) & {.p _; .u (p .0);
          .flip ((opposition = 1) ? {1} : {(u = 0) ? {0} : {1}});
          [u + (h * (((p .1) + flip) %% 2)), p .2]});
        Denum [count, gather [cs, 0, n]]}}}};
.kd_subtract {.a _; .left (a .0); .right (a .1);
  (kd_overwidth [(left & {_}), (right & {_})]) ? {$!!.denum-width} : {
    kd_add [left, kd_orientation [right, 1]]}};
.canonical {.d _; (is-denum d) ? {((d.#) = ((d & {_}).#))}};
.occurrence_add {.a _; .l (a .0); .r (a .1);
  ((canonical l) ? {canonical r}) ? {
    .w ((l & {_}) + (r & {_})); Denum [(w.#), w]
  } : {$!!.occurrence-denum-domain}};
.occurrence_multiply {.a _; .l (a .0); .r (a .1);
  ((canonical l) ? {canonical r}) ? {
    .x (l & {_}); .y (r & {_});
    (((x.#) * (y.#)) .> 1000000) ? {$!!.occurrence-product-budget} : {
      .w (x &| {.a _; y & {a * _}}); Denum [(w.#), w]
    }
  } : {$!!.occurrence-denum-domain}};
.load_sum {.w _; .acc [.total 0; .apply_ {@total ((_^ .total) + _)}]; (w | acc) .total};
```
`kd_total` is a legacy caller's exact load total, zero for an empty Denum,
where represented Size `.##` is at least one.
```
.kd_total {.d _; load_sum (d & {_})};
.ranked_add {.a _; .l (a .0); .r (a .1); .rank (l.rank); .n (2 ** rank);
  Denum [(((l.#) + (r.#)) %% n), rank, (((l & {_}) |&| (r & {_})) & {(_ .0) + (_ .1)})]};
.ranked_star {.a _; .l (a .0); .r (a .1); .rank (l.rank); .n (2 ** rank);
  Denum [(((l.#) * (r.#)) %% n), rank, kd_multiply [(l & {_}), (r & {_})]]};
.mixed_flop {.a _; .d (a .0); .x (a .1);
  (x & {_.##}) | (Denum [(d.#), (d & {_})])};

```
A Denum stores numerical loads, Count and rank; represented Size is the
numerical sum floored at one, not the structural Size of the stored zeros.
```
.denum-class [
    .## {.s (load_sum (_^ & {_})); (s = 0) ? {1} : {s}};
    # Applying a Frame deposits its Size on load C mod arity and advances C.
    # A Size that is not a Count is answered as it is, and nothing changes.
    .apply_ {.s (_.##); .count (_^ .#); .rank (_^ .rank); .loads (_^ & {_}); .k (loads.#);
      (is-count s) ? {
        .i ((k = 0) ? 0 : {count %% k});
        . (.0 + i) (((k = 0) ? 0 : {loads (.0 + i)}) + s);
        . .# ((rank = 0) ? {count + 1} : {((count + 1) %% k)});
      } : {s}};
    # / ways keeps C and spreads the load total over ways loads; an empty
    # Denum spreads zero, not its unit Size. The native
    # [] / ways refuses a bad arity, so its refusal is answered as it is.
    ./ {.ways _; .count (_^ .#); .rank (_^ .rank); .size (load_sum (_^ & {_})); .refusal ([] / ways);
      (rank = 0) ? {(is-array refusal) ? {Denum [count, spread [size, ways]]} : {refusal}} : {$!!.denum-rank-domain}};
    # Natural arithmetic on raw-shadow-shaped Denum pairs.
    .+ {.x _; .d _^; (is-denum x) ? {
      ((d.rank) = (x.rank)) ? {((d.rank) = 0) ? {occurrence_add [d, x]} : {ranked_add [d, x]}} : {$!!.denum-rank-domain}
    } : {((d.rank) = 0) ? {mixed_flop [d, x]} : {$!!.denum-rank-domain}}};
    .* {.x _; .d _^; (is-denum x) ? {
      ((d.rank) = (x.rank)) ? {((d.rank) = 0) ? {occurrence_multiply [d, x]} : {ranked_star [d, x]}} : {$!!.denum-rank-domain}
    } : {$!!.occurrence-product-domain}};
    .- {.x _; .d _^; ((d.rank) = 0) ? {
      (is-denum x) ? {((x.rank) = 0) ? {kd_subtract [d, x]} : {$!!.denum-rank-domain}} : {(d & {_}) - x}
    } : {$!!.denum-rank-domain}};
    .conjugate {.d _^; ((d.rank) = 0) ? {kd_orientation [d, 0]} : {$!!.denum-rank-domain}};
    .toText {.d _^; .count (d.#); .rank (d.rank); .loads (d & {_});
      (rank = 0) ? {“Denum(” count “,” loads “)”} : {“Denum(” count “,” rank “,” loads “)”}}
  ];

```
`Denum [C, r, loads]` constructs a fixed-rank Denum. The legacy two-argument
form selects rank zero. Positive ranks 1–5 have exactly 2^r logical slots,
phase below that width, and normalize the empty phase-zero seed.
```
.valid-denum (.count, .loads) ^ {
  ((is-count count) ? {is-array loads}) ? {
    (all-counts loads) ? {(count = 0) : {(loads.#) .> 0}}}};
.make-denum {.a _; .d_ ((a .2) | [.# (a .0); .rank (a .1)]); .d_.^ denum-class; d_};
.ranked-denum {.a _; .c (a .0); .r (a .1); .w (a .2);
  ((is-count c) ? {(is-count r) ? {(is-array w) ? {all-counts w}}}) ? {
    (r = 0) ? {(valid-denum [c, w]) ? {make-denum [c, 0, w]} : {$!!.invalid-denum}} : {
      (r .> 5) ? {$!!.denum-width} : {
        .n (2 ** r);
        (c .< n) ? {
          ((w.#) = n) ? {make-denum [c, r, w]} : {
            (((w.#) = 0) ? {c = 0}) ? {make-denum [c, r, n [0]]} : {$!!.invalid-denum}}
        } : {$!!.invalid-denum}}}
  } : {$!!.invalid-denum}};
.Denum {.args _; (is-array args) ? {
  ((args.#) = 2) ? {(valid-denum args) ? {make-denum [(args .0), 0, (args .1)]} : {$!!.invalid-denum}} : {
    ((args.#) = 3) ? {ranked-denum args} : {$!!.invalid-denum}}
  } : {$!!.invalid-denum}};
```

## Construction and zero-arity Apply

```
; “” (Denum [0, []])
# “Denum(0,[])”
; “” ((Denum [0, []]) 5)
# “Denum(1,[5])”
; “” (Denum [2, [3, 1]])
# “Denum(2,[3, 1])”
; “” (Denum [0, [3, 1]])
# “Denum(0,[3, 1])”
; “” ((Denum [2, [3, 1]]) 5)
# “Denum(3,[8, 1])”
; “” ((Denum [3, [3, 1]]) 5)
# “Denum(4,[3, 6])”
; (Denum [2, [3, 1]]).#
# 2
; (Denum [2, [3, 1]]).##
# 4
; (Denum [2, []])
# $!!.invalid-denum
; (Denum [0, [-1]])
# $!!.invalid-denum
; (Denum [1, 2, 3])
# $!!.invalid-denum
```

## Raw Denumeration and Magnitude

```
; “” ((Denum [2, [3, 1]]).###)
# “Denum(2,[3, 1])”
; ((Denum [2, [3, 1]]).###) & {_}
# [3, 1]
; ((Denum [3, [3, 1, 5]]).###) & {_}
# [3, 1, 5]
; ((Denum [1, [3]]).###) & {_}
# [3]
; ((Denum [0, []]).###) & {_}
# []
; [(Denum [0, []]).##, [].##, [0].##]
# [1, 1, 1]
; [0.#, 0.##, [0].##, [0, 0].##]
# [0, 1, 1, 2]
; [(Denum [0, []]).#, (Denum [0, []]).##, [].#, [].##]
# [0, 1, 0, 1]
; [(Denum [0, [0]]).##, [Denum [0, []], []].##]
# [1, 2]
```

## Natural Flop and Star, Cart and retained CD subtraction

```
; “” ((Denum [2, [3, 1]]) + (Denum [2, [1, 2]]))
# “Denum(4,[3, 1, 1, 2])”
; (Denum [2, [3, 1]]) &|& (Denum [2, [1, 2]])
# [[3, 1], [3, 2], [1, 1], [1, 2]]
; “” ((Denum [0, []]) - (Denum [2, [3, 1]]))
# “Denum(2,[1, 3])”
; “” ((Denum [0, []]) - (Denum [3, [3, 1, 5]]))
# “Denum(4,[5, 0, 3, 1])”
; “” ((Denum [2, [3, 1]]) - (Denum [2, [1, 2]]))
# “Denum(4,[5, 2])”
; “” ((Denum [2, [0, 1]]) * (Denum [2, [0, 1]]))
# “Denum(4,[0, 0, 0, 1])”
; ((Denum [2, [0, 1]]) * (Denum [2, [0, 1]])) & {_}
# [0, 0, 0, 1]
```

## Fixed-rank public arithmetic

```
; “” (Denum [0, 1, []])
# “Denum(0,1,[0, 0])”
; .a (Denum [1, 1, [3, 5]]); .b (Denum [1, 1, [7, 2]]);
; “” (a + b)
# “Denum(0,1,[10, 7])”
; “” (a * b)
# “Denum(1,1,[31, 41])”
; (a * b).####
# [-10]
; (a * b).##
# 72
; “” ((a * b) 1)
# “Denum(0,1,[31, 42])”
; a + (Denum [0, 2, []])
# $!!.denum-rank-domain
```

## Retained CD algorithms (spec 16c), called directly

CD is not the public natural + or *; these witnesses call the existing helpers.

```
; “” (kd_add [Denum [9, [3, 1]], Denum [7, [1, 2]]])
# “Denum(4,[4, 3])”
; “” (kd_star [Denum [9, [3, 1]], Denum [7, [1, 2]]])
# “Denum(4,[5, 7])”
; “” (kd_add [Denum [9, [3, 1, 5]], Denum [7, [2, 4, 0, 0]]])
# “Denum(8,[5, 5, 5, 0])”
; “” ((Denum [0, []]) - (Denum [9, [3, 1, 5]]))
# “Denum(10,[5, 0, 3, 1])”
; “” ((Denum [9, [3, 1, 5]]).conjugate ())
# “Denum(10,[3, 0, 5, 1])”
; “” (((Denum [9, [3, 1, 5]]).conjugate ()).conjugate ())
# “Denum(10,[3, 1, 5, 0])”
; “” ((Denum [0, []]) - (Denum [9, [3]]))
# “Denum(10,[0, 3])”
; “” ((Denum [9, [3, 1]]) + [2, 3])
# “Denum(11,[6, 3])”
; “” (kd_star [Denum [9, [3, 1]], Denum [7, [0, 0]]])
# “Denum(4,[0, 0])”
; “” (kd_add [Denum [9, [3, 1]], Denum [0, []]])
# “Denum(9,[3, 1])”
; “” (kd_star [Denum [0, []], Denum [7, [3, 1]]])
# “Denum(0,[])”
; “” (((Denum [0, []]) - (Denum [9, [3, 1, 5]])) 7)
# “Denum(11,[5, 0, 10, 1])”
; kd_star [Denum [0, 33 [0]], Denum [0, []]]
# $!!.denum-width
```

## Division

```
; “” ((Denum [2, [5, 3]]) / 3)
# “Denum(2,[3, 3, 2])”
; (Denum [2, [5, 3]]) / 0
# $!.division-by-zero /
```
## Records that are not Denums, and raw observations that refuse
A record that only stores `count` and `loads` fields is not a Denum, even
when its loads are not Counts: its third hash is the derived Denum of a Frame
with no children.
```
; “” [.count 0; .loads [-1]].###
# “Denum(0,[])”
```
A declared Count that is not a Count refuses raw `.###`. Cart does not
observe Count. A declared Count above zero over no children has no loads
to observe.
```
; [.# {()}].###
# $!.declared-observation .#
; [.# {()}] &|& [3]
# []
; [3] &|& [.# {()}]
# []
; [.# {5}].###
# $!.denum-observations
