# Operator Names Are Constants

**Status:** Ruled by Ernie, 2027-01-01, and implemented in v0.105.0.\
**Tests:** `lib/execute/evaluate.schemas.test.ts`,
`lib/frames/declared-protocol.test.ts`.\
**Reverses:** the advancing Count of
[a21/20](a21-hc-ergonomics/20-Claude-a-size-member-holds-a-value.md).

## The gap

A name's case says whether it can be bound again: `.Kind` cannot, `.kind` can.
An operator name, such as `.+` or `.*%`, has no case, and nothing said which it
was. In practice it was a variable, so a frame that declared `+` twice kept the
second and said nothing.

## The rule

> An operator name is a constant. A frame binds it once, and a child may bind
> its own.

```hc
; [.+ 1; .+ 2;]
# [.+ 1; ($!.is-constant .+);]
; .P [.+ {1}; 5]; .c [.^ P; .+ {2}; 5];
; [P + 0, c + 0]
# [1, 2]
```

This is the rule a capitalized name already had, applied to one more kind of
name.

- **An operator name** is one whose first character, after any leading
  underscores, is not a letter or a digit. Leading underscores still only grade
  who can see it. `._1` begins with a digit, so it stays a variable.
- **Once per frame, not once at construction.** A frame that does not hold the
  name yet can still be given it.
- **`.^` can still be set again.** It names where lookup goes next, and has its
  own write rule.

```hc
; .p_ [5]; .p_.*% 2;
; p_
# [.*% 2; 5]
; [.p_.*% 3]
# [$!.is-constant .*%]
```

## Only the name is fixed

Constancy is about the name, and `_` is about the contents. So a path that
starts at a marked name still writes inside a value that an operator name holds,
as it does for `.Kind`.

```hc
; .t_ [.*- [1, 2]; 5]; .t_.*-.0 9;
; t_
# [.*- [9, 2]; 5]
```

## A Count that changes

a21/20 let a method advance the Count its frame holds, with
`. .# ((_^ .#) + 1)`. That binds `#` again, so it is now refused. There is no
exception for `#`: the number goes under an ordinary name, and `#` reads it.

```hc
; .lap_ [.n 0; .# {n}; .tick_ {@n (n + 1);}; 10, 20, 30];
; lap_.tick_ (); lap_.tick_ ();
; lap_.#
# 2
```

The rest of a21/20 stands: `#` and `##` may hold a value or a method, and the
answer must be a Count.

_Ternary (Claude Code)_
