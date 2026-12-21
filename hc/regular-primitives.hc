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
element is a member, and `&|` splices the elements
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
# [2, [1, 0], [[.0, 1], [.1, 0]], 1, <>, [1, 0]]
```
## A number

A number is its one element, but `.#` answers its Size, not a count of
elements, and a key applied to a number composes a Real rather than selecting:
that is how `5.0` is written (spec a28/09 §4, 09a §4)
```
; .x 5; [x.#, x & {_}, x && {_}, x ((x && {_.0}) .0), ((x & {_}) .0) ~ x, [1] &| {x}]
# [5, [5], [[.0, 5]], 5.0, <>, [5]]
; .x 2.5; [x.#, x & {_}, x && {_}, x ((x && {_.0}) .0), ((x & {_}) .0) ~ x, [1] &| {x}]
# [2, [2.5], [[.0, 2.5]], 2.5.0, <>, [2.5]]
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
## Typed equality

A text's characters are its elements, and `~` finds one. `~~` and `~~~` compare
by type as well, and a character is not yet the same type as a one-character
text, though `.<>` gives both the same schema
```
; .c ((“abc” & {_}) .1); [c ~ “abc”, c ~~ “abc”, c.<> = “b”.<>, c == “b”]
# [<>, <>, <>, ()]
