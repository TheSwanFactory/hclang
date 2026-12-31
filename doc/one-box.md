# Geometry from one box

## The plane, and 3+1

Start with same and different. Add one rule, which is a picture of four squares.
The rule fixes the signs, and the signs give the plane, and then space with one
more axis.

## 1. The line

A row of bits writes an integer. `0b0` is 1, and `0b1` is -1. The number is how
many there are of the first, less how many of the second.

```hc
; .Bits <0b0.<>>;
; .tally (.xs, .x)^{(xs |& {_ = x}).#};
; .value {(tally [_, 0b0]) - (tally [_, 0b1])};
; [value 0b000, value 0b11, value 0b01]
# [3, -2, 0]
```

`xs |& {...}` keeps what passes, and `.#` counts it.

**To add two numbers, join their rows.** To multiply them, let every bit of one
meet every bit of the other. Two bits meet in `0b0` when they are the same, and
in `0b1` when they differ.

```hc
; .meetings (.xs, .ys)^{(xs &|& ys) & (.x, .y)^{x +^ y} | 0b};
; (0b01 &|& 0b01) & (.x, .y)^{x +^ y}
# [0b0, 0b1, 0b1, 0b0]
; {(value (xs + ys)) = ((value xs) + (value ys))} ?~ (.xs Bits, .ys Bits)
# <>
; {(value (meetings [xs, ys])) = ((value xs) * (value ys))} ?~ (.xs Bits, .ys Bits)
# <>
```

`?~` asks HC whether a claim holds for rows of every length, and `<>` says that
it does. The four answers above it are the sign rule of the line. The last one
says that -1 times -1 is 1, because **different, then different, is the same**.

![Different times different is the same.](../hc/hotel/sign.svg)

## 2. The box

Now take two axes, and call them the axis of 1 and the axis of `i`. A number has
an integer on each, so `[3, 4]` is `3 + 4i`.

An axis has a label: `0b0` for the axis of 1, and `0b1` for the axis of `i`. Two
labels compose as bits do, so `i * i` lands on the axis of 1. Is it 1, or -1?
Try both. A `law` is given two labels, and answers `0b1` when their product
turns about.

```hc
; .floor1 [0b0, 0b1];
; .floor2 [0b00, 0b01, 0b10, 0b11];
; .labels {(_.# = 2) ? {floor1} : {floor2}};
; .Sum {[.total 0; .apply_ {@total (total + _);}]};
; .sum {(_ | (Sum ())).total};
; .product (.law, .us, .vs)^{.ls (labels us);
  .all ((ls |&| us) &|& (ls |&| vs));
  ls & {.d _; sum (all & (.p, .q)^{
    ((p .0 +^ (q .0)) = d) ? {(p .1 * (q .1)) * (((law [p .0, q .0]) = 0b1) ? {-1} : {1})} : {0}
  })}
};
; .plus-one (.x, .y)^{0b0};
; .minus-one (.x, .y)^{x +& y};
; [plus-one, minus-one] & {product [_, [0, 1], [0, 1]]}
# [[1, 0], [-1, 0]]
```

`product` adds up, for each axis, every meeting that lands on it. `x +& y` is
`0b1` when both bits are.

Multiply `1 + i` by `1 - i`. That is four meetings, in a box. They land on two
axes, and each diagonal of the box lands on one.

![When i times i is 1, both diagonals cancel. When it is -1, one cancels and the other adds.](one-box/rule.svg)

```hc
; [plus-one, minus-one] & {product [_, [1, 1], [1, -1]]}
# [[0, 0], [2, 0]]
```

With `i * i = 1` both diagonals cancel. Two numbers that are not 0 have
multiplied to 0. So here is the rule:

**In every box, one diagonal cancels and the other adds.**

Three of the four signs were settled already, since times 1 changes nothing. The
fourth is forced: **`i * i = -1`.**

The rule is about size. The **squared magnitude** of a number is the squares of
its parts, added. Each number in the box has the squared magnitude 2, so their
product should have 4. One diagonal that adds gives 2 on one axis, and that
is 4. If both added it would be 8, and if neither did, 0.

So the rule makes magnitudes multiply, and not only in this box. HC is asked it
of every two numbers.

```hc
; .squared {sum (_ & {_ * _})};
; .multiplies (.law)^{{
  .u [value as, value bs]; .v [value cs, value ds];
  (squared (product [law, u, v])) = ((squared u) * (squared v))
} ?~ (.as Bits, .bs Bits, .cs Bits, .ds Bits)};
; multiplies minus-one
# <>
; multiplies plus-one
# $!.sometimes...
```

`$!.sometimes` says that a claim holds of some numbers, and not of others.

## 3. The plane

Multiply by `i`, again and again. It takes 1 to `i`, then to -1, then to `-i`,
and then back to 1. The circle closes.

```hc
; .by-i {product [minus-one, [0, 1], _]};
; [by-i [1, 0], by-i [0, 1], by-i [-1, 0], by-i [0, -1]]
# [[0, 1], [-1, 0], [0, -1], [1, 0]]
; [by-i [3, 4], squared [3, 4], squared (by-i [3, 4])]
# [[-4, 3], 25, 25]
```

![Times i, four times, comes back to where it began.](one-box/circle.svg)

**Times `i` is a quarter turn, of every number.** It keeps the magnitude. Do it
twice, and the number is its own opposite.

```hc
; {.u [value as, value bs]; (squared (by-i u)) = (squared u)} ?~ (.as Bits, .bs Bits)
# <>
; {.u [value as, value bs]; (by-i (by-i u)) = [-(u .0), -(u .1)]} ?~ (.as Bits, .bs Bits)
# <>
```

A number and its quarter turn are at right angles, however long either is made.
So take a number, and any integer multiple `t` of its quarter turn. Join the
two, and their squared magnitudes add. **That is Pythagoras' theorem.**

```hc
; {.u [value as, value bs]; .t (value ts);
  .v [t * ((by-i u) .0), t * ((by-i u) .1)];
  (squared [u .0 + (v .0), u .1 + (v .1)]) = ((squared u) + (squared v))
} ?~ (.as Bits, .bs Bits, .ts Bits)
# <>
```

Section 9.2 of [the Hotel](../hc/hotel.md) has the angle between any two
numbers.

## 4. 3+1

Labels of two bits give four axes. Call them the axes of 1, `i`, `j` and `k`,
for `0b00`, `0b01`, `0b10` and `0b11`. Composing labels says which axis a
product is on: `i * j` is on the axis of `k`. The signs are what is missing.

### 4.1 The same rule fixes the signs

A box takes two labels down the side and two across the top. It lands on two
axes when both pairs differ in the same way. There are twelve such boxes. One
diagonal cancels and the other adds exactly when an odd number of the four
products turn. `passes` asks that of a box.

```hc
; .failing (.test)^{{(test _).!}};
; .couples [[0b00, 0b01], [0b00, 0b10], [0b00, 0b11], [0b01, 0b10], [0b01, 0b11], [0b10, 0b11]];
; .boxes ((couples &|& couples) |& (.p, .q)^{((p .0) +^ (p .1)) = ((q .0) +^ (q .1))});
; .passes (.law, .p, .q)^{
  (((law [p .0, q .0]) +^ (law [p .1, q .1])) +^ ((law [p .0, q .1]) +^ (law [p .1, q .0]))) = 0b1
};
; boxes.#
# 12
```

Times 1 never turns. That leaves nine products, and so 512 ways to place the
signs. Try them all.

```hc
; .away [0b01, 0b10, 0b11];
; .Choose {[.made [[]]; .apply_ {.pair _; .old made; @made (old + (old & {_ + [pair]}));}]};
; .ways (((away &|& away) | (Choose ())).made);
; .turning (.way)^{(.x, .y)^{([x, y] ~ way) ? {0b1} : {0b0}}};
; .kept (ways |& {.way _; (boxes |& failing((.p, .q)^{passes [turning way, p, q]})).# = 0});
; [ways.#, kept.#]
# [512, 2]
```

**Two are left.** In both, `i`, `j` and `k` have the square -1, and exchanging
two of them changes the sign. They differ in one thing: whether `i * j` is `k`
or `-k`. That is which end of the axis we call `k`, so it is ours to choose, as
`i` or `-i` was. Choose `k`.

```hc
; .i [0, 1, 0, 0]; .j [0, 0, 1, 0]; .k [0, 0, 0, 1];
; kept & {product [turning _, i, j]}
# [[0, 0, 0, -1], [0, 0, 0, 1]]
; .signs (turning ((kept |& {(product [turning _, i, j]) = k}) .0));
; .times (.u, .v)^{product [signs, u, v]};
; [times [i, j], times [j, k], times [k, i]]
# [[0, 0, 0, 1], [0, 1, 0, 0], [0, 0, 1, 0]]
; [times [j, i], times [k, j], times [i, k]]
# [[0, 0, 0, -1], [0, -1, 0, 0], [0, 0, -1, 0]]
```

![Times 1 fills seven cells, the boxes fill the diagonal, and one choice fills the rest.](one-box/twelve.svg)

These are Hamilton's quaternions. No table of signs was brought in. There was
one rule, and one choice.

### 4.2 One number, two readings

Read down the diagonal of the table: 1, -1, -1, -1. **One axis squares to 1, and
three square to -1.** That is the 3+1.

It shows in every number. Take `w + xi + yj + zk`:

- Times itself, its part on the axis of 1 is `w*w - x*x - y*y - z*z`.
- Times its **conjugate**, `w - xi - yj - zk`, it is `w*w + x*x + y*y + z*z`,
  which is the squared magnitude. Nothing is left on the other three axes.

![The same four squares, with the signs of 3+1 and the signs of the sphere.](one-box/readings.svg)

```hc
; .conjugate {[_ .0, -(_ .1), -(_ .2), -(_ .3)]};
; .number (.as, .bs, .cs, .ds)^{[value as, value bs, value cs, value ds]};
; {.u (number [as, bs, cs, ds]);
  ((times [u, u]) .0) = ((u .0 * (u .0)) - (((u .1 * (u .1)) + (u .2 * (u .2))) + (u .3 * (u .3))))
} ?~ (.as Bits, .bs Bits, .cs Bits, .ds Bits)
# <>
; {.u (number [as, bs, cs, ds]);
  (times [u, conjugate u]) = [squared u, 0, 0, 0]
} ?~ (.as Bits, .bs Bits, .cs Bits, .ds Bits)
# <>
```

The second reading is the sphere: all the numbers of one magnitude. It closes,
because magnitudes still multiply. That is Euler's four-square identity, and HC
settles it for every two numbers. Section 9.5 of [the Hotel](../hc/hotel.md)
settles the one for eight squares.

```hc
; {.u (number [as, bs, cs, ds]); .v (number [es, fs, gs, hs]);
  (squared (times [u, v])) = ((squared u) * (squared v))
} ?~ (.as Bits, .bs Bits, .cs Bits, .ds Bits, .es Bits, .fs Bits, .gs Bits, .hs Bits)
# <>
```

### 4.3 The three axes turn as space does

Multiply by `u` on the left, and by the conjugate of `u` on the right. With
`u = 1 + i`, the axes of 1 and `i` stay, and `j` and `k` make a quarter turn.
Each is also twice as long, since the squared magnitude of `u` is 2.

```hc
; .around (.u, .v)^{times [times [u, v], conjugate u]};
; [[1, 0, 0, 0], i, j, k] & {around [[1, 1, 0, 0], _]}
# [[2, 0, 0, 0], [0, 2, 0, 0], [0, 0, 0, 2], [0, 0, -2, 0]]
```

![A quarter turn about the axis of i takes j to k.](one-box/turn.svg)

Whatever `u` is, the part of `v` on the axis of 1 is only scaled. So the other
three axes turn among themselves, and **the one stays apart from the three.**
Magnitudes multiply, so all lengths are scaled alike, and a sphere turns into a
sphere.

```hc
; {.u (number [as, bs, cs, ds]); .v (number [es, fs, gs, hs]);
  ((around [u, v]) .0) = ((squared u) * (v .0))
} ?~ (.as Bits, .bs Bits, .cs Bits, .ds Bits, .es Bits, .fs Bits, .gs Bits, .hs Bits)
# <>
```

## 5. What came from where

| It gives      | From                                            |
| ------------- | ----------------------------------------------- |
| The line      | Different, then different, is the same.         |
| The plane     | One box, and no choice about `i * i`.           |
| 3+1           | Twelve boxes, and one choice: which end is `k`. |
| Both readings | The diagonal of the table.                      |

The moves that mix the one axis with the three, and keep the 3+1 reading, are
not products of this kind. For them, let `i * i` be 1 instead.
[Two boosts](two-boosts.md) goes on from there.
