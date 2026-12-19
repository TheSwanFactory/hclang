# 09: No More Special Cases

**Author:** HCL (Claude), from Ernie's direction of 2026-12-19\
**Status:** Proposed. Nothing here is ruled or built. Every answer below was
produced by `hc -e` on this branch (`9b6f499`, v0.67.3), unless it cites the
record that measured it. Each `#` line quotes the last answer of the line above
it.\
**Answers:** [01](01-Claude-current-reality.md) to
[08](08-HCL-simplifying-by-revisiting-earlier-decisions.md).

## The direction

Ernie, in conversation after 08:

> We are tying ourselves in knots by creating these weird special cases. Rather
> than fixing the flawed abstraction.

> … a bare closure with no handle to it should be like every other HC frame, and
> it is mutable, so we do not need to create a copy. We only copy on write for
> immutable handles.

> The whole concept of a call frame is ridiculous. This is just an expression.

> Write the correct design. And identify where the current language
> implementation fails to enable it.

## The correct design

Five rules. None of them mentions a signature.

### R1. A closure is a frame like any other

It has the declared-parent slot every frame has, and the same writes, reads,
printing and identity apply to it.

### R2. A write is decided by how the value was reached

| The value was reached through | A write                                        |
| ----------------------------- | ---------------------------------------------- |
| a literal, just written       | lands in place: nothing else holds it          |
| a mutable name                | lands in place                                 |
| an immutable name             | answers a new value; the original is unchanged |

### R3. Immutable means unchanged

No write, through any name, changes what an immutable name answers.

### R4. `^` is the parent write

`p ^ x` sets the declared parent of `x` to `p`, under R2, and answers `x`. It is
the same write as `.x_.^ p`, spelled as an operator, for every kind of frame.

### R5. A call is an expression

Applying `x` to an argument evaluates the body of `x` in a fresh frame that
reads, in order:

1. its own names;
2. the argument;
3. the parent chain of `x`;
4. the scope the body was written in, as today.

Nothing is copied from the argument or from the parent. The fresh frame's own
names are the ones positions bind and the ones the body declares. A body's
declaration always lands in that frame.

Two rules belong to application itself and stay: positions bind to the parent's
own names in written order, and the argument is checked against the parent
before the body runs.

## What follows without further rules

| Question in 03 to 08                        | Under R1 to R5                                              |
| ------------------------------------------- | ----------------------------------------------------------- |
| Where the signature is stored (03-1)        | it is the closure's parent (R1, R4)                         |
| Reading it, printing it (03-2, 03-8)        | `.^` and printing, as for any frame (R1)                    |
| Does `^` copy? (01, 05-11)                  | only through an immutable name (R2); signing again rewrites |
| Is `^` closures only? (05-12)               | no: `Base ^ [.b 3]` is `[.^ Base; .b 3]` (R4)               |
| Defaults and inherited defaults (06-18, S2) | read through the parent chain; nothing is placed (R5)       |
| Overrides                                   | the argument is read first (R5)                             |
| Default against receiver (05-10)            | the parent is read before the written scope (R5)            |
| Read at `^` or each call (06-19)            | nothing is kept, so nothing is stale (R5)                   |
| May a signature change? (06b-21, 03-4)      | by its handle, like any frame (R2, R3)                      |
| Walked word (03-7, S4)                      | it reads what a call would read at step 3                   |
| The stale read in 08                        | gone: a default is read after the argument                  |

R5 is 08's candidate B, stated as what a call is. R4 is 07's S1 without the
restriction to closures.

## Where the implementation fails to enable it

### Against R1: a closure is not yet a frame

**F1. A closure refuses every write.** The parent write that works on an
aggregate is refused:

```hc
; .sig [.a 1]; .f_ {a}; .f_.^ sig
# $!.not-an-aggregate .f_
; .f_ {a}; .f_.k 3
# $!.not-an-aggregate .f_
```

**F2. The signature is a private field.** A closure passes `.^` to its body, and
prints without its signature (01).

**F3. Closure `===` is not identity.** Two separately written `{a}` are `===`
(07a).

### Against R2: a write is not decided by reach

**F4. `^` always copies.** Signing through a mutable name leaves that name
unsigned:

```hc
; .f_ {a}; .s ((.a 1) ^ f_); [f_ (), s ()]
# [$!.name-missing “$:Frame.0.a”;, 1]
```

**F5. A fresh value is treated as immutable.** The architecture notes say a
method read "from a value no name holds" is bound immutably, "because such a
value may still be shared" (v0.23.0). That rule does not separate a literal just
written, which nothing shares, from a value reached through something else.

**F6. One situation has two answers.** Through an immutable name, a member write
is refused and a mutating method answers a copy:

```hc
; .y [.a 1]; .o [.n 0; .set_ {@n _;}]; [(.y.a 5), (o.set_ 9).n, o.n]
# [$!.not-mutable .y, 9, 0]
```

### Against R3: immutable does not mean unchanged

**F7. A mutable name changes what an immutable name answers.** In either order
of binding, and through an element:

```hc
; .x_ [.a 1]; .y x_; .x_.a 5; [x_.a, y.a]
# [5, 5]
; .y [.a 1]; .x_ y; .x_.a 5; [x_.a, y.a]
# [5, 5]
; .xs [[.a 1]]; .e_ (xs .0); .e_.a 5; [xs, e_]
# [[[.a 5;]], [.a 5;]]
```

Today "immutable" means "not written through this name". F4 and F5 are both
guards against this one leak: `^` copies, and a fresh value is frozen, because
nothing knows who else holds a value.

### Against R4: `^` is not the parent write

**F8. `^` drops a right operand that is not a closure.** `Base ^ [.b 3]` answers
`Base` (05).

**F9. `^` guesses at its left operand.** `BindType` decides whether a
declaration is the signature or names the closure (01).

**F10. A parent set by a write does not print.** It is read, and it is followed,
but the frame prints without it:

```hc
; .Base [.a 1]; .k_ [.b 2]; .k_.^ Base; [k_.a, k_.^, k_]
# [1, [.a 1;], [.b 2;]]
; .Base [.a 1]; .j [.^ Base; .b 2]; [j.a, j.^, j]
# [1, [.a 1;], [.b 2; (.^ [.a 1;]);]]
```

### Against R5: a call is more than an expression

**F11. A default is copied into the call's frame, at `^`.** Names and defaults
are read once and schemas at each call, so a signature can contradict itself
(06a, 06b).

**F12. A body's declaration can land in the caller.** When the argument is held
under a mutable name, a plain declaration in the body writes the caller's frame:

```hc
; .Y_ [.a 1; .b 2]; .plain {.a 9; a}; [plain Y_, Y_.a]
# [9, 9]
; .Y [.a 1; .b 2]; .plain {.a 9; a}; [plain Y, Y.a]
# [9, 1]
```

`EvaluationScope.call` names this as its one exception. It is why 08's candidate
A failed. Under R5 the body writes its own frame, and writes the caller through
`_`, which already works and already reads back live:

```hc
; .Y_ [.a 1; .n 0; .set_ {@n _;}]; .plain {_.set_ 9; n}; [plain Y_, Y_.n]
# [9, 9]
```

**F13. A call's lookup is a second mechanism.** A frame looks names up through
its links. A call looks them up through a separate ordered list of layers held
by `EvaluationScope`, with a rule per layer. R5's order is that list with one
entry added. This is from reading `evaluation-scope.ts`, not from a measurement.

**F14. Schema readers disagree with assignment.** `.<^>` and admission do not
read a schema through a parent (06, 06a).

## What is still a choice

- **C1. How R3 is kept.** Either a binding that crosses mutability takes a copy,
  or values record who shares them and copy at the first write. **Lean: copy at
  the crossing.** `.y x_` and `.x_ y` each take an instance copy, and two
  mutable names still share. It needs no bookkeeping, and the instance copy
  already exists.
- **C2. F6's two answers.** Under R2 a member write through an immutable name
  should answer a new value, as a mutating method does. **Lean: that one.** It
  changes `$!.not-mutable` into a value, so it needs a ruling.
- **C3. A required name.** A call refuses a missing one before the body runs. An
  aggregate built on the same parent only misses when the name is read (08).
  **Lean: keep the refusal** as part of checking an argument against a parent.
- **C4. F9's guess.** Removing it means writing `.f ((.a, .b) ^ {…})`. **Lean:
  leave it**, as 08 did.

## What this means for a25

R1, R4 and R5 are a25. F1, F2, F4, F8, F10, F11 and F14 are its work, and F12
with them, because R5 depends on it.

R2 and R3 are not about signatures. F5, F6 and F7 are true of every frame, and
fixing them changes answers across the language. **Lean: open a spec for R2 and
R3 on their own**, and let a25 depend on it for one case only, signing through a
mutable name.

F3, F9 and F13 can wait: none of them blocks the design. 07's S5, equality,
stays outside a25, as 08 proposed.

## Not checked

- R5 is not built, and HC cannot simulate a lookup order. Its answers are
  reasoned from `EvaluationScope.call`.
- Whether any code relies on F12, a body's declaration reaching the caller.
- C1's cost. An instance copy shares its members, so a nested value held by both
  copies needs the path copy that #401 already does for methods.
- Whether an atom can take a declared parent, which R1 implies and no record has
  probed.
- F5 was read from `doc/extra/ARCHITECTURE.md`, not measured.
