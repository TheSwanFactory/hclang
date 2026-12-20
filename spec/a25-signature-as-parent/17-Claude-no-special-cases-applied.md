# 17: No Special Cases, Applied

**Author:** Claude, recording Ernie's direction of 2026-12-20\
**Status:** The rule is ruled (09, restated by Ernie). The order of work is
proposed and not built. Every answer below was produced by `hc -e` on
`spec/a26-immutable-means-unchanged` at `5eace6c3` (a26 with master v0.70.0
merged), unless it says otherwise.\
**Answers:** [09](09-HCL-no-more-special-cases.md), F4, and every record since
that deferred it: [13](13-Claude-ruling-r4-and-the-remaining-gaps.md),
[14](14-Claude-building-13.md), [15](15-Claude-ruling-on-14s-open-items.md).

## Why this record exists

09 stated the rule. The records after it kept breaking it, and so did I while
finishing a25: in one session I proposed a closure branch in `^`, then an
`ownsIdentity` answer per class, then a split between "code" and "values". Each
was a special case. Ernie:

> DEAR GOD PLEASE READ, UNDERSTAND APPLY THE NO SPECIAL CASE RULE because we
> seem to keep forgetting it.

> First: WRITE THIS DOWN SOMEWHERE SO WE DO NOT FORGET IT.

The rule is now in the root `CLAUDE.md` (Language Rulings) and in
`lib/frames/CLAUDE.md`, which every session reads. This record holds the
reasoning.

## The rule

From 09: "[an anonymous frame] should be like every other HC frame, and it is
mutable, so we do not need to create a copy. We only copy on write for immutable
handles."

1. **Every frame is mutable.**
2. **A name read hands out a handle that carries the name's marker,** whatever
   the value is.
3. **A write lands in place, unless it goes through an immutable handle,** which
   copies. That covers `^`, `.x_.m v` and `.x_.^ p` alike. An anonymous frame
   has no handle, so a write to it lands in place.

Nothing else decides. A read, a write, a copy or a walk that asks what kind of
frame a value is (closure, aggregate, atom, code) breaks the rule. When a design
seems to need such a test, the abstraction is wrong.

## What the rule explains: F4

09's F4 is still open:

```hc
; .f_ {a}; .s ((.a 1) ^ f_); [f_ (), s ()]
# [$!.name-missing “$:Frame.0.a”;, 1]
```

`^` signs a copy and leaves `f_` unsigned, so it breaks R2. The write itself
works when spelled as a member write:

```hc
; .f_ {a}; .f_.^ (.a 1); f_ ()
# 1
```

The cause is a special case in reading. An aggregate read through a name arrives
in a handle that carries the name's marker, so `^` follows R2 for it:

```hc
; .Base [.a 1]; .k_ [.b 2]; .k [.b 2]; .j_ (Base ^ k_); .j (Base ^ k); [k_, k]
# [[.b 2; .^ [.a 1;];], [.b 2;]]
```

A closure read through a name arrives as the closure itself, so `^` cannot tell
`f_` from `f`. Several names hold one closure:

```hc
; .f {a}; .g f; [f === g]
# [<>]
```

So writing in place would re-parent every name that holds it (breaking R3), and
copying leaves `f_` unsigned (breaking R2). The code chose to copy, and then
compensated with type tests: `closureHolder` gives a closure a handle for member
writes only, and `BindType` keeps a closure branch.

Under the rule, the read hands out the handle for every value, and the
compensation goes.

## The type tests to remove

Read from the code at `5eace6c3`:

- `FrameSymbol.projectRead` gives a handle only to a `FrameArray`, binds a
  `FrameLazy`, and copies anything else.
- `FrameSymbol.closureHolder` builds the handle a closure read did not get, for
  member writes.
- `BindType` signs a `FrameLazy` through `withSignature`, a copy, and sends
  everything else to `reparent`.
- `reparent` asks `ownsIdentity()` before writing in place.
- `ownsIdentity()` itself is true only for `FrameArray`.

`^` becomes C4's naming guess, which 09 kept (`.f (.a, .b) ^ {…}` names `f`),
plus the one write the rule describes.

## The walk

The footprint walk (`access-footprint.ts`, 1,194 lines) has a separate step for
each kind of term: `stepName`, `stepAlias`, `stepSymbol`, `stepReceiver`,
`stepClosure`, `stepGroup`, `stepTight`, `stepAggregate`, `stepOperator`,
`walkSymbol`, `walkName`, `walkAlias`, `walkReferent` and `walkCallable`. Its
`isState` decides what is state by class: `ownsIdentity()`, a plain `Frame`, or
a `FrameLazy` holding members (that last one from 14, my own call).

Ernie's model of the walk:

> Naively, I thought closure walk was atoms whose handle was the closure m…

(The message was cut off there.) Names are atoms in the code: `FrameSymbol` and
`FrameName` extend `FrameAtom`. So walking a closure means visiting the names in
its body, looking each up as a call would, and recording a read or a write by
the marker on the handle it reaches. Under the rule that is the whole walk. The
step kinds and `isState` re-derive by type what the handle already says.

Measured while trying the alternatives: moving `ownsIdentity()` up to `Frame`
broke about 50 lib tests, and opting atoms and expressions out still left about
40. Nearly all were in the walk and the event-dispatch certificates, which
counted body terms, groups and every called closure as state. That is the walk's
type tests disagreeing with the rule, not the rule failing.

## The order of work (proposed)

1. **The rule:** every name read hands out a handle with the name's marker, and
   a write copies only through an immutable handle. `projectRead`,
   `closureHolder`, `BindType` and `reparent` lose their type tests.
2. **The walk:** the names in a body, read through handles, replace the step
   kinds and `isState`.

Step 1 alone breaks the walk's tests, so both land on this branch together, and
the record after this one reports them.

## Not checked

- Whether `===`'s fallback to `==` for an atom survives step 1. That is
  equality, which 11 (R1-6) kept outside a25.
- Whether a reader snapshot can copy every frame. A closure has no instance copy
  today, and a snapshot refused one while `ownsIdentity()` was moved up.
- An atom's parent, which 11 left out of scope.
