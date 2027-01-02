#!/usr/bin/env hc
```
A Zenum is a Denum with its balanced pairs cancelled: one Integer for each axis,
written `Zenum [.*% r; x, y]` (spec a14). A Denum of rank r keeps both ends of
each axis, and so holds `2 ** r` Counts. A Zenum of rank r keeps only the
difference, and so holds `2 ** (r - 1)` Integers: one at rank 1, two at rank 2.

`+`, `-` and `*` are the Denum's own. `.denum ()` answers the smallest Denum that
reads as the Zenum, the Denum operation runs on that, and its reading is the
answer. So a Zenum has no second product, and it multiplies under whatever sign
rule its Denum does.

A Zenum that was read from a Denum keeps that Denum, and `.#+` answers it. So the
pairs it cancelled are not lost. The Denum is private, and it is no part of the
Zenum's value: two Zenums with equal children, rank and rule are equal, wherever
they were read from.
```
.denum-class ((0b.#+) .^);
.is-count {_ ~ (0.<>)};
.is-array {_ ~ ([].<>)};
.is-int {_ ~ ((0 - 1).<>)};
.is-denum {.x _; (is-array x) ? {(x .^) == denum-class}};
.rows-bits {.g (((_.<>).*%) $! {0}); (is-count g) ? {g .> 0}};
.is-zenum {.x _; (is-array x) ? {(x .^) == zenum-class}};
.positive {.x _; (x .> 0) ? {x.#} : {0}};
.negative {.x _; (x .< 0) ? {(0 - x).#} : {0}};
```
`stated` answers a value's own sign rule in a list, which is empty for the
default. `denum-at` builds a Denum from loads, a rank and such a list.
```
.stated {((_ && {_}) |& {(_ .0) = .*-}) & {_ .1}};
.properties (.r, .p)^{(p.# = 0) ? {[.*% r;]} : {[.*% r; .*- (p .0);]}};
.denum-at (.w, .r, .p)^{.d_ (w | (properties [r, p])); .d_.^ denum-class; d_};
```
A Denum holds only Counts. So signed children are read as two Denums, the
positive ones and the negative ones, and the second reading is taken from the
first. Each answer is an Integer, whatever was written.
```
.reading (.r, .w)^{
  .plus (denum-at [w & {positive _}, r, []]); .minus (denum-at [w & {negative _}, r, []]);
  ((plus.####) |&| (minus.####)) & {(_ .0) - (_ .1)}};
```
A write can change a Zenum under a name, and nothing checks it then. So `sound`
asks whether a Zenum is still one: an Integer for each axis. `ruled` checks a rule,
as the Denum does, and answers it as the Denum states it. `.checked ()` asks both,
and everything that reads a Zenum begins with it.
```
.sound {.z _; .w (z & {_}); .r (z .*%); ((is-count r) ? {r .> 0}) ? {
  (w.# = (2 ** ((r - 1).#))) ? {((w |& {(is-int _).!}).#) = 0}}};
.ruled (.r, .p)^{(p.# = 0) ? {p} : {
  .d ((denum-at [[], r, []]).with-rule (p .0)); (is-denum d) ? {stated d} : {d}}};
.zenum-at (.w, .r, .p, .from)^{.z_ (w | (properties [r, p])); .z_.^ zenum-class;
  (from.# = 0) ? {z_} : {.z_._source (from .0); z_}};
.signed {(_.####) & {_ - 0}};
.read-from (.d, .from)^{(is-denum d) ? {
  .r (d .*%); (r = 0) ? {$!!.zenum-rank-domain} : {
    ((2 ** r) .> 1000000) ? {(2 ** r) [0]} : {zenum-at [signed d, r, stated d, from]}}} : {d}};
.from-array {.a _; .w (a & {_}); .r ((a .*%) $! {0});
  (((w |& {(is-int _).!}).# = 0) ? {is-count r}) ? {
    (r = 0) ? {$!!.zenum-rank-domain} : {
      ((2 ** r) .> 1000000) ? {(2 ** r) [0]} : {
        .p (ruled [r, stated a]);
        (is-array p) ? {zenum-at [reading [r, w], r, p, []]} : {p}}}
  } : {$!!.invalid-zenum}};
.from-denum {.d _; .p (ruled [d .*%, stated d]); (is-array p) ? {
  ((stated d) = p) ? {read-from [d, [d]]} : {
    .e (denum-at [d & {_}, d .*%, p]); read-from [e, [e]]}} : {p}};
```
The result of an operation was read from no Denum that anyone wrote, so it keeps
none. `smallest` is the Denum that an operation runs on.
```
.smallest {.z (_.checked ()); (is-zenum z) ? {.w (z & {_});
  denum-at [(w & {positive _}) + (w & {negative _}), z .*%, stated z]} : {z}};
.both (.x, .y, .act)^{(is-zenum y) ? {read-from [act [x.denum (), y.denum ()], []]} : {$!!.zenum-domain}};
.zenum-class [
    .*% 0;
    .## {(_^ .denum ()).##};
    .apply_ {$!!.zenum-apply};
    .denum {smallest _^};
    # This, with its rule as the Denum states it, or why it is no Zenum.
    .checked {.z _^; .d (source $! {()}); (sound z).! ? {$!!.invalid-zenum} : {
      .p (ruled [z .*%, stated z]); (is-array p).! ? {p} : {
        (p = (stated z)) ? {z} : {zenum-at [z & {_}, z .*%, p, (is-denum d) ? {[d]} : {[]}]}}}};
    # The Denum this was read from, under the rule this now has. Without one, the
    # smallest Denum that reads as this. So too if a write has changed this, and
    # that Denum no longer reads as it.
    .#+ {.z _^; .e (z.denum ()); .d (source $! {()}); ((is-denum e) ? {is-denum d}).! ? {e} : {
      (((d .*%) = (z .*%)) ? {(signed d) = (z & {_})}).! ? {e} : {
        ((stated d) = (stated e)) ? {d} : {denum-at [d & {_}, d .*%, stated e]}}}};
    .+ {both [_^, _, (.a, .b)^{a + b}]};
    .- {.y _; (is-zenum y) ? {_^ + (y.negate ())} : {$!!.zenum-domain}};
    .* {both [_^, _, (.a, .b)^{a * b}]};
    .negate {.d (_^ .denum ()); (is-denum d) ? {zenum-at [(signed d) & {0 - _}, d .*%, stated d, []]} : {d}};
    .conjugate {read-from [(_^ .denum ()).conjugate (), []]};
    .uprank {read-from [(_^ .denum ()).uprank _, []]};
    # The rule this multiplies under, and the two ways to supply one.
    .*- {(_^ .denum ()).*-};
    .with-rule {.t _; .z _^; .d (source $! {()}); read-from [(z.denum ()).with-rule t, (is-denum d) ? {[d]} : {[]}]};
    .uprank-with-rule {read-from [(_^ .denum ()).uprank-with-rule _, []]};
    .toText {.z _^; “Zenum ” ((z & {_}) | (properties [z .*%, stated z]))};
  ];
```
`Zenum x` reads a row of bits or a Denum, and keeps the Denum. It also takes an
array of Integers that states a rank.
```
.Zenum {.a _; (is-zenum a) ? {a.checked ()} : {(is-denum a) ? {from-denum a} : {
  (rows-bits a) ? {from-denum (a.#+)} : {(is-array a) ? {from-array a} : {$!!.invalid-zenum}}}}};

```
## Construction

`Zenum x` takes what `Denum x` takes, at any positive rank, and its children may
be negative. A child sits at the address it has in a Denum. The first half of
the addresses are the positive ends and the second half are the negative ends,
so a third child at rank 2 is taken from the first.

```
; KD <- './hc/denum.hc'; .Denum KD.Denum;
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
; .pairs ([0, 1, 2] &|& [0, 1, 2]);
; .fours ((pairs &|& pairs) & {(_ .0) + (_ .1)});
; .sixes (((pairs |& {(_ .0) .> (_ .1)}) &|& fours) & {(_ .0) + (_ .1)});
; .differ (.r, .ws)^{(ws |& {.x (_ | [.*% r;]); (((Zenum x) & {_}) = (Denum x).####).!}).#};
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

Two Zenums are equal when their rank, rule and children are, wherever they were
read from.

```
; (Zenum [.*% 1; 5, 3]) = (Zenum [.*% 1; 2])
# <>
; (Zenum [.*% 1; 2]) = (Zenum [.*% 2; 2])
# ()
```

## The Denum it was read from

`.#-` reads any Frame as a Zenum, as `Zenum` does. `.#+` goes back: it answers the
Denum that the Zenum was read from, with every pair that was cancelled. That is
not the smallest Denum, which `.denum ()` answers.

```
; .d (Denum [.*% 2; 4, 4, 1, 0]); .z (d.#-);
; [“” z, “” (z.#+), “” (z.denum ())]
# [“Zenum [.*% 2; 3, 4]”, “Denum [.*% 2; 4, 4, 1, 0]”, “Denum [.*% 2; 3, 4, 0, 0]”]
; .e (Denum [.*% 2; 3, 4]);
; [(d.#-) = (e.#-), d = e, d.##, e.##, (d.#-).##, ((d.#-).#+) = ((e.#-).#+)]
# [<>, (), 9, 7, 7, ()]
; “” (0c0113.#-.#+)
# “Denum [.*% 2; 1, 2, 0, 1]”
```

It answers that Denum as it was then. A later write to the name that held it does
not show here. A Zenum written as an array was read from no Denum, and neither was
the answer of an operation. Those answer the smallest Denum, as `.denum ()` does.

```
; .w_ d; .y (w_.#-); w_ 100; [“” w_, “” (y.#+)]
# [“Denum [.*% 2; 4, 4, 1, 0, 100]”, “Denum [.*% 2; 4, 4, 1, 0]”]
; [(Zenum [.*% 2; 3, 4]).#+, (z + z).#+, (z.negate ()).#+] & {“” _}
# [“Denum [.*% 2; 3, 4, 0, 0]”, “Denum [.*% 2; 6, 8, 0, 0]”, “Denum [.*% 2; 0, 0, 3, 4]”]
; [z, z + z, z * z, z.with-rule [.*% 3; 1, 1, 1, 1]] & {((_.#+).#-) = _}
# [<>, <>, <>, <>]
```

A write under a name may change a Zenum. Then the Denum that it was read from no
longer reads as it, and `.#+` answers the smallest one that does. So `(z.#+).#-` is
always z. What is no Zenum after a write is refused by everything that reads it.

```
; .v_ z; .v_.0 8; [“” (v_.#+), ((v_.#+).#-) = v_, “” (z.#+)]
# [“Denum [.*% 2; 8, 4, 0, 0]”, <>, “Denum [.*% 2; 4, 4, 1, 0]”]
; .h_ z; .h_.0 (1/2); .t_ z; .t_.*% 3;
; [h_.#+, h_ * z, z + h_, h_.negate (), Zenum h_, h_.#=, t_.#+]
# [$!!.invalid-zenum, $!!.invalid-zenum, $!!.invalid-zenum, $!!.invalid-zenum, $!!.invalid-zenum, $!!.invalid-zenum, $!!.invalid-zenum]
; [([.*% 20; 1].#+).#-, ([.*% 20; 1].#+).#=]
# [$!.size-budget 1048576, $!.size-budget 1048576]
```

## Another sign rule

A Zenum has a sign rule, `.*-`, as its Denum has. The default makes rank 2 the
complex numbers, where the square of (0, 1) is (-1, 0). With `split` it is (1, 0).

```
; .split (Zenum [.*% 3; 1, 1, 1, 1]); .s (z.with-rule split);
; [z.*-, s.*-, s, s.#+, z.#+] & {“” _}
# [“Zenum [.*% 3; 1, 1, 1, -1]”, “Zenum [.*% 3; 1, 1, 1, 1]”, “Zenum [.*% 2; .*- [.*% 3; 1, 1, 1, 1]; 3, 4]”, “Denum [.*% 2; .*- [.*% 3; 1, 1, 1, 1]; 4, 4, 1, 0]”, “Denum [.*% 2; 4, 4, 1, 0]”]
; [(z * z) & {_}, (s * s) & {_}, z = s, z * s, (s.with-rule (z.*-)) = z]
# [[-7, 24], [25, 24], (), $!!.sign-rule-mismatch, <>]
; [s.uprank 3, “” (s * (Zenum [.*% 1; -2])), (Zenum [.*% 2; .*- split; 3, 4]) = s]
# [$!!.sign-rule-uprank, “Zenum [.*% 2; .*- [.*% 3; 1, 1, 1, 1]; -6, -8]”, <>]
```

The rule decides what a Zenum times its conjugate is. Under `split` it is a
difference of squares. Under `space`, at rank 3, it is the square of the first
coordinate less the squares of the other three.

```
; .space (Zenum [.*% 5; 1, 1, 1, 1, 1, 1, 1, -1, 1, -1, 1, 1, 1, 1, -1, 1]);
; .four (Zenum [.*% 3; 7, 2, 3, 5]);
; [s, four, four.with-rule space] & {(_ * (_.conjugate ())) & {_}}
# [[-7, 0], [87, 0, 0, 0], [11, 0, 0, 0]]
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
so do their products under `split`. So do all 256 products of two rank-4 units with
a balanced pair added to each.

```
; .bits ([0, 1] &|& [0, 1]);
; .ds ((bits &|& bits) & {Denum (((_ .0) + (_ .1)) | [.*% 2;])});
; .agree (.x, .y, .act)^{(Zenum (act [x, y])) = (act [Zenum x, Zenum y])};
; .fails (.xs, .act)^{((xs &|& xs) |& (.x, .y)^{(agree [x, y, act]).!}).#};
; .ss (ds & {_.with-rule split});
; [(ds &|& ds).#, fails [ds, (.x, .y)^{x + y}], fails [ds, (.x, .y)^{x * y}], fails [ss, (.x, .y)^{x * y}]]
# [256, 0, 0, 0]
; ((ds &|& ds) |& (.x, .y)^{((Zenum (x + (KD.opposite y))) = ((Zenum x) - (Zenum y))).!}).#
# 0
; .extra (Denum [.*% 4; 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1]);
; .upto {.n _; (n = 0) ? {[]} : {(upto ((n - 1).#)) + [(n - 1).#]}};
; .us ((upto 16) & {(Denum (((_ [0]) + [1]) | [.*% 4;])) + extra});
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
; .squares {KD.load_sum (_ & {_ * _})};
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
