# 08. The receiver converts

**Author:** Ternary (Claude Code), 2026-12-31\
**Status:** Built, for
[#717](https://github.com/TheSwanFactory/hclang/issues/717) and
[#727](https://github.com/TheSwanFactory/hclang/issues/727). The rulings are the
Executive's. This replaces [04](04-HCL-ruling-on-joins.md), where a join took
the greatest common divisor of the two grains.

## 1. Rulings

1. **Bits applied to Bits convert to the receiver's type.** `0c` is to Bits what
   `“”` is to strings, so `0c 0b0011` is `0c03`. The old rule converted to a
   finer grain and never to a coarser one.
2. **Bits that do not fill a piece are filled with zeros, on the left.** So the
   value is kept, and `0c 0b011` is `0c03`.
3. **`0s` keeps the convention of base 64, and fills on the right.** `0s \1\A`
   is `0sQQ`, which any encoder writes as `QQ==`. A base that takes bits from
   `0s` drops those at the end that do not fill a piece, so `\0\ 0sQQ` is
   `\1\A`.
4. **A fold is built on simple application.** `0b0011 | 0c` is `0c0011`: four
   conversions of one bit each.
5. **`0d` applied to Bits answers the number they spell,** so `0d 0xf` is `15`.
   `0d 15` is `0d15`, which is binary-coded decimal.

## 2. What follows from them

- **A Count is written in the digits of the receiver's base,** as many as it
  needs. `0x 27` is `0x1b`. It was refused unless it fitted in one digit.
- **The rule holds of bytes too.** `\0\ 0x4142` is `\2\AB`, and `\0\ 1` is a
  byte. So `\0\` no longer gathers bits of any grain. **`| 0b` does:** every
  other grain is cut into bits whole, so nothing is filled. Programs that
  rebuilt a layout with `| \0\` now write `| 0b`.
- **The base is the type, and not the grain.** `0x` and `0d` both have grain 4.
  `=` compares bits, so `0d27 = 0x27`, and `==` tells them apart.
- **`0d` answers a number only while it is empty.** `0d1 0xf` is `0d115`. So a
  fold into `0d` does not read a row, and `0d xs` does.
- **Every row of bytes comes back from `0s`,** since its fill is at most 4 bits
  and a byte is 8. Other bases need not: `0x (0s 0x41)` is `0x410`. Bits that
  are dropped may not be zeros, as in `0x 0sB`, though an encoder writes zeros
  there. `0sQUJD | \0\` is `\0\`, since each piece is dropped on its own.
- **The bitwise operators never answer `0d`,** since the opposite of a decimal
  digit need not be one. Neither side receives the other, so they keep the
  greatest common divisor.
- **The cast does not fill.** `0b011 (0c.<>)` is still `$!.cast-domain`, and so
  is `0x1b (0d.<>)`.

## 3. Choices made in building

- **The last two digits of `0s` are `-` and `_`,** the URL-safe alphabet of RFC
  4648. HC already reads both inside a name. #717 suggested `+` and `/`, but
  those are operators, and so is the padding `=`. With `-` and `_`, `0s` ends
  where any other number does, and no rule is made for it: `0sab+0scd` joins and
  `0sQQ=0sQQ` compares.
- **`?~` settles less about the two new bases.** A row of `0s` is settled, and a
  claim that takes two of them pair by pair is `$!.unsettled`, at 4096 pairs. So
  is any claim about a row of `0d`.
