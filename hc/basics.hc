#!/usr/bin/env hc
```
Basics (spec a28)

Two closures that HC programs kept writing by hand, each with its own trap.
Import them with `Basics <- './hc/basics.hc'` and read `Basics.from` and
`Basics.either`, or include the file's names with `<- './hc/basics.hc'`.

- **`from [xs, n]`** answers the elements of `xs` from the key `.n` on, its
  members aside. It is a filter, so a key at or past the end answers `[]`, as zip stops at the shorter
  array, and the answer holds the same elements, not copies (a28/04a §5).
- **`either [c, yes, no]`** runs `yes` where it stands unless `c` is nil or `[]`,
  and `no` otherwise. `c ? yes : no` runs one branch too, but answers `[]` where
  that branch answers nil. `either` answers the nil itself (a28/05). A branch
  that is a closure is folded where it was written, as a conditional's branch
  is, so `_` in it reads what it reads there (a28/08 §1).
```
.from (.xs, .n)^{((xs & {_}) && {((_ .0) .>= (.0 + n)) ? {[_ .1]}}) &| {_}};
.either (.c, .yes, .no)^{((c ? {[<> ?? yes]}) : {[<> ?? no]}) .0};
```
## from

The elements from a key on, for any position, and none past the end
```
; [from [[7, 8, 9], 0], from [[7, 8, 9], 1], from [[7, 8, 9], 3], from [[7, 8, 9], 5], from [[], 1]]
# [[7, 8, 9], [8, 9], [], [], []]
```
The answer holds the elements themselves
```
; .x [1]; .y [2]; ((from [[x, y], 1]) .0) === y
# <>
```
A nil element is an element, so it survives the filter
```
; from [[1, (), 3], 1]
# [(), 3]
```
A member is not an element, so `from` reads only the elements `&` hands out,
and keys them by position (a28/10e E2)
```
; from [[.a 1; 7, 8], 1]
# [8]
```
## either

Two branches, one runs
```
; [either [1 = 1, {“yes”}, {“no”}], either [1 = 2, {“yes”}, {“no”}]]
# [“yes”, “no”]
```
A branch that answers nil answers nil. `? :` answers `[]`, and `?? :` goes on
```
; [either [1 = 1, {()}, {“no”}], (1 = 1) ? {()} : {“no”}, (1 = 1) ?? {()} : {“no”}]
# [(), [], “no”]
```
A then-branch written for its effect runs alone
```
; .o_ [.n 1;]; either [1 = 1, {.o_.n 2;}, {.o_.n 3;}]; o_.n
# 2
```
A branch reads `_` where it was written, and a plain value answers itself
```
; .h {either [(_ = 2), {[_]}, “no”]}; [h 2, h 3]
# [[2], “no”]
; either [1 = 1, [1, 2], [3]]
# [1, 2]
