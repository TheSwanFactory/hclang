# 26. The port mapped: every role of the scope and the handle

**Author:** Claude, at Ernie's request of 2026-12-20\
**Status:** A map, written before any of the port's code. Three questions in §4
need rulings; each has a lean.

[24g](24g-Claude-ruling-on-question-3.md) rules that a call's contexts are an
array of frames, and [24i](24i-Claude-ruling-on-question-4.md) §1 that the
marker belongs to the name and the call carries it. Both were written against
the core #634 left, whose evaluator was 2,563 lines.
[25c](25c-Claude-calls-made-implementing.md) §1 moved #632 to master's library
instead. So the port replaces master's `EvaluationScope` (672 lines) and
`FrameHandle` (264 lines), not the core's array. This record assigns each of
their roles a place in 25's design before any code changes, so a role that does
not fit is found now. 24g §5 asks for exactly this: a role the array cannot
express cleanly is a finding.

Every role fits one of four places:

- **A position** in the call's contexts: `[argument, parameter, callee]`, the
  callee being the running closure or the bound method (23d, 25 §5).
- **A view frame** in the contexts: a frame placed in the array that reads
  another frame in one way only. Master already has one (`LiveLookupContext`).
- **Lookup** from the session root, which holds `$$` (24g §3).
- **Fold state:** what the expression fold knows about its running answer
  because it evaluated that answer itself, chiefly the marker of the name the
  answer was read through. 25a §3 allows the authority of the names a call used,
  so long as it is never a handle attached to each value.

## 1. What the handle does

| Role                                                                           | Uses                             | Place                                                       |
| ------------------------------------------------------------------------------ | -------------------------------- | ----------------------------------------------------------- |
| H1. The marker reaches a method: `x_.set_ 5` binds a mutable `BoundMethod`     | `lookup_result`, `projectRead`   | Fold state: `.set_` applied to an answer read through `x_`  |
| H2. The marker reaches a binder: `.y x_` copies, `.s [x_]` copies              | `applyHeld`, `forBinding`        | Fold state, handed to the binder with the value             |
| H3. The argument's marker reaches the call: `{@key 113} base_` writes `base_`  | `frame-alias` find               | A position: the call carries the argument's marker (24i §1) |
| H4. A path's authority is its first name's: `.o_.inner.n 5`                    | `memberTarget`, `pathRead`       | Fold state: selection keeps the marker it was given         |
| H5. A functional update copies the path down to a write (#401)                 | `heldBy`, `copyOnWriteTarget`    | Fold state, or nothing: see question 2                      |
| H6. Applying through a name collects onto a copy: `xs 3` leaves `xs`           | `apply`, `collectingCopy`        | See question 3                                              |
| H7. A read reaches the value and its parents, never the scope read from (#400) | `lookup_here`, `lookup_links`    | Selection asks the value (`member`), never `up`             |
| H8. A read's evaluation roots: file scope and host                             | `readContext`, `evaluationRoots` | Lookup from the root (24g §3)                               |
| H9. Read-only views: an import's caller (#441), a resumed walk (a17), `.^`     | `LiveLookupContext`, `readOnly`  | A view frame; what is read through it is read unmarked      |
| H10. Transparency: print, equality, sizes, `===`, calls                        | twelve delegating overrides      | Gone with the handle: the value itself is passed            |

Most of the handle is H10, code that exists only to make the handle invisible.
It goes once nothing wraps a value. Everything else carries one bit, the marker,
from the name read to where it is used. H1, H2 and H4 are the same fold state:
the marker of the name the running answer was read through, kept while the fold
selects members and dropped when the answer leaves the fold. 25b §6 already
drops it there (`withoutAuthority`).

`BoundMethod` needs no change in kind. Its `ReceiverState` (receiver, mutable,
copy graph, read context) is already the call carrying the marker. Only how a
method gets bound moves, from the handle to the fold.

## 2. What the scope does

| Role                                                        | Uses | Files | Place                                                                          |
| ----------------------------------------------------------- | ---: | ----: | ------------------------------------------------------------------------------ |
| S1. `argument`, `parameter`: `_`, `.`                       |    5 |     2 | Positions 0 and 1                                                              |
| S2. `closure`: the running closure, its members, signature  |    2 |     2 | Position 2                                                                     |
| S3. `receiverState`: the method's receiver and marker       |   11 |     5 | Position 2, when the callee is a `BoundMethod` (24i §1)                        |
| S4. `enclosing`, `argumentAt`, `parameterAt`: `__`, `..`    |    3 |     2 | `boundIn()` from position 2 (23d)                                              |
| S5. `lexicalAt`: the carets `_^`, `_^^`                     |    1 |     1 | See question 1                                                                 |
| S6. `writeTarget`, `lexicalTarget`: where `.x 1` lands      |    7 |     5 | The last context that declares (24g §2)                                        |
| S7. `writeTargetRole`: construction, statement, handle      |    1 |     1 | `is.declares` on the target; "handle" goes with the handle                     |
| S8. `lookupFrames`, `withLayer`, `withOwnLayer`: name order |    8 |     5 | The array's own order                                                          |
| S9. `isArgumentLayer`: the argument read for its own only   |    1 |     1 | A view frame: own members and declared parents                                 |
| S10. `fileScope`, `hostNamespace`, `captureScope`           |    8 |     5 | Lookup from the root (24g §3)                                                  |
| S11. `accessOrigin`: who grades private and protected       |    2 |     2 | The receiver at position 2, else the write target                              |
| S12. `namedChild`, `resumedIn`: imports, resumed walks      |    2 |     2 | A read-only view frame ahead of the namespace or walk                          |
| S13. `foldedIn`: `{…} \| r` (25b §5)                        |    1 |     1 | `[local, closure view, …the bound contexts]`, binding no argument              |
| `from`, `call`, `root`, `anchor`: constructors              |   25 |    15 | The array literal; `from` becomes the identity, and its callers take `Frame[]` |

The lookup order is the array's order. The rules master enforces with named
roles become where a frame is placed: a construction's own frame goes first
(a16), a statement's target last, and the receiver behind the method's locals
(#382 H11). An argument or a closure read for its members and parents only
becomes a view frame, as an import's caller is already. No position other than 0
to 2 gets a meaning.

## 3. Findings

1. **The contexts need view frames.** A plain `Frame[]` cannot say "read this
   frame's own members and parents only" or "read through, never write". Master
   says it with a handle layer (S9, S2) and `LiveLookupContext` (S12). The port
   keeps it as frames in the array: one view for members-and-parents and one for
   read-only. That is still an array of frames, so it fits 24g, but it is more
   than positions alone.
2. **The marker is fold state, not a context.** Positions carry the call's
   markers (H3, S3). The marker of the name the running answer was read through
   lives in the expression fold, because no call exists yet when `x_.set_` is
   being folded. 24i §1 places the marker "next to the receiver in the contexts
   array", which covers the call. It does not cover the fold, so this is the
   reading of 24i the port takes.
3. **`writeTargetRole` survives as a flag.** `FrameName` asks whether the target
   is a construction to decide where `.^` may be declared, and an import inside
   a construction reads the file before the construction (#391). Both ask
   `is.declares` on the target, which the core already sets.

## 4. Questions

### 1. What do the carets count?

On master, and on #632 today, `_^` is the scope the closure was written in, and
in a method the level that reaches the method's aggregate reaches its receiver.
`hc/denum.hc` and the tutorials rely on it: `.d _^` inside a method is the
receiver. 23d's call-counting carets ("`_^` is the parameter of the running
call") were its first open choice and were never ruled.

**Lean: the carets stay lexical, as on master.** Positions express them with the
written structure 23d keeps (each term's parent is the list it was written in)
plus the receiver at position 2. No program changes.

### 2. Does a functional update copy lazily (#401) or wholly?

A mutating method reached through an unmarked name answers an updated copy. On
master the copy is lazy. Only the receiver is copied, and a write deeper down
copies the path to it, so whatever the update never writes keeps its identity:
`.q (p.set_ 9); q.w === p.w` is true. That laziness is most of the handle's
weight (H5: `heldBy`, `copyOnWriteTarget`, `replaceMember`, the copy graph in
`ReceiverState`, `$!.copy-on-write-boundary`). Kept, it becomes fold state that
remembers each answer's holder, which is a handle under another name.

**Lean: a functional update copies its receiver wholly, with `heldCopy`.** 24i
§3 already says that binding a value a second time copies it, and an update
binds its receiver into a new value. H5 then goes entirely, and so does
`$!.copy-on-write-boundary`: a write to an inherited slot lands in the copy's
own parent, as a marked write now does (25b §6). Three claims change:
`q.w === p.w` and `r.b_.side === a.b_.side` become `()`, and "rejects inherited
writes through a copy-on-write receiver" becomes a write that lands in the copy.
Equality (`=`) is unchanged everywhere. The cost is a whole copy per update,
paid only when a mutating method is called through an unmarked name.

### 3. What keeps `xs 3` from writing `xs`?

Applying an aggregate collects into it. A literal is fresh, so collecting in
place is unobservable. A value read through a name is not, so the handle sends
the collect to a copy (H6), marked or not, and an answer read through a name
keeps a read-only handle for the same reason. Once the handle is gone, the
marker cannot decide this. An unmarked name and an answer with no name both lack
authority, yet `xs 3` must not write `xs`.

**Lean: freshness belongs to the value, authority to the name.** The evaluator
already knows which frames the current evaluation made (`noteCreated`, the write
guard's ledger). A collect lands in place only on a frame this evaluation
created and no name holds yet, and otherwise on a copy. That is "write only what
the operation created" (#419), applied to application. A declared `apply_` stays
a method, and the name's marker decides it as for any method.

## 5. What the port is, in order

Each step keeps `test:all` passing.

1. Lookup from the root for the file scope and `$$` (S10, H8). No question.
2. View frames replace the closure, argument and read-only handle layers (S2,
   S9, S12, H9). No question.
3. The fold carries the marker. Selection, binders and calls take it from the
   fold (H1–H4, S3). This needs question 3's answer for H6.
4. The functional update, by question 2's answer (H5).
5. The handle is deleted (H7, H10).
6. Positions replace the scope's call roles, and the carets follow question 1
   (S1, S4–S7, S11, S13).
7. `EvaluationScope` is deleted, and its 25 constructor sites in 15 files take
   `Frame[]`.
8. `ARCHITECTURE.md` (Handles, Pipeline, Copy Contract) and the No Special Cases
   wording are rewritten, and the 25c records continue.

Only questions 1 and 2 can change what a program answers. With the leans, only
question 2 does, in the three claims it names. Everything #632 ships today keeps
its answers through the port, and `hc/composition.hc` checks that.
