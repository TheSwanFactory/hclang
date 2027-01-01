#!/usr/bin/env hc
```
A Zenum is a Denum with its balanced pairs cancelled: one Integer for each axis,
written `Zenum [.*% r; x, y]` (spec a14). A Denum of rank r keeps both ends of
each axis, and so holds `2 ** r` Counts. A Zenum of rank r keeps only the
difference, and so holds `2 ** (r - 1)` Integers: one at rank 1, two at rank 2.

Every operation is the Denum's own. `.denum ()` answers the smallest Denum that
reads as the Zenum, the Denum operation runs on that, and its reading is the
answer. So a Zenum has no sign rule of its own.
```
KD <- './hc/denum.hc';
.Denum KD.Denum;

.is-int {_ ~ ((0 - 1).<>)};
.all-ints {((_ |& {is-int _}).#) = (_.#)};
.positive {.x _; (x .> 0) ? {x.#} : {0}};
.negative {.x _; (x .< 0) ? {(0 - x).#} : {0}};
```
A Denum holds only Counts. So the children are read as two Denums, the positive
ones and the negative ones, and the second reading is taken from the first.
```
.reading (.r, .w)^{
  .plus (KD.ranked [r, w & {positive _}]); .minus (KD.ranked [r, w & {negative _}]);
  ((plus.####) |&| (minus.####)) & {(_ .0) - (_ .1)}};
.resolved (.r, .w)^{.z_ ((reading [r, w]) | [.*% r;]); .z_.^ zenum-class; z_};
.is-zenum {.x _; (KD.is-array x) ? {(x .^) == zenum-class}};
.both (.x, .y, .act)^{(is-zenum y) ? {Zenum (act [x.denum (), y.denum ()])} : {$!!.zenum-domain}};
.zenum-class [
    .*% 0;
    .## {(_^ .denum ()).##};
    .apply_ {$!!.zenum-apply};
    .denum {.z _^; .w (z & {_}); KD.ranked [z .*%, (w & {positive _}) + (w & {negative _})]};
    .+ {both [_^, _, (.a, .b)^{a + b}]};
    .- {both [_^, _, (.a, .b)^{a + (KD.opposite b)}]};
    .* {both [_^, _, (.a, .b)^{a * b}]};
    .negate {Zenum (KD.opposite (_^ .denum ()))};
    .conjugate {Zenum ((_^ .denum ()).conjugate ())};
    .uprank {.s _; .d ((_^ .denum ()).uprank s); (KD.is-denum d) ? {Zenum d} : {d}};
    .toText {.z _^; “Zenum ” ((z & {_}) | [.*% (z .*%);])};
  ];
.Zenum {.a _; ((KD.grain-of a) .> 0) ? {Zenum (Denum a)} : {(KD.is-array a) ? {
  .w (a & {_}); .r ((a .*%) $! {0});
  ((all-ints w) ? {KD.is-count r}) ? {
    (r = 0) ? {$!!.zenum-rank-domain} : {
      ((2 ** r) .> 1000000) ? {(2 ** r) [0]} : {resolved [r, w]}}
  } : {$!!.invalid-zenum}
  } : {$!!.invalid-zenum}}};

```
## Construction

`Zenum x` takes what `Denum x` takes, at any positive rank, and its children may
be negative. A child sits at the address it has in a Denum. The first half of
the addresses are the positive ends and the second half are the negative ends,
so a third child at rank 2 is taken from the first.

```
; “” (Zenum [.*% 2; 3, -4])
# “Zenum [.*% 2; 3, -4]”
; “” (Zenum [.*% 2; 1, 2, 3])
# “Zenum [.*% 2; -2, 2]”
; “” (Zenum [.*% 2; 1, -2, -3])
# “Zenum [.*% 2; 4, -2]”
; “” (Zenum [.*% 2; 5])
# “Zenum [.*% 2; 5, 0]”
; [(Zenum [.*% 3;]).*%, (Zenum [.*% 3;]).#]
# [3, 4]
; [Zenum 0c0113, Zenum (Denum 0c0113), Zenum (Zenum [.*% 2; 1, 1])] & {_ = (Zenum [.*% 2; 1, 1])}
# [<>, <>, <>]
```

Rank zero has no ends to cancel, so it is refused, and so is a child that is not
an Integer. A rank too large to hold is refused as `uprank` refuses it.

```
; [Zenum [3, 1], Zenum (Denum [3, 1]), Zenum []]
# [$!!.zenum-rank-domain, $!!.zenum-rank-domain, $!!.zenum-rank-domain]
; [Zenum [.*% 1; 1/2], Zenum [.*% 1; “x”], Zenum [.*% 1.5; 1], Zenum 5, Zenum <>]
# [$!!.invalid-zenum, $!!.invalid-zenum, $!!.invalid-zenum, $!!.invalid-zenum, $!!.invalid-zenum]
; Zenum [.*% 40; 1]
# $!.size-budget 1099511627776
```

## What a Zenum keeps

It keeps a Denum's Diaphoric reading, and forgets how many pairs were cancelled.
Below, every row of up to six loads of 0, 1 or 2 is read both ways, at ranks 1, 2
and 3, and none differ.

```
.pairs ([0, 1, 2] &|& [0, 1, 2]);
.fours ((pairs &|& pairs) & {(_ .0) + (_ .1)});
.sixes (((pairs |& {(_ .0) .> (_ .1)}) &|& fours) & {(_ .0) + (_ .1)});
.differ (.r, .ws)^{(ws |& {.x (_ | [.*% r;]); (((Zenum x) & {_}) = (Denum x).####).!}).#};
; [pairs.#, fours.#, sixes.#]
# [9, 81, 243]
; [1, 2, 3] & {[differ [_, pairs], differ [_, fours], differ [_, sixes]]}
# [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
; [Denum [.*% 1; 1, 1], Denum [.*% 1; 0, 0]] & {[_ .##, (Zenum _) & {_}]}
# [[2, [0]], [0, [0]]]
```

`.denum ()` answers the smallest Denum that reads as the Zenum. Its Size is the
Zenum's Size, the sum of the children with their signs dropped.

```
; .z (Zenum [.*% 2; 3, -4]);
; “” (z.denum ())
# “Denum [.*% 2; 3, 0, 0, 4]”
; [z.#, z.##, (z.denum ()).##, (Zenum (z.denum ())) = z]
# [2, 7, 7, <>]
```

Two Zenums are equal when their children are. There is nothing else to compare.

```
; (Zenum [.*% 1; 5, 3]) = (Zenum [.*% 1; 2])
# <>
; (Zenum [.*% 1; 2]) = (Zenum [.*% 2; 2])
# ()
```

## Arithmetic

Negative children need no care: `-` is defined, and `.negate ()` answers the
opposite. Rank 1 is the Integers, and rank 2 is the complex numbers.

```
; .a (Zenum [.*% 2; 3, -4]); .b (Zenum [.*% 2; 1, 2]);
; [“” (a + b), “” (a - b), “” (a * b)]
# [“Zenum [.*% 2; 4, -2]”, “Zenum [.*% 2; 2, -6]”, “Zenum [.*% 2; 11, 2]”]
; [“” (a.negate ()), “” (a.conjugate ())]
# [“Zenum [.*% 2; -3, 4]”, “Zenum [.*% 2; 3, 4]”]
; “” ((Zenum [.*% 1; -3]) * (Zenum [.*% 1; 5]))
# “Zenum [.*% 1; -15]”
```

`uprank` moves each child to its axis at the higher rank. It does not add zeros
at the end. `+`, `-` and `*` uprank the lower of two ranks first, as a Denum does.

```
; “” (b.uprank 3)
# “Zenum [.*% 3; 1, 0, 2, 0]”
; “” (a + (Zenum [.*% 1; 5]))
# “Zenum [.*% 2; 8, -4]”
; [b.uprank 1, b.uprank 21]
# [$!!.denum-rank-domain, $!.size-budget 2097152]
```

**Cancelling before or after makes no difference.** The sum, the difference and
the product of two Denums read as those of their Zenums, whatever pairs the
Denums still hold. All 256 pairs of rank-2 Denums with loads of 0 or 1 agree, and
so do all 256 products of two rank-4 units with a balanced pair added to each.

```
.bits ([0, 1] &|& [0, 1]);
.ds ((bits &|& bits) & {Denum (((_ .0) + (_ .1)) | [.*% 2;])});
.agree (.x, .y, .act)^{(Zenum (act [x, y])) = (act [Zenum x, Zenum y])};
.fails (.xs, .act)^{((xs &|& xs) |& (.x, .y)^{(agree [x, y, act]).!}).#};
; [(ds &|& ds).#, fails [ds, (.x, .y)^{x + y}], fails [ds, (.x, .y)^{x * y}]]
# [256, 0, 0]
; ((ds &|& ds) |& (.x, .y)^{((Zenum (x + (KD.opposite y))) = ((Zenum x) - (Zenum y))).!}).#
# 0
.extra (Denum [.*% 4; 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1]);
.upto {.n _; (n = 0) ? {[]} : {(upto ((n - 1).#)) + [(n - 1).#]}};
.us ((upto 16) & {(Denum (((_ [0]) + [1]) | [.*% 4;])) + extra});
; [(us &|& us).#, fails [us, (.x, .y)^{x * y}]]
# [256, 0]
```

**Size.** A Zenum times its conjugate is the sum of its squares, on the first
axis. That sum multiplies through rank 4. At rank 5 it does not, and a product can
be zero when neither factor is (spec a14/01b).

```
; .q (Zenum [.*% 3; 1, -2, 3, -4]);
; “” (q * (q.conjugate ()))
# “Zenum [.*% 3; 30, 0, 0, 0]”
.squares {KD.load_sum (_ & {_ * _})};
; .x (Zenum [.*% 4; 1, -2, 0, 3, 1, 0, -1, 2]); .y (Zenum [.*% 4; 2, 1, -1, 0, 3, -2, 1, 1]);
; [(squares x) * (squares y), squares (x * y)]
# [420, 420]
; .x (Zenum ([0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1] | [.*% 5;]));
; .y (Zenum ((6 [0]) + [1] + (24 [0]) + [1] | [.*% 5;]));
; [squares x, squares y, squares (x * y)]
# [2, 2, 0]
```

## What a Zenum refuses

A Zenum is not applied. In a Denum the next child lands at the address its number
of children gives, and a Zenum has forgotten that number: two Denums with the same
reading can read differently after the same Apply. Add a Zenum instead.

```
; .d (Denum [.*% 2; 1, 2]); .e (d + (Denum 0c));
; [d.####, e.####, (d 5).####, (e 5).####]
# [[1, 2], [1, 2], [-4, 2], [6, 2]]
; (Zenum d) 5
# $!!.zenum-apply
; “” ((Zenum d) + (Zenum [.*% 2; 5]))
# “Zenum [.*% 2; 6, 2]”
```

It combines only with another Zenum. Write `Zenum d` to bring a Denum in.

```
; .z (Zenum [.*% 2; 1, 2]);
; [z + 1, z * (Denum 0c01), z - (Denum 0c01), (Denum 0c01) + z]
# [$!!.zenum-domain, $!!.zenum-domain, $!!.zenum-domain, $!!.denum-rank-domain]
