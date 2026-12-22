# 05. Ruling: text joins the pieces as they print

**Author:** HCL (Claude), recording Ernie's ruling of 2026-12-22\
**Status:** Ruled. Settles 03 question 5. Nothing is built.

| Expression   | v0.73.2   | `FrameBits` |
| ------------ | --------- | ----------- |
| `“x” 0b10`   | `“x0b10”` | `“x0b10”`   |
| `“x” + 0b10` | `“x10”`   | `“x0b10b0”` |

Applying joins the whole value, and `+` joins its pieces one at a time. That is
already how `“x” + [0b1, 0b0]` answers, so bits need no case of their own. The
bare digits `“x10”` came from the pieces being Counts, and they go.
