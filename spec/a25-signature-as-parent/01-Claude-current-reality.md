# 01: Current Reality

**Author:** Claude\
**Status:** Measured on v0.67.2 (`6cc58d6`), the merge of #630. Every answer
below was produced by `hc -e` on that commit.\
**Origin:** Moving the 017.06 testdoc (#628) onto typed signatures. #630 made a
call enforce a signature's schemas, and then the rewriter could not read them.

## What `^` does

`sig ^ {body}` answers a copy of the closure that carries a signature
(`FrameLazy.withSignature`, through `boundCopy`). The signature is a
`ClosureSignature`, a TypeScript object in a private field of the closure. It
holds the frame as written, the declared names in written order, and each name's
default. Only the interpreter can follow that field.

`BindType` decides what the left operand means. Since #630, a declaration's
answer names the closure when the value it declared is itself a signature, as in
`.f (.a, .b) ^ {…}`. Otherwise the declaration is the signature, as in
`(.n 1)^{…}`.

## What a call does

`FrameLazy.prelude` asks the signature to `supply` the call's own frame:

- A name the argument carries as a property is read from the argument and not
  declared (spec a21/09).
- A name filled by position, by the whole argument, or by its default is
  declared in the call's frame. A default is set as the same frame, not a copy.
- Each value is matched against the name's declared schema. A mismatch, a
  missing name or a leftover element refuses the call with
  `$!invalid-argument-list` before the body runs (#630).
- The signature's schema for each name is written into the call's frame, and
  `bindingSchema` reads a schema that a lookup frame declares before reading
  further out. So `a.<^>` in the body answers the signature's schema however `a`
  arrived (#630).

A call resolves names in this order: the call's frame, the argument, the
parameter, the receiver layer, the closure, then the enclosing scopes
(`EvaluationScope.call`).

```hc
; .zero (.a <0.<>>)^{a - a}; [zero 7, zero “x”, zero ()]
# [0, $!invalid-argument-list ($!.type-error .a <(0).<>> “x”;), $!invalid-argument-list ($!missing-required-argument .a;)]
; .f (.a <0.<>>)^{a.<^>}; [f 7, f (.a 7)]
# [<(0).<>>, <(0).<>>]
; .f (.a 2, .b) ^ {[a, b]}; [f [1, 3], f (.b 3), f (.a 5, .b 3)]
# [[1, 3], [2, 3], [5, 3]]
```

## What a program can see

Nothing of the signature, from outside a call:

```hc
; zero & {_}
# [a, -, a]
; zero.<>
# ({ a - a }).<>
; zero.^
# $!invalid-argument-list (.>> (.zero { a - a };), $!.type-error .a <(0).<>> .^;)
```

- The walk yields the body's atoms only.
- `.<>` answers the closure's type, before the body runs.
- `.^` is not a reader on a closure. The closure takes it as an argument, and
  the signature now refuses it as a non-Count `a`.
- The printed closure omits its signature: `.zero (.a <0.<>>)^{a - a}` prints
  `.zero { a - a }`, which does not read back as the same value.

A walked word resumes in the scope the closure was bound in, which does not
include the signature. So the 017.06 `readSchema` cannot read a signed name's
schema, though it reads a schema-only declaration in an enclosing scope:

```hc
; .schemaMark (({a .<^>} & {_}) .1); .readSchema {[_, schemaMark] | ()};
; readSchema ((zero & {_}) .0)
# $!.name-missing “$:Frame.0.a”;
; .a <0.<>>; .numeric {a - a}; readSchema ((numeric & {_}) .0)
# <(0).<>>
```

## A signature held as a value

A signature written into a name is not recognized when `^` reads it through that
name. The name answers a handle, `ClosureSignature.from` looks for a group, an
array or a name, and finds none, so the closure gets no signature and no error:

```hc
; .counted [.a <0.<>>]; .numeric (counted ^ {a - a}); numeric “x”
# $!.name-missing “$:FrameString.270.a”;
; (counted ^ {0}) “x”
# 0
```

Handles are transparent (`lib/frames/CLAUDE.md`), so this is a bug, separate
from the design below.

## Parents today

Aggregates take declared parents, and the class idiom (`hc/class-support.hc`)
uses them for defaults and overrides:

```hc
; .Base [.a 2; .b 3]; .kid [.^ Base; .b 30]; [kid.a, kid.b]
# [2, 30]
; .f {[.^ [.a 2]; a + 1]}; f ()
# [(.^ [.a 2;]); 3]
```

No path gives a closure a parent:

```hc
; .sig [.a <0.<>> 2]; .f_ {a + 1}; .f_.^ sig
# $!.not-an-aggregate .f_
; .f {.^ [.a 2]; a + 1}; f ()
# $!.parent-not-declarable .^
```

A path setter needs a handle to an aggregate, and `.^` in a body needs an
aggregate under construction or a method receiver
([Declared Parents](../../doc/extra/ARCHITECTURE.md#declared-parents)). A
method's receiver can be re-parented; the method closure itself is not. So no
closure has a declared parent today. `Frame.copy()` would carry one, and lookup
through the closure frame already follows declared parents before lexical `up`.

## What this costs

For 017.06 (#628): with typed signatures a call enforces Count, but a program
cannot read that Count from the closure, so a rewriter cannot decide to reduce
`{a - a}` and cannot give the result the same contract. The testdoc can only
keep its schema-only declarations, whose types are readable but not enforced.
