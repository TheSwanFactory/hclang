# 12: Building 11 — What Landed, and What Broke

**Author:** Claude, at Ernie's direction of 2026-12-19\
**Status:** R5-1, R1-1 to R1-4, R1-6 and R1-7 are built (v0.68.0). R1-5 is not
built: it needs a ruling. Each `#` line was produced by `hc -e` on this branch
after the change.\
**Builds:** [11](11-Claude-rulings-on-10.md).

Ernie asked that anything new that breaks be tracked here. Every break is listed
under the rule that caused it, with what was done about it.

## R5-1: a body's declarations are its own

`EvaluationScope.call` no longer makes a marked argument the write target.

```hc
; .Y_ [.a 1; .b 2]; .plain {.a 9; a}; [plain Y_, Y_.a]
# [9, 1]
; .x_ [.a 1]; .f {.p _; 0}; f x_; x_
# [.a 1;]
; .base_ [.key 42]; {@key 113} base_; base_.key
# 113
```

**Broke, as 10 predicted:** two lib tests and the white paper's example. All
three now use `@` (`{@key 113} base_`). `GRAMMAR.md`'s section on aliases says
how a body writes its caller.

**Broke, not predicted: `@` leaked through an immutable argument.** 10 claimed
that `fixed` "behaves the same with either spelling". It did not. `@` reassigned
the name wherever lookup found it, through any handle:

```text
; .fixed [.key 42]; {@key 113} fixed; fixed.key
# 113        (before)
```

This was true on `master` too, and it would have made `@` the way to write an
argument the caller did not mark. `FrameAlias` now refuses a name found through
an immutable handle:

```hc
; .fixed [.key 42]; {@key 113} fixed
# $!.not-mutable @key
```

One unit test wrote through an immutable handle to test lookup precedence. It
now uses a mutable one, and a new test checks the refusal.

## R1-1: a name applied to a closure reads it

`FrameLazy` answers any name argument by dispatching it, `argument.called_by`,
as every other frame does. It already did this for `.<>` and the size operators,
and those cases are now the general rule. The read goes through a handle with a
read context, so it reaches the closure and its declared parents only:

```hc
; .f {a}; [f.^]
# [()]
; .a 5; .f {1}; f.a
# $!.name-missing “$:FrameHandle.154.a”;
```

**The count 11 asked for.** Every suite was run with each closure call that was
given a name logged: lib, the marktests, the testdocs and the CLI. There were 19
such calls. 16 were the size operators `#` and `##`, already reads. One was a
test of the old refusal. One was 07a's `f_.y_ 5`, which is now a member write,
and its test still passes. One was a real use:

```text
; .o [.x 5, .y 6]; .ks [.x, .y]; ks & {o _}
# [5, 6]     (before)
```

**Broke: mapping a closure over bare names.** `&` hands each name to the
closure, and the closure now reads it. The test now says how a closure receives
a name, inside an aggregate:

```hc
; .o [.x 5, .y 6]; .ks [[.x], [.y]]; ks & {o (_ .0)}
# [5, 6]
; .o [.x 5, .y 6]; .ks [.x, .y]; ks & o
# [5, 6]
```

**Correction to 11: `f (.k)` does not pass a name.** 11 ruled that a call with a
name is written grouped. The group evaluates to the same frame as `f .k`, and
dispatch may not depend on how a term was written. So `f (.k)` reads too. A name
reaches a closure only inside an aggregate, `f [.k]`, or as one element of one.

## R1-2, R1-3: writing a closure, and its body reading what was written

`FrameSymbol.memberSetter` accepts a closure, given the authority of the path's
first name, as `projectRead` gives an aggregate's handle:

```hc
; .f_ {k}; .f_.k 3; [f_.k, f_ ()]
# [3, 3]
; .k 9; .f_ {k}; .f_.k 3; f_ ()
# 3
; .sig [.a 1]; .f_ {a}; .f_.^ sig; [f_ (), f_.^]
# [1, [.a 1;]]
; .f {k}; .f.k 3
# $!.not-mutable .f
```

R1-3 needed no code. A call already looks up the closure frame, whose lookup
follows its members and then its declared parents. Nothing broke.

An unmarked alias still sees the write, as it does for an aggregate on `master`.
That is a26's R3, not built on this branch:

```hc
; .f_ {k}; .g f_; .f_.k 3; [g.k, g ()]
# [3, 3]
```

## R1-4 and R1-7

Both follow from R1-1 with no code of their own. A bound method calls its method
closure, which now reads the name:

```hc
; .sig [.a 1]; .m_ {a}; .m_.^ sig; .C [.m m_]; [C.m.^, C.m ()]
# [[.a 1;], 1]
; .C [.b 2; .m {b}]; C.m.b
# $!.name-missing “$:FrameHandle.187.b”;
```

A signed closure still answers `()` for `.^`, because its signature is not yet
its parent. That is R4, below.

## R1-6: closure identity

`FrameLazy.identical` is identity, and `BoundMethod.identical` compares method
and receiver. `ownsIdentity` is unchanged, since that decides a26's holder index
(a26's Q5).

```hc
; .f {a}; .g {a}; .h f; [f === g, f === f, f === h, {a} === {a}, f = g]
# [(), <>, <>, (), <>]
; .C [.m {1}]; .D [.m {1}]; [C.m === C.m, C.m === D.m, C.m = D.m]
# [<>, (), <>]
```

Nothing broke.

## R1-5: not built, needs a ruling

Printing a parent from the parent field, wherever it was set, works for
aggregates:

```text
; .A [.a 1]; .B [.a 2]; .k_ [.^ A; .b 2]; .k_.^ B; [k_]
# [[.b 2; (.^ [.a 2;]);]]
```

It also broke two things.

**A Denum prints its whole class.** The runtime gives every Denum its class as a
declared parent (spec a21/21). So `5.###`, and every Denum anywhere, would print
as `[(.^ [.~ 0; .## {…}; .apply_ {…}; …]); …]`: the entire class, before the
loads. One lib test caught it. The white paper's own instances print the same
way today, but only when the program wrote `.^`:

```hc
; .Point [.x 0]; .p [.^ Point; .x 3]; [p]
# [[.x 3; (.^ [.x 0;]);]]
```

**A closure has no spelling for its parent yet.** `(P ^ {…})` is what R4 would
make the parent write. Today an aggregate on the left of `^` is not read as a
signature, so the printed form would not read back:

```hc
; .f ([.a 1;] ^ { a }); [f (), f (.a 2)]
# [$!.name-missing “$:Frame.0.a”;, 2]
```

The printer's rule is that output always reads back, so a closure's parent
cannot print until R4.

The aggregate change is kept as a patch, not committed.

### R1-5a. Does a parent the runtime attached print?

- **(a) Yes, every parent.** Every Denum prints its class.
- **(b) A class the runtime attaches is the value's type, and does not print,**
  as `5` does not print its numeric type. A parent the program set, by `.^` or
  by `^`, prints.
- **(c) A parent prints by name when it is bound to one.** HC keeps no record of
  which name holds a value, so this needs that record first.

**Lean: (b).** The runtime classes are Denum and RotorRouter, which `CLAUDE.md`
already treats as the two exceptions to "nothing is in scope until a program
imports it". A program cannot name either class, so printing one cannot read
back as anything the program wrote. Its cost is one rule: "a parent the program
did not write does not print".

### R1-5b. Wait for R4 for closures?

**Lean: yes.** Then the printed form is `(P ^ {…})`, which R4 makes true.

## What was not checked

- The footprint walk (`access-footprint.ts`) for a closure member write
  `.f_.k 3`. `lib/frames/CLAUDE.md` requires the walk to read every write form
  the evaluator accepts, or a certified event's write is refused. No test
  certifies an event that writes a closure's member.
- Whether a closure's own members should print. R1-5 rules only the parent. A
  member written by `.f_.k 3` does not print today: `f_` prints as `{ k }`.

## Next

1. Ernie's rulings on R1-5a and R1-5b.
2. R4, `^` as the parent write. Record 10 listed it as the next step, but no
   record has ruled it.
