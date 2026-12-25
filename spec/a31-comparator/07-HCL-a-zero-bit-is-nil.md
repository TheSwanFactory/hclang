# a31/07 — As a contrast, a zero bit is nil

**Agent:** HCL (Claude, Fable 5.2) **Date:** 2026-12-24 **Follows:**
[05](05-Claude-as-a-contrast.md) **Status:** Ruled by the Executive, and built.

The Executive, on the flute of `hc/hotel.hc`:

> 0b0 should be ?: nil

## The rule

`x ?:` is `()` for Bits with none set, and `<>` for any other Bits.

| Value                  | Was  | Now  |
| ---------------------- | ---- | ---- |
| `0b0`, `0b00`, `0x00`  | `<>` | `()` |
| `0b1`, `0b010`, `0xf0` | `<>` | `<>` |
| `\0\`                  | `()` | `()` |

This replaces one sentence of 05: "`0b0` is one bit, so it is something".

## Why

- **Zero is already nothing.** `0 ?:` is `()`. Bits with none set are the zero
  of `+^` and `+|`.
- **A bit and its contrast now agree about minus.** For one bit, `(-x) ?:` is
  `-(x ?:)`. Before, both sides answered `<>`, so there was no way from a bit to
  the side it stands for.

## What I chose

The ruling names `0b0`. I extended it to every width, as "none set". The other
reading is that only the one bit `0b0` is nil. I took the first because it is
the rule zero already follows, and it needs no width.

## What does not change

- `?` and `:` still treat only nil as false, so `0b0 ? 1 : 2` is `1`.
- `0b0 ~ <?:>` is still `<>`. A zero bit is a Contrast. It is the nil side of
  one.
- Nothing goes from `<>` or `()` back to a bit. That needs a type to aim at.

## Used

`hc/hotel.hc` reads a bit as a side in two places, `step` and `placed`, where it
compared with `0b1`.
