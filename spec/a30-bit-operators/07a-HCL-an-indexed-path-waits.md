# 07a. A path that ends in an index waits for its value

**Author:** HCL (Claude), from Ernie's remarks of 2026-12-22\
**Status:** Proposed. The code is not changed. The fix was tried in a scratch
copy.\
**Measured on:** this branch at `63fe3b44`.

## 1. The problem

07 §4 accepts a cost: `.xs_.3 -1` used to write `-1` to element 3, and now names
element 2 and writes nothing. **That is a write lost without an error**, and
`.xs_.3 +1` loses one the same way.

It also makes an index unlike every other name:

| Expression         | On this branch |
| ------------------ | -------------- |
| `.x -7`            | binds `-7`     |
| `.k_.b -1`         | writes `-1`    |
| `.xs_.3 7`         | writes `7`     |
| `.xs_.3 -1`        | writes nothing |
| `.xs_ (.0 + i) -1` | writes nothing |

## 2. Why 07 accepted it

To keep `.xs_ .0 + i 5` writing element `i`, the form without parentheses
(a21/22). Ernie, on seeing the cost: that form "is not the optimal way to set an
index". The form with parentheses, `.xs_ (.0 + i) 5`, already does it, and it is
the one `hc/class-support.hc` uses.

## 3. The proposal

**A path that ends in an index is a name being bound, so it waits for its value.
A bare key is still a value.**

| Expression              | On this branch   | Proposed    |
| ----------------------- | ---------------- | ----------- |
| `.xs_.3 -1`             | writes nothing   | writes `-1` |
| `.xs_.3 - 1`            | writes nothing   | writes `-1` |
| `.xs_ (.0 + i) -5`      | writes nothing   | writes `-5` |
| `.xs_ (.0 + i) 5`       | writes element i | the same    |
| `.3 - 1`, `xs (.0 + 1)` | `.2`, element 1  | the same    |
| `.xs_ .0 + i 5`         | writes element i | **see §4**  |

This removes the exception in 07 §4. The rule of 07 §1, "after a name being
bound", then has no special case for a path.

## 4. What it costs

**The old form changes without an error.** With `i` as 1, `.xs_ .0 + i 5` would
write `+1` to element 0, and the `5` is lost. That is what the rule says, since
`.x + 7` already binds `+7`. But a program that uses the form would write the
wrong element.

No `.hc` file here uses it. It is in one sentence of `doc/GRAMMAR.md` and in two
unit tests. The CHANGELOG should name it, with the parenthesized form beside it.

## 5. If it is accepted

- **Code.** `FrameSymbol.awaitsValue` becomes `isSetter()`, which already draws
  this line: an index is a setter as a member and a value when bare. In the
  scratch copy that one line gave every answer in §3.
- **Tests.** Two change, both because they pin the exception: "is binary after
  an element key" and "keeps a path a path when its last name moves by a Count".
  No other `lib` test changed. Seven testdocs that use keys and writes still
  pass, `hc/class-support.hc` among them.
- **Possible deletion.** `keyAt` carries a path's holder along only for the old
  form. That part may no longer be needed. Not tried.
- **Text.** The sentence in `doc/GRAMMAR.md`, 07 §4, and the CHANGELOG.

## 6. For Ernie to rule on

1. **Does a path that ends in an index wait for its value?** _Lean: yes._
2. **Does the form without parentheses go, in v0.76.0?** _Lean: yes. It cannot
   stay if 1 is accepted, and changing both in one release is better than losing
   writes in between._
