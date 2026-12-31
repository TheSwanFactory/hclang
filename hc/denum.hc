#!/usr/bin/env hc
```
A Denum is an array of Counts, written `Denum [.*% r; a, b, c]`: each child is
the load at its address. The rank `.*%` makes the addresses cyclic with period
`2 ** r`, so the child at position i sits at address i mod `2 ** r`. At rank
zero there is no cycle. A Denum stores no Count: its Count is its number of
children, and its phase, that Count modulo the period, is where the next
Apply lands (#623, F-023). A computed result has no Apply history, so it is
written as one load per address.
The third hash answers a raw Denum (Shtuka 002.11).

A Denum is unresolved: it keeps every load. `Denum` also reads a Xorridor, a
row of bits, at its grain. `.uprank s` answers a ranked Denum at the higher
rank s, and `+` and `*` uprank before they combine two positive ranks. `.conjugate ()`
exchanges the two ends of every axis but the first (spec a33/11 to 11e).
```

.is-count {_ ~ (0.<>)};
.is-array {_ ~ ([].<>)};
.all-counts {((_ |& {is-count _}).#) = (_.#)};
```
`spread` deals a Size as evenly as it can over `ways` loads, the larger loads
first. `-` and `/` answer an Integer and a load is a Count, so `.##` turns the
whole quotient back into a Count. Use .# (not Size) for numerical zero.
```
.spread (.s, .ways)^{.r (s %% ways); .q (((s - r) / ways).#);
  ((ways - r) [q]) | (r [(q + 1)])};

```
## Signed load arithmetic (spec 15–16)

Counts and positional loads are separate. Completion is trailing padding at
the source's own rung; inclusion preserves orientation halves. The sparse
product below is the sole HC BSP/XOR walk. Only ranked Denum `*` calls it,
over 2 ** r slots.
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
      @index (i + 1);};];
  (loads | cursor) .out};
.gather {.a _; .cs (a .0); .lo (a .1); .n (a .2);
  (cs.# = 0) ? {n [0]} : {(n = 1) ? {[(cs & {_ .1}).##]} : {
    .h ((n / 2).#);
    .mid (lo + h);
    .below (cs |& {(_ .0) .< mid});
    .above (cs |& {((_ .0) .< mid).!});
    (gather [below, lo, h]) + (gather [above, mid, h])}}};
.bsp_slots {.a _; .l (a .0); .r (a .1);
  .ml (pow2 (l.#)); .mr (pow2 (r.#));
  (ml .>= mr) ? {ml} : {mr}};
.bsp_product {.a _; .left (a .0); .right (a .1);
  .slots (bsp_slots [left, right]);
  (slots = 1) ? {[(left .0) * (right .0)]} : {
    .ml (pow2 (left.#)); .mr (pow2 (right.#)); .d ((slots / 2).#);
    .xs (active [left, ((ml = 1) ? {1} : {(ml / 2).#})]);
    .ys (active [right, ((mr = 1) ? {1} : {(mr / 2).#})]);
    gather [xs &| {.p _; ys & {.q _; .u (p .0); .v (q .0);
      [(xor [u, v]) + (d * ((((p .1) + (q .1)) + (cd_sign [u, v])) %% 2)), (p .2) * (q .2)]}}, 0, slots]}};
.is-denum {.x _; (is-array x) ? {(x .^) == denum-class}};
```
A Denum's loads by address. At rank zero they are its children. At a positive
rank each child adds to address position mod `2 ** r`, so fewer children
leave addresses empty and more wrap onto addresses already used.
```
.addressed {.a _; .w (a .0); .n (a .1); .k (w.#);
  (k = n) ? {w} : {(k .< n) ? {w + ((n - k).# [0])} : {
    .cursor [.index 0; .size n; .out [];
      .apply_ {.m _; .i (_^ .index); .z (_^ .size); .o (_^ .out);
        @out ((m = 0) ? {o} : {o + [[(i %% z), m]]});
        @index (i + 1);};];
    gather [((w | cursor) .out), 0, n]}}};
```
A closure that binds its argument writes its own locals onto that argument,
so a helper that reads a Denum binds only the Denum, and does its work on a
fresh array.
```
.by-rank {.a _; .w (a .0); .t (a .1); (t = 0) ? {w} : {addressed [w, (2 ** t)]}};
.loads-of {.d _; by-rank [(d & {_}), (d .*%)]};
.phase-of {.a _; (((a .0) %% (2 ** (a .1))).#)};
.phase {.d _; phase-of [((d & {_}).#), (d .*%)]};
```
A result is built fresh, so naming its parent writes only what it created.
`natural w` is the rank-zero Denum of the children `w`; `ranked [r, w]` is the
Denum of rank r whose children are the loads `w`, one per address.
```
.natural {.w _; .d_ (w | []); .d_.^ denum-class; d_};
.ranked {.a _; .t (a .0); .w (a .1); .d_ (w | [.*% t;]); .d_.^ denum-class; d_};
.occurrence_add {.a _; .l (a .0); .r (a .1);
  natural ((l & {_}) + (r & {_}))};
.occurrence_multiply {.a _; .l (a .0); .r (a .1);
  .x (l & {_}); .y (r & {_});
  (((x.#) * (y.#)) .> 1000000) ? {$!!.occurrence-product-budget} : {
    natural (x &| {.a _; y & {a * _}})}};
.load_sum {.w _; .acc [.total 0; .apply_ {@total ((_^ .total) + _)};]; (w | acc) .total};
.ranked_add {.a _; .l (a .0); .r (a .1);
  ranked [(l .*%), (((loads-of l) |&| (loads-of r)) & {(_ .0) + (_ .1)})]};
.ranked_star {.a _; .l (a .0); .r (a .1);
  ranked [(l .*%), bsp_product [(loads-of l), (loads-of r)]]};
```
`opposite` is the additive inverse of a ranked Denum: it exchanges the two
antipodal halves of the loads, so `x + (opposite x)` observes zero. Ranked `-` refuses; a caller subtracts by adding the opposite.
A rank-zero tally has no antipodes and refuses.
```
.opposite-of {.a _; .w (a .0); .t (a .1);
  (t = 0) ? {$!!.denum-rank-domain} : {
    .n (2 ** t); .h ((n / 2).#);
    .cs ((active [w, h]) & {.q _; [(q .0) + (h * (((q .1) + 1) %% 2)), q .2]});
    ranked [t, gather [cs, 0, n]]}};
.opposite {.d _; (is-denum d) ? {opposite-of [(loads-of d), (d .*%)]} : {$!!.invalid-denum}};
.mixed_flop {.a _; .d (a .0); .x (a .1);
  (([] + x) & {_.##}) | (natural (d & {_}))};
```
**Uprank** answers a ranked Denum at a higher rank (spec a33/11a). An entry of
rank r is r bits: the first says which end, and the rest say which axis.
Upranking gives each entry ID for the axis bits it lacks, and those come last.
So the load at address i moves to address i times `2 ** (s - r)`, and every
other address holds 0. No load is lost. A lower rank would have to drop loads,
and rank zero has no ends, so both refuse. Rank is a property of the Denum, so
this answers a new Denum and changes no type.
```
.uprank-loads {.a _; .w (a .0); .k (a .1); w &| {[_] + (((k - 1).#) [0])}};
.lifted {.a _; .d (a .0); .s (a .1);
  ((2 ** s) .> 1000000) ? {(2 ** s) [0]} : {
    ranked [s, uprank-loads [(loads-of d), (2 ** (s - (d .*%)))]]}};
.higher {.a _; ((a .0) .>= (a .1)) ? {a .0} : {a .1}};
```
The **conjugate** of a ranked Denum exchanges the two ends of every later axis
(spec a33/11b). The first axis, whose axis bits are all ID, is left alone. So
the loads at addresses 0 and half the width stay, and every other load changes
places with the one half the width away. At rank one there is no later axis.
```
.conjugate-of {.a _; .w (a .0); .t (a .1);
  .n (2 ** t); .h ((n / 2).#);
  .cs ((active [w, h]) & {.q _;
    [(q .0) + (h * (((q .1) + (((q .0) = 0) ? {0} : {1})) %% 2)), q .2]});
  ranked [t, gather [cs, 0, n]]};
```
A **Xorridor** is a row of bits, and its grain is the width of one entry (spec
a33/11). Its Denum has that grain as its rank, and counts the entries of each
kind: the load at an address is the number of entries whose bits spell it.
```
.grain-of {.x _;
  (x ~ (0b0.<>)) ? {1} : {(x ~ (0c0.<>)) ? {2} : {(x ~ (0o0.<>)) ? {3} : {
    (x ~ <(0x0.<>), (0d0.<>)>) ? {4} : {(x ~ (0v0.<>)) ? {5} : {
      (x ~ (0sA.<>)) ? {6} : {(x ~ (\0\.<>)) ? {8} : {0}}}}}}}};
.entry-address {.e _;
  .acc [.n 0; .apply_ {@n ((2 * (_^ .n)) + ((_ = 0b1) ? {1} : {0}))};];
  ((0b + e) | acc) .n};
.read-bits {.a _; .x (a .0); .g (a .1);
  ranked [g, gather [(x & {[(entry-address _), 1]}), 0, (2 ** g)]]};

```
The class supplies rank zero. Represented Size is the numerical sum of the
loads, not the structural Size of the stored zeros. At rank zero it is floored
at one. At a positive rank it is the number of entries, and zero has none.
```
.denum-class [
    .*% 0;
    .## {.s (load_sum (_^ & {_})); ((s + (_^ .*%)) = 0) ? {1} : {s}};
    # Applying a Frame appends its Size as the next child. The rank routes it
    # to its address. A Size that is not a Count is answered as it is.
    .apply_ {.s (_.##); .k ((_^ & {_}).#);
      (is-count s) ? {. (.0 + k) s;} : {s}};
    # / ways spreads the load total over ways children; an empty Denum
    # spreads zero, not its unit Size. The native [] / ways refuses a bad
    # arity, so its refusal is answered as it is.
    ./ {.ways _; .t (_^ .*%); .size (load_sum (_^ & {_})); .refusal ([] / ways);
      (t = 0) ? {(is-array refusal) ? {natural (spread [size, ways])} : {refusal}} : {$!!.denum-rank-domain}};
    # Natural arithmetic on raw-shadow-shaped Denum pairs.
    .+ {.x _; .d _^; (is-denum x) ? {
      ((d .*%) = (x .*%)) ? {((d .*%) = 0) ? {occurrence_add [d, x]} : {ranked_add [d, x]}} : {
        # Two positive ranks: uprank the lower to the higher, then merge.
        .s (higher [(d .*%), (x .*%)]);
        (((d .*%) * (x .*%)) = 0) ? {$!!.denum-rank-domain} : {ranked_add [(lifted [d, s]), (lifted [x, s])]}}
    } : {((d .*%) = 0) ? {mixed_flop [d, x]} : {$!!.denum-rank-domain}}};
    .* {.x _; .d _^; (is-denum x) ? {
      ((d .*%) = (x .*%)) ? {((d .*%) = 0) ? {occurrence_multiply [d, x]} : {ranked_star [d, x]}} : {
        .s (higher [(d .*%), (x .*%)]);
        (((d .*%) * (x .*%)) = 0) ? {$!!.denum-rank-domain} : {ranked_star [(lifted [d, s]), (lifted [x, s])]}}
    } : {$!!.occurrence-product-domain}};
    .- {.x _; .d _^; ((d .*%) = 0) ? {
      (is-denum x) ? {$!!.occurrence-denum-domain} : {(d & {_}) - x}
    } : {$!!.denum-rank-domain}};
    .uprank {.s _; .d _^;
      ((is-count s) ? {((d .*%) .> 0) ? {s .>= (d .*%)}}) ? {lifted [d, s]} : {$!!.denum-rank-domain}};
    .conjugate {.d _^; ((d .*%) = 0) ? {$!!.occurrence-denum-domain} : {conjugate-of [(loads-of d), (d .*%)]}};
    # The text is the constructor applied to the Denum as written, its
    # children and, when ranked, its rank, as a plain array.
    .toText {.d _^; .t (d .*%);
      “Denum ” ((t = 0) ? {d & {_}} : {(d & {_}) | [.*% t;]})};
  ];

```
`Denum x` answers the array `x` as a child of the class. Its type is an array
of Counts, which may state a Count rank `.*%`; the class supplies rank zero.
Anything else of that type is a Denum, at any rank. The rank is read as a
child of the class reads it, so an array that states none has the class's rank
zero. The child is a fresh copy of the children, and of a rank above zero, so
the caller's array is not written.
```
.Denum {.a _; .g (grain-of a); (g .> 0) ? {read-bits [a, g]} : {(is-denum a) ? {a} : {(is-array a) ? {
  .w (a & {_}); .c_ a; .c_.^ denum-class; .t (c_ .*%);
  ((all-counts w) ? {is-count t}) ? {
    .d_ ((t .> 0) ? {w | [.*% t;]} : {w | []}); .d_.^ denum-class; d_
  } : {$!!.invalid-denum}
  } : {$!!.invalid-denum}}}};
```

## Construction and Apply

A Denum is its children. The constructor copies them and the rank, and names
the class. Only a value outside the type is refused: an array with a child or
a rank that is not a Count, or anything that is not an array.

```
; “” (Denum [])
# “Denum []”
; “” (Denum [3, 1])
# “Denum [3, 1]”
; [(Denum [3, 1]).#, (Denum [3, 1]).##]
# [2, 4]
; “” (Denum [.*% 1; 3, 1])
# “Denum [.*% 1; 3, 1]”
; “” (Denum [.*% 1; ])
# “Denum [.*% 1;]”
; [(Denum [3, (0 - 1)]), (Denum [[3], 1]), (Denum 5)]
# [$!!.invalid-denum, $!!.invalid-denum, $!!.invalid-denum]
; [(Denum [.*% 6; 3]).*%, ((Denum [.*% 6; 3]).####).#]
# [6, 32]
; [(Denum [3, 1]).*%, (Denum [.*% 0; 3, 1]).*%, (Denum [3, 1]) = (Denum [.*% 0; 3, 1])]
# [0, 0, <>]
; [(Denum [.*% “x”; 3, 1]), (Denum [.*% (0 - 1); 3, 1]), (Denum [.*% 1.5; 3, 1])]
# [$!!.invalid-denum, $!!.invalid-denum, $!!.invalid-denum]
; .a [.*% 1; 3, 1]; .d (Denum a);
; [d = a, (d .^) == denum-class, (a .^) == denum-class]
# [<>, <>, ()]
```

Applying a Frame appends its Size as the next child. At rank zero there is no
cycle, so the Denum grows. At a positive rank the next child lands at the
Count modulo `2 ** r`.

```
; “” ((Denum []) 5)
# “Denum [5]”
; “” ((Denum [3, 1]) 5)
# “Denum [3, 1, 5]”
; “” ((Denum [.*% 1; 3, 1]) 5)
# “Denum [.*% 1; 3, 1, 5]”
; “” ((Denum [.*% 1; 3, 1, 0]) 5)
# “Denum [.*% 1; 3, 1, 0, 5]”
```

## Cyclic addresses

The child at position i is the load at address i mod `2 ** r`. Fewer children
leave addresses empty; more wrap onto addresses already used, and their loads
add. The text is the constructor applied to the children as written.

```
; “” (Denum [.*% 1; 3, 1, 4])
# “Denum [.*% 1; 3, 1, 4]”
; [(Denum [.*% 1; 3, 1, 4]).#, (Denum [.*% 1; 3, 1, 4]).##]
# [3, 8]
; “” (Denum [.*% 2; 3])
# “Denum [.*% 2; 3]”
```

Two writings with the same loads and phase are still two arrays, so `=` and
the text both tell them apart, while their loads agree.

```
; .w (Denum [.*% 1; 3, 1, 4]); .v (Denum [.*% 1; 7, 1, 0]);
; [(“” w) = (“” v), w = v, (loads-of w) = (loads-of v)]
# [(), (), <>]
```

## Raw Denumeration and Magnitude

The third hash of a Denum is the Denum, children and rank as written. Any
other Frame answers the rank-zero Denum of its children's Sizes; its own Count
is not kept, since a Denum stores none.

```
; “” ((Denum [3, 1]).###)
# “Denum [3, 1]”
; ((Denum [3, 1, 5]).###) & {_}
# [3, 1, 5]
; ((Denum []).###) & {_}
# []
; “” ((Denum [.*% 1; 3, 1, 4]).###)
# “Denum [.*% 1; 3, 1, 4]”
; ((Denum [.*% 1; 3, 1, 4]).###) & {_}
# [3, 1, 4]
; [“” (5.###), “” ([.# 5; 3, 1].###)]
# [“Denum [5]”, “Denum [3, 1]”]
; [(Denum []).##, [].##, [0].##]
# [1, 1, 1]
; [0.#, 0.##, [0].##, [0, 0].##]
# [0, 1, 1, 2]
; [(Denum []).#, (Denum []).##, [].#, [].##]
# [0, 1, 0, 1]
; [(Denum [0]).##, [Denum [], []].##]
# [1, 2]
```

## Natural Flop and Star, Cart, and refused rank-zero subtraction

```
; “” ((Denum [3, 1]) + (Denum [1, 2]))
# “Denum [3, 1, 1, 2]”
; (Denum [3, 1]) &|& (Denum [1, 2])
# [[3, 1], [3, 2], [1, 1], [1, 2]]
; (Denum [3, 1]) - (Denum [1, 2])
# $!!.occurrence-denum-domain
; (Denum [3, 1]).conjugate ()
# $!!.occurrence-denum-domain
; “” ((Denum [3, 1]) + [2, 3])
# “Denum [3, 1, 2, 3]”
; “” ((Denum [0, 1]) * (Denum [0, 1]))
# “Denum [0, 0, 0, 1]”
; ((Denum [0, 1]) * (Denum [0, 1])) & {_}
# [0, 0, 0, 1]
```

## Fixed-rank public arithmetic

Operations read the loads by address, and a result is written as one load per
address. A sum's load total is the sum of the totals, and a product's the
product, so the totals carry what a phase law would.

```
; .a (Denum [.*% 1; 3, 5, 0]); .b (Denum [.*% 1; 7, 2, 0]);
; “” (a + b)
# “Denum [.*% 1; 10, 7]”
; “” (a * b)
# “Denum [.*% 1; 31, 41]”
; (a * b) & {_}
# [31, 41]
; (a * b).####
# [-10]
; (a * b).##
# 72
; “” ((a * b) 1)
# “Denum [.*% 1; 31, 41, 1]”
; a + (Denum [3, 1])
# $!!.denum-rank-domain
```

## Signed values and the opposite

Signed arithmetic is ranked arithmetic: a rank-one Denum `[p, n]` observes
`p − n`, and a rank-two plane `[x+, y+, x−, y−]` observes `[x, y]`. There is
no separate CD helper; subtraction adds the opposite.

```
; .a (Denum [.*% 1; 3, 1]); .b (Denum [.*% 1; 1, 2]);
; “” (opposite b)
# “Denum [.*% 1; 2, 1]”
; (a + (opposite b)).####
# [3]
; “” (a * b)
# “Denum [.*% 1; 5, 7]”
; .p (Denum [.*% 2; 3, 1, 5, 0]);
; “” (opposite p)
# “Denum [.*% 2; 5, 0, 3, 1]”
; (p + (opposite p)).####
# [0, 0]
; “” (opposite (Denum [.*% 2; 0, 0, 0, 0, 0]))
# “Denum [.*% 2; 0, 0, 0, 0]”
; “” (opposite (Denum [.*% 1; 3, 1, 4]))
# “Denum [.*% 1; 1, 7]”
; opposite (Denum [3, 1])
# $!!.denum-rank-domain
; opposite [3, 1]
# $!!.invalid-denum
; (Denum [.*% 1; 3, 1]) - (Denum [.*% 1; 1, 2])
# $!!.denum-rank-domain
```

## Reading a Xorridor

A Xorridor is a row of bits, and `Denum` reads it at its grain. The rank is the
grain, and the load at each address is the number of entries that spell it. One
row of bits has a different Denum at each grain.

```
; “” (Denum 0b001111101111)
# “Denum [.*% 1; 3, 9]”
; “” (Denum 0o1757)
# “Denum [.*% 3; 0, 1, 0, 0, 0, 1, 0, 2]”
; 0b001111101111 = 0o1757
# <>
; “” (Denum 0c0113)
# “Denum [.*% 2; 1, 2, 0, 1]”
; [(Denum 0sQQ).*%, (Denum 0sQQ).#, (Denum 0sQQ) .16, (Denum 0d27).*%]
# [6, 64, 2, 4]
; [(Denum 0v85).*%, (Denum 0v85).#, (Denum 0v85) .8, (Denum 0v85) .5, (Denum 0v85).##]
# [5, 32, 1, 1, 2]
```

A Denum is unresolved: it keeps every load, and nothing is subtracted. It has
two readings (spec a33/11e). The Natural reading is the number of entries,
which is the load total. The Diaphoric reading cancels the two ends of each
axis.

```
; [0c0113 .#, (Denum 0c0113).##, (Denum 0c0113).####]
# [4, 4, [1, 1]]
; [(Denum 0b01).##, (Denum 0b01).####]
# [2, [0]]
```

Zero has no entry, so its Natural reading is 0, whether it was read from an
empty row or is a product with one. At rank zero the Size keeps its floor.

```
; [(Denum 0b).##, (Denum 0c).##, ((Denum 0c0113) * (Denum 0c)).##, [Denum 0c, Denum 0c0113].##]
# [0, 0, 0, 4]
; [(Denum []).##, (Denum [0]).##]
# [1, 1]
```

A Denum applied to a type is cast to it (spec a34). A Denum is the value of
its own type, and no other type has a value that equals it. `uprank` is no
cast, and neither is Apply, which appends a load.

```
; “” ((Denum 0c0113) ((Denum 0c0113).<>))
# “Denum [.*% 2; 1, 2, 0, 1]”
; (Denum 0b0111) (0c.<>)
# $!.cast-domain...
; “” ((Denum 0b0111) 7)
# “Denum [.*% 1; 1, 3, 7]”
```

## Uprank

`d.uprank s` answers a ranked Denum at the higher rank s. The load at address i
moves to address i times `2 ** (s - r)`, and zeroes fill the rest, so no load
is lost and the Natural reading is unchanged. Upranking in two steps is
upranking in one.

```
; “” ((Denum [.*% 1; 3, 1]).uprank 2)
# “Denum [.*% 2; 3, 0, 1, 0]”
; “” ((Denum 0b0010).uprank 3)
# “Denum [.*% 3; 3, 0, 0, 0, 1, 0, 0, 0]”
; (((Denum 0b0010).uprank 2).uprank 3) = ((Denum 0b0010).uprank 3)
# <>
; [(Denum 0b0010).##, ((Denum 0b0010).uprank 3).##, ((Denum 0b0010).uprank 3).####]
# [4, 4, [2, 0, 0, 0]]
; [(Denum 0c13).uprank 1, (Denum [3, 1]).uprank 2, (Denum 0c13).uprank 2.5]
# [$!!.denum-rank-domain, $!!.denum-rank-domain, $!!.denum-rank-domain]
; [(Denum 0b01).uprank 20, (Denum 0b01).uprank 21]
# [$!.size-budget 1048576, $!.size-budget 2097152]
```

Two Denums of different positive ranks are combined at the higher rank: `+` and
`*` uprank the lower one first (spec a33/11a). Rank zero has no ends, so it still
refuses a ranked Denum.

```
; “” ((Denum 0b0010) + (Denum 0o1757))
# “Denum [.*% 3; 3, 1, 0, 0, 1, 1, 0, 2]”
; ((Denum 0b0010) + (Denum 0o1757)) = ((Denum 0o1757) + (Denum 0b0010))
# <>
; “” ((Denum 0b0010) * (Denum 0c0113))
# “Denum [.*% 2; 3, 7, 1, 5]”
; (Denum [3, 1]) * (Denum 0b01)
# $!!.denum-rank-domain
```

## The conjugate

`.conjugate ()` exchanges the two ends of every axis but the first. At rank one
it changes nothing. A Denum times its conjugate reads, diaphorically, as the sum
of the squares of its parts, on the first axis (spec a33/11b).

```
; .z (Denum [.*% 2; 3, 4, 0, 0]);
; “” (z.conjugate ())
# “Denum [.*% 2; 3, 0, 0, 4]”
; “” (z * (z.conjugate ()))
# “Denum [.*% 2; 25, 12, 0, 12]”
; [(z * (z.conjugate ())).##, (z * (z.conjugate ())).####]
# [49, [25, 0]]
; ((z.conjugate ()).conjugate ()) = z
# <>
; “” ((Denum [.*% 1; 3, 1]).conjugate ())
# “Denum [.*% 1; 3, 1]”
; .q (Denum [.*% 3; 1, 2, 3, 4]);
; (q * (q.conjugate ())).####
# [30, 0, 0, 0]
```

## The sign rule keeps HICI

The product's signs keep four constraints (spec a33/11c), shown here on the
units of ranks 3 and 4. `unit [t, i]` has one load, at address i.

```
; .unit {.a _; ranked [(a .0), (((a .1) [0]) + [1])]};
; .upto {.n _; (n = 0) ? {[]} : {(upto ((n - 1).#)) + [(n - 1).#]}};
; .same {.a _; (loads-of (a .0)) = (loads-of (a .1))};
; .units3 ((upto 8) &|& (upto 8)); .units4 ((upto 16) &|& (upto 16));
```

**Heredity.** Upranking keeps the signs: the uprank of a product is the product
of the upranks.

```
; (units3 |& {.a _; (same [((unit [3, a .0]) * (unit [3, a .1])).uprank 4, ((unit [3, a .0]).uprank 4) * ((unit [3, a .1]).uprank 4)]).!}).#
# 0
```

**Identity.** The unit at address 0 changes nothing, on either side.

```
; ((upto 16) |& {.x (unit [4, _]); .i (unit [4, 0]); ((same [i * x, x]) ? {same [x * i, x]}).!}).#
# 0
```

**Conjugation.** Every unit times its conjugate is the unit at address 0.

```
; ((upto 16) |& {.x (unit [4, _]); (same [x * (x.conjugate ()), unit [4, 0]]).!}).#
# 0
```

**Independence.** The newest axis is the one that the last bit adds, at address
1. With it first, the grouping of three matters exactly when the three are
independent: none is on the first axis, no two are on one axis, and none is on
the axis of the product of the other two.

```
; .e (unit [4, 1]);
; .free {.a _; .x ((a .0) %% 8); .y ((a .1) %% 8); (([x, y, xor [x, y]] |& {(_ = 0) : (_ = 1)}).#) = 0};
; .alike {.a _; .x (unit [4, a .0]); .y (unit [4, a .1]); same [e * (x * y), (e * x) * y]};
; (units4 |& {((alike _) - (free _)) = 0b0}).#
# 0
; (units4 |& {free _}).#
# 96
```

## Division

```
; “” ((Denum [5, 3]) / 3)
# “Denum [3, 3, 2]”
; (Denum [5, 3]) / 0
# $!.division-by-zero /
```
## Records that are not Denums, and raw observations that refuse
A record that only stores `count` and `loads` fields is not a Denum, even
when its loads are not Counts: its third hash is the derived Denum of a Frame
with no children.
```
; “” [.count 0; .loads [-1];].###
# “Denum []”
```
A declared Count that is not a Count refuses raw `.###`. Cart does not
observe Count. A declared Count above zero over no children has no loads
to observe.
```
; [.# {()};].###
# $!.declared-observation .#
; [.# {()};] &|& [3]
# []
; [3] &|& [.# {()};]
# []
; [.# {5};].###
# $!.denum-observations
