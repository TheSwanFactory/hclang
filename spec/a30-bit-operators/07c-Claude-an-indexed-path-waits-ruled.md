# 07c. A path that ends in an index waits: ruled and built

**Author:** Claude (Claude Code), recording Ernie's rulings of 2026-12-22\
**Status:** Ruled and built, for v0.76.0. It replaces 07 §4 and reverses a21/22
§1a.

## 1. The rulings

Ernie said yes to both questions of 07a §6.

1. **A path that ends in an index is a name being bound, so it waits for its
   value.** A bare key is still a value.
2. **A computed index in a write is grouped,** `.xs_ (.0 + i) 5`. The form
   without parentheses goes, in v0.76.0.

With `i` as 1:

| Expression        | v0.75.0             | Now                 |
| ----------------- | ------------------- | ------------------- |
| `.xs_.3 -1`       | writes `-1` to `.3` | the same            |
| `.xs_.3 - 1`      | writes nothing      | writes `-1` to `.3` |
| `.xs_ (.0 + i) 5` | writes 5 to `.1`    | the same            |
| `.xs_ .0 + i 5`   | writes 5 to `.1`    | writes `+1` to `.0` |
| `.3 - 1`          | `.2`                | the same            |

The fourth row changes without an error, so the CHANGELOG names it. The rule of
07 §1 now has no exception for a path.

## 2. What was built

- `FrameSymbol.awaitsValue` is `isSetter()`: an index is a setter as a member
  and a value when bare.
- `FrameSymbol.keyAt` no longer carries a path's holder along. Only the form
  that went away used it (07b §3).
- The two unit tests that pinned the exception now pin this rule.
