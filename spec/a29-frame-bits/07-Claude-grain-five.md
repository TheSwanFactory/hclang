# 07 (Claude): Grain five, spelled `0v`

Built for [#715](https://github.com/TheSwanFactory/hclang/issues/715), which
gives the spelling and the reason for it. The Hotel's rank 5, the sedenions, has
entries of 5 bits, and had no row to hold them.

## 1. What follows from the earlier rulings

`0v` adds a row to each table that `0c` is in, and no rule. Its digits are `0`
to `9` and then `a` to `v`. The grains are now 1, 2, 3, 4, 5 and 8, and the
greatest common divisor of any two is still one of them
([04](04-HCL-ruling-on-joins.md)). With 5 and any other it is 1.

`Denum` reads a row at its grain, so `hc/denum.hc` asks for this type too, and
`Denum 0v85` has rank 5 and 32 loads.

## 2. A piece with a digit

Code about claims asked whether a grain was at most 4. What it meant was that a
piece has a digit of its own, which a byte has not. `FrameBits.hasDigits` now
says that, so the next grain needs no change there.

## 3. Two limits of `?~`

A piece of grain 5 is one of 32, and two limits were too low for that.

1. **Cases.** A claim about two rows takes each pair of pieces: 32 * 32, and 33
   on the way to them, which is 1057 graphs. The limit was 600 and is 1100. At
   600, `(xs +^ ys) = (ys +^ xs)` was settled at grain 4 and not at grain 5.
2. **Examples.** 24 values of a type were tried, so no example held `0vo` or a
   later piece, and `{xs = 0vv}` was `$!.unsettled`. The limit is 40: the empty
   row, the 32 pieces, and a few rows of two.

A higher limit can settle a claim that was unsettled. The same cases are taken
in the same order, and then more, so it turns no `<>` into `()` and no `()` into
`<>`. One answer can be lost: a claim about names that no value can have is both
always and never so, and once both are shown it is `$!.unsettled`.

A claim about three rows of grain 5 is `$!.unsettled`, as it is at grain 4.

## 4. The Hotel

`hc/hotel.hc` and `doc/hotel-tutorial.md` do not use `0v` yet. They are being
rewritten on rows of Bits (a35/05), and rank 5 becomes a row there.
