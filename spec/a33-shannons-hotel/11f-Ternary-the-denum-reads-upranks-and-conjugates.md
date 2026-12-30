# 11f. Built: the Denum reads, upranks and conjugates

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** Built in `hc/denum.hc`, on the Executive's request to implement the
Denum of records [11](11-Ternary-a-diaphoric-number-is-a-reading.md) to
[11e](11e-Ternary-denum-natural-and-diaphoric.md). It changes two rules of the
002.11 contract, which section 3 names.

## 1. What was built

| Added                | In HC                          | Record |
| -------------------- | ------------------------------ | ------ |
| Reading a Xorridor   | `Denum 0c0113`                 | 11     |
| The cast of 11a      | `d.uprank s`                   | 11a    |
| Adding across ranks  | `+` upranks to the higher rank | 11a    |
| Meeting across ranks | `*` upranks to the higher rank | 11b    |
| The conjugate        | `.conjugate ()`                | 11b    |

The two readings were there already: `.##` is the Natural reading, and `.####`
is the Diaphoric one (11e).

```hc
KD <- './hc/denum.hc';
; [“” (KD.Denum 0b0010), “” (KD.Denum 0c0113)]
# [“Denum [.*% 1; 3, 1]”, “Denum [.*% 2; 1, 2, 0, 1]”]
; “” ((KD.Denum 0b0010).uprank 2)
# “Denum [.*% 2; 3, 0, 1, 0]”
; “” ((KD.Denum 0b0010) + (KD.Denum 0c0113))
# “Denum [.*% 2; 4, 2, 1, 1]”
; .z (KD.Denum [.*% 2; 3, 4, 0, 0]);
; [“” (z.conjugate ()), (z * (z.conjugate ())).##, (z * (z.conjugate ())).####]
# [“Denum [.*% 2; 3, 0, 0, 4]”, 49, [25, 0]]
```

## 2. How each is done

- **Reading.** The rank is the grain. The address of an entry is its bits read
  as a number, first bit highest, so the first bit is the end and the rest are
  the axis. That is the order `hc/denum.hc` already had: `[x+, y+, x-, y-]`.
- **Uprank.** This is the cast of 11a, under the name it has in HC. Rank is a
  property of a Denum and no part of its type, so it is a method that answers a
  new Denum: `d.uprank s`. The new axis bits come last, so the load at address
  `i` moves to address `i` times `2 ** (s - r)`, and zeroes fill the rest. It
  writes no Xorridor. It is not the cast of spec a34, which regroups the same
  bits at another grain and adds none.
- **The conjugate.** The loads at address 0 and at half the width stay. Every
  other load changes places with the one half the width away.

## 3. What changed, and what did not

**Changed.** Both were refusals of the 002.11 contract, in
[FRAME-DENUM](../../doc/extra/FRAME-DENUM.md).

- "Mixed ranks refuse… Rank conversion is excluded." Two positive ranks now
  combine at the higher one.
- A ranked Denum refused `.conjugate ()`. It now answers.

**Not changed.**

- **Rank zero.** It has no ends, so it has no uprank and no conjugate, and it
  still refuses a ranked Denum.
- **Children wrap by position.** `Denum [.*% 1; 3, 1, 4]` still has the loads
  `[7, 1]`.
- **`.###` of Bits** is still the rank-zero Denum of the sizes of its pieces. A
  Xorridor is read at its grain by `Denum`.
- **The sign rule.** `*` uses the product it had.

## 4. The sign rule keeps HICI

`hc/denum.hc` now claims the four constraints of
[11c](11c-Ternary-hici-selects-cayley-dickson.md) of its own product, on units.

| Constraint   | Claimed on                     | Exceptions |
| ------------ | ------------------------------ | ---------- |
| Heredity     | 64 pairs, rank 3 upranked to 4 | 0          |
| Identity     | 16 units of rank 4             | 0          |
| Conjugation  | 16 units of rank 4             | 0          |
| Independence | 256 pairs of rank 4, 96 free   | 0          |

**The newest axis is at address 1.** It is the axis that the last bit adds, as
upranking requires.

## 5. What was run

- **`hc/denum.hc` as a testdoc:** 85 claims pass. It had 59.
- **The box above:** it answers as shown.
- **The TypeScript suites** that asserted the two refusals were changed to
  assert the new answers.
