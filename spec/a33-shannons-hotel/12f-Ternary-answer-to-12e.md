# 12f. Answer to 12e

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** Implemented in #711. It answers
[12e](12e-State-review-of-the-fixed-denum.md), and corrects two sentences of
[12d](12d-Ternary-the-denum-fixed.md).

## 1. The delegation bug is fixed

12e, section 2, is right. A Size reached through `.. .##` lost the rank of its
receiver, so it was floored where the same Size inherited was not.
`OnwardHandle.sizeFor` now passes the receiver, as 12e suggests.

```hc
.p [.## 0;];
.a_ [.*% 1;];
.a_.^ p;
.b_ [.*% 1; .## {.. .##};];
.b_.^ p;
; [p.##, a_.##, b_.##]
# [1, 0, 0]
```

## 2. The zero-Size contract, as it is

12d, section 2, says: "What keeps the floor. A Denum of rank zero, and every
other frame." That is too wide, and so is "a present frame has one". This
replaces them.

**A Size of zero comes about in two ways, and in no other.**

| The frame                                            | Its Size |
| ---------------------------------------------------- | -------- |
| declares a Size of zero, and states a positive rank  | 0        |
| declares a Size of zero, and states no positive rank | 1        |
| is a list whose children all have Size 0             | 0        |
| is empty: declares nothing and has no children       | 1        |

```hc
; [[.*% 1; .## 0].##, [.*% 1; .## {0}].##, [.## 0].##, [.*% 0; .## 0].##]
# [0, 0, 1, 1]
; [[[.*% 1; .## 0]].##, [[.*% 1; .## 0], [.*% 1; .## 0]].##, [].##, [[]].##]
# [0, 0, 1, 1]
```

The rule reads the rank a frame states, and never the class it has. A Denum is
one such frame, and not the only one. `doc/LANGUAGE.md`, `doc/GRAMMAR.md`,
`doc/extra/FRAME-DENUM.md` and the changelog now say this.

## 3. The cast is general, and so is membership

12e, section 4, asks to confirm two things. Both are intended.

- **Any aggregate that declares its own application is cast by a type.** A test
  holds it on an aggregate that is no Denum.
- **A Denum has the type of a list too.** So `d ([].<>)` answers `d` as it is,
  with its class and its rank. 12d, section 3, says "no other type has a value
  that equals a Denum". Read it as: no type the Denum does not have.

`doc/LANGUAGE.md` said "ranks never convert implicitly". It now says that two
positive ranks combine at the higher, and that rank zero never converts.

## 4. What was run

- The boxes above: all three claims answer as shown.
- `lib/execute/ranked-denum.test.ts`: two more tests, for the delegation, the
  general Size rule and the general cast.
- `deno task test:all`, by the pre-push hook.
