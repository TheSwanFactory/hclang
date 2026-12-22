#!/usr/bin/env hc
```
Regular primitives (spec a28)

What a primitive does for one value in one position, it does for every value in
every position. This testdoc is that aspiration, run: one claim for each kind of
value, and in each claim one answer for each reader.

1. `.#`, the Size.
2. `& {_}`, the elements.
3. `&& {_}`, the elements with their keys.
4. Selection with the first key `&&` gave.
5. `~` of the first element, against the value.
6. `&|` of the value given as an answer.

Where a row agrees with its neighbours, the claim is the rule. Where it does
not, the claim is the exception, and the prose above it says why (spec a28/10
§6). A new kind of value or a new reader adds a row or a column, and its cells
are claimed here.
```
```
## The rule

An array, a group, a closure, a text and bits agree in every reader. The Size
is the number of elements, a key selects the element `&&` gave it for, the
element is a member, and `&|` splices the elements. `&&` also hands out the
members, each under its name and before the elements, so its first key can name
a member (spec a28/10c §3)
```
; .x [7, 8]; [x.#, x & {_}, x && {_}, x ((x && {_.0}) .0), ((x & {_}) .0) ~ x, [1] &| {x}]
# [2, [7, 8], [[.0, 7], [.1, 8]], 7, <>, [7, 8]]
; .x (7, 8); [x.#, x & {_}, x && {_}, x ((x && {_.0}) .0), ((x & {_}) .0) ~ x, [1] &| {x}]
# [2, [7, 8], [[.0, 7], [.1, 8]], 7, <>, [7, 8]]
; .x {a b}; [x.#, x & {_}, x && {_}, x ((x && {_.0}) .0), ((x & {_}) .0) ~ x, [1] &| {x}]
# [2, [a, b], [[.0, a], [.1, b]], a, <>, [a, b]]
; .x “ab”; [x.#, x & {_}, x && {_}, x ((x && {_.0}) .0), ((x & {_}) .0) ~ x, [1] &| {x}]
# [2, [“a”, “b”], [[.0, “a”], [.1, “b”]], “a”, <>, [“a”, “b”]]
; .x 0b10; [x.#, x & {_}, x && {_}, x ((x && {_.0}) .0), ((x & {_}) .0) ~ x, [1] &| {x}]
# [2, [0b1, 0b0], [[.0, 0b1], [.1, 0b0]], 0b1, <>, [0b1, 0b0]]
; .x 0x5f; [x.#, x & {_}, x && {_}, x ((x && {_.0}) .0), ((x & {_}) .0) ~ x, [1] &| {x}]
# [2, [0x5, 0xf], [[.0, 0x5], [.1, 0xf]], 0x5, <>, [0x5, 0xf]]
; .x \2\Hi; [x.#, x & {_}, x && {_}, x ((x && {_.0}) .0), ((x & {_}) .0) ~ x, [1] &| {x}]
# [2, [\1\H, \1\i], [[.0, \1\H], [.1, \1\i]], \1\H, <>, [\1\H, \1\i]]
; .x [.a 1; 7]; [x.#, x & {_}, x && {_}, x ((x && {_.0}) .0), ((x & {_}) .0) ~ x, [1] &| {x}]
# [1, [7], [[.a, 1], [.0, 7]], 1, <>, [7]]
```
An empty array has no first element and no first key, so it claims only the
readers that need none
```
; .x []; [x.#, x & {_}, x && {_}, [1] &| {x}]
# [0, [], [], []]
```
## A number

A number hands out the positions it counts, from its Count less one down to
zero, so `.#` is the number of its elements as for every row above (spec
a28/11). The rule reads the value: `3 - 1` hands out what `2` does. Two cells
differ. A key applied to a number composes a Real rather than selecting: that
is how `5.0` is written (spec a28/09 §4). And a number joins whole, so `&|`
and `+` do not take it apart
```
; .x 5; [x.#, x & {_}, x && {_}, x ((x && {_.0}) .0), ((x & {_}) .0) ~ x, [1] &| {x}]
# [5, [4, 3, 2, 1, 0], [[.0, 4], [.1, 3], [.2, 2], [.3, 1], [.4, 0]], 5.0, <>, [5]]
; .x 2.5; [x.#, x & {_}, x && {_}, x ((x && {_.0}) .0), ((x & {_}) .0) ~ x, [1] &| {x}]
# [2, [1, 0], [[.0, 1], [.1, 0]], 2.5.0, <>, [2.5]]
; [0 & {_}, (3 - 1) & {_}, (0 - 2) & {_}, (1 / 2) & {_}]
# [[], [1, 0], [1, 0], []]
; [[7] + 2, “ab” + 3, () + 1, [1, 2, 3] &| {(_ = 2) ? {_}}]
# [[7, 2], “ab3”, 1, [2]]
; [4 ~ 5, 0 ~ 5, 5 ~ 5, 5 ~ [5]]
# [<>, <>, (), <>]
; 0b101 |&| 3
# [[0b1, 2], [0b0, 1], [0b1, 0]]
; [2000000 & {_}, [7] + 2000000]
# [[$!.repetition-size 1000000], [7, 2000000]]
```
## Nil

Nil is its one element to `&` and `&&`. Its Size is nil, a key applied to it
answers the key, nil on the right of `~` tests a type, and a nil answer adds
nothing to `&|`, which is how a conditional filters
```
; .x (); [x.#, x & {_}, x && {_}, x ((x && {_.0}) .0), ((x & {_}) .0) ~ x, [1] &| {x}]
# [(), [()], [[.0, ()]], .0, (), []]
```
## All, and a schema

`<>` and a schema on the right of `~` test a type, not membership: `5 ~ <>`
asks whether `5` is anything, and `5 ~ <0.<>>` whether it is a Count (spec
a28/10 §2). `<>` has Size `0`. Every other reader treats each as its one
element
```
; .x <>; [x.#, x & {_}, x && {_}, x ((x && {_.0}) .0), ((x & {_}) .0) ~ x, [1] &| {x}]
# [0, [<>], [[.0, <>]], <>, <>, [<>]]
; .x <0.<>>; [x.#, x & {_}, x && {_}, x ((x && {_.0}) .0), ((x & {_}) .0) ~ x, [1] &| {x}]
# [1, [(0).<>], [[.0, (0).<>]], (0).<>, (), [(0).<>]]
```
## A resource

A resource's elements are the characters a read hands out, so `~` reads it, as
`&` does, through the same grant and budget. A refused read answers the
refusal, not absence (spec a28/10c §2)
```
; [“a” ~ './hc/basics.hc', “😀” ~ './hc/basics.hc']
# [<>, ()]
```
## Typed equality

A text's characters are its elements. A character is an immutable symbol, HC's
character type, and it compares, orders and joins as the one-character text
that prints the same, so no reader tells them apart (spec a28/10c §1)
```
; .c ((“abc” & {_}) .1); [c ~ “abc”, c ~~ “abc”, c.<> = “b”.<>, c == “b”]
# [<>, <>, <>, <>]
; .c (“abc” .1); [c + “x”, c .< “c”, “b” ~~ “abc”, [“a”, “b”, “c”] | (), “abc” | ()]
# [“bx”, <>, <>, “abc”, “abc”]
```
A schema reads the same type `==` does, so a character is a text to it too, and
a closure that declares a text takes a text's character (spec a28/10e E1)
```
; .c (“abc” .1); [c ~ <“”.<>>, (c + “”) ~ <“”.<>>, (“a” | ()) ~ <“”.<>>, “b” ~ <c.<>>]
# [<>, <>, <>, <>]
; .f (.s <“”.<>>)^{s + “!”}; [f “b”, f (“abc” .1)]
# [“b!”, “b!”]
```
## A declared parent

A declared parent passes on its names, never its elements: the elements belong
to the frame that holds them, so a key past the receiver's elements misses even
when the parent has one there (spec a28/10h)
```
; .p [.a 1; 7, 8]; .q [.^ p; 9]; [q & {_}, q .0, q .a, (q .1) $!{$# ~ <$!.name-missing>}]
# [[9], 9, 1, <>]
```
A number's own answer to a key, the Real it composes, is not a name either, so a
number as a parent composes nothing for its child
```
; .n 3; .q [.^ n; 9]; [n .1, (q .1) $!{$# ~ <$!.name-missing>}]
# [3.1, <>]
