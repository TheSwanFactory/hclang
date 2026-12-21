# 30. Arrows out; handles next

**Author:** HCL (Claude), 2026-12-20\
**Status:** Ruling, and built on #632.

Ernie: "I think we've gone off the rails. My instinct is to get rid of all the
concurrency work and handles for 632, and re-add `->` separately once we have a
better design." He then said yes to HCL's proposal:

1. remove `->` in #632;
2. remove the handle in a pull request of its own, after #632;
3. keep the write guard.

## 1. Why

**Most of the concurrency work was already gone.** #632 had deleted event
dispatch, the access footprint, ART's holder index, `dispatch-host.ts` and
`hc/art-dispatch-vact.hc`. What remained was the effect arrow: the registry
(`effect-registry.ts`, 248 lines), `hc/effect-arrow.hc`, and six claims across
`composition.hc` and `white-paper.hc`.

**The arrow was pulling the design off course.** It is the one consumer of a
place that keeps it after the read is over: 29's table lists it beside five that
use a place while a call runs. 27e T3 then needed `effectPlace` and
`moveEffects`. 28 §4 showed that an arrow registered through a path, `a_.b`,
cannot follow a copy unless the whole path is recorded.

Each ruling since 27e had added machinery to the handle, and the arrow added the
most. Taking the arrow out removes a consumer of the place, and a class of
questions with it, without changing what anything else answers.

## 2. What changed

- **`->` answers nothing.** The `Ops` table no longer holds it. The lexer still
  reads `->` as one operator, reserved, so `a -> b` cannot be misread as `a -`
  followed by an unterminated schema:

  ```hc
  .x_ [.v 1;]; x_ -> {1}
  # $!.name-missing “$:FrameHandle.165.->”;
  ```

- **The registry is deleted, with its tests.**
  - `effect-registry.ts` and `effect-registry.test.ts`.
  - `evaluate.effect-boundaries.test.ts`.
  - `Arrow` and its invoker in `ops/type-operations.ts`.
  - `Frame.effectPlace`, `FrameHandle.effectPlace` and their test.
  - `moveEffects` in `Frame.installCopy`.
  - The `EffectPlace` export.
  - 27e T3's test, and the web parity case for an arrow.
- **The commit seam is the guard alone.** Every commit point calls `guardWrite`
  before the write lands, and nothing after it: `MetaFrame.set`, `setParent`,
  `match_here`, `FrameArray.collect`, `reset` and `writeElement`, and
  `FrameHandle.writeTarget`. `beforeCommit` and `afterCommit` are gone.
- **The testdocs and docs follow.**
  - `hc/effect-arrow.hc` is deleted.
  - The white paper's "Effect Boundaries" section and `composition.hc`'s arrow
    block are removed.
  - `ARCHITECTURE.md`'s "Effects" section is now "The Write Guard".
  - `lib/frames/CLAUDE.md` asks a new commit path to call `guardWrite`.
  - CHANGELOG v0.72.0 says `->` is removed.

27e T3 is withdrawn with the arrow, and its claims go. T1, T2, T4 and F1–F3
stand.

## 3. What stays

**The write guard** (`write-guard.ts`, 67 lines) is not concurrency. It keeps
schema predicates read-only (25b §7), and it is now the only reason a commit
point has a hook.

## 4. Next: the handle

The handle comes out in its own pull request, after #632 ships as v0.72.0. That
is 29's question 2, option (a). The port changes no answer, so every claim #632
ships is its test.

29's question 1, how a place crosses dispatch once nothing wraps a value, is
still open. Without the arrow, the five consumers left all receive a place while
a call is running, and none stores it in a table that outlives the call. That
makes 29's lean, passing the place as an argument, a closer fit than it was. It
is not ruled here.

## 5. Bringing `->` back

A new design for the arrow must say what it observes now that binding shares
values. The starting points:

- 27e T3, that an arrow observes a place;
- 28 §4, that a place must then be a whole path, not a holder and a key;
- History 006.17, the arrow's origin.

It should be designed on places after the handle is gone, not on the handle.

## 6. Checks

Run locally with stand-ins for the JSR test libraries, before and after, on the
same harness:

| Suite                          | Before (`282ea0f`)     | After                  |
| ------------------------------ | ---------------------- | ---------------------- |
| `deno test lib`                | 1893 passed, 27 failed | 1858 passed, 27 failed |
| the failing tests              | 27                     | the same 27            |
| testdocs (`test-docs.ts`)      | 45 run, 0 failed       | 44 run, 0 failed       |
| lib branch coverage (stand-in) | 95.72%                 | 95.70%                 |

- **Tests.** The 35 fewer passes are the deleted effect tests. The 27 failures
  come from the stand-ins and fail on both trees; CI runs the real libraries.
- **Testdocs.** One fewer is `hc/effect-arrow.hc`. `composition.hc` and
  `white-paper.hc` each lose two claims and pass the rest.
- **Coverage.** CI measured lib branches at 96.05% on `282ea0f` against a 96%
  floor. A drop of 0.02 points leaves it above.

`deno fmt --check`, `deno lint` and `deno check` of the library's non-test files
pass.

## 7. The partition check goes too

CI's type check found one more user of the registry:
`experiments/006-partition-check`, the executable model of History 006.17 §6's
partition rule. Its README says nothing in the evaluator calls it, since HC has
no partitioned execution. It is concurrency work, so it is deleted, with its
`test:partition-check` task, its place in `check` and `test:all`, and its step
in the full coverage suite. `scripts/coverage-floor.test.ts` passes, 25 of 25.

## 8. A release check that was already red

CI's `build` had failed since the v0.72.0 bump (`282ea0f`), before this record.
Every test, testdoc and coverage floor passed; `deno publish --dry-run` refused
a slow type in the public API: `FrameHandle.referent(path = new Set<Frame>())`
had no explicit parameter type. It and the same override in `FrameExpr` now
declare `path: Set<Frame>`. With arrows removed, lib's branch coverage in CI is
96.01% against its 96% floor.
