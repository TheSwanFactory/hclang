# 24f. Ruling: a declaration answers its value

**Author:** Claude, at Ernie's request of 2026-12-20\
**Status:** Ruling on what [24e](24e-Claude-ruling-on-question-2.md) §4 left
open. No interpreter change yet.\
**Measured:** `evaluate` on #632's core at `b4b7a08` and on master at `aabb612`
(v0.71.1).

## 1. The question

`.a 1` in `(2, .a 1)` has no `;`, so it is an expression, not a statement. What
element does it leave?

| Expression   | Core            | Master      |
| ------------ | --------------- | ----------- |
| `(2, .a 1)`  | `(2, a, .a 1;)` | `(.a 1; 2)` |
| `(2, .a 1;)` | `(2, .a 1;)`    | `(.a 1; 2)` |
| `(.a 1, 2)`  | `(a, 2, .a 1;)` | `(.a 1; 2)` |
| `(.a 1)`     | `(a, .a 1;)`    | `(.a 1;)`   |
| `{.a 1} ()`  | `a`             | `.a 1`      |

Master treats a declaration as if it ended in `;`: `(2, .a 1)` and `(2, .a 1;)`
print alike. Ernie: we don't assert a trailing semicolon. The core keeps the `;`
distinction, but the element it leaves is the setter, which prints as the name
`a`.

Ernie set the test on 2026-12-20: reduce special cases, judged by how simple the
resulting code is, not by its distance from master. Two readings were weighed.

- **A. An unterminated term always contributes its value.** A term followed by
  `;` answers nothing. Every other term contributes its value as an element, and
  a declaration's value is the value it binds. One rule, no exceptions.
- **B. Echo the declaration as written.** The element is the declaration itself,
  so a list would hold a setter as a value, printing as `.a 1`. Printing members
  and then elements would show it twice, `(.a 1; 2, .a 1)`, unless the list
  remembered which members came from echoes. Reading the element, `(2, .a 1).1`,
  would answer a setter rather than `1`. Two special cases.

## 2. The ruling

**Ernie, 2026-12-20: A. A declaration answers its value.** `.a 1` binds `a` to
`1` and answers `1`. Only `;` makes a term answer nothing, for a declaration as
for any expression.

| Expression   | Answer         |
| ------------ | -------------- |
| `(2, .a 1)`  | `(.a 1; 2, 1)` |
| `(2, .a 1;)` | `(.a 1; 2)`    |
| `(.a 1, 2)`  | `(.a 1; 1, 2)` |
| `[2, .a 1]`  | `[.a 1; 2, 1]` |
| `(.a 1;)`    | `(.a 1;)`      |
| `(.a 1)`     | `(.a 1; 1)`    |
| `{.a 1} ()`  | `1`            |

Each printed form reads back to an equal value, members first (24e §3).

## 3. What it changes

- **It overrides a27 for a group of one declaration.** a27 (v0.70.0) made
  `(.a 1)` print as `(.a 1;)` with `.#` 0. Now `(.a 1)` is `(.a 1; 1)`, with one
  element, and only `(.a 1;)` has none. a27's own design is kept: a group whose
  one term gave it a property answers the group, holding that term's value. The
  value is now `1`, not an echo that then counted as nothing.
- **It settles the residue 05 left open.** a27/05 found that an unterminated
  declaration answers its echo, so `{.key 113} x;` left `(.key 113);` in the
  output. A declaration's value is the value it binds, so there is no echo to
  leave.
- **The core changes in one place.** Its setter answers itself, which prints as
  the name. It answers the bound value instead.
- **Master differs too.** Master asserts the `;` that was not written. When #632
  ships, master's behavior changes with it.
- **Restored testdocs may need updating.** A claim that expects an unterminated
  declaration to echo, such as `; .x 5` with `# .x 5`, answers `5` instead.
