# A Declaration Through a Path Writes a Member

**Author:** Claude, recording Ernie's rulings of 2026-11-29\
**Status:** Ruled and implemented in v0.62.8. It reverses how #566 read an
earlier ruling.\
**Answers:** [13](13-Claude-receiver-writes.md), for a write made from outside
the receiver. A method's write to its own receiver is still open.

## Ruling

Ernie asked whether `.X_.1 5` should replace element 1 of what `X_` holds, and
then ruled on the three cases put to him:

> Those three cases are correct. Fix that.

The three cases:

1. **An unmarked name.** `.x.1 5` is refused, since only a marked name may
   write.
2. **A member that is not there.** `.x_.zz 7` declares the property, and
   `.x_.2 5`, one past the last element, appends.
3. **A constant mutable name.** `.X_.1 5` is allowed, because the binding of
   `X_` is not replaced.

## What it replaced, and why that was a misreading

Before this record, a dot name after a declaration was the declaration's value.
`.k .x` bound `k` to the address `.x`, and `.k .x 2` did that and went on to
answer `2`. `hc/apply.hc` tested both.

That rule came from #566, which quotes a ruling of Ernie's:

> anything on .k should be a setter

#566 read it as "`.k` sets itself to whatever follows it", an operator's dotted
spelling included. Asked about `.x_.1 5` against `.k .x`, Ernie said:

> I thought both returned setters

Both do. `.k` is a setter and so is `.x`. The ruling meant that the second
composes with the first into a setter for member `x` of `k`. #566 made the first
swallow the second as a value instead.

So no spelling had to be invented. `.name.member value` and
`.name .member value` are the same statement, as spacing never matters in HC.

## The rule

A dot name written directly after a pending declaration extends it into a path.
The declaration then writes that member of what the name holds, and the name
stays bound as it was.

```hc
; .shelf_ [.label “a”; 10, 20];
; .shelf_.1 5
# 5
; .shelf_.label “b”
# “b”
; .shelf_.owner “me”
# “me”
; .shelf_.2 7
# 7
; shelf_
# [.label “b”; .owner “me”; 10, 5, 7]
; .shelf_.9 1
# $!.bounds-exceeded .9
```

The statement answers the value it wrote, as a redeclaration does. It answers no
echo, because it declares nothing in the frame it was written in.

### Authority

The path is read as `name.member` is read, and the write needs what a mutating
method reached by the same path would have. That is the existing rule for
handles, not a new one: the last name before the member must carry the trailing
underscore.

| Statement            | Answer                    | Why                                       |
| -------------------- | ------------------------- | ----------------------------------------- |
| `.fixed.1 5`         | `$!.not-mutable .fixed`   | `fixed` is unmarked                       |
| `.outer.inner_.n 5`  | `5`                       | `inner_` is marked, though `outer` is not |
| `.outer.plain.n 5`   | `$!.not-mutable .plain`   | `plain` is unmarked                       |
| `.rows_.0.n 5`       | `$!.not-mutable .0`       | an element is read without authority      |
| `.n_.x 1`, `n_` is 3 | `$!.not-an-aggregate .n_` | a number has no members                   |
| `.nowhere.n 5`       | `$!.name-missing`         | no such name                              |

The last name is the only one asked. `outer.inner_.set_ 9` already writes the
shared `inner_` through an unmarked `outer`, and `rows_.0.set_ 9` is already a
functional update, so the write follows both.

The member's own rules still apply: a schema is checked, `__private` and
`_protected` members are graded from where the statement is written, and a
constant member such as `.x_.Kind` refuses with `is-constant`.

Inside a mutating method reached through an immutable handle the write lands on
the copy the call answers, and a member inherited from a shared parent meets
`$!.copy-on-write-boundary`, as the method's other writes do. A named import's
view of its caller is read-only, so the write is `$!.read-only-scope` there.

### What still stores an address

An address in parentheses is a value. This worked before and is now the only
spelling:

```hc
; .plus (.+); 2 plus 3
# 5
; .o [.x 5]; .k (.x); o k
# 5
```

An element key at the head of a statement still takes no member, so `.1 .< .2`
compares two keys. `.<>` and `.<^>` after a declaration are left as they were.

## What it cost

Six test programs and one testdoc section spelled an address after a declaration
without parentheses. They now use them:

- `lib/frames/frame-word.test.ts`, three programs with `.k .x`.
- `lib/execute/evaluate.element-keys.test.ts`, two with `.k .1`.
- `lib/frames/frame-symbol.test.ts`, one with `.k .+`.
- `hc/apply.hc`, the #566 section.

A seventh program, in `lib/execute/evaluate.signatures.test.ts`, used a form
this branch introduced in record 08: a single-name signature written without
parentheses, `.f .n ^ {…}`. That form is gone. It is `.f (.n) ^ {…}`, which is
how the documents already wrote it.

Nothing else in `hc/`, the docs or the tests used the old form.

## Where it lives

- `FrameSymbol.memberSetter` owns the rule. `FrameExpr`'s term fold recognizes
  the form, a dot name after a pending declaration, before the name is
  evaluated.
- The setter asks for authority only when a value arrives, so a longer path
  reads through its earlier steps without needing to write them.
- `FrameArray.writeElement` is the element write, a tracked commit.
- The footprint walk reads the same form and counts what holds the member as
  written, so an event that makes the write is certified for it.

## What is still open

1. **A method's write to its own receiver.** A path names something, and inside
   a method the receiver has no name. `@name value` writes a property of the
   receiver today; `@0 value` and `@# value` do not work (record 13). Whether
   those become the `@` spellings, or `.` comes to mean "this" (#601) so that a
   path can start there, is not ruled.
2. **A write through a computed key.** `.xs_ (.0 + i) v` cannot mean it, because
   a parenthesised address is a value. Record 13's `@ (key) value` is one
   proposal.
3. **Writing an element's member.** `.rows_.0.n 5` is refused because an element
   is read without authority. That matches methods today. Whether an element of
   a marked aggregate should carry its authority is a separate question.
