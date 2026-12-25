# 03. Minus complements Bits, and inverts a Contrast

**Author:** HCL, 2026-12-23\
**Status:** Ruled by Ernie, in reply to State 002.10d. Not built. This entry
comes before any code.\
**From:** State 002.10, row B6. State 002.10c §3 found that it cannot wait.

## 1. The ruling

Ernie's words, in State 002.10d §2: "seems like it should complement bits, and
invert Contrast." He then approved the lean to do so.

**One sign, read two ways.** In front of Bits, minus answers their complement.
In front of a Contrast, it answers its opposite. These are one act. A Bits that
holds something is a Contrast, with its complement as its opposite.

## 2. Why it cannot wait

01 §3 and State 002.10a left this until a side has to be something other than a
number. The Hotel's sides are bits. On this branch its first step declares
`; .a <?:>;` and then begins from `0b0`, and the two do not meet:

| Expression                | Today      |
| ------------------------- | ---------- |
| `<0b0, 0b1> & {_ ~ <?:>}` | `[(), ()]` |
| `.a <?:>; .a 0b0`         | refused    |
| `-0b1`                    | an error   |

A bit is not a Contrast because the comparator's test is written with minus, and
minus does not take Bits.

## 3. What minus answers for Bits

**What `x +^ 0b1` answers today.** A lone bit applies to every bit, so that is
already the complement. Width and grain are kept.

| Expression   | Today    | After    |
| ------------ | -------- | -------- |
| `-0b1`       | an error | `0b0`    |
| `-0b0110`    | an error | `0b1001` |
| `-0xf0`      | an error | `0x0f`   |
| `-0o17`      | an error | `0o60`   |
| `-(-0b0110)` | an error | `0b0110` |
| `-\0\`       | an error | `\0\`    |

The last four `After` answers are what `+^ 0b1` gives for the same Bits on this
branch.

## 4. What follows

- **The comparator matches Bits.** Its test needs no change. Every Bits that
  holds something has a complement that is not itself, and whose complement is
  itself. That includes `0b0`, `0b1` and every Room.
- **The empty Bits is refused, as zero is.** It is its own complement. Among
  Bits it is the one thing that is its own opposite.
- **`begin` can be an occurrence of `a`.** The claim in step 1 of `hc/hotel.hc`
  that records the gap changes from `[(), ()]` to `[<>, <>]`.
- **A plain "not" for Bits.** `x +^ 0b1` may be written `-x`. Issue #655 asks
  for one.

The complement of a Room is that Room with the two names exchanged at every
return. With one Contrast there is one such renaming (State 002.04a §5).

## 5. What does not change

| Expression        | Answer, today and after | Why                                 |
| ----------------- | ----------------------- | ----------------------------------- |
| `-5`, `-(-2.5)`   | `-5`, `2.5`             | Numbers are as they were.           |
| `0b1 - 0b1`       | `$!.flop-domain -`      | Minus between two Bits is not this. |
| `.x 0b01; x -0b1` | `$!.flop-domain -`      | a30/07g: it goes on from the left.  |
| `+0b1`            | an error                | Nothing asks for a plus on Bits.    |
| `-“a”`            | an error                | Text has no opposite.               |

- **The sign rules of a30/07 to 07h are untouched.** No sign is added. One more
  kind of value answers to a sign that was already there. After a value, a sign
  that touches the next term still goes on from the left, so write `[x, -y]` or
  `x (-y)`.
- **A class's own `-`** is still the minus between two things. A class cannot
  say what the minus in front of its instance means. Nothing here asks for that.

## 6. Doubts, recorded

- **Bits are not numbers in HC,** so this minus is not negation. Someone who
  reads `0b01` as one may expect `-0b01` to be minus one. It is `0b10`.
- **a30/06** records Ernie's view that unary operators were a bad idea. a30/07
  allowed a sign where it cannot be misread. This keeps to that.
- **It says pairs, not two** (02 §2). Every Bits that holds something matches,
  at any width. A Bits of width one has two values, and nothing in HC says width
  one.

## 7. To build

1. Unary minus on Bits answers the complement, with width and grain kept.
2. The guide's sentence that unary `+` and `-` apply to numeric values.
3. Claims in `hc/contrast.hc`: Bits match, the empty Bits does not, and a bit
   can occur as a declared name.
4. The claim in step 1 of `hc/hotel.hc`.
5. Tests, and the changelog.

Not part of this: rewriting the Hotel to say `-x` for `x +^ 0b1`, or to begin
from an occurrence of `a`. Those follow in the Hotel's own edit.
