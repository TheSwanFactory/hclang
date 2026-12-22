# 02. Design: bits indexed by grain

**Author:** HCL (Claude)\
**Status:** §§1–3 agreed by Ernie on 2026-12-22. Nothing is built.

## 1. One type

`FrameBits` replaces `FrameBlob` and `FrameBytes`. It holds its bits, their
width, and a **grain**: the width of one piece.

| Spelling | Grain |
| -------- | ----- |
| `0b101`  | 1     |
| `0o17`   | 3     |
| `0x5f`   | 4     |
| `\2\Hi`  | 8     |

## 2. It acts as an array of its pieces

Every piece is a `FrameBits` one grain wide, **of the same grain**.

| Question | `0b101`           | `0x5f`       | `\2\Hi`        |
| -------- | ----------------- | ------------ | -------------- |
| `& {_}`  | `[0b1, 0b0, 0b1]` | `[0x5, 0xf]` | `[\1\H, \1\i]` |
| `.0`     | `0b1`             | `0x5`        | `\1\H`         |
| `.#`     | 3                 | 2            | 2              |
| `.##`    | 3                 | 8            | 16             |

- The index counts pieces, not bits. A read past the end misses, as an array's
  does.
- `.#` counts pieces. `.##` is the width in bits.
- A single piece hands out itself, as a one-character text does.
- Indexing needs no rule of its own: an index key already selects what `&` hands
  out for that position (a28/08).

## 3. Grain is part of the type

| Compare            | `=` same value | `==` same type too |
| ------------------ | -------------- | ------------------ |
| `3` and `3.0`      | `<>`           | `()`               |
| `0x5` and `0b0101` | `<>`           | `()`               |
| `0b01` and `0b1`   | `()`           | `()`               |

`=` compares the bits and their width, never the print. `valueType()` answers
the class with its grain. `~`, `~~` and `===` follow from `=` and `==`.

## 4. Not in this spec

- **Converting between grains.** The same bits, regrouped. Cryptol's `split`,
  `join` and `groupBy` are a model.
- **Text as bits.** Text keeps handing out its characters, which is what makes
  parsing by lookup work. Ernie wonders whether text should also be walkable as
  bits. If so, it is a conversion from text to grain 8, giving its UTF-8 bytes.

## 5. What it buys

A single bit becomes a value: `0b0` and `0b1` are distinct, neither is nil, and
`+` keeps both. `0b010` can then stand for an ordered row of orientations that
hands out orientations.
