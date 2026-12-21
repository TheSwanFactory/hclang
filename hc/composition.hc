#!/usr/bin/env hc
```
Acceptance is composition (spec a25/25b §8)

The library is accepted by three paths, each a composition of things that are
tested one at a time elsewhere.

Run from the repository root: `deno task hc hc/composition.hc -t`.

1. A closure collected, collected again, called and evaluated keeps its
   body and the scope it was written in.
```
; .y 10;
; .f {_ + y};
; .g {+ y};
; .once ([f, g] & {_});
; .twice (once & {_});
; [f 1, (once .0) 1, (twice .0) 1]
# [11, 11, 11]
```
Called where another `y` is in scope, it still reads its own.
```
; {.y 99; (twice .0) 1} ()
# 11
```
Folded from a running answer, as `|` does, it is the same body.
```
; [g | 5, (twice .1) | 5]
# [15, 15]
; ((twice .0) & {_}) = (f & {_})
# <>
; (twice .0) === f
# <>
```
2. A declaration answers the value it binds, a statement answers nothing,
and both compose with ordinary evaluation.
```
; (.a 1; a + 1)
# (.a 1; 2)
; (2, .a 1)
# (.a 1; 2, 1)
; {.a 1; a + 1} ()
# 2
; ({.a 1; a + 1;} ()) + 1
# 1
```
Nil is an operand like any other, and a comma run is elements.
```
; .n ();
; [n + 1, 2 + n]
# [1, 2]
; {1, 2, 3;} ()
# (1, 2)
```
A failed statement answers its failure: a body stops at it, and a group
collects it beside what follows.
```
; {.a 1; 1 / 0; a} ()
# $!.division-by-zero /
; (1; 1 / 0; 2)
# (($!.division-by-zero /); 2)
```
3. Copying, parents and sharing by name are the same for an ordinary frame
and a closure. Binding shares a value; a write never shows through another
binding, because the writer gets the copy (spec a25/27a).
```
; .x_ [.v 1;];
; .f_ {1};
; .f_.v 1;
; .xc x_;
; .fc f_;
; [xc === x_, fc === f_, (x_) === x_]
# [<>, <>, <>]
; .x_.v 2;
; .f_.v 2;
; [xc.v, fc.v, x_.v, f_.v]
# [1, 1, 2, 2]
; [xc === x_, fc === f_]
# [(), ()]
```
A marked point on a line is the point itself until something writes it, so
the line keeps its incidence.
```
; .P_ [.n 1;];
; .Q [.n 2;];
; .line [P_, Q];
; [P_ ~~~ line, (line .0) === P_, P_ ~ line]
# [<>, <>, <>]
```
A parent is one more binding of the same kind, for a frame and for a
closure's signature, so a write through the parent's name leaves both as
they were.
```
; .p_ [.a 1;];
; .child p_^[.b 2;];
; .signed p_^{a};
; .p_.a 9;
; [child.a, signed ()]
# [1, 1]
```
Holding a name shares its value, and that name's marker decides.
```
; @hx .x_;
; @hf .f_;
; .hx.v 5;
; .hf.v 5;
; [x_.v, f_.v]
# [5, 5]
; .fixed [.v 1;];
; @held .fixed;
; .held.v 5
# $!.not-mutable .held
; fixed.v
# 1
```
A permitted write fires the arrow, and a refused write does not.
```
; .log_ [.n 0; .tick_ {@n (n + 1);};];
; x_ -> {log_.tick_ ()};
; f_ -> {log_.tick_ ()};
; fixed -> {log_.tick_ ()};
; .x_.v 6;
; .f_.v 6;
; .fixed.v 6
# $!.not-mutable .fixed
; log_.n
# 2
```
Importing skips the examples and ends on a native true value.
```
[] = []
