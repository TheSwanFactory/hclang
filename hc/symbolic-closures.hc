#!/usr/bin/env hc
```
# Typed symbolic closures (occurrence/figure 017.06)

Three questions, from Figure issue F-017:

1. Can a program read the declared type of a symbol inside a closure?
2. Can it rewrite a closure, for example `{a - a}` to `{0}`?
3. Can it combine the two, reducing only when the symbol is a Count?

Walking a closure with `& {_}` yields its words and operators. `schemaMark`
and `minusMark` are the walked `.<^>` and `-` atoms, and `wordType` is the
type of a walked word. `readSchema` puts a walked word next to `schemaMark`
and resumes that query, so it answers the word's declared schema.

The schema-only declarations below hold their schemas as values, not
numeric instances. So `a` is a declared binding, not an uninstantiated
formal parameter.
https://nightly.quilttest.com/b/protology/packages/occurrence/figure/tree/latest/issues/017-symbolic-figure-observations/017.06-Sym-Typed-Closure-Testdoc.md
```
.CountSchema <0.<>>;
.TextSchema <("").<>>;
.a <0.<>>;
.b <("").<>>;
.numeric {a - a};
.nonnumeric {b - b};
.schemaMark (({a .<^>} & {_}) .1);
.minusMark (({a - a} & {_}) .1);
.wordType ((({a} & {_}) .0).<>);
.readSchema {[_, schemaMark] | ()};
; (readSchema ((numeric & {_}) .0)) = CountSchema
# <>
; (readSchema ((nonnumeric & {_}) .0)) = TextSchema
# <>
; (readSchema ((nonnumeric & {_}) .0)) = CountSchema
# ()
.shadow ({.a <("").<>>; {a - a}} ());
; (readSchema ((shadow & {_}) .0)) = TextSchema
# <>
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
; (rewriteShape free) & {_}
# [0]
; (free & {_}).#
# 3
; ((rewriteShape {u - v}) & {_}).#
# 3
; ((rewriteShape {u + u}) & {_}).#
# 3
```
Only the exact Count schema authorizes reduction. Missing schema fails
closed. Equivalence is restricted to admissible Count inputs.
```
.rewriteCount {
  .original _;
  .w (original & {_});
  (selfDifference w) ? {
    (((readSchema (w .0)) = CountSchema) $! {()}) ? {{0}} : {original}
  } : {original}
};
; (rewriteCount numeric) & {_}
# [0]
; ((rewriteCount nonnumeric) & {_}).#
# 3
; ((rewriteCount shadow) & {_}).#
# 3
; ((rewriteCount free) & {_}).#
# 3
; ((rewriteCount {a - b}) & {_}).#
# 3
; ((rewriteCount {a + a}) & {_}).#
# 3
; (numeric & {_}).#
# 3
; [(rewriteCount numeric) | (.a 0), numeric | (.a 0)]
# [0, 0]
; [(rewriteCount numeric) | (.a 7), numeric | (.a 7)]
# [0, 0]
```
A declared Count schema is not a runtime guarantee: an inadmissible
Text argument or absent binding makes the original refuse, while
the rewrite discards that refusal. The literal zero closure is a control.
```
; numeric | (.a “x”)
# $!.flop-domain -
; (rewriteCount numeric) | (.a “x”)
# 0
; numeric | (.q 7)
# $!.flop-domain -
; (rewriteCount numeric) | (.q 7)
# 0
; {0} | (.a “x”)
# 0
.untyped 7;
; ((rewriteCount {untyped - untyped}) & {_}).#
# 3
