# 01. Audit: two binary types, and what they hand out

**Author:** HCL (Claude), at Ernie's request of 2026-12-22\
**Status:** Measured. Nothing is built.\
**Measured on:** `3c83d2b` (v0.73.2), by `hc -e`. Each `#` line is the answer of
the line above it.\
**Comes from:** Shtuka 010.10 to 010.10d, where a native bit was needed for CORE
([record](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/latest/issues/010-stress-testing-final-results/010.10-HCL-the-blob-solution.md)).

## 1. Two types that share nothing

`FrameBlob` (`0b`, `0o`, `0x`) and `FrameBytes` (`\n\…`) both extend `FrameAtom`
directly.

| Question    | `0b101`         | `0x5f`                     | `\5\Hello`      |
| ----------- | --------------- | -------------------------- | --------------- |
| `& {_}`     | `[1, 0, 1]`     | `[0, 1, 0, 1, 1, 1, 1, 1]` | the whole       |
| `.0`        | `1`             | `0`                        | the whole       |
| `.#`        | 3               | 8                          | 5               |
| `.##`       | 3               | 8                          | 5               |
| Join two    | concatenates    | concatenates               | keeps the right |
| Empty value | a lexical error | a lexical error            | `\0\`           |

A blob's pieces are Counts, whatever base it was written in, so its pieces are
not its own type: `0b1 = 1` is `()`.

## 2. The base leaks into equality, and the print is not the value

`equals` compares printed forms, and a blob prints in the base of its left-most
literal.

```hc
; 0x5 = 0b0101
# ()
; 0x5 0b1
# 0x0b
; (0x5 0b1) = 0x0b
# <>
; [(0x5 0b1).##, 0x0b.##]
# [5, 8]
```

So equal bits compare unequal, and a 5-bit value compares equal to an 8-bit one.
The second is worse: the print rounds the width up, and equality believes it.

## 3. Byte payloads lose data

A payload is read one UTF-16 unit at a time and stored in a `Uint8Array`, which
keeps the low eight bits. `\1\€` holds the byte of `¬`, with no error.

```hc
; \1\€
# \1\¬
```

## 4. What relies on today's pieces

- `hc/BitScheme.hc`: `Decode` computes `n * 2 + _`, and `0b00101 | []` claims
  `[0, 0, 1, 0, 1]`.
- `hc/regular-primitives.hc` and `lib/execute/evaluate.schemas.test.ts` claim
  Counts from `&`, `&|&`, `|&|` and `[] + bits`.
- `text + bits` joins the digits: `“x” + 0b10` is `“x10”`.
- Folding Counts into a blob appends bits: `[1, 0, 1] | 0b1` is `0b1101`.
- The bit-layout matcher (`schema-bit-matcher.ts`), resource writes
  (`frame-resource.ts`) and REST bodies (`rest-handler.ts`) name the two
  classes.

`FrameBlob` is exported from `lib/frames.ts`, and its name appears in error
text: `0b101 .3` is `$!.name-missing “$:FrameBlob.…”`.
