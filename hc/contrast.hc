#!/usr/bin/env hc
```
# The comparator, ?:

A Contrast is a difference that can go one of two ways. HC writes it `?:`,
from the two operators of its ternary, and reads it "as a contrast". `x ?:`
answers which way `x` went. `<?:>` is the type of whatever is a Contrast.
The evaluator reads that type from this file, so it needs no import.

A type can carry Invariants: what holds of everything it admits. `.?+` is
what is always so, and `.?-` is what is never so. A Contrast has one of
each. Its opposite's opposite is always itself, and its opposite never is.
```
.Contrast <.?+ {_ = -(-_)}; .?- {_ = -_};>;
```
## Declaring one

A name can be a Contrast before it has gone either way. The line answers
nothing, and the name's type is there to be read.
```
; .a <?:>;
; “” a.<^>
# “<.?+ { _ = -(- _) }; .?- { _ = -_ };>”
```
Until a value is given, the name has none to answer. That is not the same as
a name nothing declared.
```
; a
# $!.name-unset .a
; nosuch
# $!.name-missing...
```
A value given later is checked. Zero does not match, and 7 does.
```
; .a 0
# $!.type-error .a...
; .a 7; a
# 7
```
The Invariants can be read by name, from the type or from `?:` itself, and
each is an ordinary test.
```
; [a.<^>.?+, <?:>.?+, ?:.?+]
# [{ _ = -(- _) }, { _ = -(- _) }, { _ = -(- _) }]
; [?:.?- 7, ?:.?- 0]
# [(), <>]
```
They are words too, so a program can read what they say without a value.
```
; “” (?:.?+ & {_})
# “[_, =, (- (- _))]”
```
They also settle a claim about a name with no value. A claim is a closure,
asked with `?:`. It is `<>` when always so, `()` when never so, and an error
when they do not say. `hc/ladder.hc` asks harder ones.
```
; .p <?:>; [{p = -(-p)} ?:, {p = -p} ?:]
# [<>, ()]
; .q <?:>; {p = q} ?:
# $!.unsettled { p = q }
```
## What it admits

A number other than zero has an opposite, and is not it. Zero is its own
opposite, so it does not match.
```
; [1, -1, 2.5, 1 / 3, 0] & {_ ~ <?:>}
# [<>, <>, <>, <>, ()]
; .b <?:> 7; [b, -b]
# [7, -7]
; .c <?:> 0
# $!.type-error .c...
```
The two canonical answers are each other's opposite, so either can occur.
```
; [-<>, -()]
# [(), <>]
; [<>, ()] & {_ ~ <?:>}
# [<>, <>]
; .side <?:>; .side (); [side, -side]
# [(), <>]
```
The opposite of Bits is their complement, so Bits match at any width. Empty
Bits are their own complement, so they do not.
```
; [-0b1, -0b0110, -0xf0]
# [0b0, 0b1001, 0x0f]
; [0b0, 0b1, 0b0110, \0\] & {_ ~ <?:>}
# [<>, <>, <>, ()]
; .d <?:>; .d 0b0; [d, -d]
# [0b0, 0b1]
```
What has no opposite does not match.
```
; [“a”, []] & {_ ~ <?:>}
# [(), ()]
```
Neither does a name, which is tested like any value.
```
; [.x ~ <?:>, .# ~ <?:>, .<> ~ <?:>]
# [(), (), ()]
```
## Declaring Invariants

Any object can declare them, and they are checked whenever it is used as a
schema. A list admits its elements, and then its Invariants must hold too.
```
; .Bit <.?+ (?:.?+); .?- (?:.?-); 0b0, 0b1>;
; [0b0, 0b1, 7] & {_ ~ Bit}
# [<>, <>, ()]
; .few [.?- {_ .> 5}; 1, 7]; [1, 7, 3] & {_ ~ few}
# [<>, (), ()]
```
So a list that states a false one refuses its own element.
```
; .Wrong <.?+ {_ = 0b0}; 0b0, 0b1>; [0b0, 0b1] & {_ ~ Wrong}
# [<>, ()]
```
A name may hold a list of them. Each must hold, or none may.
```
; .Small <.?+ [{_ .> -5}, {_ .< 5}]; .?- [0, 1];>; [-9, 0, 1, 3, 9] & {_ ~ Small}
# [(), (), (), <>, ()]
```
A child has its parent's Invariants.
```
; .Odd [.?- {(_ %% 2) = 0};]; .Digit <.^ Odd; 1, 2, 3>; [1, 2, 3, 5] & {_ ~ Digit}
# [<>, (), <>, ()]
```
## Which way it went

`x ?:` is `x` as a contrast: `()` when nothing is there, and `<>` otherwise.
Nil, zero and whatever is empty are nothing. So are bits with none set, so
a bit says which way it went.
```
; [3, 0.5, 0b1, “a”, [0], <>] & {_ ?:}
# [<>, <>, <>, <>, <>, <>]
; [0, 0.0, “”, [], \0\, ()] & {_ ?:}
# [(), (), (), (), (), ()]
; [0b0, 0b1, 0b00, 0b010] & {_ ?:}
# [(), <>, (), <>]
; [0b0, 0b1] & {(-_ ?:) = -(_ ?:)}
# [<>, <>]
; [1 = 1 ?:, 1 = 2 ?:]
# [<>, ()]
```
It may come first, so a name can be bound to a value as a contrast. In a
type it only checks, and the value is kept.
```
; [?: 7, ?: 0]
# [<>, ()]
; .e ?: 7; e
# <>
; .g <?:> 7; g
# 7
