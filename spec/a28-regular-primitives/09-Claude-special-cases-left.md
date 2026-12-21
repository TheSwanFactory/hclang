# 09. Special cases left after 08

**Author:** Claude, at Ernie's request of 2026-12-21\
**Status:** Proposal. Each question has a lean and awaits Ernie's ruling. The
ruling goes in the next record; nothing here is built.\
**Measured on:** `893db32` (v0.73.0), by `hc -e`. Each `#` line is the last
answer of the line above it.\
**Found by:** a search of `lib/ops` and `lib/frames` for code that decides a
read, a write or a walk by asking what kind of frame a value is (`instanceof`,
`isClosure()`), after [08](08-Claude-rulings-and-build.md) and
[08a](08a-Claude-a-read-past-the-end-misses.md).

## 1. `|` decides between folding and reducing by type

`ReduceElements` in `lib/ops/iterators.ts` folds a closure and reduces anything
else. It tells them apart with `instanceof FrameLazy`, then `BoundMethod`, then
`FrameList`. [04a](04a-HCL-response-to-04.md) §2 noted this. `?` and `:` now ask
the same kind of question by dispatch, through `Frame.runHere`.

```hc
; [[1, 2] | {_ + 1}, (1, 2) | {_ + 1}, “ab” | {_}]
# [4, 4, “b”]
```

**1.** Should `|`'s first test be a dispatch too: a method that folds a closure
from the running answer and reduces any other value?

- _Lean: yes, in #643._ It is the same dispatch 08 built, and no answer should
  change. The suite is the check.

**1.1.** A resource folded into the empty closure is read as one, parsed and not
evaluated (#443). That case tests three types at once. Should it move into the
dispatch as well?

- _Lean: no, not in a28._ It decides how to read a resource, not how to fold,
  and it belongs with the resource specs.

## 2. Membership asks for an aggregate

`member` in `lib/ops/membership.ts` answers nil unless the host is a
`FrameList`. So `~` finds an element of an array or a group, but never a
character of a text, though selection, `.#` and `&` all treat a text's
characters as its elements.

```hc
; [8 ~ [7, 8], 8 ~ (7, 8), “b” ~ “abc”]
# [<>, <>, ()]
```

**2.** Should `~` read the host's elements, as `&` hands them out, for every
value?

- _Lean: yes._ Then `“b” ~ “abc”` is `<>`. A plain value is its one element, so
  `5 ~ 5` answers `<>` where it answers nil today. That is a change of answer,
  and the CHANGELOG would say so.

**2.1.** `~` with a schema on the right tests a type, not membership. Does 2
change it?

- _Lean: no._ Only the element test changes. Not measured.

## 3. Dealing asks for a list

`Divide` in `lib/ops/math.ts` deals an array or a group into channels and sends
anything else to numeric division. A text or a closure answers
`$!.division-domain /`.

**3.** Should `/` deal any value's elements?

- _Lean: no._ Dealing is a list operation (occurrence 007.27), and no program
  deals a text's characters or a closure's words. If one does, the dispatch in 1
  shows how to widen it.

## 4. A Count applied to a key composes a number

A key applied to a Count composes a Real, at run time as well as in a literal.
Every other value selects with it.

```hc
; [5 .0, 0b101 .1]
# [5.0, 0]
; .x 5; x .0
# 5.0
```

`5 && {_}` hands out `[.0, 5]`, so under 08 §2, `5 .0` would select `5`.

**4.** Should a Count select with a key like every other value?

- _Lean: no; record why._ This is how a Real is written: the key composes the
  number before selection is reached. Making `5 .0` select would leave `5.0` to
  the lexer alone, which is a special case of its own.

## 5. Only an array writes by position

`installElement` and `writeElement` belong to `FrameArray`. 08 §2.1 ruled out
writing a closure's words. Writes into a group or a text by position have not
been asked for.

**5.** Should a group or a text be written by position?

- _Lean: no, not until a program needs it._

## 6. A handle binds a closure found under a field

`FrameHandle.lookup_result` asks `value.isClosure()`. A closure read under a
field answers bound to its holder, as a method. The same closure read under an
index answers as itself, as data. This is a type test that decides a read, which
`CLAUDE.md`'s No Special Cases rule forbids.

**6.** Should a method be something a holder declares, not a kind of value?

- _Lean: not in a28._ It is the method rule from spec a25, not a regularity of
  primitives. If it should go, it needs its own spec.

## Seen beside it

`(7, 8) + (9)` answers `9`. That looks like spec a27's groups, not a28, and is
not examined here.
