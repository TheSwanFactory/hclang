# No one move is two boosts

[Two boosts](../two-boosts.md) shows that the split octonions refuse one move,
`(w * x) * r`, for the two numbers that regrouping gives. This page asks the
same of **every** two numbers. HC settles each step, for whole numbers of any
size.

## 1. What is asked

Boost along `e` by `u = a + be`, and then along `f` by `v = c + df`. Suppose two
numbers `p` and `q` do both at once, up to some multiple `k` that is not 0:

```text
(p * x) * q = k * two(x)        for x = 1, e, f and g
```

`two(x)` is what the two boosts make of `x`. In a boost the part along the step
is not 0, and is smaller than the part along 1. So `a`, `b`, `c`, `d`,
`a*a - b*b` and `c*c - d*d` are not 0.

```hc
; .Bits <0b0.<>>;
; .tally (.xs, .x)^{(xs |& {_ = x}).#};
; .value {(tally [_, 0b0]) - (tally [_, 0b1])};
; .floor3 [0b000, 0b001, 0b010, 0b011, 0b100, 0b101, 0b110, 0b111];
; .Sum {[.total 0; .apply_ {@total (total + _);}]};
; .sum {(_ | (Sum ())).total};
; .product (.law, .labels, .us, .vs)^{
  .all ((labels |&| us) &|& (labels |&| vs));
  labels & {.d _; sum (all & (.p, .q)^{
    ((p .0 +^ (q .0)) = d) ? {(p .1 * (q .1)) * (((law [p .0, q .0]) = 0b1) ? {-1} : {1})} : {0}
  })}
};
; .order (.x, .y)^{((x .1 +& (y .2)) +^ (x .0 +& (y .2))) +^ (x .0 +& (y .1))};
; .three (.x, .y)^{(((x .2 +& (x .1)) +& (y .0)) +^ ((x .2 +& (y .1)) +& (x .0))) +^ ((y .2 +& (x .1)) +& (x .0))};
; .grouped (.x, .y)^{(order [x, y]) +^ (three [x, y])};
; .times (.x, .y)^{product [grouped, floor3, x, y]};
; .boost (.u, .x)^{times [times [u, x], u]};
; .two (.u, .v, .x)^{boost [v, boost [u, x]]};
; .rest [1, 0, 0, 0, 0, 0, 0, 0]; .e [0, 1, 0, 0, 0, 0, 0, 0];
; .f [0, 0, 1, 0, 0, 0, 0, 0]; .g [0, 0, 0, 0, 1, 0, 0, 0];
; two [[2, 1, 0, 0, 0, 0, 0, 0], [2, 0, 1, 0, 0, 0, 0, 0], g]
# [0, 0, 0, 0, 9, 0, 0, 0]
```

## 2. Undoing `q`

Let `bar` turn every axis but the first about. The **size** of `x` is
`x * bar(x)`, which lands on the axis of 1. Three facts hold for every two
numbers: sizes multiply, multiplying by `bar(y)` undoes multiplying by `y` up to
the size of `y`, and `bar` of a product is the product of the bars in the other
order.

```hc
; .bar {.x _; [x .0, -(x .1), -(x .2), -(x .3), -(x .4), -(x .5), -(x .6), -(x .7)]};
; .size {(times [_, bar _]) .0};
; .scaled (.n, .x)^{x & {n * _}};
; {.x ([as, bs, cs, ds, es, fs, gs, hs] & {value _});
  (times [x, bar x]) = (scaled [size x, rest])
} ?~ (.as Bits, .bs Bits, .cs Bits, .ds Bits, .es Bits, .fs Bits, .gs Bits, .hs Bits)
# <>
; {.x ([as, bs, cs, ds, es, fs, gs, hs] & {value _}); .y ([is, js, ks, ls, ms, ns, os, ps] & {value _});
  (size (times [x, y])) = ((size x) * (size y))
} ?~ (.as Bits, .bs Bits, .cs Bits, .ds Bits, .es Bits, .fs Bits, .gs Bits, .hs Bits, .is Bits, .js Bits, .ks Bits, .ls Bits, .ms Bits, .ns Bits, .os Bits, .ps Bits)
# <>
; {.x ([as, bs, cs, ds, es, fs, gs, hs] & {value _}); .y ([is, js, ks, ls, ms, ns, os, ps] & {value _});
  (times [times [x, y], bar y]) = (scaled [size y, x])
} ?~ (.as Bits, .bs Bits, .cs Bits, .ds Bits, .es Bits, .fs Bits, .gs Bits, .hs Bits, .is Bits, .js Bits, .ks Bits, .ls Bits, .ms Bits, .ns Bits, .os Bits, .ps Bits)
# <>
; {.x ([as, bs, cs, ds, es, fs, gs, hs] & {value _}); .y ([is, js, ks, ls, ms, ns, os, ps] & {value _});
  (bar (times [x, y])) = (times [bar y, bar x])
} ?~ (.as Bits, .bs Bits, .cs Bits, .ds Bits, .es Bits, .fs Bits, .gs Bits, .hs Bits, .is Bits, .js Bits, .ks Bits, .ls Bits, .ms Bits, .ns Bits, .os Bits, .ps Bits)
# <>
```

Take `x = 1`. Then `p * q = k * two(1)`. The size of `two(1)` is the size of `u`
squared times the size of `v` squared, which is not 0. So the size of `q` is not
0 either.

Write `m` for `bar(q)`, and multiply both sides of section 1 by it on the right:

```text
size(q) * p         = k * (two(1) * m)
size(q) * (p * x)   = k * (two(x) * m)
```

Multiply the first by `x`, and compare. **`p` is gone**, and what is left has
only `m` in it:

```text
(two(1) * m) * x = two(x) * m        for x = e, f and g
```

## 3. Solving for `m`

Call the left side less the right side `miss(x)`. It has to be 0. It is eight
sums of the eight parts of `m`, so parts of `m` can be found by adding multiples
of those sums, as one solves any linear equations.

```hc
; .less (.x, .y)^{(x |&| y) & (.s, .t)^{s - t}};
; .miss (.u, .v, .m, .x)^{less [times [times [two [u, v, rest], m], x], times [two [u, v, x], m]]};
; .against (.xs, .ys)^{sum ((xs |&| ys) & (.x, .y)^{x * y})};
```

`against` adds the multiples. The first claim finds the four parts of `m` on the
axes `1`, `e`, `f` and `ef`. It needs all three of `e`, `f` and `g`. The second
finds the other four from `f` alone.

```hc
; {
  .a (value as); .b (value bs); .c (value cs); .d (value ds);
  .r ((a * a) + (b * b)); .n ((a * a) - (b * b)); .t ((c * c) + (d * d)); .s ((c * c) - (d * d));
  .u [a, b, 0, 0, 0, 0, 0, 0]; .v [c, 0, d, 0, 0, 0, 0, 0]; .m ([is, js, ks, ls, ms, ns, os, ps] & {value _});
  .of-e (miss [u, v, m, e]); .of-f (miss [u, v, m, f]); .of-g (miss [u, v, m, g]);
  .parts [of-e .0, of-f .0, of-f .2, of-g .7]; .k (((2 * (d * (b * b))) * n) * (s * s));
  [
    against [[((a * b) * d) * s, c * (((a * a) * t) + (2 * ((b * d) * (b * d)))), -((d * r) * t), ((a * b) * c) * s], parts],
    against [[(d * (b * b)) * s, -(((a * b) * c) * s), 2 * (((a * b) * d) * s), -((c * (b * b)) * s)], parts],
    against [[-(((a * b) * c) * s), -(d * (((b * b) * t) + (2 * ((a * c) * (a * c))))), 2 * ((c * (d * d)) * r), -(((a * b) * d) * s)], parts],
    against [[(c * (b * b)) * s, ((a * b) * d) * s, 0, -((d * (b * b)) * s)], parts]
  ] = [k * (m .0), k * (m .1), k * (m .2), k * (m .3)]
} ?~ (.as Bits, .bs Bits, .cs Bits, .ds Bits, .is Bits, .js Bits, .ks Bits, .ls Bits, .ms Bits, .ns Bits, .os Bits, .ps Bits)
# <>
; {
  .a (value as); .b (value bs); .c (value cs); .d (value ds);
  .r ((a * a) + (b * b)); .n ((a * a) - (b * b)); .t ((c * c) + (d * d)); .s ((c * c) - (d * d));
  .u [a, b, 0, 0, 0, 0, 0, 0]; .v [c, 0, d, 0, 0, 0, 0, 0]; .m ([is, js, ks, ls, ms, ns, os, ps] & {value _});
  .of-f (miss [u, v, m, f]);
  .parts [of-f .4, of-f .5, of-f .6, of-f .7]; .k (((2 * a) * n) * (s * s));
  [
    against [[2 * ((a * c) * d), 0, -(a * t), -(b * s)], parts],
    against [[0, 2 * ((a * c) * d), b * s, a * t], parts],
    against [[-(a * t), -(b * s), 2 * ((a * c) * d), 0], parts],
    against [[b * s, a * t, 0, 2 * ((a * c) * d)], parts]
  ] = [k * (m .4), k * (m .5), k * (m .6), k * (m .7)]
} ?~ (.as Bits, .bs Bits, .cs Bits, .ds Bits, .is Bits, .js Bits, .ks Bits, .ls Bits, .ms Bits, .ns Bits, .os Bits, .ps Bits)
# <>
```

Every `miss` is 0, so each part of `m` times its `k` is 0. Those are
`2 * d*b*b * n * s*s` and `2 * a * n * s*s`, and section 1 says that no factor
of them is 0. So every part of `m` is 0. Then `q` is 0, and its size is 0, which
section 2 refuses.

**No two numbers `p` and `q` do both boosts as `(p * x) * q`.**

## 4. The other grouping

Suppose `p * (x * q)` did it instead. Take `bar` of both sides, which reverses
each product:

```text
(bar(q) * bar(x)) * bar(p) = k * bar(two(x))
```

And `bar` of two boosts is two boosts, by `bar(u)` and `bar(v)`:

```hc
; {.a (value is); .b (value js); .c (value ks); .d (value ls);
  .u [a, b, 0, 0, 0, 0, 0, 0]; .v [c, 0, d, 0, 0, 0, 0, 0]; .x ([as, bs, cs, ds, es, fs, gs, hs] & {value _});
  (bar (two [u, v, x])) = (two [bar u, bar v, bar x])
} ?~ (.as Bits, .bs Bits, .cs Bits, .ds Bits, .es Bits, .fs Bits, .gs Bits, .hs Bits, .is Bits, .js Bits, .ks Bits, .ls Bits)
# <>
```

`bar(x)` is `x` or `-x` for each of `1`, `e`, `f` and `g`, and the sign is on
both sides. So `bar(q)` and `bar(p)` answer the question of section 1, for the
boosts `a - be` and `c - df`. Section 3 has just refused that for every two
boosts.

**However it is grouped, no one move is two boosts.** The numbers here are
whole. Fractions change nothing, since `k` takes up what they are multiplied by.
