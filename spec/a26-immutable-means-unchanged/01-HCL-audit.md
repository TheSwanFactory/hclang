# 01: Audit

**Author:** HCL (Claude), at Ernie's direction of 2026-12-19\
**Measured on:** `master` at `6cc58d6` (v0.67.2). Each `#` line quotes the last
answer of the line above it, from `hc -e`. The holder tables come from the
script at the end.\
**Background:** spec a25 records
[09](https://github.com/TheSwanFactory/hclang/blob/spec/a25-signature-as-parent/spec/a25-signature-as-parent/09-HCL-no-more-special-cases.md)
(rule R3),
[09a](https://github.com/TheSwanFactory/hclang/blob/spec/a25-signature-as-parent/spec/a25-signature-as-parent/09a-HCL-resolving-r3-with-the-arc-arc.md)
and
[09b](https://github.com/TheSwanFactory/hclang/blob/spec/a25-signature-as-parent/spec/a25-signature-as-parent/09b-HCL-r3-from-the-holder-index.md)
on #631, which found this question and recommended a spec of its own. Issue #624
reports one route of the same failure.

## The rule today

A name's trailing `_` says whether a write through it may change the value it
holds. A write through an unmarked name is refused:

```hc
; .y [.a 1]; .y.a 5
# $!.not-mutable .y
```

That guards the name, not the value. Nothing stops a write through another name
that holds the same value.

## Where an immutable name sees a write

| #  | Source                                                                 | Answer                 |
| -- | ---------------------------------------------------------------------- | ---------------------- |
| L1 | `.x_ [.a 1]; .y x_; .x_.a 5; [x_.a, y.a]`                              | `[5, 5]`               |
| L2 | `.y [.a 1]; .x_ y; .x_.a 5; [x_.a, y.a]`                               | `[5, 5]`               |
| L3 | `.xs [[.a 1]]; .e_ (xs .0); .e_.a 5; [xs, e_]`                         | `[[[.a 5;]], [.a 5;]]` |
| L4 | `.x_ [.inner [.a 1]]; .y x_; .x_.inner.a 5; y`                         | `[.inner [.a 5;];]`    |
| L5 | `.x_ [.a 1]; .ys [x_]; .x_.a 5; [x_.a, ys]`                            | `[5, [[.a 5;]]]`       |
| L6 | `.Base_ [.a 1]; .k [.^ Base_; .b 2]; .Base_.a 5; k.a`                  | `5`                    |
| L7 | `.a [3, 1]; .SetM {.d_ _; .d_.z 9; d_}; .ra (SetM a); [ra === a, a.z]` | `[<>, 9]`              |

- **L1 and L2:** an unmarked and a marked name share one value. Whichever came
  first, the write through `x_` reaches `y`.
- **L3 to L5:** the same through an element or a member, in either direction.
- **L6:** an immutable name's declared parent changes under it.
- **L7:** a call binds what it was handed to a marked local and writes it. This
  is #624's first row. #624 lists five more routes through calls and method
  receivers. All are L2 with a call in between.

## What is intended and must stay

| #  | Source                                                   | Answer                         |
| -- | -------------------------------------------------------- | ------------------------------ |
| K1 | `.x_ [.a 1]; .z_ x_; .z_.a 5; [x_.a, z_.a]`              | `[5, 5]`                       |
| K2 | `.o [.n 0; .set_ {@n _;}]; .r (o.set_ 9); [o.n, r.n]`    | `[0, 9]`                       |
| K3 | `.x_ [.inner [.a 1]]; .w_ (x_.inner); .w_.a 5; [x_, w_]` | `[[.inner [.a 5;];], [.a 5;]]` |
| K4 | `.x_ [.a 1]; .y x_; [x_.a, y.a, x_ === y]`               | `[1, 1, <>]`                   |

- **K1:** two marked names are aliases of each other (History 10E §5).
- **K2:** a mutating method through an unmarked name writes a copy (#401).
- **K3:** a member under an unmarked key, reached from a marked name, is written
  in place. Spec a21/18 rules that the first name of a path sets its authority.
- **K4:** while nothing is written, the two names share one value.

## What already exists

**The holder index.** `lib/frames/reference-tracking.ts` (Automated Reference
Tracking) keeps, for every aggregate, each binding that holds it: the holder
frame, the key, and whether the key carries the marker. It is updated wherever a
binding is committed. `holdersOf(x)` reads it. **No code outside the module and
its tests calls it.**

What it answers for this audit's values (`!` marks a marked key):

| Source                                    | Value      | Holders                    |
| ----------------------------------------- | ---------- | -------------------------- |
| `.x_ [.a 1]; .y x_;`                      | `x_`       | `scope.x_!`, `scope.y`     |
| `.y [.a 1]; .x_ y;`                       | `y`        | `scope.y`, `scope.x_!`     |
| `.x_ [.a 1]; .z_ x_;`                     | `x_`       | `scope.x_!`, `scope.z_!`   |
| `.xs [[.a 1]]; .e_ (xs .0);`              | `e_`       | `list.0!`, `scope.e_!`     |
| `.x_ [.a 1]; .ys [x_];`                   | `x_`       | `scope.x_!`, `list.0!`     |
| `.x_ [.inner [.a 1]]; .y x_;`             | `x_.inner` | `outer.inner`              |
| `.Base_ [.a 1]; .k [.^ Base_; .b 2];`     | `Base_`    | `scope.Base_!`, `k.^`      |
| `.x [.a 1]; .f {.p _; 0}; f x; f x; f x;` | `x`        | `scope.x`, `p` three times |
| `.f {a}; .g f;`                           | `f`        | none                       |

The index already separates L1 and L2 from K1. Three gaps show:

- **Elements are graded marked.** An index key always counts as mutable (rows 4
  and 5), whoever holds the list.
- **Finished calls stay.** Each call of `f` left its frame's `p` as a holder of
  `x` (row 8). The index holds holders strongly, so those frames live as long as
  `x` does.
- **Closures are absent.** "An atom or a closure has no identity" (row 9).

**One seam before every write.** `beforeCommit` in
`lib/frames/effect-registry.ts` opens every commit: four sites in `frame.ts` and
four in `frame-array.ts`.

**Moving a binding to a copy.** `instanceCopy`, `replaceMember` and the lazy
path copy of #401 (`FrameHandle.copyOnWriteTarget`) do this for a mutating
method's receiver. `setParent` moves a parent edge.

## Why the index does not hold weak references

The module's comment says a `WeakRef` "would be kept alive for the whole job",
citing #426. Measured on Deno 2.9.9 with `--v8-flags=--expose-gc`, making
200,000 weak references to garbage:

| When                                      | Still live |
| ----------------------------------------- | ---------- |
| same run, after two forced collections    | 200,000    |
| after the run yields, then one collection | 0          |

The ECMAScript spec keeps a target alive until the current job ends, and an HC
evaluation is one job.

## Not checked

- Whether `beforeCommit` has the path a write came by, or only the frame.
- The figure records the module cites (occurrence/figure 015.23a, 015.24c §2).
- How many bundled `hc/` files or testdocs depend on L1 to L7 behaving as they
  do.

## The script

Run from the repository root:

```ts
import { evaluate } from "./lib/execute/evaluate.ts";
import { holdersOf } from "./lib/frames/reference-tracking.ts";

const scope = evaluate(".x_ [.a 1]; .y x_;");
const value = scope.get_here("x_").referent();
for (const holding of holdersOf(value)) {
  const where = holding.holder === scope ? "scope" : "other";
  console.log(`${where}.${holding.key}${holding.mutable ? "!" : ""}`);
}
```

The rows with a path read the member with `get_here` before asking.
