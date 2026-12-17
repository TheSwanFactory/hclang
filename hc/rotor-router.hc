#!/usr/bin/env hc
```
RotorRouter — retain structured routing, expose its raw Denum (FOIST 19a)

A RotorRouter stores k≥1 ordered channels of Frames, not their numerical
summaries. Its Count C is the total number of routed child occurrences.
Applying a Frame routes it to the channel C mod k, then increases C; it
does not execute or measure the child. The same class works at any arity.

The third-hash observer constructs the router's raw Denum. A router of k
channels routes its i-th child to channel i mod k, and a Denum of rank r puts
its i-th child at address i mod 2 ** r, so when k is 2 ** r the router's Denum
is that ranked Denum of the Sizes of its routed children, in the order they
were routed. Its Count is the router's, and its loads by address are the
channel loads, each the sum of its children's Sizes. Unlike the ordinary
empty Frame, an empty two-channel router has the raw Denum Denum(0,1,[0,0])
because its rank keeps the two channels.
Only a binary number of channels has a Denum, since a Denum's period is a
power of two greater than one; any other router answers
`$!.denum-router-width`. A router itself stores no Denum.

The constructor accepts exactly round-robin histories. `./` redistributes
the original Frames across channels without measuring them, keeping routing
order and identity. `.###` is the native observer.
```
.channel-load {.c _; (c.# = 0) ? {0} : {c.##}};
.load-total {.w _; .acc [.total 0; .apply_ {@total ((_^ .total) + _)}]; (w | acc) .total};
.history {.cs _; .k (cs.#); .w ((cs .0).#); .pad [];
  (k = 1) ? {cs .0} : {(w = 0) ? {[]} : {
    .even ((((cs &| {_}).#) = (k * w)) ? {1} : {0});
    .padded ((even = 1) ? {cs} : {cs & {.ch _; (ch.# = w) ? {ch} : {ch pad}}});
    .flat ((((padded &| {_}) / w) .channels) &| {_});
    (even = 1) ? {flat} : {flat &| {.x _; (x === (_^^^^ .pad)) ? {[]} : {[x]}}}}}};
.round-robin (.s, .ways) ^ {.q (((s - (s %% ways)) / ways).#);
  [.low q; .short 0; .ok 1;
    .apply_ {.c _; .lo (_^ .low); .seen (_^ .short); .fine (_^ .ok);
      @ok ((((c = (lo + 1)) ? {seen = 0} : {c = lo}) ? {fine = 1}) ? {1} : {0}); @short ((c = lo) ? {1} : {seen});}]};
.router-instance {.cs _; [
    .channels cs;
    .apply_ {.x _; .cs (_^ .channels); .n ((cs &| {_}).#);
      @at (.0 + (n %% (cs.#))); .item [x];
      @channels (cs && {.key (_ .0); .ch (_ .1); (key = at) ? {item | ch} : {ch}});};
    .# {((_^ .channels) &| {_}).#};
    .## {.s (load-total ((_^ .channels) & {channel-load _})); (s = 0) ? {1} : {s}};
    ./ {.ways _; ((_^^ .history) (_^ .channels)) / ways};
    .toText {“RotorRouter(” (_^ .channels) “)”}
  ]};
.RotorRouter {((_ ~ ([].<>)) ? {(__ .#) .> 0}) ? {.a __;
  ((a &| {.x _; (x ~ ([].<>)) ? {[]} : {[x]}}).# = 0) ? {.cs (a & {_ | []}); .k (cs.#); .n ((cs &| {_}).#);
    ((k .> 0) ? {(((cs & {_.#}) | (round-robin [n, k])) .ok) = 1}) ? {router-instance cs} : {$!!.invalid-router}
  } : {$!!.invalid-router}} : {$!!.invalid-router}};
```
The empty router has Count 0 and two empty stored channels.
```
; .r0 (RotorRouter [[], []]);
; [r0.#, r0.##, (r0.channels .0), (r0.channels .1)]
# [0, 1, [], []]
; “” r0
# “RotorRouter([[], []])”

```
Routing stores whole Frames in round-robin order without flattening.
```
; .r1 (r0 5); .r2 (r1 6); .r3 (r2 7);
; [r1.channels, r2.channels, r3.channels]
# [[[5], []], [[5], [6]], [[5, 7], [6]]]
; [r1.#, r2.#, r3.#]
# [1, 2, 3]
; (RotorRouter [[], [5]])
# $!!.invalid-router
; (RotorRouter [[5], [6, 7]])
# $!!.invalid-router

```
Third hash is raw Denum; its elements retain the channel load magnitudes.
```
; “” r0.###
# “Denum(0,1,[0, 0])”
; “” r1.###
# “Denum(1,1,[5, 0])”
; “” r2.###
# “Denum(0,1,[5, 6])”
; (r2.###) & {_}
# [5, 6]
; [r1.### & {_}, r2.### & {_}, r3.### & {_}]
# [[5], [5, 6], [5, 6, 7]]
; [r1.###.~, r1.###.#, r3.###.#, “” r3.###]
# [1, 1, 3, “Denum(1,1,[12, 6])”]
; [((r3 9).###) = ((r3.###) 9), ((r0 9).###) = ((r0.###) 9)]
# [<>, <>]
; (RotorRouter [[1], [2], [3]]).###
# $!.denum-router-width

```
A record that only stores a `channels` field is not a router, whether the
list is empty, holds a value that is not a channel, or holds channels. Its
third hash is the derived Denum of a Frame with no children. A router of one
channel has no Denum, since a Denum's period is never one.
```
; “” [.channels []].###
# “Denum(0,[])”
; “” [.channels [5]].###
# “Denum(0,[])”
; “” [.channels [[5]]].###
# “Denum(0,[])”
; (RotorRouter [[5]]).###
# $!.denum-router-width

```
Rebalancing into fresh channels is a structural operation, not KD product.
```
; “” ([1, 2, 3] / 2)
# “RotorRouter([[1, 3], [2]])”
; “” (([1, 2, 3] / 2) / 3)
# “RotorRouter([[1], [2], [3]])”

```
The imported module has no ambient side effects on the caller.
```
[] = []
