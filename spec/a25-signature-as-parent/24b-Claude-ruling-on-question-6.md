# 24b. Ruling on question 6, and what its port waits on

**Author:** Claude, at Ernie's request of 2026-12-20\
**Status:** Ruling on [24a](24a-Claude-questions-on-24.md) question 6. How it is
implemented waits on questions 1–5.\
**Measured:** `evaluate` on master a week ago at `c869a7a` (v0.66.0) and on
master at `aabb612` (v0.71.1).

## 1. The ruling

Rows 1–9 of [24](24-Claude-unwarp-and-restore.md) hold no complexity we do not
need. They are restored onto the core.

`closure-signature.ts` is the one file restored in two parts. Ernie agreed on
2026-12-20 that only the first comes back with the port.

1. **Positional and named binding.** This is old. A week ago, as now,
   `.f (.a, .b) ^ {a + b}` answered 3 to `f [1, 2]`, `f (1, 2)` and
   `f (.a 1, .b 2)`. The core lost it (20c §4, first difference), and needs it
   back.
2. **The signature as a declared parent.** This arrived this week, in #630, #631
   and #633. It comes back only as records 20–23f's design allows.

## 2. What the second part is

| Expression                        | A week ago                | Now                      | From       |
| --------------------------------- | ------------------------- | ------------------------ | ---------- |
| `f.^`                             | missing-argument errors   | `(.a, .b)`               | #631       |
| `.f_ {a}; .f_.^ (.a 1); f_ ()`    | `$!.not-an-aggregate .f_` | `1`                      | #631       |
| `((.a 1) ^ {a}) ()`               | `(.a 1, .a 1;)`           | `1`                      | #631, #633 |
| `f` printed                       | `{ a + b }`               | `((.a, .b) ^ { a + b })` | #631       |
| `.g [.a <(0).<>>] ^ {a}; g “x”`   | `“x”`                     | `$!.type-error`          | #630       |
| `.f (.a 1, .b) ^ {a + b}; .f.a 3` | `$!.not-an-aggregate .f`  | `$!.not-mutable .f`      | #631       |

In words: `f.^` reads the signature and `.f_.^ …` sets it, a signed closure
prints its signature so it reads back, a grouped default binds, and a schema in
the signature is checked. #630's schema check is older than a25's parent design
and separable from it. It may come back with the first part.

## 3. "Not an aggregate" names the wrong thing

By the grammar, a closure is an aggregate, as an array and a group are.
`$!.not-an-aggregate` comes from `FrameSymbol.memberSetter`, which refuses a
member write when the name it reads through hands out no handle. A week ago a
name holding a closure handed out the bare closure, so every member write on a
closure was refused, and the message blamed the closure. That was a special case
by kind of frame. #631 reaches closures through handles too, so the marker
decides, as the No Special Cases rule (17) requires: `.f_.^ (.a 1)` lands, and
`.f.a 3` is refused as not mutable.

Whatever the port does, the error should say what it checks: that no handle was
handed out, not that the value is not an aggregate.

## 4. What the port waits on

Restoring the first part is not independent of the other questions in 24a.

- **Question 3, `evaluation-scope`.** The signature fills a call's names through
  the scope's named roles. Whether the port uses those roles or 23d's positions
  decides how binding is rewritten.
- **Question 4, `frame-handle`.** Member writes on a closure, and so §3, depend
  on closures being reached through handles. Without handles the special case
  returns.
- **Questions 1 and 2, the statement bends.** A call with no argument, `f ()`,
  passes nil. How nil reaches a signature with defaults goes through the same
  dispatch that 23e changed and question 1 would fix.
- **Question 5, dispatch.** v0.69.0 made writing a closure's member a certified
  write, so a footprint-dispatched event may write `.c_.a 9` on a signed
  closure. If dispatch comes back, its walk has to read signatures as the port
  leaves them.

So question 6 is settled as a ruling, and its port follows the rulings on 1–5.
