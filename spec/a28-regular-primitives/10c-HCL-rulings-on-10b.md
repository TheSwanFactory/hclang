# 10c. Rulings on 10b

**Author:** HCL (Claude), recording Ernie's rulings of 2026-12-21\
**Status:** Ruled. To be built on #643. Rules on
[10b](10b-HCL-review-of-10a.md)'s F1 and F2. F3 to F5 need no ruling and are
listed in §3.

Ernie, on the two leans: "Yes. We are using immutable symbols as our char type,
so they should compare as text."

## 1. F1: a character compares as text

**Ruled.** A text's element stays what it is: an immutable symbol, HC's
character type. It is not replaced by a one-character text. It compares as text
does, so a program cannot tell a character from the one-character text that
prints the same.

The answers owed, where today's are on the right:

| Program                   | Owed   | Today |
| ------------------------- | ------ | ----- |
| `“b” == (“abc” .1)`       | `<>`   | `()`  |
| `“b” ~~ “abc”`            | `<>`   | `()`  |
| `((“b” & {_}) .0) == “b”` | `<>`   | `()`  |
| `(“abc” .1) + “x”`        | `“bx”` | `“x”` |

- **The first three follow directly** from "compare as text": `==` and `~~`
  compare by type as well as by value, and a character's type is a text's. `.<>`
  already answers the same schema for both.
- **The fourth is the same ruling applied to `+`.** A character that compares as
  text and then adds as something else would still be told apart. The build
  should make it collect as a text does, and say so if that is harder than the
  comparison.
- **`===` is not ruled here.** Identity between a character and a literal is its
  own question.

This sets aside 10b's lean to hand out one-character texts. The character type
stays, which also leaves the lexer's use of the same characters alone.

`hc/regular-primitives.hc`'s "Typed equality" claim changes from
`[<>, <>, <>, ()]` to `[<>, <>, <>, <>]`, and its prose no longer states an
exception.

## 2. F2: `~` reads a resource

**Ruled, as 10b leaned.** A resource is a value like any other, so `~` reads its
elements:

```hc
; “a” ~ './hc/basics.hc'
# <>
```

Two conditions:

- **The build claims it, and the CHANGELOG names it.** Before `1c453c8` this
  answered `()` without a read.
- **The read must go through the same grant and budget as a fold's read.** The
  build confirms that. If it does not hold, `~` on a resource refuses until it
  does, and the record that builds this says so.

## 3. What needs no ruling

These amend what [10](10-Claude-accepted-design.md) already rules:

- **F3.** `scripts/kind-tests.test.ts` also counts `isFrameMatcher(`, and both
  sites carry a `// kind test:` reason.
- **F4.** `hc/regular-primitives.hc` gains two rows, an aggregate with a member
  and an empty array. Its rule paragraph says that `&&` also hands out members,
  each under its name.
- **F5.** Tests are added so lib's branch coverage has a margin above its floor.
  This is housekeeping, not a28.
