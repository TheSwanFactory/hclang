# 24e. Ruling on question 2: a run, a walk and a print

**Author:** Claude, at Ernie's request of 2026-12-20\
**Status:** Ruling on [24a](24a-Claude-questions-on-24.md) question 2. No
interpreter change yet.\
**Measured:** `evaluate` on #632's core at `b4b7a08` and on master at `aabb612`
(v0.71.1).

**Ernie, 2026-12-20: all three are bends, and the core follows master.**

## 1. A comma run stays a group

| Expression      | Core | Master   |
| --------------- | ---- | -------- |
| `{1, 2, 3;} ()` | `2`  | `(1, 2)` |
| `{2, 3;} ()`    | `2`  | `2`      |

Only the terminated term answers nothing. The run's other terms stay a group,
and a group of one is its term, as a27/05b §1 records for master.

## 2. A walk keeps `;` as a word

| Expression   | Core     | Master   |
| ------------ | -------- | -------- |
| `{3;} & {_}` | `[(3);]` | `[3, ;]` |

Walking a closure's source hands out its words, the separator included (a16).
The core hands back the statement whole.

## 3. A list prints its members, then its elements

| Expression        | Core               | Master            |
| ----------------- | ------------------ | ----------------- |
| `(.a 1; 2)`       | `(2, .a 1;)`       | `(.a 1; 2)`       |
| `(.a 1; .b 2; 3)` | `(3, .a 1; .b 2;)` | `(.a 1; .b 2; 3)` |
| `(2, .a 1)`       | `(2, a, .a 1;)`    | `(.a 1; 2)`       |

Ernie's lean was canonical order, if it was not worth much complexity. It costs
none: master does not remember the order things were written in. It always
prints members first, then elements. The core's `FrameList.toStringArray` prints
the elements and then appends `meta_string()`, so the change is the order of
those two in one method.

## 4. Not ruled: a declaration's echo as an element

The last row of §3 shows a separate difference. In `(2, .a 1)` and `[2, .a 1]`,
the core keeps the declaration's echo `a` as an element:

| Expression  | Core            | Master      |
| ----------- | --------------- | ----------- |
| `(2, .a 1)` | `(2, a, .a 1;)` | `(.a 1; 2)` |
| `[2, .a 1]` | `[2, a, .a 1;]` | `[.a 1; 2]` |

This is about what a declaration leaves behind, not about print order, so §3
does not decide it. The lean is master's: a declaration in a list sets a member
and adds no element (a27). It is open until ruled.
