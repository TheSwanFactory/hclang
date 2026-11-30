# In a Method, `.` Begins a Path Through the Receiver

**Author:** Claude, recording Ernie's ruling of 2026-11-29\
**Status:** Ruled and implemented in v0.62.8. `..`, and `.` outside a method,
stay open.\
**Answers:** [18](18-Claude-first-name-and-computed-names.md), section 4.

## The question

Record 18 recorded "`.` means this and `..` means super" and read `.` as a
value. Ernie then asked:

> Does adding '.' or '..' solve any existing problems we have?

Answered honestly, the value reading solved none: it only respelled `_^`. But
`.` begins with a dot, and by record 17 that makes it a name. Read as a name it
solves two open problems with rules that already exist. Ernie:

> Excellent. Record and implement that recommendation.

The recommendation: build `.` as a name that begins a path, drop the `@0`
element rule in its favour, and leave `..` until something needs it.

## The rule

In a method, `.` is a name, and it names the receiver. A name applied to a name
is a path, so everything record 14 and record 18 say about a path applies with
nothing added.

```hc
; .tally_ [.n 1; .name_ {. .n _;}; .first_ {. .0 _;};
;          .push_ {. (.0 + (_^ .#)) _;}; 10];
; tally_.name_ 5; tally_.first_ 11; tally_.push_ 7;
; [tally_.n, tally_ & {_}]
# [5, [11, 7]]
```

- **A member or element that exists is bound**, and a member that does not is
  declared. The member's schema, visibility and constancy apply.
- **One past the end appends**, and further out is `$!.bounds-exceeded`.
- **The first name sets the authority** (record 18), and the receiver's
  authority is what the call was given. In a mutating method through a mutable
  handle the path binds in place. Through an immutable handle it binds the copy
  the call answers. In a method that is not mutating it is
  `$!.method-not-mutating .`.
- **`.` binds nothing itself.** `. 5` is `$!.not-declarable .`: the receiver is
  not a binding a method can replace.
- **Outside a method `.` names nothing**, and answers `$!.name-missing` as
  before.

## What it settles

| Open in record 18                          | Now                          |
| ------------------------------------------ | ---------------------------- |
| A method cannot append to its own receiver | `. (.0 + (_^ .#)) v` appends |
| `@0 v` needed a rule of its own            | removed; `. .0 v` is a path  |
| A method cannot bind a member named `#`    | `. .# v` binds it; see below |

**`@0` is withdrawn again.** Record 18 built it on the argument that an element
has one candidate definition. That argument holds, but the rule is not needed:
`. .0 v` says the same with no rule at all, and it also appends, which an alias
never could. `@0 v` is `$!.name-missing` everywhere.

**The Count is half settled.** `. .# 7` binds a member named `#`, which `@#`
could not spell. Reading is unchanged: `.#` on an aggregate still answers the
number of elements and ignores that member (record 12, G1). That belongs with
the Denum layout decision.

## What it leaves open

1. **`..`.** Ruled to mean super, and not built, because nothing in records 12
   to 18 is blocked on reaching the parent. It still reads the unused parameter
   ladder and answers `$!.name-missing`.
2. **`.` outside a method**: the frame the code is written in, or an error as
   now.
3. **`.` as a value.** `o .` and `.` alone in a method answer the name, not the
   receiver. Reading the receiver is still `_^` or a bare member name.
4. **The tight spelling.** `..0 5` lexes as `..` then `0`, so the path is
   written with a space, `. .0 5`.
5. **The parameter ladder** is still in the interpreter, reachable only from
   host code (#601).

## What changed in the interpreter

- `FrameName.in` answers `FrameSymbol.receiverName` for `.` when the scope has a
  receiver. That name reads its path as a handle on the receiver, mutable when
  the call may write it.
- `FrameAlias` no longer answers an element for `@0`.
- The footprint walk reads `.` at the head of a path as the receiver, so a
  certified event may make the write.
