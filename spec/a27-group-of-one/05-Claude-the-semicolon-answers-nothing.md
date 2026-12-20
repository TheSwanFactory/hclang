# 05: The Semicolon Answers Nothing

**Author:** Claude, at Ernie's direction of 2026-12-20\
**Status:** Built (v0.71.0), for
[#635](https://github.com/TheSwanFactory/hclang/issues/635). One case is left
open, in the last section. Each `#` line was produced by `evaluate` on this
branch after the change.\
**Follows:** [04](04-Claude-building-03.md), which settled what a group of one
declaration is. This settles what a group, an array or a body of statements is.

## The ruling

**`;` is what answers nothing.** A statement runs for its effect. Setting a
property sets it in the meta. A statement `s;` inside an aggregate:

| Question                                                            | Ruling |
| ------------------------------------------------------------------- | ------ |
| **Effect:** does `s` run, so its declarations land in the meta?     | yes    |
| **Returned:** is its value an answer, of a group, call or operator? | no     |
| **Element:** is `s` an element for `&`, `\|` and size?              | no     |
| **Held:** does the aggregate still contain `s`, so it prints?       | no     |

Ernie ruled on the three questions #635 raised:

1. **A failed statement answers its failure.** Only success answers nothing.
2. **A body that ends in `;` answers nothing.** `{1; 2}` returns a value and
   `{1; 2;}` does not.
3. **A statement is not held.** `(1; 2)` is `2`, not `((1); 2)`.

The earliest testdoc, `hc/hc-paper-enp.hc` (2017), already read this way. #339
made a closure body return its last statement even when terminated, and #556
pinned `(1; 2)` as `((1); 2)`. Both are reversed here.

## What changed

Before (v0.70.0) and after:

| Expression          | v0.70.0    | Now   |
| ------------------- | ---------- | ----- |
| `{1; 2;} ()`        | `2`        | `()`  |
| `{1; 2;} () + 1`    | `3`        | `1`   |
| `{.a 1; .b 2;} ()`  | `.b 2`     | `()`  |
| `{.x 5;} ()`        | `(.x 5);`  | `()`  |
| `{_;} 3`            | `(3);`     | `()`  |
| `.f {1;}; f () + 1` | `(1);`     | `1`   |
| `.x (1;); x`        | `(1);`     | `()`  |
| `(1;) \| ()`        | `1`        | `()`  |
| `(1;) + 2`          | `(1);`     | `2`   |
| `(1; 2)`            | `((1); 2)` | `2`   |
| `(1; 2) + 1`        | `1`        | `3`   |
| `[1; 2]`            | `[(1); 2]` | `[2]` |

An operator applied to nothing reads `()`, so `() + 1` is `1`.

Unchanged:

```hc
; {1; 2} ()
# 2
; (.a 1;) .a
# 1
; (.a 1; 2)
# (.a 1; 2)
; {3;} & {_}
# [3, ;]
```

A terminated declaration still declares, and the aggregate prints it from the
property. Walking a closure's source walks syntax, so `;` stays a word (a16).

## How it is built

`FrameExpr.in` still answers a wrapper for a statement. The wrapper is how the
frame that evaluated the statement learns it was terminated. For a statement
that succeeded the wrapper is empty, so the value exists nowhere and no reader
can leak it. `FrameList.answersNothing` reads the wrapper: a statement that
succeeded and is not a declaration echo. The check is on the `;` the parser
recorded, not on nil, because a written `()` is data and `[(), 1]` keeps it.

- `FrameList.array_eval` and `FrameGroup.in` collect nothing for such a term. A
  group left with one value answers that value, as a group written with one term
  does. A group left with no term and no property is `()`.
- `FrameExpr.evaluateBody` and `stepBody` answer nil when a body's last run is
  one terminated statement that did not fail. A last run of several terms is a
  comma group, so `FrameGroup.in` decides it by the same rule.

```hc
; (2, 3;)
# 2
; {2, 3;} ()
# 2
```

Top level is a group, so `1; 2` answers `2` and a top-level statement leaves
nothing in what `evaluate` collects. A testdoc example that ends in `;` followed
by a trailing comment has no statement wrapper to mark it any more, so
`HCTest.isStatementSource` now reads the terminator past the comment.

## Failure

A statement that fails answers its failure. A body stops there, and a handler
catches it:

```hc
; {1 / 0;} () $!{0}
# 0
; {1 / 0; 2;} () $!{$#.#}
# “division-by-zero”
; (1 / 0;) $!{0}
# 0
```

What is left decides what a group answers, not how many statements were written.
A group left with one failure answers it, as a group written with one term and a
body with the same statements do:

```hc
; (1; 1 / 0;) $!{0}
# 0
; (1; 1 / 0) $!{0}
# 0
; {1; 1 / 0;} () $!{0}
# 0
```

## Open: a failure beside another term

a13/10 §4.2 says a group of two or more statements collects like an aggregate,
so it holds a failure and is not itself an error. Where the group is still left
with two terms, that is kept:

```hc
; (1 / 0; 2) $!{0}
# (($!.division-by-zero /); 2)
```

This is the one place a statement is still held. If "not held" and "failure
propagates" should both apply here, `(1 / 0; 2)` would answer the failure and
`2` would not run, as in a closure body. That reverses a13/10 §4.2, so it waits
for a ruling.

A second residue is older: an unterminated declaration answers its echo, so
`{.key 113} x;` at top level still leaves `(.key 113);` in the output, because a
declaration echo is never nothing. It declares into the call, not the file.
