#!/usr/bin/env hc
```
A Denum is an array of Counts, written `Denum [.~ r; a, b, c]`: each child is
the load at its address. The rank `.~` makes the addresses cyclic with period
`2 ** r`, so the child at position i sits at address i mod `2 ** r`. At rank
zero there is no cycle. A Denum stores no Count: its Count is its number of
children, and its phase is that Count modulo the period (#623, F-023).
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
product below is the sole HC BSP/XOR walk. Only ranked Denum `*` calls it,
so its domain is bounded by rank five: 32 slots.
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
        @index (i + 1);}];
    gather [((w | cursor) .out), 0, n]}}};
```
A closure that binds its argument writes its own locals onto that argument,
so a helper that reads a Denum binds only the Denum, and does its work on a
fresh array.
```
.by-rank {.a _; .w (a .0); .t (a .1); (t = 0) ? {w} : {addressed [w, (2 ** t)]}};
.loads-of {.d _; by-rank [(d & {_}), (d .~)]};
.phase-of {.a _; (((a .0) %% (2 ** (a .1))).#)};
.phase {.d _; phase-of [((d & {_}).#), (d .~)]};
```
A result is built fresh, so naming its parent writes only what it created.
`natural w` is the rank-zero Denum of the children `w`; `ranked [r, w, p]` is
the Denum of rank r with loads `w` by address at phase p, written as the loads
followed by p empty positions.
```
.natural {.w _; .d_ (w | []); .d_.^ denum-class; d_};
.ranked {.a _; .t (a .0); .w (a .1); .p (a .2);
  .d_ ((w + (p [0])) | [.~ t]); .d_.^ denum-class; d_};
.occurrence_add {.a _; .l (a .0); .r (a .1);
  natural ((l & {_}) + (r & {_}))};
.occurrence_multiply {.a _; .l (a .0); .r (a .1);
  .x (l & {_}); .y (r & {_});
  (((x.#) * (y.#)) .> 1000000) ? {$!!.occurrence-product-budget} : {
    natural (x &| {.a _; y & {a * _}})}};
.load_sum {.w _; .acc [.total 0; .apply_ {@total ((_^ .total) + _)}]; (w | acc) .total};
.ranked_add {.a _; .l (a .0); .r (a .1); .t (l .~); .n (2 ** t);
  ranked [t, (((loads-of l) |&| (loads-of r)) & {(_ .0) + (_ .1)}), ((((phase l) + (phase r)) %% n).#)]};
.ranked_star {.a _; .l (a .0); .r (a .1); .t (l .~); .n (2 ** t);
  ranked [t, bsp_product [(loads-of l), (loads-of r)], ((((phase l) * (phase r)) %% n).#)]};
```
`opposite` is the additive inverse of a ranked Denum: it exchanges the two
antipodal halves of the loads and negates the phase, so `x + (opposite x)`
observes zero. Ranked `-` refuses; a caller subtracts by adding the opposite.
A rank-zero tally has no antipodes and refuses.
```
.opposite-of {.a _; .w (a .0); .p (a .1); .t (a .2);
  (t = 0) ? {$!!.denum-rank-domain} : {
    .n (2 ** t); .h ((n / 2).#);
    .cs ((active [w, h]) & {.q _; [(q .0) + (h * (((q .1) + 1) %% 2)), q .2]});
    ranked [t, gather [cs, 0, n], (((n - p) %% n).#)]}};
.opposite {.d _; (is-denum d) ? {opposite-of [(loads-of d), (phase d), (d .~)]} : {$!!.invalid-denum}};
.mixed_flop {.a _; .d (a .0); .x (a .1);
  (x & {_.##}) | (natural (d & {_}))};

```
The class supplies rank zero. Represented Size is the numerical sum of the
loads floored at one, not the structural Size of the stored zeros.
```
.denum-class [
    .~ 0;
    .## {.s (load_sum (_^ & {_})); (s = 0) ? {1} : {s}};
    # Applying a Frame appends its Size as the next child. The rank routes it
    # to its address. A Size that is not a Count is answered as it is.
    .apply_ {.s (_.##); .k ((_^ & {_}).#);
      (is-count s) ? {. (.0 + k) s;} : {s}};
    # / ways spreads the load total over ways children; an empty Denum
    # spreads zero, not its unit Size. The native [] / ways refuses a bad
    # arity, so its refusal is answered as it is.
    ./ {.ways _; .t (_^ .~); .size (load_sum (_^ & {_})); .refusal ([] / ways);
      (t = 0) ? {(is-array refusal) ? {natural (spread [size, ways])} : {refusal}} : {$!!.denum-rank-domain}};
    # Natural arithmetic on raw-shadow-shaped Denum pairs.
    .+ {.x _; .d _^; (is-denum x) ? {
      ((d .~) = (x .~)) ? {((d .~) = 0) ? {occurrence_add [d, x]} : {ranked_add [d, x]}} : {$!!.denum-rank-domain}
    } : {((d .~) = 0) ? {mixed_flop [d, x]} : {$!!.denum-rank-domain}}};
    .* {.x _; .d _^; (is-denum x) ? {
      ((d .~) = (x .~)) ? {((d .~) = 0) ? {occurrence_multiply [d, x]} : {ranked_star [d, x]}} : {$!!.denum-rank-domain}
    } : {$!!.occurrence-product-domain}};
    .- {.x _; .d _^; ((d .~) = 0) ? {
      (is-denum x) ? {$!!.occurrence-denum-domain} : {(d & {_}) - x}
    } : {$!!.denum-rank-domain}};
    .conjugate {.d _^; ((d .~) = 0) ? {$!!.occurrence-denum-domain} : {$!!.denum-rank-domain}};
    .toText {.d _^; .t (d .~);
      (t = 0) ? {“Denum(” ((d & {_}).#) “,” (d & {_}) “)”} : {“Denum(” (phase d) “,” t “,” (loads-of d) “)”}}
  ];

```
`Denum x` answers the array `x` as a child of the class. Every child of `x` is
a Count. `x` may state `.~`, from 0 to 5, and nothing else; the class supplies
rank zero. The child is a fresh copy of `x`, so the caller's array is not
written.
```
.child-of {.a _; .src (a .0); .w (a .1); .ts (a .2);
  .d_ (((ts.#) = 1) ? {w | [.~ (ts .0)]} : {w | []});
  (d_ = src) ? {.d_.^ denum-class; d_} : {$!!.invalid-denum}};
.Denum {.a _; (is-array a) ? {(is-denum a) ? {a} : {
  .w (a & {_}); .t (a .~);
  (all-counts w) ? {(is-count t) ? {(t .> 5) ? {$!!.denum-width} : {child-of [a, w, [t]]}} : {child-of [a, w, []]}} : {$!!.invalid-denum}
  }} : {$!!.invalid-denum}};
```

## Construction and Apply

A Denum is its children. The constructor copies them, names the class, and
refuses a child that is not a Count, a stated Count, any other member, and a
rank above 5. It never refuses for the number of children.

```
; “” (Denum [])
# “Denum(0,[])”
; “” (Denum [3, 1])
# “Denum(2,[3, 1])”
; [(Denum [3, 1]).#, (Denum [3, 1]).##]
# [2, 4]
; “” (Denum [.~ 1; 3, 1])
# “Denum(0,1,[3, 1])”
; “” (Denum [.~ 1; ])
# “Denum(0,1,[0, 0])”
; [(Denum [3, (0 - 1)]), (Denum [[3], 1]), (Denum 5)]
# [$!!.invalid-denum, $!!.invalid-denum, $!!.invalid-denum]
; [(Denum [.# 2; 3, 1]), (Denum [.note “x”; 3]), (Denum [.~ 6; 3])]
# [$!!.invalid-denum, $!!.invalid-denum, $!!.denum-width]
; .a [.~ 1; 3, 1]; .d (Denum a);
; [d = a, (d .^) == denum-class, (a .^) == denum-class]
# [<>, <>, ()]
```

Applying a Frame appends its Size as the next child. At rank zero there is no
cycle, so the Denum grows. At a positive rank the next child lands at the
Count modulo `2 ** r`.

```
; “” ((Denum []) 5)
# “Denum(1,[5])”
; “” ((Denum [3, 1]) 5)
# “Denum(3,[3, 1, 5])”
; “” ((Denum [.~ 1; 3, 1]) 5)
# “Denum(1,1,[8, 1])”
; “” ((Denum [.~ 1; 3, 1, 0]) 5)
# “Denum(0,1,[3, 6])”
```

## Cyclic addresses

The child at position i is the load at address i mod `2 ** r`. Fewer children
leave addresses empty; more wrap onto addresses already used, and their loads
add. The text spelling shows the phase, the rank and the loads by address.

```
; “” (Denum [.~ 1; 3, 1, 4])
# “Denum(1,1,[7, 1])”
; [(Denum [.~ 1; 3, 1, 4]).#, (Denum [.~ 1; 3, 1, 4]).##]
# [3, 8]
; “” (Denum [.~ 2; 3])
# “Denum(1,2,[3, 0, 0, 0])”
```

Two writings with the same loads and phase read the same, and are still two
arrays, so `=` tells them apart.

```
; .w (Denum [.~ 1; 3, 1, 4]); .v (Denum [.~ 1; 7, 1, 0]);
; [(“” w) = (“” v), w = v]
# [<>, ()]
```

## Raw Denumeration and Magnitude

The third hash of a Denum is the Denum, children and rank as written. Any
other Frame answers the rank-zero Denum of its children's Sizes; its own Count
is not kept, since a Denum stores none.

```
; “” ((Denum [3, 1]).###)
# “Denum(2,[3, 1])”
; ((Denum [3, 1, 5]).###) & {_}
# [3, 1, 5]
; ((Denum []).###) & {_}
# []
; “” ((Denum [.~ 1; 3, 1, 4]).###)
# “Denum(1,1,[7, 1])”
; ((Denum [.~ 1; 3, 1, 4]).###) & {_}
# [3, 1, 4]
; [“” (5.###), “” ([.# 5; 3, 1].###)]
# [“Denum(1,[5])”, “Denum(2,[3, 1])”]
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
# “Denum(4,[3, 1, 1, 2])”
; (Denum [3, 1]) &|& (Denum [1, 2])
# [[3, 1], [3, 2], [1, 1], [1, 2]]
; (Denum [3, 1]) - (Denum [1, 2])
# $!!.occurrence-denum-domain
; (Denum [3, 1]).conjugate ()
# $!!.occurrence-denum-domain
; “” ((Denum [3, 1]) + [2, 3])
# “Denum(4,[3, 1, 2, 3])”
; “” ((Denum [0, 1]) * (Denum [0, 1]))
# “Denum(4,[0, 0, 0, 1])”
; ((Denum [0, 1]) * (Denum [0, 1])) & {_}
# [0, 0, 0, 1]
```

## Fixed-rank public arithmetic

Operations read the loads by address and add or multiply the phases modulo
`2 ** r`. A result is written as one load per address, followed by one empty
position per step of phase.

```
; .a (Denum [.~ 1; 3, 5, 0]); .b (Denum [.~ 1; 7, 2, 0]);
; “” (a + b)
# “Denum(0,1,[10, 7])”
; “” (a * b)
# “Denum(1,1,[31, 41])”
; (a * b) & {_}
# [31, 41, 0]
; (a * b).####
# [-10]
; (a * b).##
# 72
; “” ((a * b) 1)
# “Denum(0,1,[31, 42])”
; a + (Denum [.~ 2; ])
# $!!.denum-rank-domain
```

## Signed values and the opposite

Signed arithmetic is ranked arithmetic: a rank-one Denum `[p, n]` observes
`p − n`, and a rank-two plane `[x+, y+, x−, y−]` observes `[x, y]`. There is
no separate CD helper; subtraction adds the opposite.

```
; .a (Denum [.~ 1; 3, 1]); .b (Denum [.~ 1; 1, 2]);
; “” (opposite b)
# “Denum(0,1,[2, 1])”
; (a + (opposite b)).####
# [3]
; “” (a * b)
# “Denum(0,1,[5, 7])”
; .p (Denum [.~ 2; 3, 1, 5, 0]);
; “” (opposite p)
# “Denum(0,2,[5, 0, 3, 1])”
; (p + (opposite p)).####
# [0, 0]
; “” (opposite (Denum [.~ 2; 0, 0, 0, 0, 0]))
# “Denum(3,2,[0, 0, 0, 0])”
; “” (opposite (Denum [.~ 1; 3, 1, 4]))
# “Denum(1,1,[1, 7])”
; opposite (Denum [3, 1])
# $!!.denum-rank-domain
; opposite [3, 1]
# $!!.invalid-denum
; (Denum [.~ 1; 3, 1]) - (Denum [.~ 1; 1, 2])
# $!!.denum-rank-domain
```

## Division

```
; “” ((Denum [5, 3]) / 3)
# “Denum(3,[3, 3, 2])”
; (Denum [5, 3]) / 0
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
