# Frames and Denums — fixed-rank arithmetic

The HC class in [denum.hc](../../hc/denum.hc) implements the
[002.11 contract](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/d6ca099d1df8ddf6288366d0954800d5b6c5a94ec2a58b1b70e72e853dec9bfb/issues/002-arithmetic-laws-as-observables-of-frame-composition/002.11-Grok-Locked-Contract.md).

## Observations

- .# reads occurrence Count. A Denum stores no Count: its Count is its number of
  children (#623).
- .## reads ordinary recursive positive terminal Size; Denums read the sum of
  numerical loads, directly and when nested. At rank zero that sum is floored at
  one. At a positive rank it is not: a ranked Denum of zero has the Size 0
  ([a33/12d](../../spec/a33-shannons-hotel/12d-Ternary-the-denum-fixed.md)). The
  rule is not the Denum's alone. Any frame that states a positive rank, `.*%`,
  may declare a Size of zero, and Size adds, so a list of such children has the
  Size 0. An empty frame still has the Size 1 ([LANGUAGE](../LANGUAGE.md)).
- .### constructs the raw Denum. A genuine Denum reconstructs its rank and
  children. An ordinary Frame answers the rank-zero Denum of its children's
  Sizes; an ordinary empty Frame and scalar Count zero observe Count 0, Size 1,
  and the empty Denum. A router of 2 ** r channels answers the rank-r Denum of
  its routed children's Sizes, in routing order.
- .#### on a positive-rank Denum reads the first half of its loads minus the
  second half, component by component.

## Reading a Xorridor

`Denum` also reads Bits at their grain
([a33/11](../../spec/a33-shannons-hotel/11-Ternary-a-diaphoric-number-is-a-reading.md)).
The rank is the grain, and the load at an address is the number of pieces that
spell it: `Denum 0c0113` is `Denum [.*% 2; 1, 2, 0, 1]`. The same bits at
another grain have another Denum. A Denum is unresolved. Its Natural reading is
`.##`, the number of entries, and its Diaphoric reading is `.####`, with the two
ends of each axis cancelled. A Xorridor with no entries reads 0: `(Denum 0b).##`
is `0`, and so is the `.##` of any product with it.

A Denum applied to a type is cast to it
([a34](../../spec/a34-a-value-applied-to-a-type-is-cast.md)): it is answered
when it has that type, and any other type answers `$!.cast-domain`. `uprank` is
no cast.

## Zenums

A Zenum is a Denum with the two ends of each axis cancelled, one Integer for
each axis ([zenum.hc](../../hc/zenum.hc),
[a14](../../spec/a14-zenum/06-Ternary-zenum-ruled-and-built.md)). `Zenum x`
holds what `(Denum x).####` answers, and `.#-` is the same reading of any frame.
Each operation runs the Denum's own on the smallest Denum with that reading, so
there is one product. A Zenum has no Apply, because the address of a next child
is part of what it forgets.

A Zenum read from a Denum holds that Denum in a private field, and `.#+` answers
it
([a14/10b](../../spec/a14-zenum/10b-State-immutable-backing-and-specialized-observations.md)).
`=` skips private fields, so what a Zenum was read from is no part of its value.
Binding a value never copies it and a write never shows through another binding,
so the Denum stays as it was read. An operation's answer holds none, so no
history builds up, and its `.#+` is the smallest Denum that reads as it. So
`.#+` answers for every Zenum, and `(z.#+).#-` is z.

## Anums

An Anum is the square of a length and a direction ([anum.hc](../../hc/anum.hc)).
Its children are its shares, `±x²/Σx²` for each axis, which are exact and do not
change with the length of the ray. `.squared` is the size. The ray is a private
Zenum. Shares alone could not multiply, since the cross terms need the
coordinates, so `*` multiplies the rays as Zenums and then corrects the size:
`QR × Σw² / (Σu² × Σv²)` for rays u and v with product w. That holds under every
sign rule and at every rank. An Anum has no `+` and no division.

## The sign rule

`.*-` is a table of 1 and -1, one for each pair of axes, held as a Zenum of rank
2r - 1 for a number of rank r
([a14/09](../../spec/a14-zenum/09-State-numerical-observers-and-sign-rules.md)).
The sparse product asks it which end each pair of loads lands on. A value that
states none multiplies under the Cayley–Dickson rule, which is walked for each
pair that is used, so no table is built unless `.*-` is read. Reading it is slow
at high ranks: the table has `4 ** (r - 1)` signs.

The rule is a visible property, so `=` compares it. A constructor and
`.with-rule` drop a rule that says what the default says, so the two spellings
of the default are equal. Two values under different rules do not combine. Where
the ranks differ, the higher rule must extend the lower.

## Receiving state

A Denum is a child of its class (#623, F-023): `Denum x` answers the array x,
every child a Count, under `denum-class`, which supplies rank zero, `.*% 0`.
`Denum [.*% r; a, b, c]` states rank r, any Count. Each child is the load at its
address; a ranked Denum's child at position i adds to address i mod N, N = 2 **
r, so any number of children is valid and its phase is its Count mod N. Rank
zero declares no cycle: the array is the cycle, and Apply appends the Frame's
Size as a new child. At a positive rank Apply appends too, so the new load lands
at the phase's address and the phase advances modulo N. Only binary cycles are
expressible. `=` compares children, so two Denums with the same loads by address
but different children are not equal.

## Arithmetic

Natural + concatenates and natural * takes the left-major numerical tensor of
rank-zero Denum loads. Ordinary array * constructs one joint relation per
immediate Cart encounter, retaining both participants and occurrence paths. It
supports passive finite arrays and intrinsic Count tallies; other weighted
domains need further constructive realization. Numeric scalar arithmetic is
unchanged.

At equal positive rank + merges corresponding loads and * routes numerical
products through the existing BSP kernel. A result has no Apply history, so it
is written as one load per address, at phase zero; the operands' phases do not
reach it. A sum's load total is the sum of the totals and a product's the
product, which is what the retired 002.11 phase laws recorded.

Two different positive ranks combine at the higher one: `+` and `*` uprank the
lower Denum first. `d.uprank s` answers a ranked Denum at the higher rank s. An
entry of rank r is r bits, the first for the end and the rest for the axis, and
upranking gives it ID for the axis bits it lacks. So the load at address i moves
to address i times 2 ** (s - r), zeroes fill the rest, and no load is lost. Rank
is a property of the Denum and no part of its type, so this is a method that
answers a new Denum; it is what a33/11a calls the cast. A lower rank refuses,
and so does rank zero. Rank zero has no ends, so it refuses a ranked Denum in
`+` and `*`. This replaces the 002.11 rule that rank conversion is excluded
([a33/11a](../../spec/a33-shannons-hotel/11a-Ternary-adding-casts-to-the-larger-grain.md)).

`.conjugate ()` on a positive rank exchanges the two ends of every axis but the
first: the loads at addresses 0 and N / 2 stay, and every other load changes
places with the one N / 2 away. At rank one it changes nothing, and at rank zero
it refuses. Subtraction refuses on Denums; add the `opposite`. Division is
rank-zero only and deals the total Size into n loads, refusing at a positive
rank. No new public named arithmetic operator is introduced. Cart and Zip still
pair immediate children. Weighted leaf enumeration uses the Size terminal plane,
distinct from immediate raw load iteration.
