# 31. Reading a signature from outside

**Author:** Claude, 2026-12-21\
**Status:** Ruled and built. Ernie accepted both leans: "Yes to both leans."

## 1. What raised it

PR #628 (Sym 017.06–08) asks F-017's first question: can a program read the
declared type of a symbol inside a closure? Its testdocs declared `a` at file
scope, `.a <0.<>>;`, and read the type by resuming a walked word beside `.<^>`:
`readSchema {[_, schemaMark] | ()}`. After v0.72.0 a fold puts its running
answer ahead of the walked words, so that reads `() a .<^>`, which is no schema
retrieval. Most of #628's 74 claims failed for that reason.

Meanwhile #630 (v0.67.2) made a signature's schemas bind:
`.numeric (.a <0.<>>)^{a - a}` answers `0` to `numeric 7` and refuses
`numeric “x”`. So the type #628 wants to read now has a home, the closure's
signature, which is its declared parent. `doc/GRAMMAR.md` already said "a caller
can read the contract without reading the body", but nothing could read it:
`numeric.^` is `(.a.<> <(0).<>>; .a)`, and `(numeric.^).a.<^>` answered
`$!.name-missing`, because a signature declares a schema for a name it holds no
value for. The only spelling that worked was inside a call: `{a.<^>}`.

## 2. Rulings

1. **#628 declares its types in signatures,** `.numeric (.a <0.<>>)^{a - a}`,
   rather than at file scope, so the type is enforced when the closure is
   called.
2. **`.<^>` reads through a path.** `h.x.<^>` answers the schema the value of
   `h` declares for `x`, so `numeric.^.a.<^>` is `<(0).<>>`.

## 3. What was built

`x.<^>` was already a statement form of two terms, read by
`FrameExpr.schemaRetrieval`. It now takes any terms before `.x .<^>`: they are
evaluated as an expression, and the holder they answer is asked
`declaredSchema(x)`.

`Frame.declaredSchema` reads the holder and its declared parents, never its
lexical scope (#400). The first frame that declares a schema for the name
answers it, even when it holds no value for the name, as a signature does. A
name bound without a schema answers `$!.schema-missing .x`, and a name none of
them knows answers `$!.name-missing .x`. A failing holder answers its failure.

```hc
.f (.a <0.<>>, .b <(“”).<>> “x”)^{a};
; [f.^.a.<^>, f.^.b.<^>]
# [<(0).<>>, <(“”).<>>]
; .P [.n <0.<>> 1;]; .c [.^ P;]; c.n.<^>
# <(0).<>>
; .a <0.<>> 5; .o [.z 1;]; o.a.<^>
# $!.name-missing .a
```

The tests are in `lib/execute/evaluate.signatures.test.ts` and
`lib/execute/evaluate.schemas.test.ts`. `doc/GRAMMAR.md` claims `span.^.lo.<^>`,
and `doc/LANGUAGE.md` claims `ox.x.<^>`.

## 4. Not changed

The form is still read from how the statement is written, as `x.<^>` was: a
schema belongs to a binding, a holder and a key, and a value read through a name
no longer says which. Reading it by dispatch needs the place of the running
answer, which is the question a25/29 leaves to the pull request that removes the
handle. When that lands, both spellings can move to it together.
