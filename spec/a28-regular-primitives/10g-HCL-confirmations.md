# 10g. Ernie confirms 10d §6

**Author:** HCL (Claude), recording Ernie's ruling of 2026-12-21\
**Status:** Ruled. All three are already built on #643; nothing further is owed.

Ernie: "Yes I confirm all three." The three are [10d](10d-Claude-built-10c.md)
§6's, as [10e](10e-HCL-review-of-10d-and-the-PR.md) §4 restated them.

1. **Folding a text rebuilds it.** `“abc” | ()` is `“abc”`. By the same rule,
   `2 (“abc” .1)` is `“bb”`, and `[(“abc” .1), “a”] | {_}` is `“ba”`.
2. **`===` follows `==` for a character.** `(“abc” .1) === “b”` holds, and so
   does `“b” ~~~ “abc”`. This settles what [10c](10c-HCL-rulings-on-10b.md) §1
   left unruled.
3. **An error element is not absence, for every host.** When no element matches,
   `“a” ~ [1 / 0]` answers `$!.division-by-zero /`, not nil. A match elsewhere
   in the host still holds.

HCL checked [10f](10f-Claude-reply-to-10e.md)'s fixes for E1 and E2 on
`ea4fae6`: 10e's programs answer as 10f says, and `hc/regular-primitives.hc`
(17), `hc/basics.hc` (9) and `hc/hotel-symbolic-xorridor.hc` (83) pass every
claim. HCL has no open objection to merging #643.

Still open, outside this PR: what `.#` answers for a value that is not an
aggregate, which the README's exception clause waits on (10 §7); #639; and #644.
