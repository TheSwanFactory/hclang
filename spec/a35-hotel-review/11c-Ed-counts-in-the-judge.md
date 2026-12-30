# 11c. Counts in the judge, as built

**Author:** Ed (Claude Code), 2026-12-30\
**Status:** Built, as v0.97.3. This is step 3 of
[11](11-Ternary-a-row-is-built-from-bits.md), on top of
[11b](11b-Ed-concatenation-in-the-judge.md).

## 1. What is settled now

The definitions are those of `hc/hotel.hc`. Each claim was `$!.unsettled`, and
each is about rows of any length.

```hc
; .Bits <0b0.<>>;
; .cartesian (.xs, .ys)^{(xs &|& ys) & (.x, .y)^{x +^ y} | 0b};
; .tally (.xs, .x)^{(xs |& {_ = x}).#};
; .sides {[(tally [_, 0b0]), (tally [_, 0b1])]};
; .value {.s (sides _); (s .0) - (s .1)};
; .counted (.a, .b)^{[(a .0 * (b .0)) + (a .1 * (b .1)), (a .0 * (b .1)) + (a .1 * (b .0))]};
; [{(xs + ys).# = (xs.# + (ys.#))} ?~ (.xs Bits, .ys Bits), {(cartesian [xs, ys]).# = (xs.# * (ys.#))} ?~ (.xs Bits, .ys Bits)]
# [<>, <>]
; {.a (sides xs); .b (sides ys); (sides (xs + ys)) = [(a .0) + (b .0), (a .1) + (b .1)]} ?~ (.xs Bits, .ys Bits)
# <>
; [{(value (xs + ys.!)) = ((value xs) - (value ys))} ?~ (.xs Bits, .ys Bits), {(value (cartesian [xs, ys])) = ((value xs) * (value ys))} ?~ (.xs Bits, .ys Bits)]
# [<>, <>]
; {(sides (cartesian [xs, ys])) = (counted [sides xs, sides ys])} ?~ (.xs Bits, .ys Bits)
# <>
; {(sides (cartesian [zs, xs + ys])) = (sides ((cartesian [zs, xs]) + (cartesian [zs, ys])))} ?~ (.xs Bits, .ys Bits, .zs Bits)
# <>
; {(sides (cartesian [cartesian [xs, ys], zs])) = (sides (cartesian [xs, cartesian [ys, zs]]))} ?~ (.xs Bits, .ys Bits, .zs Bits)
# <>
```

So the laws of arithmetic are settled of every Denum of rank 1. The product
commutes, may be grouped either way, and distributes over a sum in both of its
rows. The sign rule needs no table up to 9.

## 2. How a count is held

**A count is a sum of products.** How often one piece occurs in one row is not
known, so it is a letter that stands for a whole number. Write `p` and `m` for
how often `0b0` and `0b1` occur in `xs`, and `q` and `n` for `ys`:

| Asked                             | Held as                 |
| --------------------------------- | ----------------------- |
| `xs.#`                            | `p + m`                 |
| `(xs + ys).#`                     | `p + m + q + n`         |
| `value xs`                        | `p - m`                 |
| `(sides (cartesian [xs, ys])) .0` | `p*q + m*n`             |
| `value (cartesian [xs, ys])`      | `p*q + m*n - p*n - m*q` |

Two counts are `=` for all rows when they are one sum of products. They are
never `=` when what is left of one less the other cannot be 0, as `p + m + 1`.
Otherwise it is asked on examples, as any open claim is.

This is the bookkeeping of 6.5, `counted`, done for any test and any grain. It
is section 4 of [11a](11a-Ed-the-denum-is-the-order-forgotten.md) too: the
letters of one row are its Denum, and a count can depend on nothing else.

## 3. An order that is not known

`cartesian [z, x + y]` goes through `x + y` once for each bit of `z`. It has the
pairs of `cartesian [z, x]` and of `cartesian [z, y]`, in another order. HC now
holds it as those pairs **in an order that is not known**. What does not depend
on the order is settled: its type, its opposite, and every count. The row is not
said to be `=` to any other, so the claim that 5.2 refuses is still refused.

## 4. What stays unsettled

- **`settle`.** `(settle (xs + (xs.!))) = (settle 0b)` is a claim about a fold
  that holds a nested list, and not about a count. So `settle` and `unmatched`
  stay counted in 6.2.1, 6.4.1 and wherever a claim uses them.
- **That a Denum is fixed by its two readings.** `p` and `m` follow from `p + m`
  and `p - m`. HC compares two sums, and does not solve for a letter.
- **`cartesian` of three rows, as rows.** Its Denum is settled, and its order is
  not.
- **Bytes,** and division of a count.

## 5. How it was checked

As in 11b. The sweep now asks random claims about counts and calls each that is
settled on real values, and none is contradicted.

**It did not find the one real mistake.** A type made only of laws lists no
value, and a sum over no values is 0, so every list of that type was said to
have no elements. A written control caught it. The sweep had no such type. It
has now, and finds that mistake when it is planted again.

Eighteen wrong rules were planted, that one among them. All eighteen were
caught: twelve by the sweep, and six only by a written test.

## 6. What this lets the file say

When this and 11b are in a release, steps 5 and 6 of `hc/hotel.hc` can ask each
of these with `?~`, of rows of any length. Only the claims of `settle` still
need `lower` and `cases`.
