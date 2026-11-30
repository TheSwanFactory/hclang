#!/usr/bin/env hc
```
A Denum is a nonnegative counting state: a Count C and ordered whole loads
(FOIST 19a). The third hash answers one, and the fourth hash reads its KD
coordinates natively. Its own operations are the class below.
```

.is-count {_ ~ (0.<>)};
.is-array {_ ~ ([].<>)};
.all-counts {((_ &| {(is-count _) ? [1]}).#) = (_.#)};
.add-at (.loads, .i, .k) ^ {@at (.0 + i);
  loads && {.key (_ .0); .v (_ .1); (key = at) ? {v + k} : {v}}};
```
`spread` deals a Size as evenly as it can over `ways` loads, the larger loads
first. `-` and `/` answer an Integer and a load is a Count, so `.##` turns the
whole quotient back into one.
```
.spread (.s, .ways) ^ {.r (s %% ways); .q (((s - r) / ways).##);
  ((ways - r) [q]) | (r [(q + 1)])};

.denum-instance (.c, .e) ^ {[
    .count c;
    .loads e;
    .# {count};
    .## {loads.##};
    # Applying a Frame deposits its Size on load C mod arity and advances C.
    # A Size that is not a Count is answered as it is, and nothing changes.
    .apply_ {.s (_.##);
      (is-count s) ? {
        @loads (((loads.#) = 0) ? {[s]} : {add-at [loads, count %% (loads.#), s]});
        @count (count + 1);
      } : {s}};
    # / ways keeps C and spreads the Size over ways loads. The native
    # [] / ways refuses a bad arity, so its refusal is answered as it is.
    ./ {.ways _; .refusal ([] / ways);
      (is-array refusal) ? {Denum [count, spread [loads.##, ways]]} : {refusal}};
    .toText {“Denum(” count “,” loads “)”}
  ]};

```
`Denum [C, loads]` constructs a Denum. The loads must be whole, and an empty
load list only counts zero.
```
.valid-denum (.count, .loads) ^ {
  ((is-count count) ? {is-array loads}) ? {
    (all-counts loads) ? {(count = 0) : {(loads.#) .> 0}}}};
.Denum {.args _;
  (((is-array args) ? {(args.#) = 2}) ? {valid-denum args}) ? {
    denum-instance [args .0, (args .1) | []]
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
