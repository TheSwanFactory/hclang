# 28. Building 27e

**Author:** Claude, 2026-12-20\
**Status:** Built. Records the calls made while building
[27e](27e-HCL-rulings-on-27d.md)'s four rulings and three fixes. Ernie: "Read
27e and execute. Use your best judgement, and record in 28."\
**Builds:** 27e T1–T4 and F1–F3, on PR #632.

Every claim 27e owes now answers as owed and is a test:

| Ruling | Claim                                                                  | Answer      |
| ------ | ---------------------------------------------------------------------- | ----------- |
| T1     | `.base_ [.key 42;]; {@key 113} base_; base_.key`                       | `113`       |
| T2     | `.f ((.b, .c 0) ^ {b + c}); f [1, 7]`                                  | refuses `7` |
| T2     | `.f ((.b, .c 0) ^ {b + c}); f (.b 1, .c 7)`                            | `8`         |
| T2     | `.f ((.c 0; .b, .c) ^ {b + c}); f [1, 7]`                              | `8`         |
| T3     | `… x_ -> {log_.tick_ ()}; .y_.v 5; log_.n`                             | `0`         |
| T3     | `… x_ -> {log_.tick_ ()}; .y_.v 5; .x_.v 9; log_.n`                    | `1`         |
| T4     | `.c_ [.n 0;]; .o [.k 0; .bump_ {.c_.n 1; @k 1;};]; … [c_.n, r.k, o.k]` | `[1, 1, 0]` |
| F1     | `.x [.v 1;]; .s_ [x, x]; .s_.0.v 5; [x.v, (s_ .0).v, (s_ .1).v]`       | `[1, 5, 1]` |
| F2     | `.x_ [.v <0.<>> 1;]; .y x_; .x_.v “s”; [x_ === y, x_.v]`               | `[<>, 1]`   |

The tests are in `lib/execute/evaluate.member-writes.test.ts` ("the place
decides") and `lib/execute/evaluate.signatures.test.ts`.

## 1. T4: the copy graph goes

`ReceiverState.copyOnWrite`, `BoundMethod`'s boundary refusal, the handle's copy
graph, `FrameHandle.copyOnWriteScope` and `$!.copy-on-write-boundary` are gone.
`FrameHandle.copyOnWriteTarget` is now `writeTarget`, and it answers a frame,
never a refusal. A functional update copies its receiver, and every other write
in the body goes through its own place. The test that expected the boundary
refusal now expects the write: `@count 5` in a functional update writes `count`.

## 2. F1: the exact slot, and two holes it exposed

`Frame.installCopy(member, copy, key)` now requires the key and replaces that
slot alone. `^` names the declared parent, an index key an element
(`FrameArray.installElement`), and any other key a member. `installAnywhere` is
gone. A protected or private member is found under `_k` or `__k`
(`FrameHandle.slotKey`).

The copy graph had been hiding two holes, which the count model now closes:

- **The holder first.** `writeTarget` resolves its holder before it asks whether
  its target is shared. A holder copied for this write holds the target a second
  time, so the target is then copied too. Before,
  `.x_ [.b [.v 1;];]; .y x_;
  .x_.b.v 5` left `b` unshared and wrote it in
  place, so `y.b.v` was `5`. It is `1`.
- **Inherited slots.** A write to a slot reached through declared parents owns
  each shared parent on the way, top-down (`FrameHandle.ownSlot`), even when the
  member it writes is held only once. Without this, a functional update's
  `.items_.0 9` on a receiver whose parent is `base_` wrote `base_`.

## 3. F2: checks before copies

`FrameSymbol.apply` asks for the path's permission (`memberRefusal`), then reads
the slot as it is for its schema, its constant and its numeric key, and only
then asks the handle for its write target. `writeTarget` calls `beforeCommit` on
the target, and on each parent it owns, before copying it. So a refused write
copies nothing, and `x_ === y` holds after it.

An alias write to an inherited slot used to copy the parents first
(`ownParents`). It now goes through a chain of handles, one per declared parent
(`inheritedPlace`), and a member setter on that chain (`setterThrough`), so it
checks before it copies too.

## 4. T3: where an arrow's place comes from

`Arrow` records the slot its operand was read through, which the handle knows
(`Frame.effectPlace`, a holder and a key). `Frame.installCopy` moves to the copy
the arrows registered through the slot it fills (`moveEffects`), and leaves the
others with the value the other bindings still hold. `carryEffects` is gone. A
functional update's copy carries none, as before.

Two limits follow from a place being one holder and one key:

- **An operand read through no slot has no place.** A closure read by name is
  not read through a handle, and neither is a literal, so its arrow observes the
  value. It fires on an in-place write and never moves to a copy.
- **A place is the last step of a path.** `a_.b -> cb` records `a`'s slot `b`.
  If a later write through `a_` copies `a` first, `b` is then installed in the
  copy of `a`, which is not the slot the arrow recorded, so the arrow stays on
  the original `b`. Measured: with `.y a_` sharing `a`, `.a_.b.v 5` leaves
  `log_.n` at `0`, where the place owes `1`; without `y` it is `1`. Recording
  the whole path would fix this. Nothing in `hc/` or the tests registers an
  arrow through a path.

No dispatch witness in `hc/art-dispatch-vact.hc` changed. The whole suite,
`hc/composition.hc`'s arrows included, answers as before.

## 5. T2: positions, members, and an argument read by name

The declaration record is gone: `declaredNames`, `declaredNameAt`,
`positionalElements` and `evaluateDeclaring`. A signature's names
(`signatureNames`) are its bare-name elements, which are positions, in written
order, and its members, which are defaults. A group in a signature that holds
properties, `[(.a 1), .b]`, contributes its own of both. A schema-only
declaration, `.n <s>`, answers the name, so it is a position with a schema.

27e gives `f [1, 7]` and `f (.b 1, .c 7)` but not the rule between them, so I
made one:

- **Open positions take elements.** An argument's elements fill the positions it
  did not give by name, in order, and one left over is refused. This is 27a
  §2.8: `(.a 1)` is `(.a 1; 1)`, so `f (.a 1)` against `(.a, .b)` binds `b` to
  `1`. An argument meant to give names only terminates its declarations,
  `(.a 1;)`.
- **With no position open, an argument that gives names is read by name.** Its
  elements are what its declarations answered, at most one for each member, and
  any beyond that is refused (`answeredBeyond`). So `f (.b 1, .c 7)` gives both,
  and `f (.a 1, .b 2, 7)` still refuses `7`, as v0.63.0 promised. The bound is a
  count, not a guess about which element came from which declaration.
- **A lone value is unexpected when no position is open:** `(.n 1)^{…}` refuses
  `4`. With positions open it fills none, as before, and they are reported
  missing.

A REST request record is read the same way. It is a record when nothing is left
beyond `answeredBeyond`, so `[.path “x”]` is one and `[.path “x”, 1]` is not. No
REST source needed a `;`.

`ClosureSignature.render` stays, rewritten. The ordinary printer gives a schema
its own member, `.n.<> <s>`, which reads back as no schema, so a signed closure
still needs its own printer. Under T2 members never were positions, so printing
them first moves none. It prints each member with its schema, then every element
as written, and a schema-only position as `.n <s>`. `(.b, .c 0)` now prints as
`(.c 0; .b, 0)`, which reads back as the same parent. It no longer drops the
`0`: that would need guessing which element a declaration answered.

**Cost.** No signature in `hc/` gave a defaulted name by position. The claims
that changed are:

- `hc/white-paper.hc` and `hc/testdoc.hc`: `join-name (.middle “Q”)` becomes
  `join-name (.middle “Q”;)`. Unterminated, the `“Q”` is an element and fills
  `last`, by 27a §2.8. That is the one change to the white paper.
- `hc/testdoc.hc`: `double (.m 5;)` and `spread (.ways 3; 10)` likewise. The
  claim that `join-name [“John”, “Doe”]` answers `“Doe, John”` now refuses
  `“Doe”`, and a new claim answers `“Doe, Jane”` for `join-name [“Doe”]`.
- `doc/GRAMMAR.md`'s Closure Signatures section teaches the rule above.

## 6. F3: an atom puts itself into the fold

`Frame.foldInto(fold)` puts an atom into a fold of walked atoms (`AtomFold`). By
default an atom is a term. A `;` word ends a statement, a `,` word ends a term,
and any other word resumes as the atom it spells through `FrameWord.resume`. A
scoped term resumes in its closure's scope. `reread.ts` installs
`FrameWord.resume` because it can import the symbol classes and `FrameWord`
cannot, as `FrameList.walkSource` is installed. `Frame.resumes()` tells the
reduce operator that a walk is code, so `ReduceElements` no longer asks
`instanceof FrameWord || instanceof FrameScoped`. Its other `FrameScoped` test
picks the source a held aggregate is walked from, which is no separator, and it
stays.

## 7. T1: a closure a call answers

The white paper's claim already held. The one gap was a closure that a call
answers, which captured the call's argument with its authority:
`.mk {{@key 113}}; .k (mk base_); k ()` wrote `base_`, on master too.
`FrameLazy.withoutAuthority` now rebinds such a closure to its captured scope
seen without write authority (`EvaluationScope.withoutAuthority`). The argument
and each handle among the scope's layers lose their authority. So `k ()` reads
`base_` and is refused `$!.not-mutable @key`. A closure whose scope grants
nothing answers itself, so identity is kept wherever nothing is withheld. `_`
bound to a name already held no authority, since binding stores the value.

## 8. Checks

`deno task test` passes: lib, cli, and 45 testdocs. `deno task coverage:check`
passes; lib branches are 5329/5548, 96.05% against a 96% floor. Lint, fmt and
doc lint are clean. `EffectPlace` and `AtomFold` are exported as types from
`lib/mod.ts`, since public methods name them.
