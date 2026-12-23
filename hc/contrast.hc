#!/usr/bin/env hc
```
# The comparator, ?:

A Contrast is a difference that can go one of two ways. HC writes it `?:`,
from the two operators of its ternary. `?:` is a test, and `<?:>` is the type
of whatever passes it: taking the opposite twice comes back, and the opposite
is never the thing itself. The evaluator reads `?:` from this file, so it
needs no import.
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
Until a value is given, the name itself answers its type.
```
; “” a
# “<{ (_ = -(- _)) ? { (_ = -_) = () } }>”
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
What has no opposite does not match either. Unary minus applies only to numbers.
```
; [0b1, “a”, []] & {_ ~ <?:>}
# [(), (), ()]
