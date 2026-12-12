# Frames and Denums — fixed-rank arithmetic

The HC class in [denum.hc](../../hc/denum.hc) implements the
[002.11 contract](https://nightly.quilttest.com/b/protology/packages/math/shtuka/tree/d6ca099d1df8ddf6288366d0954800d5b6c5a94ec2a58b1b70e72e853dec9bfb/issues/002-arithmetic-laws-as-observables-of-frame-composition/002.11-Grok-Locked-Contract.md).

## Observations

- .# reads occurrence Count on ordinary Frames, stored Count on Denums.
- .## reads ordinary recursive positive terminal Size; Denums read the sum
  of numerical loads, floored at one, directly and when nested.
- .### constructs the raw Denum. A genuine Denum reconstructs its full
  Count, rank and loads. An ordinary empty Frame and scalar Count zero
  observe Count 0, Size 1, and the rank-zero empty shadow.
- .#### on a positive-rank Denum reads the first half of its loads minus
  the second half, component by component.

## Receiving state

Denum [C, r, loads] constructs a Denum. Denum [C, loads] is the rank-zero
form. Rank zero has unrestricted Count and raw arity; legacy Apply wraps
by arity, advancing full Count. Positive rank 1–5 fixes width N=2^r,
normalizes the phase-zero empty seed to N zeros, and requires phase C<N.
Apply deposits a Frame's Size at C and advances modulo N.

## Arithmetic

Natural + concatenates and natural * takes the left-major numerical tensor
of canonical positional Denum loads; noncanonical pairs refuse. Ordinary
array * constructs one joint relation per immediate Cart encounter,
retaining both participants and occurrence paths. It supports passive
finite arrays and intrinsic Count tallies; other weighted domains need
further constructive realization. Numeric scalar arithmetic is unchanged.

At equal positive rank + merges corresponding loads and adds phases
modulo N. * routes numerical products through the existing BSP kernel
and multiplies phases modulo N. Zero and one include their receiving phase.
Mixed ranks refuse, even at zero. Rank conversion is excluded.

Legacy unranked geometric helpers, subtraction, conjugation and division
remain compatibility operations; ranked subtraction, conjugation and
division refuse. No new public named arithmetic operator is introduced.
Cart and Zip still pair immediate children. Weighted leaf enumeration
uses the Size terminal plane, distinct from immediate raw load iteration.
