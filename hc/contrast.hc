#!/usr/bin/env hc
```
# Contrast, and the judge ?~

A Contrast is a thing that can go one of two ways. This file builds one from
two marks, and asks what holds of every one it could build. `hc/hotel.hc`
goes on from here.

## A constructor

The two marks are `<>` and `[]`. `Contrast` is a closure that keeps a mark and
answers an object. The object says what its opposite is, `.!`, and names
`Contrast` as its parent. `+^` needs no member: it is `0b0` when two values
are equal, and `0b1` when they are not.
```
.Contrast (.mark <<>, []>)^{[
  .^ Contrast;
  .! {Contrast ((mark = <>) ? [] : <>)};
  mark
]};
.heads (Contrast <>); .tails (Contrast []);
; [heads.! = tails, tails.! = heads]
# [<>, <>]
; [heads +^ heads, heads +^ tails, tails +^ heads, tails +^ tails]
# [0b0, 0b1, 0b1, 0b0]
; Contrast 7
# $!invalid-argument-list...
```
## Opposites

`.!` is the opposite. The opposite of `<>` is `[]`, which is a no that a list
can hold. The opposite of `[]` is `<>`, and so is the opposite of nil. The
opposite of Bits exchanges every bit.
```
; [().!, <>.!, [].!, 0b0.!, 0b0110.!, 0xf0.!]
# [<>, [], <>, 0b1, 0b1001, 0x0f]
```
Minus in front of a value is the negative of a number, and of nothing else.
```
; [-7, -(1 / 3)]
# [-7, -1/3]
; -0b0
# $!.operator-operand-missing -
; -()
# $!.operator-operand-missing -
```
A number has no opposite.
```
; (5).!
# $!.name-missing...
```
## What a constructor made

`<^C>` is the schema of what has `C` as its immediate parent. A child of a
coin names the coin as its parent, so it is not one.
```
; [heads, tails, heads.!, 7, <>] & {_ ~ <^Contrast>}
# [<>, <>, <>, (), ()]
; [.^ heads;] ~ <^Contrast>
# ()
```
It is a test of the parent, and no contract about behaviour. Anything may name
a parent, and answer as it likes.
```
; .fake [.^ Contrast; .+^ {42}; <>]; [fake ~ <^Contrast>, fake +^ fake]
# [<>, 42]
```
It differs from `<Contrast>`. A closure in a schema is a test, so that admits
whatever `Contrast` accepts, which is a mark.
```
; [<>, heads] & {_ ~ <Contrast>}
# [<>, ()]
```
## A list of any length

`<[T]>` is the schema of a list whose every element is a `T`.
```
.Room <[^Contrast]>;
.Strip <[<0b0, 0b1>]>;
; [[heads, tails], [], [heads, 7], 7] & {_ ~ Room}
# [<>, <>, (), ()]
; [[0b0, 0b1, 0b1], [0b0, 2]] & {_ ~ Strip}
# [<>, ()]
```
A list of anything but a schema or a test is still the value it was.
```
; [[1] ~ <[1]>, [1, 1] ~ <[1]>, [] ~ <[]>]
# [<>, (), <>]
```
## The judge

`{claim} ?~ (names)` asks whether a claim holds of every value its names may
have. The names stand on the right, each with its schema. It answers `<>` when
the claim always holds, and `()` when it never does.
```
; {s = s.!} ?~ (.s <^Contrast>)
# ()
; {s = s.!.!} ?~ (.s <^Contrast>)
# <>
; {(s.! +^ t.!) = (s +^ t)} ?~ (.s <^Contrast>, .t <^Contrast>)
# <>
```
When it is so for some and not for others, HC shows one of each. When it
cannot tell, it answers `$!.unsettled`, and does not guess.
```
; {s = t} ?~ (.s <^Contrast>, .t <^Contrast>)
# $!.sometimes { s = t } <> (.s (Contrast <>), .t (Contrast <>)) () (.s (Contrast <>), .t (Contrast []))
```
A list has no length, so the answer covers every one.
```
; {(r & {_.!} & {_.!}) = r} ?~ (.r Room)
# <>
; {((xs |&| ys) & (.x, .y)^{x +^ y}) = ((ys |&| xs) & (.x, .y)^{x +^ y})} ?~ (.xs Strip, .ys Strip)
# <>
```
`?~` is about what `Contrast` makes, and not about whatever else passes the
parent test. So `fake` is no exception to this.
```
; {(s +^ s) = 0b0} ?~ (.s <^Contrast>)
# <>
```
A claim about no names is run as it stands. It must answer yes or no.
```
; [{1 = 1} ?~ (), {1 = 2} ?~ ()]
# [<>, ()]
; {1 + 1} ?~ ()
# $!.type-error <<>, ()> 2
; (1 = 1) ?~ ()
# $!.claim-missing <>
```
## Invariants

Any object can say what holds of everything it admits. `.?+` is what is always
so, and `.?-` is what is never so. They are checked whenever the object is used
as a schema. A list admits its elements, and then its Invariants must hold too.
```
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
The judge uses them, as it uses what a constructor does.
```
; .Even <.?+ {_ ~ <0, 2>};>; {(n = 0) : (n = 2)} ?~ (.n Even)
# <>
