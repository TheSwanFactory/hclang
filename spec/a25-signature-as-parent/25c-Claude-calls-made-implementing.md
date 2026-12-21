# 25c. Calls made implementing 25 and 25b

**Author:** Claude, under Ernie's instruction of 2026-12-20 to implement 25 and
25b, using their laws to make the calls the rulings leave open and recording
each here.\
**Status:** Written as the work goes; each call names the commit that makes it.

## 1. The library is master's, with the design applied

The core #634 left on this branch is v0.7.5's evaluator: whole numbers, the
operators `+ - * ^ & |`, and 2,563 lines of library. The rest of the branch,
`cli/`, `web/`, `hc/` and `doc/`, is master's. Restoring rows 1–9 of 24 onto
that core would first have to bring back master's `Frame`, `FrameSymbol` and
`FrameExpr`, which the rows' 75 files are written against, and the branch would
not pass its own suite until the end.

The finished library is the same either way: master's features, without what 24h
and 24i remove, with 25's rulings applied. So the work starts from master's
library, which passes `test:all`, and applies the design one ruling at a time,
keeping the suite passing at every commit. The core's evaluator laws (20, 23a,
23b, 23d, 23e, 23f) are 25b §1's laws 1 and 2, and each is checked against
master's evaluator as the work reaches it.

## 2. Dispatch goes, and the guard is "not created here"

Applying 24h removes `$$.dispatch` with `event-dispatch.ts` and
`dispatch-host.ts`, the footprint walker `access-footprint.ts`, and all of
`reference-tracking.ts`: holdings, versions, lookup probes and read guards. The
statement stepping that only the dispatcher used (`FrameExpr.stepBody`,
`FrameLazy.steps`, `BoundMethod.steps`) goes with them.

What remains is `write-guard.ts`. While a guard is active, every frame made
notes itself as created, and every commit refuses a frame the guarded work did
not create. Master's guard refused only writes to what it called state
(`isState`, a test of frame type); this one refuses every write it did not
create, as 24h §3 asked. Nothing in the suite depended on the difference.

The build-time check asks each collected atom, not a walker
(`Frame.writesAmong`, `writesIn`). A dotted word that begins its statement
declares; an alias given a value writes unless declared; a marked member given a
value writes its receiver unless the statement begins with a declared name; a
list written in the body writes what its terms write; a closure written in the
body writes nothing. `.p {bump _}` therefore builds, and its match is refused
when `bump` writes: the one claim that changed.

`hc/art-dispatch-vact.hc` was the dispatcher's witness throughout: even its
arrow sections, W11, W14 and W15, test how dispatch policies schedule arrows.
24h §2 keeps the arrow's facts, so they move, as plain calls, to a new testdoc,
`hc/effect-arrow.hc`, and the witness is removed. Writing the same closure
literal twice registers two callbacks; registration is idempotent per callback,
so the testdoc names one.

## 3. A declaration answers its value

Applying 24f removes the echo: `FrameBinding`, `FrameLiteral`, `ParentEcho` and
the redeclaration record go from `frame-symbol.ts`, and each list helper that
read an echo back (`echoedBinding`, `renderedTerms`, `holdsAsProperty`,
`reownedEcho`) goes from `frame-list.ts`. A declaration sets its slot and
answers the value; `.^` answers its argument after setting the parent. What a
list keeps is decided by one test: a term is an element unless it is a
statement, and a statement that did not fail answers nothing. `(.a 1)` is
`(.a 1; 1)`, `(2, .a 1)` is `(.a 1; 2, 1)` and `(.a 1;)` is `(.a 1;)`.

### 3.1 A list records the names its terms declared

Signatures and REST records read a declared term by its name, and with no echo
the value no longer says which name it was declared as. So each list evaluated
from source records, per kept term, the name that term declared, by comparing
the list's properties before and after the term. `declaredNameAt` reads it,
`positionalElements` answers the elements no name declared, and a copy keeps the
record. A signature reads its names and defaults from it, a call's argument
gives its declared terms by name, and a REST request record is one with no
positional elements. Nothing reads the record to decide a value's type.

### 3.2 Only the tight signature names a closure

With nothing in `^` that knows signatures (25b §4), loose
`.f (.a, .b) ^ {a + b}` binds `f` to the group and answers the closure, which
nothing names. The tight spelling binds `f` to the closure. Every loose
signature in `hc/`, `doc/` and the tests is rewritten tight. `^^` follows: it
answers a copy of its closure with the return contract, and anything else
unchanged, so `.f {…}^^<…>` binds the contracted copy.

### 3.3 An object literal terminates its last declaration

`[.re 1; .im 2]` now holds the element `2`. A class or record literal meant to
hold only properties ends with `;`: `[.re 1; .im 2;]`. Every such literal in the
bundled files, docs and tests is terminated. `hc/rest.hc` and `hc/rest-auth.hc`
needed no change, since records are read by name (§3.1).

### 3.4 A statement fails when its value is an error

A statement failed when its value held an error, so `.w _;` with an argument
that held one stopped its body. Now a statement fails only when its value is an
error (`isError`), in `asStatement` and in the body's sequence loop, which is
25b §1's first law: a value evaluates to itself.

### 3.5 A failing terminated body answers its failure

`{1 / 0;} ()` answered the wrapper that recorded the terminator, which is not an
element, so `[{1 / 0;} (), 5]` lost the error. A body whose last statement is
terminated answers nil when the statement succeeds and the failure itself when
it fails (25b §2: only success answers nothing).

### 3.6 Repetition keeps a group that holds only properties

`finishRepetition` answered nil for a group with no elements, which dropped
`(.a 1;)` when it was repeated. A group answers nil only when it holds neither
elements nor properties.

### 3.7 Claims that changed with the echo

- A top-level program answers its terms, so `.x 1; .y 2; x + y` is
  `[.x 1; .y 2; 3]` and a test reads the answer as `evaluate(src).at(-1)`.
- A leading-operator declaration answers its value like any other: `- [1, 2]`.
- `.x <> 42` binds `x` to `<>`, as master already did; the claim now shows it.

### 3.8 Coverage

Removing dispatch, the walker and the echo removed well-covered code, which
lowered lib's branch rate below its floor. New tests cover the paths this branch
changed: a signature term that declares no name, a bare name beside a
declaration, `^^` on a non-closure, a type that is not a schema, a refused write
ending arrow delivery, and a scoped term sized and applied. The REST refusal
test terminates its declarations, so each assertion again reaches the refusal it
names. `FrameList.nativeSizeShape` no longer repeats the observation-error check
its two callers already make.

## 4. `|` folds from its operand

Applying 25b §5, `|` over a closure no longer calls it. `FrameLazy.foldFrom`
evaluates the body with the receiver as its first running answer: a `FoldStart`
term, a value that evaluates to itself, is put ahead of the body's first term,
so the evaluator's own fold runs from it. `{+ 1} | 5` is `5 + 1`, and
`{_ + 1} | 5` reads as `5 _ + 1` does wherever it is written.

The body evaluates in the scope the closure was bound in, with a fresh frame for
what it declares (`EvaluationScope.foldedIn`). The fold binds no argument, so
`_`, `__` and the carets read what they read where the body was written:
`{{+ _} | 3} 7` is `10`. The receiver is not a scope, and neither a signature
nor a return contract applies, since neither belongs to anything but a call. A
method folded through its receiver, `(o.m) | 2`, reads the receiver's fields as
its call would, and answers as its call would.

A walk that holds a word is reassembled by `closureFromAtoms`, as before, and
folded the same way, so a collected `;` ends its statement as the body's own
does: `({1; 2;} & {_}) | ()` answers what `{1; 2;} | ()` answers. No claim in
`hc/` or `doc/` used `|` to call a closure. The walk tests that did are
rewritten as folds from a running answer: `{x + 1} | (.x 5)` becomes
`.y 1; .f {+ y}; f | 5`, and the receiver that was read as a scope becomes a
running answer, `.p {.x}; .o [.x 7]; {(p & {_}) | _} o`.

One claim changed for a reason outside this ruling. `x .<^>` reads the schema of
`x` only as the first two terms of a statement (`schemaRetrieval`), so a fold,
which puts its receiver ahead of them, reads `() x .<^>` instead, as the same
terms written there do. The test now says so; the form itself is untouched.

## 5. A second binding copies, and authority needs a name

Applying 24i §3 and §5 and 25b §6. The handle stays for now; its removal comes
with 24g's contexts array, which is what carries the marker instead.

**The copy is made where a write could show it.** Binding a value a name already
holds binds `heldCopy()`, which shares nothing a write could reach: members,
elements and the declared parent are copied in turn, a cycle stays one cycle,
and bodies are shared. `FrameSymbol.applyHeld` takes the copy when the name the
value was read through is marked or the name it binds is. A value only unmarked
names hold can never change, so they share it, and its identity is kept:
`[c, c]` holds one frame twice, and FOIST incidence and Denum loads still
compare by identity. An aggregate's element follows the same rule
(`forBinding`): `.s [x_]` holds a copy, `.s [x]` holds `x`.

**A parent is always copied.** `.^` and `reparent_` bind `heldCopy()` even from
an unmarked name. Otherwise a marked child writing an inherited slot writes the
parent its siblings share. On master,
`.P [.n 1; .set_ {@n _;};]; .a_ [.^ P;]; .b [.^ P;]; a_.set_ 9; b.n` is `9`;
here it is `1`. For the same reason copying reaches parents: `heldCopy` and
`instanceCopy` copy the declared parent, so a functional update's write to an
inherited slot stays in its own copy. Two consequences follow:

- No binding from source can form a parent cycle, because the parent bound is
  always a fresh frame. `self_.reparent_ self_` gives `self_` a parent that is
  its former self, and `hc/class-support.hc` now claims the chain ends.
- A copy of a class the runtime attaches is marked as one (`copyRuntimeClass`),
  so a Denum still prints as its loads.

**A held name follows.** After `@c .owner_`, the path `c.set_ 9` reaches what
`owner_` holds, with `owner_`'s authority: `FrameSymbol.held()` records the
scope it was held in, and `followed()` reads the name there. An element key is
not followed, so `@k .1; k .< .2` still compares the keys.

**An answer carries no authority.** A group of one, a closure's return
(`checkReturn`) and a mutating method's answer (`BoundMethod.answer`) each
answer `withoutAuthority()`. 25b §6 says `(x_).set_ 5` is refused. It is
realized as what a mutating method through an unmarked name already answers, a
functional update: the call answers the updated copy and `x_` is unchanged. A
direct write through an unmarked name still refuses: `.x.v 5` is
`$!.not-mutable .x`. A second rule for the same case would be a special case.

**`$!.not-an-aggregate` is removed** (24i §5). A path writes through a handle on
what its name holds, whatever kind of frame that is, so only the marker decides:
`.n_ 3; .n_.x 1` writes `x` into `n_`'s value, and `.n 3; .n.x 1` is
`$!.not-mutable .n`. The closure-only fallback that tested `isClosure()` goes
with it.

Claims rewritten to the ruling: an inherited write lands in the child's parent
copy, so the base keeps its value; `@fig fig` in a mutating method binds a copy;
sharing a value for a write is spelled with `@` (`@alias .shared_`); a bound
parent equals what was bound and is not it.

## 6. The golden paths, and what they found

25b §7 needed no change: each collected term answers for itself through
`writesIn`, as §2 records, and a local declaration, an alias that only selects
and a call all pass.

25b §8's three paths are a testdoc, `hc/composition.hc`, so they run as programs
do and read as the design. Writing the third path, for a closure beside an
ordinary frame, found three places a closure still differed:

- **A closure bound a second time was shared.** A read of a marked name handed
  an aggregate out through a handle and a closure without one, so the binder
  never learned the name was marked: after `.g f_`, a write to `f_` showed
  through `g`. A closure read through a marked name is now handed out through a
  handle too. A call through that handle runs the closure (`callThrough`, which
  a value that runs when called overrides), so nothing else sees the handle. A
  closure read through an unmarked name is handed out as before: it is never
  written through that name, so there is nothing for a binding to copy.
- **A closure's signature was bound without a copy.** `p_^{a}` bound `p_`
  itself, so a later `.p_.a 9` changed the signature. `withSignature` binds a
  held copy, as `.^` does.
- **A path through a held name did not follow it.** `@c .o_; .c.v 9` was refused
  as `$!.not-mutable .c` for an aggregate and a closure alike, while `c.set_ 9`
  followed. A path that starts at a held name now reads that name where it was
  held, so its marker decides (`heldPath`).

A fourth difference was in the parent read. `x.^` handed out an array parent
through a read-only handle and any other parent as itself, so `.f_.^.a 5`
answered `5` and wrote nowhere. Every parent is now handed out read-only, and a
path through `.^` is refused for a closure as for an aggregate.

One claim changed: a signature bound from a marked name is a copy, so
`.s_ [.a 1;]; .f s_^{a}; .s_.a 5; f ()` is `1`, where the test said a parent
changed since signing is read as it is now. That is 25b §6 applied to a
signature.

## 7. Binding counts; the writer copies (27a phase 1)

[27a](27a-Claude-rulings-on-26a-and-27.md) §1 replaces §5 and §6's copy at
binding with a count and a copy at the write. The first phase keeps the handle
as what carries the place, so a place is a handle that records the frame its
target was read from and the key (`FrameHandle.heldBy`). Every handle a read
answers records one. The calls made:

- **Only stored bindings count.** A name, an element, a member and a parent
  count when they are stored (`MetaFrame.set`, `setParent`, a list's terms,
  `FrameArray.writeElement` and `collect`, and installing a write's copy). A
  call's argument and its receiver are not counted, because they are read
  through the caller's place: counting them made a marked call copy its own
  receiver, and `_` then named a frame no one held. Counting too much only
  copies more, so a count is added wherever a path stores and is never removed.
- **A write's copy holds its members a second time** (`Frame.writeCopy`). So a
  later write below it finds them shared and copies them in turn, and a
  functional update needs no copy graph to stay lazy (#401). The copy graph
  stays for one thing only: a functional update refuses a write that reaches a
  lexical scope rather than its receiver (`$!.copy-on-write-boundary`).
- **An inherited slot is the writer's.** A write that lands in a declared parent
  copies each shared parent on the way into the link that reaches it, top-down,
  for an alias write (`FrameAlias`, `ownParents`) and for a path or method write
  (`FrameHandle.place`). The tests that expected `$!.copy-on-write-boundary`
  from a functional update writing an inherited slot now find the write in the
  update's own parent copy, with the base unchanged. A name found through a
  closure's enclosing scope is placed where it resolves (`placeAtOwner`): until
  it was, `.cell_ Cell` then a closure's `cell_.set_ ()` wrote `Cell` too.
- **A declared application copies a shared receiver first**, as a method found
  by lookup does, so `.e d_; d_ 5` leaves `e` as it was.
- **A marked writer's copy keeps the arrows** registered on what it replaced
  (`carryEffects`), so the name that registered them still fires them. A
  functional update's copy carries none, as before.
- **Installing a copy is no commit.** It equals what it replaces, and the write
  that follows is the commit, so the arrow fires once.
- **Every frame's instance copy is a copy**, and a closure's keeps the scope it
  was bound in (`FrameLazy.boundCopy`).

One claim 27a §2.2 named could not revert. `self_.reparent_ self_` is refused as
a cycle again, as on master. `left_.reparent_ right_`, after
`.right_ [.^ left_;]`, is not: `left_` is then held by its name and as
`right_`'s parent, so it is shared, and the write lands in the writer's copy.
`left_`'s new parent is `right_`, `right_` keeps the frame it had, and no cycle
forms. That is §1 applied; `hc/class-support.hc` states it.

The marked-point line of 27a §2.1 is a claim in `hc/composition.hc`, beside the
identity of `.xc x_` before and after a write. 27's probes D1 to D5 answer as
27a rules: `x_ === y` is now `<>` in D5.

## 8. One evaluator, and a stored method (27a phase 2)

- **A stored method carries no authority** (27a §2.3). A name stores what
  `forBinding` answers: a handle its target, as before, and a bound method a
  copy of itself without its receiver's authority. An element already stored
  `forBinding`. So `.m x_.set_; m 9` and `.ms [x_.set_]; (ms .0) 9` answer an
  updated copy and leave `x_`, while `x_.set_ 9` still writes. A call's argument
  keeps its caller's authority until
  [27b](27b-Claude-two-questions-from-building-27a.md) §1 is ruled.
- **The fold accepts its first answer** (§2.7). `FoldStart` is gone: the fold
  builds its first statement as an expression whose reduction begins from the
  receiver (`FrameExpr.startingFrom`), so a comma group or a catcher evaluates
  it as it evaluates any expression. A statement's own forms, such as `x .<^>`,
  read a statement's head, and the running answer is ahead of the head, so a
  folded expression is only its reduction: `(f & {_}) | ()` for `{x .<^>}` still
  reads as `() x .<^>` does.
- **A walk folds as a body, with no closure** (§2.7). `foldAtoms` turns a walk's
  words back into terms, the inverse of `FrameLazy.elements` (a17), and folds
  them where the `|` is written, in a fresh frame, as `FrameLazy.foldFrom` does.
- **A bound method folds as any closure does** (§2.7): it reads its receiver,
  never writes it, and answers what its body answers.

§2.8's declaration record stays until 27b §2 is ruled.
