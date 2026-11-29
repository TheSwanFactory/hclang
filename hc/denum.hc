#!/usr/bin/env hc
```
A Denum is a nonnegative counting state: a Count C and ordered whole loads
(FOIST 19a). The third hash answers one, and the fourth hash reads its KD
coordinates natively. Its own operations are the class below.
```

.is-count {_ ~ (0.<>)};
.is-array {_ ~ ([].<>)};
.all-counts {(_ &| {.x _; (is-count x) ? {[]} : {[x]}}).# = 0};
.add-at {.e (_ .0); .at (_ .1); .k (_ .2);
  (e | [.out []; .apply_ {.v _; @out (out (((out.#) = at) ? {v + k} : {v}));}]) .out};
.alternating-sum {(_ | [.sum 0; .sign 1; .apply_ {@sum (sum + (sign * _)); @sign (0 - sign);}]) .sum};
.spread {.s (_ .0); .ways (_ .1); .r (s %% ways); .q (((s - r) / ways).##);
  ((ways - r) [q]) | (r [(q + 1)])};

.denum-instance {.c (_ .0); .e (_ .1); [
    .count c;
    .loads e;
    .# {count};
    .## {loads.##};
    # Applying a Frame deposits its Size on load C mod arity and advances C.
    .apply_ {.s (_.##);
      (is-count s) ? {
        @loads (((loads.#) = 0) ? {[s]} : {add-at [loads, count %% (loads.#), s]});
        @count (count + 1);
      } : {s}};
    .scale_ {.k _;
      (is-count k) ? {@loads (loads & {_ * k});} : {$!!.invalid-scale}};
    # deposit_ [at, k] adds k to load at, without advancing C.
    .deposit_ {.a _;
      (((is-array a) ? {(a.#) = 2}) ? {is-count (a .1)}) ? {
        ((is-count (a .0)) ? {(loads.#) .> (a .0)}) ? {
          @loads (add-at [loads, a .0, a .1]);
        } : {$!!.invalid-arity}
      } : {$!!.invalid-denum}};
    # / ways keeps C and spreads the Size as evenly as it can over ways
    # loads, the larger loads last. The native [] / ways refuses a bad arity.
    ./ {.ways _; .refusal ([] / ways);
      (is-array refusal) ? {Denum [count, spread [loads.##, ways]]} : {refusal}};
    # The ratios are unary observations, and nil while C is zero.
    .size-ratio {.u ((_ = ()) ? {1} : {0});
      (count .> 0) ? {(u = 1) ? {(loads.##) / count} : {$!!.unary-observation}}};
    .residual-ratio {.u ((_ = ()) ? {1} : {0});
      (count .> 0) ? {(u = 1) ? {(alternating-sum loads) / count} : {$!!.unary-observation}}};
    .toText {“Denum(” count “,” loads “)”}
  ]};

```
`Denum [C, loads]` and `Denum [loads]`, which counts one, construct a Denum.
The loads must be whole, and an empty load list only counts zero.
```
.denum-args {((is-array _) ? {.a __; ((a.#) = 1) ? {[1, a .0]} : {a}}) : {[]}};
.valid-denum {.c (_ .0); .e (_ .1);
  ((is-count c) ? {is-array e}) ? {(all-counts e) ? {(c = 0) : {(e.#) .> 0}}}};
.Denum {.args (denum-args _);
  (((args.#) = 2) ? {valid-denum args}) ? {denum-instance [args .0, (args .1) | []]} : {$!!.invalid-denum}};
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
; “” (Denum [[5, 2]])
# “Denum(1,[5, 2])”
```

## Raw Denumeration and KD coordinate observation

```
; “” ((Denum [2, [3, 1]]).###)
# “Denum(2,[3, 1])”
; (Denum [2, [3, 1]]).####
# [2]
; (Denum [3, [3, 1, 5]]).####
# [-2, 1]
; (Denum [1, [3]]).####
# [3]
; (Denum [0, []]).####
# []
```

## Flop, Cart, subtraction, negation and KD product

```
; “” ((Denum [2, [3, 1]]) + (Denum [2, [1, 2]]))
# “Denum(4,[4, 3])”
; (Denum [2, [3, 1]]) * (Denum [2, [1, 2]])
# [[3, 1], [3, 2], [1, 1], [1, 2]]
; “” (- (Denum [2, [3, 1]]))
# “Denum(2,[1, 3])”
; “” (- (Denum [3, [3, 1, 5]]))
# “Denum(3,[5, 0, 3, 1])”
; “” ((Denum [2, [3, 1]]) - (Denum [2, [1, 2]]))
# “Denum(4,[5, 2])”
; “” ((Denum [2, [0, 1]]) &|& (Denum [2, [0, 1]]))
# “Denum(4,[1, 0])”
; ((Denum [2, [0, 1]]) &|& (Denum [2, [0, 1]])).####
# [1]
```

## Retained load transforms and ratio observations

```
; “” ((Denum [2, [3, 1]]).deposit_ [0, 5])
# “Denum(2,[8, 1])”
; “” ((Denum [2, [3, 1]]).scale_ 2)
# “Denum(2,[6, 2])”
; (Denum [2, [5, 3]]).size-ratio ()
# 4
; (Denum [2, [5, 3]]).residual-ratio ()
# 1
; (Denum [3, [5, 3, 4]]).residual-ratio ()
# 2
; (Denum [0, []]).size-ratio ()
# ()
; (Denum [2, [3, 1]]).size-ratio 5
# $!!.unary-observation
; (Denum [2, [3, 1]]).deposit_ [2, 5]
# $!!.invalid-arity
; (Denum [2, [3, 1]]).deposit_ [0, -5]
# $!!.invalid-denum
; “” ((Denum [2, [5, 3]]) / 3)
# “Denum(2,[3, 3, 2])”
```
## Records that are not Denums, and raw observations that refuse
A record that only stores `count` and `loads` fields is not a Denum, even
when its loads are not Counts: its third hash is the derived Denum of a Frame
with no children.
```
; “” [.count 0; .loads [-1]].###
# “Denum(0,[])”
```
A declared Count that is not a Count is the answer of `.###` and of `&|&`,
on either side. A declared Count above zero over no children has no loads
to observe.
```
; [.# {()}].###
# $!.declared-observation .#
; [.# {()}] &|& [3]
# $!.declared-observation .#
; [3] &|& [.# {()}]
# $!.declared-observation .#
; [.# {5}].###
# $!.denum-observations
