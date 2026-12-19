# 09b: R3 from the Holder Index

**Author:** HCL (Claude), from Ernie's question of 2026-12-19\
**Status:** A proposal that replaces 09a's, and three corrections to 09a.
Nothing here is ruled or built. Answers marked "today" were produced on this
branch (`6cf29bd`, v0.67.3) by `hc -e` or by the two scripts in the appendix.
Answers marked "under the rule" are reasoned, not run.\
**Answers:** [09a](09a-HCL-resolving-r3-with-the-arc-arc.md), and through it
rule R3 of [09](09-HCL-no-more-special-cases.md).

## The question

Ernie, on reading 09a:

> Would it not be cleaner to simply have weak references to the handles?

**Yes, and the references are already there.** 09a did not find them.

## What 09a missed

`lib/frames/reference-tracking.ts` is Automated Reference Tracking. For every
aggregate it keeps the bindings that hold it: the holder frame, the key, and
whether the key carries the mutation marker. It is updated wherever a binding is
committed, and `holdersOf(x)` reads it. Nothing outside the module's own tests
calls `holdersOf` yet.

Three statements in 09a are therefore wrong:

1. "'only referenced from immutable handles' is something the interpreter cannot
   know today." It can. `holdersOf` answers that question.
2. The table row "noticing a crossing when a name is bound: no". Every binding
   is already recorded.
3. The lean "build the bit first". The record a bit would summarize exists in
   full, so 09a's two states and its "newcomer copies" rule are withdrawn.

## What the index says today

Each line is a source and the holders of one value in it, from script 2 in the
appendix. `!` marks a key that carries the mutation marker.

| Source                                    | Value      | Holders today                         |
| ----------------------------------------- | ---------- | ------------------------------------- |
| `.x_ [.a 1]; .y x_;`                      | `x_`       | `scope.x_!`, `scope.y`                |
| `.y [.a 1]; .x_ y;`                       | `y`        | `scope.y`, `scope.x_!`                |
| `.x_ [.a 1]; .z_ x_;`                     | `x_`       | `scope.x_!`, `scope.z_!`              |
| `.xs [[.a 1]]; .e_ (xs .0);`              | `e_`       | element `0!` of the list, `scope.e_!` |
| `.x_ [.a 1]; .ys [x_];`                   | `x_`       | `scope.x_!`, element `0!` of the list |
| `.x_ [.inner [.a 1]]; .y x_;`             | `x_.inner` | member `inner` of the outer frame     |
| `.Base_ [.a 1]; .k [.^ Base_; .b 2];`     | `Base_`    | `scope.Base_!`, parent edge `^`       |
| `.x [.a 1]; .f {.p _; 0}; f x; f x; f x;` | `x`        | `scope.x`, and `p` three times        |
| `.f {a}; .g f;`                           | `f`        | none                                  |

The first three rows are 09a's lines 1, 2 and 6, and the index already tells
them apart: an unmarked `y` beside a marked `x_`, against two marked names.

## The rule

**Before a write lands on a value, every reader of that value is moved to one
snapshot. Then the write lands in place.**

A holding is a **reader** when an immutable name reaches the value through it:

- a name in a scope is a reader when it has no marker;
- a member, an element or a parent edge of a frame is a reader when that frame
  has a reader, found the same way;
- a frame with both readers and writers is split first: its readers move to a
  snapshot of it, and the walk goes on from there.

The readers move and the writer stays. So mutable names keep aliasing each
other, and a binding never copies. All readers of one value move to the same
snapshot, so they stay identical to each other.

This is 10E §5's third part, read literally: the copy happens when mutation
meets an immutable handle, which is at the write and not at the binding.

### Checked against 09a's seven lines

| Line | Source                                                | Today                  | Under the rule         |
| ---- | ----------------------------------------------------- | ---------------------- | ---------------------- |
| 1    | `.x_ [.a 1]; .y x_; .x_.a 5; [x_.a, y.a]`             | `[5, 5]`               | `[5, 1]`               |
| 2    | `.y [.a 1]; .x_ y; .x_.a 5; [x_.a, y.a]`              | `[5, 5]`               | `[5, 1]`               |
| 3    | `.xs [[.a 1]]; .e_ (xs .0); .e_.a 5; [xs, e_]`        | `[[[.a 5;]], [.a 5;]]` | `[[[.a 1;]], [.a 5;]]` |
| 4    | `.x_ [.inner [.a 1]]; .y x_; .x_.inner.a 5; y`        | `[.inner [.a 5;];]`    | `[.inner [.a 1;];]`    |
| 5    | `.x_ [.a 1]; .ys [x_]; .x_.a 5; [x_.a, ys]`           | `[5, [[.a 5;]]]`       | `[5, [[.a 1;]]]`       |
| 6    | `.x_ [.a 1]; .z_ x_; .z_.a 5; [x_.a, z_.a]`           | `[5, 5]`               | `[5, 5]`               |
| 7    | `.o [.n 0; .set_ {@n _;}]; .r (o.set_ 9); [o.n, r.n]` | `[0, 9]`               | `[0, 9]`               |

The answers match 09a's on every line. The copies differ:

```hc
; .x_ [.a 1]; .y x_; [x_.a, y.a]
# [1, 1]
```

09a copies here, at the binding of `y`. This rule copies nothing, because
nothing is written.

## Why not weak references, literally

A weak reference does not clear while a program runs. Script 1 makes 200,000
weak references to garbage and forces two collections:

| When                                      | Still live |
| ----------------------------------------- | ---------- |
| in the same run, after two collections    | 200,000    |
| after the run yields, then one collection | 0          |

The module's own comment gives the same reason, citing #426: a weak reference
"would be kept alive for the whole job". So it holds each holder strongly, in an
index keyed weakly by the value. A back-reference of that kind adds no cycle the
collector cannot free, which is the cycle debt History 11E §6 names.

The cost is the eighth row of the table above. Each finished call left its `p`
as a holder of `x`. While `x` lives, the index keeps those frames, and the walk
before each write visits them. The answers stay right. The work and the memory
grow with the number of calls.

So a call has to drop its holdings when it answers, unless something captured
its frame. That is ARC's release. It is needed for cost and never for a right
answer.

## What exists and what is missing

| Needed                                          | Today                                              |
| ----------------------------------------------- | -------------------------------------------------- |
| the holders of a value                          | yes: `holdersOf`                                   |
| grading a name by its marker                    | yes                                                |
| one place that sees every write before it lands | yes: `beforeCommit`, called from 8 sites           |
| moving a member or element to a copy            | yes: `replaceMember`, `instanceCopy` (#401)        |
| moving a parent edge                            | yes: `setParent`                                   |
| grading an element by who holds its list        | no: every element is graded mutable (rows 4 and 5) |
| the upward walk, and the split                  | no                                                 |
| dropping a finished call's holdings             | no (row 8)                                         |
| closures in the index                           | no: "an atom or a closure has no identity" (row 9) |

## Choices for a ruling

- **B1. The rule above replaces 09a's A1, A3 and A4.**
- **B2. An element follows its list.** The index grades every element mutable,
  because an index hands out the value itself. The walk would grade it by who
  holds the list. Lines 3 and 5 need this.
- **B3. A member follows its frame, whatever its own spelling.** This is 09a's
  A5, and it revises my lean there. Spec a21/18 already rules that the first
  name of a path sets its authority. The same principle here changes fewer
  answers:

  ```hc
  ; .x_ [.inner [.a 1]]; .w_ (x_.inner); .w_.a 5; [x_, w_]
  # [[.inner [.a 5;];], [.a 5;]]
  ```

  Under B3 this stays as it is. If an unmarked key made a reader, `x_` would
  keep `[.inner [.a 1;];]`.
- **B4. A parent edge follows its frame too.** Today inheritance is live through
  any name:

  ```hc
  ; .Base_ [.a 1]; .k [.^ Base_; .b 2]; .Base_.a 5; k.a
  # 5
  ```

  Under B4 the immutable `k` keeps `1`, and a mutable `k_` would still see `5`.
  **Lean: yes**, since an exception for `^` would be a special case. It also
  answers question 21 of 06b: a signature linked under an immutable name cannot
  change under it.
- **B5. A finished call drops its holdings**, unless its frame was captured.
  **Lean: yes.** How "captured" is known needs design.
- **B6. Closures join the index.** R1 of 09 says a closure is a frame like any
  other. B4 cannot reach a signature until this is done.

## What this does not settle

- **Cost.** The walk runs before every write. Nothing was timed. 09a's bit
  survives only as a possible cache of the walk's answer.
- **Concurrency.** Untouched, as in 09a.
- **A value in mid-expression.** A value that no binding holds has no entry in
  the index. R3 promises something about names, so this may be acceptable, but
  no example was tried.
- **Identity.** After a write, a reader and the writer no longer hold the same
  frame, so `===` between them changes from true to false. That follows from R3
  under any design.

## Not checked

- The "under the rule" column is reasoned.
- How far B3 and B4 reach across the bundled `hc/` files.
- The figure records the module cites (015.23a, 015.24c §2) were not read.
- Whether `beforeCommit` has enough at hand to run the walk, or needs the path.

## Appendix: the two scripts

Script 1, run with `deno run --v8-flags=--expose-gc` on Deno 2.9.9:

```ts
declare const gc: () => void;

function holders(count: number): WeakRef<object>[] {
  const refs: WeakRef<object>[] = [];
  for (let i = 0; i < count; i++) refs.push(new WeakRef({ i }));
  return refs;
}
const live = (refs: WeakRef<object>[]): number =>
  refs.filter((ref) => ref.deref() !== undefined).length;

const made = holders(200000);
gc();
gc();
console.log("same run, after two collections:", live(made));

const later = holders(200000);
await new Promise((resolve) => setTimeout(resolve, 0));
gc();
await new Promise((resolve) => setTimeout(resolve, 0));
console.log("after the run yields, then one collection:", live(later));
```

Script 2, run from the repository root, once for each row:

```ts
import { evaluate } from "./lib/execute/evaluate.ts";
import { holdersOf } from "./lib/frames/reference-tracking.ts";

const scope = evaluate(".x_ [.a 1]; .y x_;");
const value = scope.get_here("x_").referent();
for (const holding of holdersOf(value)) {
  const where = holding.holder === scope ? "scope" : "other";
  const mark = holding.mutable ? "!" : "";
  console.log(`${where}.${holding.key}${mark} (${holding.kind})`);
}
```
