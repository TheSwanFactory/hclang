#!/usr/bin/env hc
```
# The comparator, ?:

A Contrast is a difference that can go one of two ways. HC writes it `?:`,
from the two operators of its ternary, and reads it "as a contrast". `x ?:`
answers which way `x` went. `<?:>` is the type of whatever is a Contrast:
taking the opposite twice comes back, and the opposite is never the thing
itself. The evaluator reads that test from this file, so it needs no import.
```
.Contrast {(_ = -(-_)) ? {(_ = -_) = ()}};
```
## Declaring one

A name can be a Contrast before it has gone either way. The line answers
nothing, and the name's type is there to be read.
```
; .a <?:>;
; “” a.<^>
# “<{ (_ = -(- _)) ? { (_ = -_) = () } }>”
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
The type holds its laws as words, so a program can read them without a value.
```
; “” (((a.<^> & {_}) .0) & {_})
# “[(_ = -(- _)), ?, { (_ = -_) = () }]”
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
## Which way it went

`x ?:` is `x` as a contrast: `()` when nothing is there, and `<>` otherwise.
Nil, zero and whatever is empty are nothing. `0b0` is one bit, so it is
something.
```
; [3, 0.5, 0b0, “a”, [0], <>] & {_ ?:}
# [<>, <>, <>, <>, <>, <>]
; [0, 0.0, “”, [], \0\, ()] & {_ ?:}
# [(), (), (), (), (), ()]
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
