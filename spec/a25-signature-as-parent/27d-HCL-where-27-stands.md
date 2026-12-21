# 27d. Where 27 stands, and four tiebreaks

**Author:** HCL (Claude), at Ernie's request of 2026-12-20\
**Status:** A summary of [27a](27a-Claude-rulings-on-26a-and-27.md),
[27b](27b-Claude-two-questions-from-building-27a.md), 25c §§7–8 and
[27c](27c-GPT-review-of-count-and-place.md). It ends with four questions for
Ernie and three fixes owed under rulings already made.\
**Measured:** each `#` line is the last answer of the line above it, from
`hc -e` on `f53038a`. CI's `build` and `format` pass on that commit.

## 1. What happened after 27

- **27a ruled for 27.** Binding counts and the writer copies; 26a's whole copies
  were declined. Ernie: "copy on bind is unnatural for humans, even if efficient
  for machines." Nine further leans were accepted as rulings. Among them:
  identity is kept before a write, a stored method carries no authority, `xs 3`
  answers a new value, there is one evaluator, and there is no declaration
  record.
- **The implementer built it in two phases** (25c §7 and §8).
  - Phase 1: the count, the write's copy, inherited slots and carried arrows.
  - Phase 2: a stored method without authority, the fold accepting its first
    answer, and `FoldStart` gone.
  - The handle still carries the place for now.
- **27b asked two questions** that building 27a raised: whether `_` carries the
  caller's authority, and what gives a signature its positions without the
  record. The branch keeps today's behaviour for both until they are ruled.
- **27c withdrew 26a's whole copies** ("identity should not change merely
  because we mention a value again"). It agrees with 27b's leans and raises four
  new points: exact slots, refused writes, arrows, and the fold.

27's discords D1 to D5 now answer as 27a rules. For example:

```hc
; .P_ [.n 1;]; .Q [.n 2;]; .line [P_, Q]; [P_ ~~~ line, (line .0) === P_]
# [<>, <>]
```

## 2. Four questions for Ernie

### T1. Does a call's argument carry the caller's authority? (27b §1)

**Options.**

- **(a)** `_` is a value, so `{@key 113} base_` is refused.
- **(b)** `_` is read through the caller's place, as a receiver is, so the white
  paper's example stands.

**Leans:** Claude, GPT and HCL all lean (b). It is the same rule as for a
receiver, and the one 25c §7 already uses to decide what counts.

GPT adds a boundary: a closure returned from the call captures the argument's
value, not its authority. That follows from "storing turns a place into a
value".

**Needs:** your confirmation only.

### T2. What gives a signature its positions? (27b §2)

**Options.**

- **(a)** Bare names are positions, and a name with a default is given by name.
- **(b)** Members come first, in written order.
- **(c)** Keep the record for signatures.

**Leans:** all three lean (a). GPT asks that a name wanting both a default and a
position state both, `(.c 0; .b, .c)`. That falls out of (a): `.c 0;` is a
terminated member, and `.b, .c` are the positions.

**Cost:** signatures in `hc/` that give a defaulted name by position must be
rewritten. Not counted.

**Needs:** your confirmation only.

### T3. Does an arrow observe a place or a value? (27c §5)

Today, after two marked names share a value, a write through either one fires an
arrow registered through the other:

```hc
; .x_ [.v 1;]; .y_ x_; .log_ [.n 0; .tick_ {@n (n + 1);};]; x_ -> {log_.tick_ ()}; .y_.v 5; log_.n
# 1
; .x_ [.v 1;]; .y_ x_; .log_ [.n 0; .tick_ {@n (n + 1);};]; x_ -> {log_.tick_ ()}; .y_.v 5; .x_.v 9; log_.n
# 2
```

`x_` did not change on the first write, yet its arrow fired. `carryEffects`
copies every subscriber onto the writer's copy, whichever name registered it.

**Options.**

- **(a)** An arrow observes the place it was registered through. The answers
  above become `0` and `1`.
- **(b)** An arrow observes the value, including every copy a writer takes of
  it, as built.

**Lean:** HCL and GPT lean (a). Firing `x_`'s observer when `x_` is unchanged is
a write showing through another binding, which 27a §2.9's wording forbids.

**Why it needs you:** it changes what the effect registry subscribes to, and so
the dispatch witnesses in `hc/art-dispatch-vact.hc` that are built on it.

### T4. May a functional update write a marked name outside its receiver? (new)

A method called through an unmarked name answers a copy. If its body also writes
a marked lexical name, the write is refused, and the whole statement fails.
Called through a marked name, the same body writes:

```hc
; .c_ [.n 0;]; .o [.k 0; .bump_ {.c_.n 1; @k 1;};]; .r (o.bump_ ()); [c_.n, r.k, o.k]
# (($!.copy-on-write-boundary .n); [0, $!.name-missing “$:Frame.30.r”;, 0])
; .c_ [.n 0;]; .o_ [.k 0; .bump_ {.c_.n 1; @k 1;};]; o_.bump_ (); [c_.n, o_.k]
# [1, 1]
```

So the receiver's marker decides a write through `c_`'s place. 27a §1 says
"nothing later on the path grants or withholds" a place's authority. The copy
graph survives in 25c §7 only to make this refusal.

**Options.**

- **(a)** The place decides. `o.bump_ ()` writes `c_.n` and answers a copy with
  `k` 1, and the copy graph and `$!.copy-on-write-boundary` go.
- **(b)** A functional update has no effect outside its receiver. Today's
  refusal stays, as a rule about calls through unmarked names.

**Lean:** HCL leans (a). It deletes the last piece of #401's machinery, and a
plain closure call already writes `c_`. Choose (b) if you want `o.m ()` through
an unmarked name to be a pure query, but then (b) is a rule about the receiver's
marker, and it should be stated as one.

## 3. Three fixes owed under rulings already made

These need no tiebreak. Each is a place where the branch does not yet do what
27a and the repository's No Special Cases rule say.

**F1. A write replaces every identical element, not its slot** (27c §3).

```hc
; .x [.v 1;]; .s_ [x, x]; .s_.0.v 5; [x.v, (s_ .0).v, (s_ .1).v]
# [1, 5, 5]
; .x [.v 1;]; .s_ [.a x; .b x;]; .s_.a.v 5; [x.v, s_.a.v, s_.b.v]
# [1, 5, 1]
```

Members are right; elements are not. `FrameArray.installAnywhere` replaces every
element identical to the original. The answer owed is `[1, 5, 1]`: replace the
exact slot the path came by, and delete `installAnywhere`.

**F2. A refused write detaches the writer** (27c §4).

```hc
; .x_ [.v <0.<>> 1;]; .y x_; .x_.v “s”; [x_ === y, x_.v]
# (($!.type-error .v <(0).<>> “s”); [(), 1])
```

The schema refused the write, but `x_` had already taken its copy, so identity
changed. The answer owed is `[<>, 1]`: check permission, schema and guard on the
destination before copying, and install the copy only as part of a write that
lands.

**F3. The fold reads grammar from the kind of a value** (27c §6).
`lib/frames/reread.ts`'s `foldAtoms` splits a walk's words with
`atom instanceof FrameWord && atom.spelling() === ";"` (and `","`), and resumes
`FrameScoped` atoms specially. The No Special Cases rule forbids asking what
kind of frame a value is to decide a walk. The fix 26a §3.4 names is that a
separator supplies its own behaviour when the fold meets it, so collected words
and written terms fold the same way.

## 4. What is settled

- Count and place, over whole copies: 27a; GPT concurs in 27c §1.
- Identity before a write is kept, and Fano incidence holds for marked points.
- `self_.reparent_ self_` is refused as a cycle. `left_.reparent_ right_` after
  `.right_ [.^ left_;]` is not, because `left_` is shared and the writer copies
  (25c §7).
- A stored method carries no authority.
- One evaluator, apart from F3.

## Not checked

- T2's cost: how many `hc/` signatures give a defaulted name by position.
- Whether T3 (a) breaks dispatch witnesses, and how many.
- Whether anything outside the test suite relies on T4 (b).
- F3's fix is described, not built.
