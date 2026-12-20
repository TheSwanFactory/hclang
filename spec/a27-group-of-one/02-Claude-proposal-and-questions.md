# 02: Proposal and Open Questions

**Author:** Claude\
**Status:** Open. Each question states Claude's lean; none is ruled. Rulings
belong in the next numbered record, `03-…`.\
**Answers:** [01](01-Claude-current-reality.md).

## The proposal

**A group of one term answers its term only when the group gained nothing. A
group that gained a property answers the group.**

`eval_one` already evaluates the term in a fresh copy of the group. The change
is what it answers. When the copy holds no property, the group answers its
term's value, and grouping stays precedence. When the copy holds a property, it
answers the copy, holding the term's answer as its one term. Nothing is written
onto a value the group did not create.

What would change, as predicted (nothing in this record is measured):

```text
; [(.a 1)]
# [(.a 1;)]            today [(.a 1, .a 1;)]
; .g (.a <0.<>>); [g.a.<>]
# [<(0).<>>]          today $!.name-missing g
; [(.a 1).#, (.a 1, .b 2).#]
# [0, 0]               today [1, 0]
```

What would not change: `(x)`, `(1 + 2)`, `.y_ (.n) 9`, and every group of two
terms or more.

The decision is made on what evaluation produced, the group's own properties. It
does not inspect how the term was written, so it adds no special form.

## 1. What does `(.a 1)` answer?

**Lean: the group, `(.a 1;)`.** It is a group that declares `a`, like
`(.a 1, .b 2)`. It counts no elements, `.a` reads its member, and it prints its
member once. Answering the echo is what forces the group to write onto a value
it did not create.

## 2. Does a group that declares nothing stay transparent?

**Lean: yes.** `(x)` is `x`, and `(1 + 2)` is `3`. Grouping for precedence must
not wrap a value.

## 3. How does a call take `f (.m 5)`?

Today the argument is an echo, which `wholeArgument` reads as "given by name".
Under the proposal it is a group holding `m` and no elements.

**Lean: a list with no elements is given only by name.** A one-name signature
then takes nothing from it as a whole, and `m` is read from it by name, as
today: `f (.m 5)` still binds `m` to 5. The rule turns from "an echo" into "a
list with members and no elements". A several-name signature already reads
positions from elements, so it is unchanged.

## 4. How does `(.n 1)^{…}` read as a signature?

Today `BindType` and `ClosureSignature` see an echo.

**Lean: the group is the signature.** `(.n 1)` is then a group declaring one
name with a default, like `(.n 1, .m 2)`, and needs no case of its own.
`declaredName`'s `>>` lookup and `render`'s echo branch, both added in a25/16,
go away.

## 5. Is this a breaking change?

**Lean: yes, a minor version.** Printed output changes wherever a program shows
a group of one declaration. `.#` of such a group changes from 1 to 0. And
`.k (.a 1); .k.a 9` stops answering `$!.not-an-aggregate`: as for any aggregate
under a plain name, the write is refused as not mutable. Write `.k_` to allow
it. Each lib test, marktest and testdoc that changes will be listed in the
record that builds this.
