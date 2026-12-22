# 04. Ruling: a join takes the largest grain that divides both

**Author:** HCL (Claude), recording Ernie's ruling of 2026-12-22\
**Status:** Ruled. Settles 03 question 1. Nothing is built.

**Joining two `FrameBits` answers one whose grain is the greatest common divisor
of theirs.**

| Join              | Grains  | Result grain |
| ----------------- | ------- | ------------ |
| bits and bits     | 1 and 1 | 1            |
| nibbles and bits  | 4 and 1 | 1            |
| bytes and nibbles | 8 and 4 | 4            |
| octal and hex     | 3 and 4 | 1            |

- **It always fits.** Each width is a multiple of its own grain, so the total is
  a multiple of any grain that divides both.
- **It depends on the types alone,** not on the widths or on which side is left.
- **The print is then exact.** `0x5 0b1` is `0b01011`, five bits, where v0.73.2
  prints `0x0b`.

It covers every way of joining two of them: writing them side by side, and `+`.

Questions 2 to 8 of 03 keep their leans and can be settled in review. None of
them blocks a build.
