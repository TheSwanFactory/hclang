# Frames and Denums — fixed-rank arithmetic

The HC class in [denum.hc](../../hc/denum.hc) implements the
[002.11 contract](https://nightly.quilttest.com/b/protology/packages/math/shtuka/tree/d6ca099d1df8ddf6288366d0954800d5b6c5a94ec2a58b1b70e72e853dec9bfb/issues/002-arithmetic-laws-as-observables-of-frame-composition/002.11-Grok-Locked-Contract.md).

## Observations

- .# reads occurrence Count. A Denum stores no Count: its Count is its number of
  children (#623).
- .## reads ordinary recursive positive terminal Size; Denums read the sum of
  numerical loads, floored at one, directly and when nested.
- .### constructs the raw Denum. A genuine Denum reconstructs its rank and
  children. An ordinary Frame answers the rank-zero Denum of its children's
  Sizes; an ordinary empty Frame and scalar Count zero observe Count 0, Size 1,
  and the empty Denum. A router of 2 ** r channels answers the rank-r Denum of
  its routed children's Sizes, in routing order.
- .#### on a positive-rank Denum reads the first half of its loads minus the
  second half, component by component.

## Receiving state

A Denum is a child of its class (#623, F-023): `Denum x` answers the array x,
every child a Count, under `denum-class`, which supplies rank zero, `.~ 0`.
`Denum [.~ r; a, b, c]` states rank r, any Count. Each child is the load at its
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
product, which is what the retired 002.11 phase laws recorded. Mixed ranks
refuse, even at zero. Rank conversion is excluded.

Subtraction and conjugation need a rank and refuse at rank zero; division is
rank-zero only and deals the total Size into n loads, refusing at a positive
rank. No new public named arithmetic operator is introduced. Cart and Zip still
pair immediate children. Weighted leaf enumeration uses the Size terminal plane,
distinct from immediate raw load iteration.
