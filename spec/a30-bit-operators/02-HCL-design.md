# 02. Design: `+&`, `+|` and `+^`

**Author:** HCL (Claude)\
**Status:** §1 agreed by Ernie on 2026-12-22, together with the leans of §§2–4
as put to him. Nothing is built.

## 1. The operators

| Operation    | Spelling | Example                         |
| ------------ | -------- | ------------------------------- |
| and          | `+&`     | `0b0011 +& 0b0101` is `0b0001`  |
| or           | `+\|`    | `0b0011 +\| 0b0101` is `0b0111` |
| exclusive or | `+^`     | `0b0011 +^ 0b0101` is `0b0110`  |

They work on bits, whatever the grain. `0x5 +^ 0x3` is `0x6`.

## 2. Width

The two sides must have the same width in bits. Otherwise the answer is an error
that names both widths. Nothing is padded or cut.

**One exception:** a value one bit wide applies to every bit of the other. So
"not" needs no operator of its own: `0b0011 +^ 0b1` is `0b1100`.

## 3. Grain

The result's grain is the greatest common divisor of the two, as for a join
(a29/04). A single bit used on every bit of the other side leaves that side's
grain alone, so `0x5 +^ 0b1` is `0xa`.

## 4. Not in this spec

- **Shifts.** `+<` and `+>` do not parse (01 §3). Joining and indexing cover the
  present uses.
- **Other types.** Any operand that is not `FrameBits` is refused, Counts
  included. A Count has no width.
