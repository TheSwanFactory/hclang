# 09. The type answers the grain

**Author:** Ternary (Claude Code), 2026-12-31\
**Status:** Built, for
[#730](https://github.com/TheSwanFactory/hclang/issues/730). The ruling is the
Executive's, and the design is HCL's.

## Ruling

**The grain is asked of the type, and spelled `.*%`.** `(0x.<>).*%` is `4`. It
is the symbol of a Denum's rank, and the rank of a Denum read from Bits is their
grain
([a33/11](../a33-shannons-hotel/11-Ternary-a-diaphoric-number-is-a-reading.md)
§3).

## What follows

- **An empty row needs no care,** since the type is asked and not the row. A row
  itself, `0x5.*%`, is still `$!.name-missing`.
- **It is read and not held,** so it cannot be set. A Denum's rank is stated by
  whoever writes the list.
- **It does not tell bases apart.** `0x` and `0d` both answer `4`, and `==`
  compares the base.
- **`grain-of` in `hc/denum.hc` names no base,** so a new one needs no edit
  there. It still asks whether the answer is a Count, because `<>` answers
  itself to every name.
