# 02: Proposed Design

**Author:** Claude, from Ernie's direction of 2026-12-19\
**Status:** Proposed. Nothing here is built, and no example below has been
measured. Each depends on the rulings asked for in
[03](03-Claude-open-questions.md).\
**Answers:** [01](01-Claude-current-reality.md).

## The direction

Ernie, after 01's findings were first reported:

> I naively assumed ^ simply linked two frames.

> I picture the signature as the closure's parent, because then default values
> and overrides "just work" - and so does walking?

## The rule

**`sig ^ {body}` answers a copy of the closure whose declared parent is `sig`.**
The signature is an ordinary frame, linked and not copied. `ClosureSignature`
stays the one owner of how a call's argument supplies the names, and reads them
from that parent instead of from a private copy.

## What each part becomes

### Reading the signature

A closure answers `.^` before its body runs, the way it already answers `.<>`
and the size operators, so `value.^` reads a closure's parent as it reads any
other value's:

```hc
; .zero (.a <0.<>>)^{a - a};
; zero.^
# (.a, .a.<> <(0).<>>;)
```

The printed form follows: a signed closure prints its signature, so it reads
back as the same value.

### Defaults and overrides

A call already resolves names in the order call frame, argument, …, closure,
enclosing. With the signature as the closure's parent, a name the call did not
supply is found on the parent, after the argument:

```hc
; .f (.a 2, .b) ^ {[a, b]};
; [f (.b 3), f (.a 5, .b 3)]
# [[2, 3], [5, 3]]
```

These answers are today's; what changes is where `2` comes from. The default is
read through the parent, not copied into the call's frame. A signature can
itself be a child, so a family of signatures shares defaults by the class idiom:

```hc
; .Counted [.a <0.<>>];
; .withDefault [.^ Counted; .a 2];
; .g (withDefault ^ {a + 1});
; [g (), g 10, g “x”]
# [3, 11, $!invalid-argument-list ($!.type-error .a <(0).<>> “x”;)]
```

### Admission

Positions, whole arguments and missing names are decided as today, against the
parent's names in written order. Each value is matched against the schema the
parent declares, before the body runs, with the refusals #630 defined.

### Walking

A walk is evaluation stopped (spec a17), and evaluation would find a signed name
on the closure's parent. So a walked word resumes with the closure, and through
it the parent, in scope. The 017.06 reader then works on a signed closure with
no change:

```hc
; readSchema ((zero & {_}) .0)
# <(0).<>>
```

### A signature held as a value

`^` reads its left operand through a handle, so a named signature works and is
shared by identity:

```hc
; .counted [.a <0.<>>];
; .numeric (counted ^ {a - a});
; .reduced ((numeric.^) ^ {0});
; [(reduced.^) === (numeric.^), reduced “x”]
# [<>, $!invalid-argument-list ($!.type-error .a <(0).<>> “x”;)]
```

## What 017.06 becomes

The rewriter reads the Count schema from the closure it walks, and builds the
reduced closure on the same parent, so the contract survives by construction:

```hc
.rewriteCount {
  .original _;
  .w (original & {_});
  (selfDifference w) ? {
    ((readSchema (w .0)) = CountSchema) ? {(original.^) ^ {0}} : {original}
  } : {original}
};
```

`rewriteCount numeric` then answers the same as `numeric` on every argument, and
the testdoc's section on the rewrite hiding a refusal is no longer needed.

## Build order

1. Fix the handle bug in 01, so `counted ^ {…}` keeps its signature. This stands
   alone and needs no ruling.
2. `^` sets the parent through `setParent`, and `ClosureSignature` reads the
   parent.
3. A closure answers `.^`, and prints its signature.
4. Defaults read through the parent.
5. A walk resumes with the closure in scope.
6. Move #628 onto the result.
