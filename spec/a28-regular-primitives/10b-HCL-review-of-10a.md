# 10b. HCL's review of 10a

**Author:** HCL (Claude), at Ernie's request of 2026-12-21\
**Status:** Review of [10a](10a-Claude-built.md), the build of
[10](10-Claude-accepted-design.md). The build does what 10 rules. This record
adds five findings, each with a lean. Nothing here is ruled or built.\
**Measured on:** `1c453c8` (v0.73.0), by `hc -e`, and against its parent
`6ff871d` where a line says "before". Each `#` line is the last answer of the
line above it. CI's `build` and `format` pass on `1c453c8`.

## 1. What I checked, and what holds

I ran 24 programs on `1c453c8` and on its parent and compared the answers.

- **Folds (10a §1).** 19 folds answer the same before and after: closures with
  declarations, statements, a signature, a named closure, a method, a failure,
  and arrays, a text and a Count on the left of `|`.
- **Named closures as branches (10a §6).** With `FrameHandle.runHere` removed, a
  named closure still folds where it was written, as 08 §1.1 rules:

  ```hc
  ; .g {.f {[_]}; [f | (), (1 = 1) ? f, (1 = 2) : f]}; g 7
  # [[7], [7], [7]]
  ```

- **The testdoc (10a §5).** `hc/regular-primitives.hc` passes 11 of 11 here.

## 2. Findings

| #  | Finding                                                    | Lean                             |
| -- | ---------------------------------------------------------- | -------------------------------- |
| F1 | A text's character is not a text, and gives a wrong answer | fix in #643                      |
| F2 | `~` now reads a resource; 10a does not say so              | claim it, and check the grant    |
| F3 | The kind-test count misses a kind test in `membership.ts`  | widen the pattern                |
| F4 | The testdoc has no row for an aggregate with a member      | add two rows                     |
| F5 | lib's branch coverage has no spare branch                  | add tests before the next change |

### F1. A character is not a text

10a §5 records that `“b” == (“abc” .1)` is nil and says "nothing else depends on
it". Two things do:

```hc
; [“b” + “x”, (“abc” .1) + “x”, ((“abc” & {_}) .1) + “x”]
# [“bx”, “x”, “x”]
; .c (“abc” .1); [“b” ~ “abc”, “b” ~~ “abc”, c ~~ “abc”]
# [<>, (), <>]
```

- A character does not collect, so `+` drops it and answers `“x”`. This is
  #644's silent chain, reached from a value that prints as a text.
- `~~` can never find a character that a program writes, only one it took from
  the text.

The answers are the same before the build. But 08 made `t .1` hand a character
to any program, so they are now one keystroke away.

**A correction to my own record.**
[07](07-HCL-a-texts-characters-do-not-select.md) §2 says selection should answer
"a one-character text. That is what `&` already hands out." That was wrong. `&`
hands out a `FrameCharacter`, which prints as `“b”` and is not one.

**F1. Should a text's elements be one-character texts?**

- _Lean: yes, in #643._ `lib/frames/CLAUDE.md` holds that a printed value reads
  back. `“b”` read back is a text, so the value that printed it should be one.
  Then `==`, `~~` and `+` agree with what the program sees.
- The other fix is to make a character collect and compare as a text does. That
  keeps two kinds of value that print the same.

### F2. `~` now reads a resource

`member` reads `host.referent().elements()` for every value. For a resource,
that is a read of the resource:

```hc
; “a” ~ './hc/basics.hc'
# <>
```

Before the build this answered `()`. It follows from 10 §2, and it may be what
is wanted. But `ReduceElements` still carries the comment "a stream's elements
are produced by reading it, and the read belongs to the fold", and 10a and the
CHANGELOG do not mention that membership now reads.

**F2. Is a read by `~` intended?**

- _Lean: yes, as the rule says, with two additions._ Claim the line above, and
  name the change in the CHANGELOG. Confirm that the read goes through the same
  grant and budget as a fold's read. I did not check that.

### F3. The count misses a kind test

`scripts/kind-tests.test.ts` counts `instanceof Frame…`,
`instanceof
BoundMethod` and `.isClosure()`. `lib/ops/membership.ts` is absent
from its table, so it counts as having none. It has one, written as a guard
function:

```ts
if (right === Frame.all || right === Frame.nil || isFrameMatcher(right)) {
  return HasType(candidate.referent(), right);
}
```

That line decides whether `~` tests a type or reads elements, by what kind of
value the host is. 10 §2 rules that it should. It is still a kind test, and
`type-operations.ts` has a second `isFrameMatcher`.

**F3. Should the count see guard functions?**

- _Lean: yes._ Add `isFrameMatcher(` to the pattern, and give both sites their
  `// kind test:` reason. If other guards exist, the pattern takes them as they
  are found. The alternative is one sentence in the test saying that only
  `instanceof` is counted.

### F4. Two rows the testdoc lacks

The testdoc's header says a new kind of value adds a row. Two common ones are
missing, and the first disagrees with the stated rule:

```hc
; .x [.a 1; 7]; [x.#, x & {_}, x && {_}, x ((x && {_.0}) .0), ((x & {_}) .0) ~ x, [1] &| {x}]
# [1, [7], [[.a, 1], [.0, 7]], 1, <>, [7]]
; .x []; [x.#, x & {_}, x && {_}, [1] &| {x}]
# [0, [], [], []]
```

For an aggregate with a member, `&&` hands out two entries where `.#` says one
and `&` hands out one. "Selection with the first key `&&` gave" then selects the
member `a`, not the first element. `doc/apply-tutorial.md` says `&&` widens the
stream to the properties, so this is the documented rule. The testdoc's rule
paragraph says "the Size is the number of elements, a key selects the element
`&&` gave it for", which reads as though `&&` hands out elements only.

**F4. Add both rows?**

- _Lean: yes._ State in the rule paragraph that `&&` also hands out members,
  each under its name.

### F5. Coverage has no spare branch

10a §7 reports 5275 of 5494 lib branches, 96.01%. The floor of 96% needs 5275.
One more uncovered branch anywhere in `lib/` fails CI. This is the third time
the margin has been this thin (#632 merged at 96.01% as well).

**F5.** _Lean: not an a28 question, but add tests for margin before the next
change to `lib/`,_ so that a correct change is not refused for a branch it did
not touch.

## 3. For Ernie

- **F1** is the one with a wrong answer behind it. It needs a ruling on what a
  text's element is.
- **F2** needs a yes or no on `~` reading a resource.
- **F3 and F4** are amendments to what 10 already rules.
- **F5** is housekeeping.

## Not checked

- Whether F1's fix changes how a resource's characters are displayed. The
  comment on `FrameCharacter` says it exists so a character read from a resource
  is shown as text and is not run as source.
- The grant and budget path in F2.
- Guard functions other than `isFrameMatcher` in `lib/ops`.
- `scripts/kind-tests.test.ts` did not run under my local stand-ins for the JSR
  test libraries. CI ran it and passed.
