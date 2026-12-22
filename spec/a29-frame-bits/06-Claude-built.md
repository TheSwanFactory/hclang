# 06. Built: what the build settled, and what it found

**Author:** Claude (Claude Code), building from 02, 04 and 05\
**Status:** Built in v0.74.0. §2 lists what is open to review.

## 1. What was built

`lib/frames/frame-bits.ts` holds the one type.
`lib/frames/frame-byte-payload.ts` keeps only the reader for `\n\…`. The
questions of 03 were built to their leans:

| Question of 03                | Built                                                |
| ----------------------------- | ---------------------------------------------------- |
| 2. Byte strings concatenate   | Yes, by the one join                                 |
| 3. Numeric folds              | No conversion; `Decode` asks `(_ = 0b1) ? {1} : {0}` |
| 4. A Count appended as a bit  | Kept: `0b1 1` is `0b11`, and `0x5 1` is `0b01011`    |
| 6. `.##` of bytes is in bits  | Yes; an empty value keeps Size 1, as every value has |
| 7. An empty value             | `\0\` only                                           |
| 8. A character above one byte | A lexical error                                      |

A join used to write into its left operand. `FrameBits` is immutable and a join
answers a new value.

## 2. What the design did not say

1. **`+` with an empty right side keeps the left grain.** `0o7 \0\` is `0b111`,
   by 04, but `0o7 + \0\` is `0o7`: `+` hands over the pieces, and there are
   none. The two are `=` and not `==`. 04 says it covers both ways of joining,
   so this is an exception to it. _Lean: accept it. The alternative is a case
   for bits in `+`._
2. **A fold into a local file writes one piece.** `\3\abc | './f'` used to write
   the whole, because bytes were one element. It now writes the first piece, as
   `“abc” | './f'` writes `a`. `'./f' \3\abc` writes the whole, and a REST
   resource takes the whole either way. _Lean: accept it. The fault is in folds
   into files, and text has it already._
3. **Bits folded into a Count are joined.** `1 + 0b101` was 0, a product of
   Counts, and is now `0b101`. `0b101 | 0` is `0b01`, because `0 0b1` is nil, so
   the first bit is lost. _Lean: accept it; a number applied to bits repeats
   them, as it does any value._
4. **`<0xa>` admits `0b1010`.** An enumeration compares with `=`, so this
   follows from 02 §3. Two tests claimed the opposite.
5. **A bit schema accepts bytes.** `<8@Bit> \1\H` answered
   `$!.bit-input-invalid`.

## 3. What 01 §4 missed

`fb-sym` in `hc/BitScheme.hc` compared `(t.1 | []) = (v | [])`, turning both
sides into Counts so that hex could equal binary. It now compares `(t.1) = v`,
which is what it meant.

The error texts `blob base not implemented` and `blob literal needs a digit` are
unchanged.
