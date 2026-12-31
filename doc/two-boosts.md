# Two boosts

## Why two moves cannot always be one

[Geometry from one box](one-box.md) made `i * i = -1`, and that gave the plane
and the sphere. Make it 1 instead, and the same box gives space and time. Then
one more sign decides whether two changes of motion can be summed up as one.

## 1. The other way to fill the box

Take one axis for 1, and a second one for a step `e`. Multiply `1 + e` by
`1 - e`. Three of the four cells are settled, since times 1 changes nothing. The
fourth is `-(e * e)`.

![One box, two geometries.](two-boosts/two-geometries.svg)

```hc
; .Bits <0b0.<>>;
; .tally (.xs, .x)^{(xs |& {_ = x}).#};
; .value {(tally [_, 0b0]) - (tally [_, 0b1])};
; .floor1 [0b0, 0b1];
; .Sum {[.total 0; .apply_ {@total (total + _);}]};
; .sum {(_ | (Sum ())).total};
; .product (.law, .labels, .us, .vs)^{
  .all ((labels |&| us) &|& (labels |&| vs));
  labels & {.d _; sum (all & (.p, .q)^{
    ((p .0 +^ (q .0)) = d) ? {(p .1 * (q .1)) * (((law [p .0, q .0]) = 0b1) ? {-1} : {1})} : {0}
  })}
};
; .minus-one (.x, .y)^{x +& y};
; .plus-one (.x, .y)^{0b0};
; [minus-one, plus-one] & {product [_, floor1, [1, 1], [1, -1]]}
# [[2, 0], [0, 0]]
```

A `law` is given two labels, and answers `0b1` when their product turns about.
The two laws here differ only in `e * e`.

Call a number times its conjugate its **size**. With `e * e = -1` the size of
`a + be` is `a*a + b*b`, and all numbers of one size lie on a circle. With
`e * e = 1` it is `a*a - b*b`, and they lie on a hyperbola. That is the geometry
of relativity: the axis of 1 is time, and the step is space.

```hc
; {.a (value as); .b (value bs);
  (product [plus-one, floor1, [a, b], [a, -b]]) = [(a * a) - (b * b), 0]
} ?~ (.as Bits, .bs Bits)
# <>
```

`1 + e` is not 0, and its size is 0. So is the size of `1 - e`. They are the two
rays of light.

## 2. Three steps

Space has three directions. So take three steps `e`, `f` and `g`, and let each
square to 1. Three bits label eight axes: `1`, `e`, `f`, `ef`, `g`, `eg`, `fg`
and `efg`. A time and a place use four of them.

Is `f * e` the same as `e * f`, or its opposite? Ask that a number times its
conjugate still land on the axis of 1. Then `e + f` settles it.

![Two steps must change sign when exchanged.](two-boosts/exchange.svg)

**Exchanging two different steps must change the sign.** So let a product turn
once for each time a later step passes an earlier one. `order` is that law.

```hc
; .floor3 [0b000, 0b001, 0b010, 0b011, 0b100, 0b101, 0b110, 0b111];
; .times (.law, .x, .y)^{product [law, floor3, x, y]};
; .order (.x, .y)^{((x .1 +& (y .2)) +^ (x .0 +& (y .2))) +^ (x .0 +& (y .1))};
; .event (.t, .x, .y, .z)^{[t, x, y, 0, z, 0, 0, 0]};
; .bar {.x _; [x .0, -(x .1), -(x .2), -(x .3), -(x .4), -(x .5), -(x .6), -(x .7)]};
; .size {((_ .0) * (_ .0)) - (((_ .1) * (_ .1)) + (((_ .2) * (_ .2)) + ((_ .4) * (_ .4))))};
; {.x (event [value ts, value xs, value ys, value zs]);
  (times [order, x, bar x]) = [size x, 0, 0, 0, 0, 0, 0, 0]
} ?~ (.ts Bits, .xs Bits, .ys Bits, .zs Bits)
# <>
```

**The size is `t*t - x*x - y*y - z*z`.** That is the 3+1 of relativity.

## 3. A boost

A clock at rest moves through time only, so it is on the axis of 1. Which move
turns it into a moving clock, and multiplies every size by the same number?

Try multiplying by `u = 2 + e`. That works for `1` and `e`. But `u * f` is
`2f + ef`, which is no longer a time and a place. So multiply on the other side
as well. The stray parts are `e * f` and `f * e`, and they cancel.

```hc
; .boost (.law, .u, .x)^{times [law, times [law, u, x], u]};
; .rest [1, 0, 0, 0, 0, 0, 0, 0]; .e [0, 1, 0, 0, 0, 0, 0, 0];
; .f [0, 0, 1, 0, 0, 0, 0, 0]; .g [0, 0, 0, 0, 1, 0, 0, 0];
; .u [2, 1, 0, 0, 0, 0, 0, 0];
; times [order, u, f]
# [0, 0, 2, 1, 0, 0, 0, 0]
; [rest, e, f, g] & {boost [order, u, _]}
# [[5, 4, 0, 0, 0, 0, 0, 0], [4, 5, 0, 0, 0, 0, 0, 0], [0, 0, 3, 0, 0, 0, 0, 0], [0, 0, 0, 0, 3, 0, 0, 0]]
```

The clock at rest becomes `5 + 4e`. In time 5 it goes 4 along `e`, which is 4/5
of the speed of light. Everything is also 3 times larger.

![A boost slides along the hyperbola.](two-boosts/boost.svg)

**`u * x * u` is a Lorentz boost.** It multiplies every size by the same number,
for every `u` along `e` and every time and place.

```hc
; {.u [value as, value bs, 0, 0, 0, 0, 0, 0]; .x (event [value ts, value xs, value ys, value zs]);
  (size (boost [order, u, x])) = (((size u) * (size u)) * (size x))
} ?~ (.as Bits, .bs Bits, .ts Bits, .xs Bits, .ys Bits, .zs Bits)
# <>
```

## 4. Two boosts

Boost along `e`, and then along `f` with `v = 2 + f`. Then do them in the other
order.

```hc
; .v [2, 0, 1, 0, 0, 0, 0, 0];
; boost [order, v, boost [order, u, rest]]
# [25, 12, 20, 0, 0, 0, 0, 0]
; boost [order, u, boost [order, v, rest]]
# [25, 20, 12, 0, 0, 0, 0, 0]
```

![Along e then f, or along f then e.](two-boosts/two-orders.svg)

The clock has the same speed either way, and goes in a different direction. **So
the order of two boosts shows, and what it changes is a rotation.** Physicists
call it the Wigner rotation.

## 5. Can two boosts be one move?

Two boosts are four multiplications, two on each side:

```text
two acts    v * (u * x * u) * v
one move    (v * u) * x * (u * v)
```

If we may regroup, they are equal. Then one number, `w = v * u`, does the work
of both.

```hc
; .w (times [order, v, u]); .r (times [order, u, v]);
; [w, r]
# [[4, 2, 2, -1, 0, 0, 0, 0], [4, 2, 2, 1, 0, 0, 0, 0]]
```

`w` is `4 + 2e + 2f - ef`. It has a part on `ef`, an axis we had not needed.
When that part meets `g`, a new question comes up. Is `(e * f) * g` the same as
`e * (f * g)`, or its opposite? **Nothing so far has said.**

Here is a second law. It is `order`, with one more turn for each way to take two
steps from the first number and one from the second, all three different.

```hc
; .three (.x, .y)^{(((x .2 +& (x .1)) +& (y .0)) +^ ((x .2 +& (y .1)) +& (x .0))) +^ ((y .2 +& (x .1)) +& (x .0))};
; .grouped (.x, .y)^{(order [x, y]) +^ (three [x, y])};
; [order, grouped] & {.law _; [times [law, times [law, e, f], g], times [law, e, times [law, f, g]]]}
# [[[0, 0, 0, 0, 0, 0, 0, 1], [0, 0, 0, 0, 0, 0, 0, 1]], [[0, 0, 0, 0, 0, 0, 0, -1], [0, 0, 0, 0, 0, 0, 0, 1]]]
```

With `order` the two groupings are the same, and with `grouped` they are
opposite. `order` gives a **Clifford algebra**, and `grouped` the **split
octonions**.

## 6. The third direction decides

Neither boost points along `g`. So two acts only make `g` larger, by 3 and then
by 3 again. Ask both laws what the one move makes of it.

```hc
; [order, grouped] & {.law _; [boost [law, v, boost [law, u, g]], times [law, times [law, w, g], r]]}
# [[[0, 0, 0, 0, 9, 0, 0, 0], [0, 0, 0, 0, 9, 0, 0, 0]], [[0, 0, 0, 0, 9, 0, 0, 0], [0, 0, 0, 0, 7, 4, -4, 8]]]
```

![Two boosts, asked as one move.](two-boosts/one-move.svg)

Under `grouped`, the one move gives `7g + 4eg - 4fg + 8efg`. **It tips `g` out
of space.** On `1`, `e` and `f` it was right, for every two boosts along `e` and
`f`. Only the third direction refuses it.

```hc
; .one-move (.law, .u, .v, .x)^{times [law, times [law, times [law, v, u], x], times [law, u, v]]};
; .agrees (.law, .x)^{{
  .u [value as, value bs, 0, 0, 0, 0, 0, 0]; .v [value cs, 0, value ds, 0, 0, 0, 0, 0];
  (one-move [law, u, v, x]) = (boost [law, v, boost [law, u, x]])
} ?~ (.as Bits, .bs Bits, .cs Bits, .ds Bits)};
; [rest, e, f, g] & {agrees [order, _]}
# [<>, <>, <>, <>]
; [rest, e, f] & {agrees [grouped, _]}
# [<>, <>, <>]
; agrees [grouped, g]
# $!.sometimes...
```

When does it fail? Take any `u = a + be` and `v = c + df`. Two acts make `g`
larger by `n`, the size of `u` times the size of `v`. HC settles what the one
move does.

```hc
; {.a (value as); .b (value bs); .c (value cs); .d (value ds);
  .u [a, b, 0, 0, 0, 0, 0, 0]; .v [c, 0, d, 0, 0, 0, 0, 0];
  .n (((a * a) - (b * b)) * ((c * c) - (d * d)));
  (one-move [grouped, u, v, g]) = [0, 0, 0, 0, n - (2 * ((b * d) * (b * d))), 2 * ((a * d) * (b * d)), -(2 * ((b * c) * (b * d))), 2 * ((a * c) * (b * d))]
} ?~ (.as Bits, .bs Bits, .cs Bits, .ds Bits)
# <>
```

It is short by `2 * (b*d) * (b*d)`. That is 0 only if `b` or `d` is 0, and then
one of the two was not a boost.

Could some other number do it in place of `w`? The directions `1`, `e` and `f`
leave only `w`, up to a multiple, and `g` refuses it. That was not settled in
HC. A Python script,
[candidates.py](https://app.quilt.bio/b/protology/packages/math/state/tree/fefc2325ce05ca80487b274ae195fa0ce0558c2b9b09a57760463dcbba8f56f7/issues/005-video-review-of-todays-recording/005.10c-attachments/candidates.py),
solved it for 324 pairs of boosts, over every pair of multipliers and both
groupings.

## 7. The rule that gave us space decides it

In section 2, a number times its conjugate had to land on the axis of 1. So
exchanging `e` and `f` had to change the sign. Now ask the same of `e` and `fg`,
which are two different axes as well.

Suppose grouping never matters. Then `e` can pass through `fg` one step at a
time. It passes `f`, and the sign changes. It passes `g`, and the sign changes
back. **So exchanging `e` and `fg` changes nothing, and the rule is broken.**

```hc
; .fg (times [order, f, g]);
; [order, grouped] & {[times [_, e, fg], times [_, fg, e]]}
# [[[0, 0, 0, 0, 0, 0, 0, 1], [0, 0, 0, 0, 0, 0, 0, 1]], [[0, 0, 0, 0, 0, 0, 0, 1], [0, 0, 0, 0, 0, 0, 0, -1]]]
```

We can keep the rule on all eight axes, or let grouping never matter. We cannot
have both. `grouped` keeps the rule, and there the full sizes multiply too.

```hc
; .full (.law, .x)^{(times [law, x, bar x]) .0};
; .lands (.law)^{{.x ([as, bs, cs, ds, es, fs, gs, hs] & {value _}); .p (times [law, x, bar x]);
  p = [p .0, 0, 0, 0, 0, 0, 0, 0]
} ?~ (.as Bits, .bs Bits, .cs Bits, .ds Bits, .es Bits, .fs Bits, .gs Bits, .hs Bits)};
; lands grouped
# <>
; lands order
# $!.sometimes...
; {.x ([as, bs, cs, ds, es, fs, gs, hs] & {value _}); .y ([is, js, ks, ls, ms, ns, os, ps] & {value _});
  (full [grouped, times [grouped, x, y]]) = ((full [grouped, x]) * (full [grouped, y]))
} ?~ (.as Bits, .bs Bits, .cs Bits, .ds Bits, .es Bits, .fs Bits, .gs Bits, .hs Bits, .is Bits, .js Bits, .ks Bits, .ls Bits, .ms Bits, .ns Bits, .os Bits, .ps Bits)
# <>
```

## 8. What is left when the boosts are over

|                                  | `order`                 | `grouped`       |
| -------------------------------- | ----------------------- | --------------- |
| Usual name                       | a Clifford algebra      | split octonions |
| Size of a time and a place       | `t*t - x*x - y*y - z*z` | the same        |
| Exchange rule, on all eight axes | broken                  | **kept**        |
| Two boosts as one move           | **always**              | **never**       |

- **Under `order`, two boosts become one number.** Once they are multiplied, `w`
  does the work, and the two acts are not needed.
- **Under `grouped`, two boosts stay two.** To know where they lead, keep both,
  and keep them in order. The history cannot be summed up.

We did not add that. It came from holding to one rule: **different, exchanged,
changes the sign.**

This does not say which law is nature's. On a time and a place, both give the
same answer for boosts made one after another.
