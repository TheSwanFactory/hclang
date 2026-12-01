#!/usr/bin/env hc
```
A Denum is a nonnegative counting state: a Count C and ordered whole loads
(FOIST 19a). The third hash answers one, and routed Magnitude observers read its loads
natively. Its own operations are the class below.
```

.is-count {_ ~ (0.<>)};
.is-array {_ ~ ([].<>)};
.all-counts {((_ &| {(is-count _) ? [1]}).#) = (_.#)};
```
`spread` deals a Size as evenly as it can over `ways` loads, the larger loads
first. `-` and `/` answer an Integer and a load is a Count, so `.##` turns the
whole quotient back into one.
```
.spread (.s, .ways) ^ {.r (s %% ways); .q (((s - r) / ways).##);
  ((ways - r) [q]) | (r [(q + 1)])};

```
A Denum is an array of its loads that declares its Count, with the class as its
parent: `[.^ denum-class; .# C; w0, w1, …]`. The class supplies Apply, `/` and
the printed form. Nothing is kept in a field, so every observer reads a Denum
as it reads any Frame.
```
.denum-class [
    # Applying a Frame deposits its Size on load C mod arity and advances C.
    # A Size that is not a Count is answered as it is, and nothing changes.
    .apply_ {.s (_.##); .count (_^ .#); .loads (_^ & {_}); .k (loads.#);
      (is-count s) ? {
        .i ((k = 0) ? 0 : {count %% k});
        . (.0 + i) (((k = 0) ? 0 : {loads (.0 + i)}) + s);
        . .# (count + 1);
      } : {s}};
    # / ways keeps C and spreads the Size over ways loads. The native
    # [] / ways refuses a bad arity, so its refusal is answered as it is.
    ./ {.ways _; .count (_^ .#); .size (_^ .##); .refusal ([] / ways);
      (is-array refusal) ? {Denum [count, spread [size, ways]]} : {refusal}};
    .toText {“Denum(” (_^ .#) “,” (_^ & {_}) “)”}
  ];

```
`Denum [C, loads]` constructs a Denum. The loads must be whole, and an empty
load list only counts zero. The loads are collected as plain data and the class
is named as their parent afterwards, because once it is, applying a load
deposits it.
```
.valid-denum (.count, .loads) ^ {
  ((is-count count) ? {is-array loads}) ? {
    (all-counts loads) ? {(count = 0) : {(loads.#) .> 0}}}};
.Denum {.args _;
  (((is-array args) ? {(args.#) = 2}) ? {valid-denum args}) ? {
    .d_ ((args .1) | [.# (args .0)]); .d_.^ denum-class; d_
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

## Raw Denumeration and routed Magnitude

```
; “” ((Denum [2, [3, 1]]).###)
# “Denum(2,[3, 1])”
; ((Denum [2, [3, 1]]).##^) & {_}
# [3, 1]
; ((Denum [3, [3, 1, 5]]).##^) & {_}
# [3, 1, 5, 0]
; ((Denum [1, [3]]).##^) & {_}
# [3]
; ((Denum [0, []]).##^) & {_}
# []
; [(Denum [0, []]).##, [].##, [0].##]
# [0, 1, 0]
```

## Flop, Cart, subtraction, negation and KD product

```
; “” ((Denum [2, [3, 1]]) + (Denum [2, [1, 2]]))
# “Denum(4,[4, 3])”
; (Denum [2, [3, 1]]) &|& (Denum [2, [1, 2]])
# [[3, 1], [3, 2], [1, 1], [1, 2]]
; “” (- (Denum [2, [3, 1]]))
# “Denum(2,[1, 3])”
; “” (- (Denum [3, [3, 1, 5]]))
# “Denum(3,[5, 0, 3, 1])”
; “” ((Denum [2, [3, 1]]) - (Denum [2, [1, 2]]))
# “Denum(4,[5, 2])”
; “” (((Denum [2, [0, 1]]) * (Denum [2, [0, 1]])).##^)
# “Denum(4,[1, 0])”
; (((Denum [2, [0, 1]]) * (Denum [2, [0, 1]])).##^) & {_}
# [1, 0]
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
