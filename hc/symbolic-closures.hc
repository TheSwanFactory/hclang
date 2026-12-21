#!/usr/bin/env hc
```
# Typed symbolic closures (occurrence/figure 017.06)

Three questions, from Figure issue F-017:

1. Can a program read the declared type of a symbol inside a closure?
2. Can it rewrite a closure, for example `{a - a}` to `{0}`?
3. Can it combine the two, reducing only when the symbol is a Count?

A closure declares the type of its symbol in its signature,
`(.a <0.<>>)^{a - a}`. The signature is the closure's declared parent, and
`f.a.<^>` reads the schema it declares for `a` without calling `f`
(spec a25/31). The signature is also enforced: a call whose `a` does not
match is refused before the body runs.

Walking a closure with `& {_}` yields its words and operators, and a position
key selects one of them (spec a28/08). `schemaMark` and `minusMark` are the
`.<^>` and `-` atoms selected that way, and `wordType` is the type of a
selected word. `typeOf` folds a closure's first word beside
`schemaMark` from the closure itself, so it asks the closure for its own
schema of that word, whatever the word is named (spec a25/31a).
https://nightly.quilttest.com/b/protology/packages/occurrence/figure/tree/latest/issues/017-symbolic-figure-observations/017.06-Sym-Typed-Closure-Testdoc.md
```
.CountSchema <0.<>>;
.TextSchema <("").<>>;
.numeric (.a <0.<>>)^{a - a};
.nonnumeric (.b <("").<>>)^{b - b};
.schemaMark ({a .<^>} .1);
.minusMark ({a - a} .1);
.wordType (({a} .0).<>);
.typeOf {.f _; [(f .0), schemaMark] | f};
; numeric.a.<^>
# <(0).<>>
; (typeOf numeric) = CountSchema
# <>
; (typeOf nonnumeric) = TextSchema
# <>
; (typeOf nonnumeric) = CountSchema
# ()
```
The type is the closure's own. A name declared outside it does not reach
its signature, and a closure with no signature declares no type.
```
.a <0.<>>;
.shadow (.a <("").<>>)^{a - a};
; (typeOf shadow) = TextSchema
# <>
; typeOf {a - a}
# $!.name-missing .a
```
Rewrite the closure, not the result. Shape-only rule is not type-safe.
```
.selfDifference {
  .w _;
  (w.# = 3) ? {
    ((w .0) ~ wordType) ? {
      ((w .1) = minusMark) ? {(w .0) === (w .2)} : {()}
    } : {()}
  } : {()}
};
.rewriteShape {
  .original _;
  (selfDifference (original & {_})) ? {{0}} : {original}
};
.free {u - u};
.otherShape {u - v};
.otherOperator {u + u};
; (rewriteShape free) & {_}
# [0]
; (rewriteShape otherShape) === otherShape
# <>
; (rewriteShape otherOperator) === otherOperator
# <>
```
Only the exact Count schema authorizes reduction. A missing or different
schema fails closed and answers the original closure itself. The reduced
closure keeps the original's signature, so it admits exactly the arguments
the original admits. The rule asks the closure about the word it walked, so
it is generic in the symbol's name: `x - x` reduces as `a - a` does.
```
.rewriteCount {
  .original _;
  .w (original & {_});
  (selfDifference w) ? {
    ((([w .0, schemaMark] | original) = CountSchema) $! {()}) ? {
      (original.^)^{0}
    } : {original}
  } : {original}
};
.untyped 7;
.untypedDifference {untyped - untyped};
.mixedOperands (.a <0.<>>, .b <0.<>>)^{a - b};
.selfSum (.a <0.<>>)^{a + a};
.otherName (.x <0.<>>)^{x - x};
; (rewriteCount numeric) & {_}
# [0]
; ((rewriteCount numeric).^.a.<^>) = CountSchema
# <>
; (rewriteCount numeric) === numeric
# ()
; (rewriteCount nonnumeric) === nonnumeric
# <>
; (rewriteCount shadow) === shadow
# <>
; (rewriteCount free) === free
# <>
; (rewriteCount untypedDifference) === untypedDifference
# <>
; (rewriteCount mixedOperands) === mixedOperands
# <>
; (rewriteCount selfSum) === selfSum
# <>
; (rewriteCount otherName) & {_}
# [0]
; ((rewriteCount otherName).x.<^>) = CountSchema
# <>
```
A declared Count schema is a runtime guarantee. The reduced closure and the
original answer alike for every argument: `0` for a Count, and the same
refusal for a Text argument or for one that does not supply `a`. The literal
zero closure, which declares nothing, is the control: it answers `0` to
anything.
```
.reduced (rewriteCount numeric);
; [reduced 0, numeric 0]
# [0, 0]
; [reduced 7, numeric 7]
# [0, 0]
; [reduced (.a 7;), numeric (.a 7;)]
# [0, 0]
; reduced “x”
# $!invalid-argument-list ($!.type-error .a <(0).<>> “x”;)
; numeric “x”
# $!invalid-argument-list ($!.type-error .a <(0).<>> “x”;)
; reduced (.q 7;)
# $!invalid-argument-list (.q 7, $!missing-required-argument .a;)
; numeric (.q 7;)
# $!invalid-argument-list (.q 7, $!missing-required-argument .a;)
; {0} “x”
# 0
