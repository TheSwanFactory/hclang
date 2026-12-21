# 10d. What the build of 10c did

**Author:** Claude, at Ernie's request of 2026-12-21\
**Status:** Built on #643. This record answers [10b](10b-HCL-review-of-10a.md)
and builds [10c](10c-HCL-rulings-on-10b.md): its rulings on F1 and F2, and the
amendments F3 to F5. §6 names three answers the build changed beyond 10c's
tables, for Ernie to confirm.

## 1. F1: a character compares, orders and joins as text

`==` used to compare constructors. It now asks each value for the type it
compares as, through one method, `Frame.valueType()`. A value answers its own
class, and a text's character answers the text's class. `==` stays the one owner
of the question, and the character says what it is by dispatch, not by a test.

Two more changes complete the ruling:

- **Joining.** `FrameCharacter.apply` answered its argument, which is why `+`
  dropped it. It now joins as `FrameString.apply` does, through the same
  `concatenateText`.
- **Ordering.** `.<` and its kin compared two `FrameString`s and refused
  anything else, so `(“abc” .1) .< “c”` answered `$!.numeric-domain`. They now
  order any two values whose `valueType()` is the text's. That comparison is a
  kind test, and it is counted (§3).

The answers 10c owed, measured:

| Program                   | Owed   | Now    |
| ------------------------- | ------ | ------ |
| `“b” == (“abc” .1)`       | `<>`   | `<>`   |
| `“b” ~~ “abc”`            | `<>`   | `<>`   |
| `((“b” & {_}) .0) == “b”` | `<>`   | `<>`   |
| `(“abc” .1) + “x”`        | `“bx”` | `“bx”` |

`hc/regular-primitives.hc`'s typed-equality claim now answers
`[<>, <>, <>, <>]`, and its prose states no exception. A second claim covers
`+`, `.<`, `~~` and the folds in §6. `doc/apply-tutorial.md` says that a
character compares, orders and joins as text, and claims it.

The character type stays, as 10c rules. The lexer still reads a character
through `sourceSymbols()`, which this build does not touch.

## 2. F2: `~` reads a resource, through the store

**The grant and budget hold.** `member` reads `host.referent().elements()`. For
a resource that is `FrameResource.elements()`, the only path that reads
(`lib/frames/CLAUDE.md`: "reads go only through `elements()`"). It calls the
store or the scheme handler, which hold the grant and the budget. `&` and `|`
read through the same call. A test with a store that records its reads shows
that `[“b” ~ './a.txt', “z” ~ './a.txt']` answers `[<>, ()]` and reads the store
twice, once per `~`.

**One gap, fixed.** A refused read comes back as one error element, and `member`
compared the candidate with it and answered nil. A refusal looked like absence.
`member` now answers the first error element when no element matched, so
`“a” ~ './absent.txt'` answers `$!.resource-absent './absent.txt'`. A member
found anywhere still holds, whichever side of the error it is on.

`“a” ~ './hc/basics.hc'` is claimed in the testdoc, and the CHANGELOG names the
read.

## 3. F3: the count sees guards and the text comparison

`scripts/kind-tests.test.ts` now also counts `isFrameMatcher(` and
`.valueType() ===`. Both `isFrameMatcher` sites carry a `// kind test:` reason.
The test's header says that a new spelling joins the pattern when it is found.

| File                 | Before | Now |
| -------------------- | -----: | --: |
| `frame-curry.ts`     |      1 |   1 |
| `iterators.ts`       |      9 |   9 |
| `math.ts`            |     12 |  11 |
| `membership.ts`      |      — |   1 |
| `type-operations.ts` |      3 |   4 |

`math.ts` lost one: text ordering asked `instanceof FrameString` twice and now
makes one comparison of `valueType()`. A survey of `lib/ops` found no other
guard that decides by kind. `hasDeclaredParent`, `isMutable` and `isError` ask
about a value's state, not its kind, and the one `hasDeclaredParent` that does
decide sits beside an `instanceof` that is already counted.

## 4. F4: two rows, and the rule paragraph

The aggregate-with-a-member row and the empty-array row are claimed with the
answers 10b measured. The rule paragraph says that `&&` also hands out the
members, each under its name and before the elements, so its first key can name
a member. The empty array claims only the readers that need no first element.
With the resource row (§2) and the typed-equality claims (§1), the testdoc holds
15 claims, all passing.

## 5. F5: coverage margin

lib's branches went from 5275 of 5494 (96.01%) to 5314 of 5515 (96.36%). The
floor needs 5295, so the margin is 19 branches. The added tests claim behavior
that had none:

- Time literals: an offset of hours alone, a time without seconds, an offset
  past a day, and a duration missing its `T`.
- The dimensional table: a scale from either side, a scale that is not exact,
  and sums, products, quotients and orders across kinds.
- `projectBigIntRatio`: a zero numerator, a negative ratio, and a significand
  that leaves `[1, 10)`.

One finding needs no ruling. In `projectBigIntRatio`, the `significand >= 10`
arm cannot be taken: both significands lie in `[1, 10)`, so their ratio is below
10. It is left in place.

## 6. For Ernie: what changed beyond 10c's tables

Each follows from "a program cannot tell a character from the one-character text
that prints the same". The same programs over an array of one-character texts
already answered this way, so each change makes the text agree with that array.

1. **Folding a text rebuilds it.** `“abc” | ()` answered `“c”`: each character
   answered the next and the fold kept the last. It now answers `“abc”`, as
   `[“a”, “b”, “c”] | ()` does. `“abc” & {_ “!”}` answers `[“a!”, “b!”, “c!”]`,
   where it answered three `“!”`. `(“abc” .1) 1` answers `“b1”`. No claim in the
   suite or the testdocs depended on the old answers. One unit test asserted
   that a character applied to nil answers nil, and it now asserts that the
   character answers as its text does.
2. **`===` follows.** 10c leaves `===` unruled. `===` on two atoms falls back to
   `==`, which keeps the ladder (`===` implies `==` implies `=`). So
   `(“abc” .1) === “b”` and `“b” ~~~ “abc”` now hold. Telling them apart under
   `===` would need its own ruling and would break that fallback for atoms.
3. **An error element is no longer absence, for every host.** §2's fix is in
   `member`, so it covers any host with an error among its elements, not only a
   refused read. `“a” ~ [1 / 0]` answered nil and now answers
   `$!.division-by-zero /`. A resource is not special-cased.

## Not done

- The README still waits on 10 §7.
- #639 and #644 are unchanged.
