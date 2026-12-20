# 10: The R1 Rulings, and R5's Conflict with the White Paper

**Author:** Claude, from Ernie's direction of 2026-12-19\
**Status:** Questions for ruling, with leans. Nothing here is ruled or built.
Each `#` line was produced by `hc -e` on `master` at `6cc58d6` (v0.67.2) and
quotes the last answer of the line above it.\
**Answers:** [09](09-HCL-no-more-special-cases.md), rules R1 and R5, and the
open points of [07a](07a-HCL-review-of-07.md) and
[08](08-HCL-simplifying-by-revisiting-earlier-decisions.md).

## The direction

Ernie, after a26's record 09:

> Yes [start on R5]. Then give me the R1 pending rulings with context and leans

R5 was started and stopped. It needs a ruling first, so it comes first here.

## Part 1. R5 contradicts the white paper

### What R5 says

09's R5: "A body's declaration always lands in that frame", the call's own. 09
lists the opposite as a failure, F12:

```hc
; .Y_ [.a 1; .b 2]; .plain {.a 9; a}; [plain Y_, Y_.a]
# [9, 9]
```

### What the white paper says

`hc/white-paper.hc`, from the Onward! 2017 paper, teaches F12 as a feature:

```text
; .base_ [.key 42;];
; {.key 113} base_; # sets property
; base_ .key
# 113
; .fixed [.key 42;];
; {.key 113} fixed; # binds locally, fixed is untouched
```

Spec a21/09 kept it on purpose: "for a mutable argument they land in the
argument". `EvaluationScope.call` calls it "the one exception, because the
caller asked for a mutable view".

### What removing it breaks

I removed the exception and ran lib, the marktests and every testdoc. Four
places fail, and all four assert this feature:

- `evaluate.closures.test.ts`, "writes through a name declared mutable": `f X_`
  with `.f {.o 2; o}` leaves `X_` as `[.o 2; 1]`;
- `evaluate.boolean-types.test.ts`, the same shape under `^^`;
- `hc/white-paper.hc` and `hc/white-paper-core.hc`, the lines above.

Nothing else changes answer. So R5 is a small change, but it reverses a
published example, and only a ruling can do that.

### What the exception costs

A declaration that merely names the argument writes the argument into itself:

```hc
; .x_ [.a 1]; .f {.p _; 0}; f x_; x_
# [.a 1; .p [.a 1; .p $:FrameArray.219;];]
```

`GRAMMAR.md` ("Declaration Scope in a Call") gives avoiding exactly this
self-reference as the reason a call declares into its own frame. The exception
brings it back for every marked argument. a26's Q20 asked for R5 first because
of it.

The exception also gives a plain declaration two meanings: inside `{…}`,
`.key 113` declares a local or writes the caller's frame, depending on how the
caller spelled the argument.

### The explicit spelling already works

`@` reassigns an existing name, wherever lookup finds it. In a call, that
includes the argument:

```hc
; .base_ [.key 42]; {@key 113} base_; base_.key
# 113
```

A member write through `_` does not land, since `_` is read-only (#419):

```hc
; .base_ [.key 42]; {_.key 113} base_; base_.key
# 42
```

### R5-1. Where does a body's plain declaration land when the argument is marked?

- **(a) In the argument, as the white paper says.** R5 is amended to "the body's
  declarations land in the call's own frame, unless the caller passed a marked
  argument". The `.p _` self-reference stays.
- **(b) Always in the call's own frame (R5).** The white paper's example becomes
  `{@key 113} base_`, and `fixed` behaves the same with either spelling.

**Lean: (b).**

- Under (b) a declaration means one thing, and the caller is written only by
  `@`, which already says "write an existing name". That is "group, don't guess"
  applied to writes.
- It removes the self-reference, and with it 08's stale read.
- The cost is four assertions and one paragraph of the white paper. Its point
  survives, "a closure can apply a setter to an array passed as its argument,
  when the name grants it", spelled with the setter.

If (b): may `@key` create a name the argument lacks? Today `@` reassigns only.
**Lean: no.** Reassigning only is what makes `@` safe to aim at a caller.

## Part 2. The R1 rulings

R1: "A closure is a frame like any other. It has the declared-parent slot every
frame has, and the same writes, reads, printing and identity apply to it." Seven
questions decide what that sentence means.

### R1-1. What does a dot after a closure mean?

This is the question the others depend on, and no record has asked it. Today a
dotted name after a closure is an argument, not a member read:

```hc
; .f {a}; f.^
# $!.name-missing “$:FrameSymbol.124.a”;
; .C [.m (.k 1) ^ {k}]; C.m.^
# .^
; .f {.^}; f ()
# .^
```

`f.^` calls `f` with `.^`. `FrameSymbol.called_by` decides this by dispatch, and
a closure applied to a name is a call. "The same reads" for closures needs a
read where today there is a call.

- **(a) Every dotted name reads a member.** Calling a closure with a name is
  then written `f (.k)`.
- **(b) Only `.^` reads.** Every other name still calls.
- **(c) A name the closure holds reads, and any other calls.**

**Lean: (a).**

- (b) is the kind of special case 09 set out to remove.
- (c) guesses from what the closure happens to hold, and a member added later
  silently turns a call into a read.
- (a) is the only option where the spelling decides, which is "group, don't
  guess".

Its reach is unmeasured, and so is how often HC calls a closure with a bare
name. A ruling should wait for that count.

### R1-2. May a closure be written through a marked name?

Today every write is refused:

```hc
; .sig [.a 1]; .f_ {a}; .f_.^ sig
# $!.not-an-aggregate .f_
; .f_ {a}; .f_.k 3
# $!.not-an-aggregate .f_
```

**Lean: yes, members and parent alike, under R2.** Through an unmarked name, a
write follows whatever a26 rules for every frame.

This reverses 01's recorded refusals, `$!.not-an-aggregate` by path and
`$!.parent-not-declarable` in a body, which were the closure case of a general
rule and not a ruling about closures.

It depends on R1-1(a): `.f_.k 3` is a member write only if `f_.k` is a member
read.

### R1-3. Does a closure's body see the closure's own members?

R5 reads "the parent chain of `x`" third. If `.f_.k 3` gives `f_` a member, can
its body read `k`?

**Lean: yes, the closure first and then its parents.** An aggregate's method
reads its aggregate's members, so a closure's body reading its closure's members
is the same rule. Otherwise a closure's members would be visible from outside
and invisible from inside.

### R1-4. What does an unsigned closure's `.^` answer?

**Lean: `()`, as every other value does today:**

```hc
; [[.a 1].^, 5.^, “s”.^]
# [(), (), ()]
```

This follows from R1-1(a) and needs no rule of its own (07a).

### R1-5. Does a closure print its parent?

Today no frame prints a parent set by a write (09, F10):

```hc
; .Base [.a 1]; .k_ [.b 2]; .k_.^ Base; [k_.a, k_]
# [1, [.b 2;]]
; .f (.a 1) ^ {a}; f
# { a }
```

**Lean: yes, for every frame, as the literal form already prints it.** One rule
fixes F10 and F2. 07a's note applies: a mutable default then prints as it is
now, not as it was written.

### R1-6. What is closure `===`?

On aggregates `===` is identity. On closures it is structural:

```hc
; .f {a}; .g {a}; [f === g, f === f, {a} === {a}, f = g]
# [<>, <>, <>, <>]
```

**Lean: identity, as R1 says.** `=` stays structural. Whether `=` counts
declared parents for every frame (07a's S5 (a)) stays outside a25, as 08
proposed.

017.06's contract claim does not depend on this. It can compare
`(reduced.^) === (original.^)`, two frames.

### R1-7. Which frame answers a bound method's `.^`?

`C.m` binds `m` to its receiver `C` (07a, gap 1).

**Lean: the method closure's parent, its signature.** A bound method is a view
of its closure, as a handle is of its target. The receiver is where the method
was found, not its parent. Under R1-1(a) the same holds for every member read
through a bound method.

### Not asked: may an atom take a parent?

R1 is about closures, and an atom refuses today:

```hc
; .n_ 5; .n_.^ [.a 1]
# $!.not-an-aggregate .n_
```

**Lean: out of scope.** 09 lists it as unchecked, and nothing in a25 needs it.

## What a ruling needs to say

1. R5-1: (a) or (b). If (b), that `@` still only reassigns.
2. R1-1: (a), (b) or (c), and whether to count bare-name calls first.
3. R1-2 to R1-7: accept or amend each lean.

## Build order once ruled

1. R5 (if (b)): the change to `EvaluationScope.call`, the four assertions, and
   the white paper's example. After this, a26's marked-argument tests can be
   written without encoding the exception (a26 Q20).
2. R1-1, with its count, then R1-2 to R1-4. These are the change of what a
   closure is.
3. R1-5 to R1-7, which are printing and identity.
4. R4 (`^` as the parent write) on top. Then a26's Q5, closures in the holder
   index, which a26's Q19 waits for.

## Not checked

- The count R1-1 needs, of closures called with a bare name.
- R1-3's interaction with a receiver: whether a method's own members are read
  before its receiver's.
- Whether anything outside lib, the marktests and the testdocs relies on F12.
