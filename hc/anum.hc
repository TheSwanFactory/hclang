#!/usr/bin/env hc
```
An Anum is a size and a direction, kept apart and kept exact (spec a14). It is
written `Anum [.*% r; .squared q; x, y]`. The size is `.squared`, the square of the
length, because the length itself is often irrational. The direction is a ray: it
is given by any Zenum that points along it.

The children of an Anum are its shares. The share of an axis is the part of the
square that lies on it, with the sign of its coordinate. So the shares of (3, -4)
are 9/25 and -16/25, and the sizes of the shares always add to 1. Longer rays in
one direction have the same shares.

An Anum has no product of its own. It multiplies the two rays as Zenums, under
their sign rule, and reads the size off the result.
```
.zenum-class ((0b.#-) .^);
.is-count {_ ~ (0.<>)};
.is-array {_ ~ ([].<>)};
.is-rational {_ ~ ((1/2).<>)};
.is-zenum {.x _; (is-array x) ? {(x .^) == zenum-class}};
.is-anum {.x _; (is-array x) ? {(x .^) == anum-class}};
.stated (.x, .name)^{((x && {_}) |& {(_ .0) = name}) & {_ .1}};
.rule-of {stated [_, .*-]};
.properties (.r, .p)^{(p.# = 0) ? {[.*% r;]} : {[.*% r; .*- (p .0);]}};
.total {.w _; .acc [.t 0; .apply_ {@t ((_^ .t) + _)};]; (w | acc) .t};
.squares {total ((_ & {_}) & {_ * _})};
.size-of {.x _; (x .< 0) ? {0 - x} : {x}};
```
`common` is the greatest number that divides every coordinate a whole number of
times. It is defined for fractions too, so dividing by it always leaves the
smallest whole coordinates on the ray.
```
.gcd (.a, .b)^{(b = 0) ? {a} : {gcd [b, a %% b]}};
.common {.w _; .acc [.g 0; .apply_ {@g (gcd [_^ .g, size-of _])};]; (w | acc) .g};
.smallest {.w _; .g (common w); (g = 0) ? {w} : {w & {_ / g}}};
.zenum-at (.w, .r, .p)^{(w | (properties [r, p])).#-};
```
`root n` is the whole square root of a Count, rounded down.
```
.floor (.a, .b)^{((a - (a %% b)) / b).#};
.descend (.n, .x)^{.y (floor [x + (floor [n, x]), 2]); (y .>= x) ? {x} : {descend [n, y]}};
.root {.n _; (n .< 2) ? {n} : {descend [n, n]}};
```
`anum-at` builds the value from a size and a ray, and the shares are read from the
ray. A write can change an Anum under a name, and nothing checks it then. So
`sound` asks whether its rank, its size and its shares still agree with its ray. A
new size over the same ray is an Anum. A new share or rank is not: nothing says
which ray it means. The ray is private, as a Zenum's Denum is: two Anums
are equal when their rank, rule, size and shares are. Zero has no direction, so it
has no shares. `whole` writes a fraction that is a Count as
that Count.
```
.sized (.r, .p, .q)^{(p.# = 0) ? {[.*% r; .squared q;]} : {[.*% r; .*- (p .0); .squared q;]}};
.whole {.q _; ((q %% 1) = 0) ? {q (0.<>)} : {q}};
.share (.x, .s)^{(x .< 0) ? {(0 - (x * x)) / s} : {(x * x) / s}};
.anum-at (.q, .z)^{.a_ ((shares z) | (sized [z .*%, rule-of z, whole q]));
  .a_.^ anum-class; .a_._along z; a_};
.shares {.z _; .s (squares z); (s = 0) ? {[]} : {(z & {_}) & {share [_, s]}}};
.fits (.q, .z)^{((is-rational q) ? {q .>= 0}) ? {(q = 0) = ((squares z) = 0)}};
.sound (.a, .z)^{(((a .*%) = (z .*%)) ? {fits [a .squared, z]}) ? {(a & {_}) = (shares z)}};
.along-at (.q, .z)^{(is-zenum z) ? {anum-at [q, z]} : {z}};
```
The product of the sizes is right only when the rule preserves length, so it is
corrected by what the rays themselves did (spec a14/09 §4). A product that
vanishes is zero.
```
.product (.a, .b)^{.u (a.ray ()); .v (b.ray ()); .w ((is-zenum u) ? {(is-zenum v) ? {u * v} : {v}} : {u}); (is-zenum w) ? {.s (squares w);
  anum-at [(s = 0) ? {0} : {(((a .squared) * (b .squared)) * s) / ((squares u) * (squares v))}, w]} : {w}};
.along-with (.a, .act)^{.z (a.ray ()); (is-zenum z) ? {act z} : {z}};
.plane (.a, .act)^{along-with [a, {.z _; ((z .*%) = 2) ? {((a .squared) = 0) ? {$!!.anum-direction} : {
  .w (z & {_}); act [w .0, w .1]}} : {$!!.anum-rank-domain}}]};
.anum-class [
    .*% 0;
    .apply_ {$!!.anum-apply};
    # The Zenum this was read from, or any Zenum along it, under its own rule.
    .ray {.a _^; .z along; .p (rule-of a); (sound [a, z]) ? {((rule-of z) = p) ? {z} : {
      (p.# = 0) ? {zenum-at [z & {_}, z .*%, []]} : {z.with-rule (p .0)}}} : {$!!.invalid-anum}};
    # The Zenum with the smallest whole coordinates along it.
    .direction {.a _^; along-with [a, {.z _; ((a .squared) = 0) ? {$!!.anum-direction} : {
      zenum-at [smallest (z & {_}), z .*%, rule-of z]}}]};
    # The Zenum that this is the reading of, if its coordinates are whole.
    .#- {.a _^; along-with [a, {.z _; ((squares z) = (a .squared)) ? {z} : {
      .u (smallest (z & {_})); .k (whole ((a .squared) / (squares u)));
      .m ((is-count k) ? {root k} : {0});
      ((m * m) = k) ? {zenum-at [u & {_ * m}, z .*%, rule-of z]} : {$!!.anum-coordinates}}}]};
    .#+ {(_^ .#-).#+};
    .*- {((_^ .ray ()).*-)};
    .* {.x _; (is-anum x) ? {product [_^, x]} : {$!!.anum-domain}};
    .+ {$!!.anum-sum};
    .- {$!!.anum-sum};
    .negate {along-at [_^ .squared, (_^ .ray ()).negate ()]};
    .conjugate {along-at [_^ .squared, (_^ .ray ()).conjugate ()]};
    .uprank {along-at [_^ .squared, (_^ .ray ()).uprank _]};
    .with-rule {along-at [_^ .squared, (_^ .ray ()).with-rule _]};
    .uprank-with-rule {along-at [_^ .squared, (_^ .ray ()).uprank-with-rule _]};
    # [cos 2t, sin 2t], for the angle t of a direction in the plane.
    .doubled {plane [_^, (.x, .y)^{.s ((x * x) + (y * y)); [((x * x) - (y * y)) / s, (2 * (x * y)) / s]}]};
    # The place of the direction on the diamond |x| + |y| = 1, from 0 to 4.
    .phase {plane [_^, (.x, .y)^{.l ((size-of x) + (size-of y));
      (y .< 0) ? {(x .< 0) ? {2 - (y / l)} : {3 + (x / l)}} : {(x .< 0) ? {1 - (x / l)} : {
        (x = 0) ? {1} : {y / l}}}}]};
    .toText {.a _^; along-with [a, {.z _; “Anum ” ((smallest (z & {_})) | (sized [z .*%, rule-of z, a .squared]))}]};
  ];
```
`Anum x` reads whatever `Zenum x` reads, and takes `.squared` from it. An array that
states `.squared` gives the size and the direction separately, and its coordinates
may then be fractions.
```
.Scaled (.q, .z)^{(is-zenum z) ? {
  (fits [q, z]) ? {anum-at [q, z]} : {$!!.invalid-anum}} : {z}};
.Anum {.a _; (is-anum a) ? {
  along-with [a, {((rule-of a) = (rule-of _)) ? {a} : {anum-at [a .squared, _]}}]} : {
  .q ((is-array a) ? {stated [a, .squared]} : {[]});
  (q.# = 0) ? {.z (a.#-); (is-zenum z) ? {anum-at [squares z, z]} : {z}} : {
    .w (a & {_});
    (((w |& {(is-rational _).!}).#) = 0) ? {
      Scaled [q .0, zenum-at [smallest w, (a .*%) $! {0}, rule-of a]]} : {$!!.invalid-anum}}}};

```
## Construction

`Anum x` reads whatever `Zenum x` reads: an array of Integers that states a rank,
a Denum, a Zenum or a row of bits.

```
; “” (Anum [.*% 2; 6, -8])
# “Anum [.*% 2; .squared 100; 3, -4]”
; [(Anum [.*% 2; 3, -4]).squared, (Anum [.*% 2; 3, -4]) & {_}]
# [25, [9/25, -16/25]]
; [Anum 0c0113, Anum (0c0113.#+), Anum (0c0113.#-), 0c0113.#=] & {_ = (Anum [.*% 2; 1, 1])}
# [<>, <>, <>, <>]
```

`.squared` gives the size on its own. Then the coordinates are only a direction, so
they may be fractions, and two sets that point the same way give one Anum.

```
; “” (Anum [.*% 2; .squared 5; 1/2, 1])
# “Anum [.*% 2; .squared 5; 1, 2]”
; (Anum [.*% 2; .squared 100; 3, -4]) = (Anum [.*% 2; 6, -8])
# <>
; (Anum [.*% 2; .squared 100; 3, -4]) = (Anum [.*% 2; .squared 100; -3, 4])
# ()
```

Zero has the size 0 and no direction, and no other Anum has either.

```
; .o (Anum [.*% 2;]);
; [o.squared, o & {_}, o = (Anum [.*% 2; .squared 0;])]
# [0, [], <>]
; [o.direction (), o.phase (), o.doubled ()]
# [$!!.anum-direction, $!!.anum-direction, $!!.anum-direction]
; [Anum [.*% 2; .squared 0; 1, 0], Anum [.*% 2; .squared 1; 0, 0], Anum [.*% 2; .squared -1; 1, 0]]
# [$!!.invalid-anum, $!!.invalid-anum, $!!.invalid-anum]
; [Anum [.*% 2; .squared (2 ** 0.5); 1, 0], Anum [.*% 2; .squared 1; “x”], Anum 5, Anum [3, 4]]
# [$!!.invalid-anum, $!!.invalid-anum, $!!.invalid-zenum, $!!.zenum-rank-domain]
```

## What it was read from

`.#-` answers the Zenum that an Anum is the reading of, and `.#+` the Denum that
the Zenum was read from. Below, two Denums hold different counts. They cancel to
one Zenum and one Anum, which are equal, and each still answers its own Denum. An
Anum that was read from neither answers the smallest Denum.

```
; .d ([.*% 2; 4, 4, 1, 0].#+); .e ([.*% 2; 3, 4].#+);
; [d.##, e.##, d = e, (d.#-) = (e.#-), (d.#=) = (e.#=)]
# [9, 7, (), <>, <>]
; [“” ((d.#=).#-), “” ((d.#=).#+), “” ((e.#=).#+)]
# [“Zenum [.*% 2; 3, 4]”, “Denum [.*% 2; 4, 4, 1, 0]”, “Denum [.*% 2; 3, 4]”]
; “” ((Anum [.*% 2; 3, 4]).#+)
# “Denum [.*% 2; 3, 4, 0, 0]”
```

The size and the direction may be given separately, so the coordinates need not be
whole. Then there is no Zenum to answer. `.direction ()` always answers one that
points along it.

```
; .u (Anum [.*% 2; .squared 1; 1, 1]);
; [u.#-, u.#+, “” (u.direction ())]
# [$!!.anum-coordinates, $!!.anum-coordinates, “Zenum [.*% 2; 1, 1]”]
; [“” (u * u), “” ((u * u).#-)]
# [“Anum [.*% 2; .squared 1; 0, 1]”, “Zenum [.*% 2; 0, 1]”]
; “” ((Anum [.*% 2; .squared 100; 3, 4]).#-)
# “Zenum [.*% 2; 6, 8]”
```

A write under a name may change an Anum. A new size over the same ray is an Anum.
A new share is not, and neither is the size 0 over a ray, so those are refused
by everything that reads the Anum. Its rank is a constant, so it cannot be
written over.

```
; .l_ (Anum [.*% 2; 3, 4]); .l_.squared 100; [“” l_, “” (l_.#-)]
# [“Anum [.*% 2; .squared 100; 3, 4]”, “Zenum [.*% 2; 6, 8]”]
; .p_ (Anum [.*% 2; 3, 4]); .p_.0 1; .o_ (Anum [.*% 2; 3, 4]); .o_.squared 0;
; [p_, o_] & {[_ * _, _.#-, _.direction (), _.negate ()]}
# [[$!!.invalid-anum, $!!.invalid-anum, $!!.invalid-anum, $!!.invalid-anum], [$!!.invalid-anum, $!!.invalid-anum, $!!.invalid-anum, $!!.invalid-anum]]
; .r_ (Anum [.*% 2; 3, 4]); [.r_.*% 0]
# [$!.is-constant .*%]
; 1 + r_
# $!.denum-rank-domain
```

## Multiplication

Here u is an eighth of a turn, and eight of them are a whole turn. Its coordinates
are irrational, and nothing above was rounded.

```
; .u2 (u * u); .u4 (u2 * u2);
; [“” u4, “” (u4 * u4)]
# [“Anum [.*% 2; .squared 1; -1, 0]”, “Anum [.*% 2; .squared 1; 1, 0]”]
```

**Reading before or after makes no difference.** The product of two Anums reads
as the product of their Zenums, on all 81 pairs of nine planes and on all 64
pairs of eight values of rank 3. That holds under the default rule and two others.

```
; .Zenum {_.#-};
; .differ (.r, .p, .ws)^{.zs (ws & {.w _; zenum-at [w, r, p]});
    ((zs &|& zs) |& (.x, .y)^{((Anum (x * y)) = ((Anum x) * (Anum y))).!}).#};
; .threes [-1, 0, 2]; .planes ((threes &|& threes) & {[_ .0, _ .1]});
; .solids [[1, 2, -3, 4], [2, 0, -2, 4], [0, 3, 1, -1], [1, 1, 1, 1], [5, 0, 0, 0], [-1, 1, -1, 1], [1, -1, 0, 0], [0, 0, 0, 0]];
; .split (Zenum [.*% 3; 1, 1, 1, 1]);
; .space (Zenum [.*% 5; 1, 1, 1, 1, 1, 1, 1, -1, 1, -1, 1, 1, 1, 1, -1, 1]);
; [differ [2, [], planes], differ [2, [split], planes], differ [3, [], solids], differ [3, [space], solids]]
# [0, 0, 0, 0]
```

The sizes multiply under the default rule through rank 4. Under another rule, or at
rank 5, the product's own rays correct them.

```
; .c (Anum [.*% 2; 1, 1]); .s (c.with-rule split);
; [(c * c).squared, (s * s).squared, (s * (s.conjugate ())).squared]
# [4, 8, 0]
; .x (Anum (((3 [0]) + [1] + (6 [0]) + [1]) | [.*% 5;])); .y (Anum (((6 [0]) + [1] + (8 [0]) + [1]) | [.*% 5;])); .z (Anum (((6 [0]) + [1] + (8 [0]) + [-1]) | [.*% 5;]));
; [x.squared, y.squared, (x * y).squared, (x * z).squared]
# [2, 2, 8, 0]
```

`.negate ()`, `.conjugate ()` and `.uprank` change only the direction. An Anum has
no `+`: the size of a sum depends on the coordinates, which may be irrational. Add
the Zenums instead. It has no Apply, as a Zenum has none.

```
; .a (Anum [.*% 2; 3, -4]);
; [“” (a.negate ()), “” (a.conjugate ()), “” (a.uprank 3)]
# [“Anum [.*% 2; .squared 25; -3, 4]”, “Anum [.*% 2; .squared 25; 3, 4]”, “Anum [.*% 3; .squared 25; 3, 0, -4, 0]”]
; [a + a, a - a, a * 5, a 5]
# [$!!.anum-sum, $!!.anum-sum, $!!.anum-domain, $!!.anum-apply]
; “” (Anum ((a.#-) + (a.#-)))
# “Anum [.*% 2; .squared 100; 3, -4]”
```

## The angle

An angle is rarely rational, so an Anum does not store one. Two exact numbers
stand for it at rank 2. `.phase ()` goes from 0 to 4 as the direction goes round
once, so it puts directions in order. `.doubled ()` is the cosine and the sine of
twice the angle.

```
; [[1, 0], [2, 1], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [2, -1]] & {(Anum (_ | [.*% 2;])).phase ()}
# [0, 1/3, 1/2, 1, 3/2, 2, 5/2, 3, 7/2, 11/3]
; [(Anum [.*% 2; 3, 4]).doubled (), (Anum [.*% 2; 1, 1]).doubled ()]
# [[-7/25, 24/25], [0, 1]]
; (Anum [.*% 3; 3, 4]).phase ()
# $!!.anum-rank-domain
```

`hc/rotation.hc` answers the angle itself, in degrees and between two bounds.

```
; RT <- './hc/rotation.hc'; RF <- './hc/refinement.hc';
; RF.Bounds (RT.Angle [RT.Plane [1, 0, 0, 0], RT.Plane (((Anum [.*% 2; 6, 8]).direction ()).denum () & {_}), 7])
# [3375/64, 855/16]
