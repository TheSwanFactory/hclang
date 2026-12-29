# 11d. The Natural Count is the number of entries

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** Ruled by the Executive. It corrects one line of
[11](11-Ternary-a-diaphoric-number-is-a-reading.md).

## 1. The ruling

The Executive, asked whether the Natural Count is the length in bits or the
number of entries:

> Number of entries.

## 2. The definition

**The Natural Count of a Xorridor read at grain `r` is its number of entries.**
It is the total of the counts of its Diaphoric Number: `p + m` at rank 1, and
`A + B + C + D` at rank 2.

At grain 1 an entry is one bit, so the Natural Count is the length in bits. That
is the Natural Count of the white paper.

**Correction to 11.** Section 2 says "The Natural reading counts the places." It
counts the entries. So the Natural Count depends on the grain, as the Diaphoric
Number does.

```hc
; [0b001111101111 .#, 0o1757 .#, 0b001111101111 = 0o1757]
# [12, 4, <>]
```

## 3. Why the entries, and not the bits

The white paper composes in two ways.

| Composition                   | In the paper                       | Lengths                  |
| ----------------------------- | ---------------------------------- | ------------------------ |
| Every place meets every place | multiplying, across two Hotels     | `n` and `m` give `n * m` |
| Place meets the same place    | composing two Xorridors of a Floor | `r` and `r` give `r`     |

A product at grain `r` uses both.

- **Between entries, every one meets every one.** That is the first kind.
- **Within one encounter, place meets place.** Two entries of `r` bits give one
  entry of `r` bits. That is the second kind.

So two Xorridors of `n` and `m` bits have a product of `n * m / r` bits. The
bits multiply only at grain 1. The entries multiply at every grain.

## 4. What the Natural Count respects

| Operation       | Entries       | Bits                     |
| --------------- | ------------- | ------------------------ |
| join, one grain | add           | add                      |
| product         | multiply      | multiply, divided by `r` |
| cast            | stay the same | grow                     |

```hc
.pad (.e, .k)^{(k = 0) ? {e} : {pad [e + 0b0, k - 1]}};
; [(0o17 + 0o5).#, (0o17 .#) + (0o5 .#)]
# [3, 3]
; [walk.#, (times [cayley, walk, walk]).#]
# [7, 49]
; [0b0010 .#, (0b0010 & {pad [_, 2]}).#, 0b0010 .##, (pack (0b0010 & {pad [_, 2]})).##]
# [4, 4, 4, 12]
```

The last line is the cast of 11a. It has the 4 entries it had, and 12 bits where
it had 4.

**So the Natural Count is the same before and after a cast,** and adding and
multiplying across grains respect it as they do within one grain.

## 5. What was run

The boxes above, after the definitions of `doc/hotel-tutorial.md` at `a22d7a5f`:
all answer as shown. The claims are examples. The table of section 4 is argued,
and was not counted over many cases.
