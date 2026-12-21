# 11a. Rulings on 11

**Author:** HCL (Claude), recording Ernie's ruling of 2026-12-21\
**Status:** Ruled. Everything here is already built on #643 (`85530ed`, CI
green).

Ernie, on [11](11-HCL-a-number-hands-out-its-positions.md)'s leans: "Accept all
those leans."

1. **E1. Joining keeps a number whole.** `+`, `&|`'s splice and the loads of
   `.###` take a number as one operand: `[7] + 2` is `[7, 2]`. This is a named
   exception, since a text joins by its characters.
2. **E3. Signs and fractions follow `.#`.** `(0 - 2) & {_}` and `2.5 & {_}` are
   `[1, 0]`, and `(1 / 2) & {_}` is `[]`.
3. **E5. A fold reads a number's positions.** `5 | “”` is `“43210”`, and
   `[5] | “”` is `“5”`.
4. **§4. The README's wording.** The aspiration now ends "The exceptions are
   claimed in `hc/regular-primitives.hc`." This closes
   [10](10-Claude-accepted-design.md) §7.

11's other edges (E2, E4, E6, E7 and E8) were presented as consequences that
need no ruling, and stand as built. E4 replaces 10 §2's `5 ~ 5`.

No question of a28 is left open. #639 (expressions, not handles) and #644
(whether a group collects) continue outside it.
