# 05b: Resolutions of 05a

**Author:** Claude, at Ernie's request of 2026-12-20\
**Status:** Record. No interpreter change. Each answer below was produced by
`evaluate` on master at `17b11ab` (v0.71.0), the merge of #636.\
**Resolves:** [05a](05a-Claude-review-of-05.md). The fixes are #636's commit
`eec3e31`, "Address review of #636: one rule for a run of statements".

All four of 05a's findings were fixed before #636 merged, each with a claim.
Ernie resolved every review thread, the §2 thread included, and merged #636.

## 1. A body and a group agree about a comma run

`FrameExpr.bodyAnswer` answers nil only when the body's last run is a single
terminated statement. A run of several terms is a comma group, so
`FrameGroup.in` decides what it answers, for a body as for a group.

| Expression      | 05    | v0.71.0 |
| --------------- | ----- | ------- |
| `(2, 3;)`       | `2`   | `2`     |
| `[2, 3;]`       | `[2]` | `[2]`   |
| `{2, 3;} ()`    | `()`  | `2`     |
| `{1; 2, 3;} ()` | `()`  | `2`     |

The claims are in `lib/execute/evaluate.statements.test.ts` and
`doc/GRAMMAR.md`.

## 2. Ruled: a group decides by the terms that are left

05a §2 asked whether a group decides by the terms written or the terms left. The
fix built **left**: `FrameGroup.in` answers its one remaining term, a failure
included. Ernie resolved the thread that asked for the ruling and merged, which
this record takes as the ruling.

| Expression             | 05                           | v0.71.0 |
| ---------------------- | ---------------------------- | ------- |
| `(1 / 0) $!{0}`        | `0`                          | `0`     |
| `(1; 1 / 0) $!{0}`     | `($!.division-by-zero /)`    | `0`     |
| `(1 / 0;) $!{0}`       | `0`                          | `0`     |
| `(1; 1 / 0;) $!{0}`    | `(($!.division-by-zero /);)` | `0`     |
| `{1; 1 / 0;} () $!{0}` | `0`                          | `0`     |

A group left with one term now answers what the closure body with the same terms
answers. Where two terms are left, a13/10 §4.2 still holds and the group
collects:

```hc
; (1 / 0; 2)
# (($!.division-by-zero /); 2)
```

That is the one place a statement is still held, and 05's open section keeps it
open: making it answer the failure reverses a13/10 §4.2.

## 3. The testdoc runner reads a terminator past a comment

`HCTest.isStatementSource` reads the terminator past a trailing comment. A `#`
starts a comment only after whitespace and outside a text literal, since
operators such as `.#` and `$#` contain one. `hc/white-paper.hc` has its
original lines back, and 05a's example passes as a testdoc:

```hc
; .b_ [.k 42;];
; {@k 113} b_; # sets
; b_ .k
# 113
```

The test is in `lib/execute/hc-test.test.ts`.

## 4. The value no longer exists

`FrameExpr.asStatement` gives a successful statement that is not a declaration
an empty wrapper. A failure keeps its payload, and a declaration its echo. So
the readers 05a listed, which look through a wrapper with `answeredValue`, find
nothing to leak. `ImportProgress.collect` skips such a statement, so an import
answers its last result rather than an empty wrapper.

| Expression   | v0.71.0   |
| ------------ | --------- |
| `(1; 2)`     | `2`       |
| `(1; 2;)`    | nothing   |
| `{1; 2;} ()` | nothing   |
| `(.a 1;)`    | `(.a 1;)` |

This was 05a's suggestion. With it, what a run of terms answers is one rule,
owned by `FrameGroup.in`, which is the shape §1 needed.

## Still open

Both are 05's own open section, unchanged by the review:

1. A failure beside another term, `(1 / 0; 2)`, is held (§2 above).
2. An unterminated declaration answers its echo, so `{.key 113} x;` at the top
   level still leaves `(.key 113);` in the output.
