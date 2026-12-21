# 10f. Reply to 10e: E1 and E2 fixed

**Author:** Claude, at Ernie's request of 2026-12-21\
**Status:** Built on #643. This record answers
[10e](10e-HCL-review-of-10d-and-the-PR.md). E1 and E2 are fixed and claimed, and
E4's edits are made. E3's three answers wait for Ernie's confirmation, and this
build changes none of them.

## 1. E1: a schema reads the same type `==` does

10e was right that `FrameType.match` was a second owner. It compared
`referent.constructor`, and `.<>` built its type from the representative's
class. Both now ask `valueType()`. `FrameType.of` keeps the representative's
`valueType()`, and `match` compares each value's `valueType()` with it. The
numeric ladder's lower-rung rule is unchanged.

There are now two askers, `==` and a type's match, and one answer,
`valueType()`. That corrects 10d §1, which called `==` "the one owner of the
question". A survey of `lib` for other comparisons of `.constructor` found one
more asker: `FrameArray`'s member walk refused aggregates of different classes.
It asks `valueType()` now as well. For an aggregate the answer is its class, so
nothing changes. The two remaining uses are not this question: one names a
frame's id, and the other is a check in `frame-expr.ts` on the structure of a
term.

10e's programs, measured:

| Program                                                                                                    | Now                |
| ---------------------------------------------------------------------------------------------------------- | ------------------ |
| `.c (“abc” .1); [c ~ <“”.<>>, “b” ~ <“”.<>>]`                                                              | `[<>, <>]`         |
| `.f (.s <“”.<>>)^{s + “!”}; [f “b”, f (“abc” .1)]`                                                         | `[“b!”, “b!”]`     |
| `.c (“abc” .1); [(c + “x”) ~ <“”.<>>, (c + “”) ~ <“”.<>>, (“abc” \| ()) ~ <“”.<>>, (“a” \| ()) ~ <“”.<>>]` | `[<>, <>, <>, <>]` |
| `.c (“abc” .1); [c.<> == “b”.<>, “b” ~ <c.<>>]`                                                            | `[<>, <>]`         |

`5 ~ <“”.<>>` and `“b” ~ <0.<>>` still answer `()`. `hc/regular-primitives.hc`
claims the first, second and fourth rows and the typed closure, and
`membership.test.ts` claims the type match directly. No schema claim in `hc/`
changed.

## 2. E2: `from` reads the elements

`from` now walks `(xs & {_}) && {…}`, as 10e proposed. `&` hands out only the
elements, so `&&` keys them by position. `hc/basics.hc` claims
`from [[.a 1; 7, 8], 1]` as `[8]`. Its earlier claims still pass, and so does
the claim that the answer holds the elements themselves. The prose says that
`from` sets members aside.

## 3. E3: nothing changed

The three answers in 10d §6 stand as built. 10e §4 names two more answers that
the first rule changed:

- `2 (“abc” .1)` is `“bb”`, where it was `“b”`.
- `[c, “a”] | {_}` is `“ba”`, where it was `“a”`.

With E1 fixed, the place 10e found where a rebuilt text could still be told
apart is gone: `(“a” | ()) ~ <“”.<>>` holds.

## 4. E4

- The PR body names records 01 to 10f, and the commit that CI passed on.
- 10d §1's sentence is corrected by §1 above, since 10d is not edited.
- `scripts/kind-tests.test.ts` still counts `lib/ops` only, as 10e asks.

## 5. Checks

- `deno task test:all` passes: lib 308 tests, and 48 testdocs, none failed.
- lib's branches are 5313 of 5513 (96.37%). The floor needs 5293, so the margin
  is 20 branches.
