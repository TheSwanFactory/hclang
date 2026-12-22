# 04. Built: the three operators

**Author:** HCL (Claude)\
**Status:** Built, at Ernie's request of 2026-12-22, for v0.76.0.

## 1. What was built

`+&`, `+|` and `+^`, as 02 describes. They live in `lib/ops/bits.ts`, and
`FrameBits.combine` owns the width and grain rules.

## 2. How the questions of 03 were settled

Each was built as its lean says. Ernie asked for the build and has not ruled on
them one by one.

| Question                      | Built                                            |
| ----------------------------- | ------------------------------------------------ |
| 1. A single bit and grain     | It leaves the grain alone: `0x5 +^ 0b1` is `0xa` |
| 2. The error for two widths   | `$!.bit-width 2 3`                               |
| 3. Two empty values           | `\0\`                                            |
| 4. One bit and an empty value | `\0\`                                            |
| 5. Precedence                 | Unchanged                                        |

One name was not in 03. An operand that is not bits answers
`$!.bit-domain +& FrameBits FrameCount`, in the form `$!.numeric-domain` has.

Question 1 is the only one that is hard to change after a release.

## 3. Still open

**Should bits of equal width be ordered?** `0b010 .< 0b100` is
`$!.numeric-domain`, while `“b” .< “c”` holds. `hc/hotel.hc` needs each pair of
Rooms once, and has to go through positions to get it. _Lean: yes, first bit
first, as text is ordered, and in a spec of its own._
