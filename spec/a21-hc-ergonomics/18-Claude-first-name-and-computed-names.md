# The First Name Decides, and a Computed Name Is a Name

**Author:** Claude, recording Ernie's rulings of 2026-11-29\
**Status:** Sections 1 to 3 are ruled and implemented in v0.62.8. Section 4 is
ruled and not built: it waits on Ernie confirming what the ruling means.\
**Answers:** [17](17-Claude-names-and-values.md), "Still open".

## The question

Record 17 ended with four things listed as open. Ernie:

> I am confused why those are still open - is it not obvious from the code, and
> those rules?

Two were. Both were bugs under rules already given, kept open for no reason that
stands. Asked to confirm them and the other two:

> Otherwise, I agree with what you would do. Document in the spec folder, and
> execute.

> If YOU are confident it is well-defined, go for it.

> "." means this and ".." means super

## 1. The first name of a path sets its authority

Ruled earlier, on the authority table of record 14: "I thought the rule was that
the first member set the authority." `doc/LANGUAGE.md` says the same in general:
mutability is a property of the handle.

The interpreter graded each name of a path by that name's own underscore, so the
last name decided. `spec/a12` records that as observed behaviour, and one older
test pinned it. Neither is a ruling.

Now only the first name decides, and an underscore on a later name grants or
withholds nothing. One rule covers a path that binds and a path that calls a
mutating method.

```hc
; .outer_ [.plain [.n 1; .set_ {@n _;}]];
; .outer_.plain.n 5
# 5
; outer_.plain.set_ 6;
; outer_.plain.n
# 6
; .held [.inner_ [.n 1; .set_ {@n _;}]];
; .held.inner_.n 5
# $!.not-mutable .held
; held.inner_.set_ 6;
; held.inner_.n
# 1
```

| Program                         | Before            | Now               |
| ------------------------------- | ----------------- | ----------------- |
| `h.inner_.set_ 9`, `h` unmarked | writes in place   | functional update |
| `h_.inner.set_ 9`, `h_` marked  | functional update | writes in place   |
| `.outer.inner_.n 5`             | writes            | refused           |
| `.rows_.0.n 5`                  | refused           | writes            |

A refusal names the first name, since that is the name at fault:
`$!.not-mutable .held`.

A name read from a scope is still graded by its own underscore. That is the
first name of a path, and it includes a bare name a method reads from its
receiver.

### One present behaviour this does not change

A handle stored as an element is a value, and it keeps the authority it was
stored with. The path through the array neither adds to it nor takes it away.

```hc
; .c_ [.n 1; .set_ {@n _;}]; .xs [c_]; xs.0.set_ 5; c_.n
# 5
; .c [.n 1; .set_ {@n _;}]; .xs_ [c]; xs_.0.set_ 5; c.n
# 1
```

This is how a call hands a mutable value to a closure among several arguments,
`f [c_, 3]`, so removing it would be a second breaking change that nobody asked
for. A member is different: `.o [.m c_]` stores what `c_` holds, not the handle,
and `o.m.set_ 5` is a functional update.

## 2. A path through a computed name

Parentheses only group, and a name applied to a name is a path (record 17). So
when `(.0 + i)` evaluates to a name, `.xs_ (.0 + i) 5` is a path.

```hc
; .xs_ [10, 20, 30]; .i 1;
; .xs_ (.0 + i) 5
# 5
; xs_
# [10, 5, 30]
```

It answered `$!.numeric-key .1`, after binding `xs_` to the name `.1`. The
interpreter kept two kinds of name apart, one written in the program and one
that had been computed, and only the first made a path. That was a seventh
category, which record 17 rules out.

Key arithmetic now answers a name when its left side was written as one. Syntax
still fixes the type: `.0 + i` begins with a name, so it is a name. A name that
a value holds stays a value, so with `@k .1`, `k + 1` is a value holding `.2`.

**Breaking.** `.at (.0 + i)` used to make `at` hold the computed name. It is now
a path. Holding a name is what an alias is for:

```hc
; @at (.0 + 1); [10, 20, 30] at
# 20
```

`hc/denum.hc`, `hc/rotor-router.hc`, `hc/apply.hc` and the tutorial used the old
form, and now use `@at`.

## 3. A method sets its own receiver's element

`@name` refers to the name defined earlier, and can set it (record 17). On `@0`,
Ernie had said: "@0 could in theory bind an earlier .0, but I'm not confident it
is well-defined." And now: "If YOU are confident it is well-defined, go for it."

It is well-defined, for this reason. An element is defined by its aggregate and
by nothing else. No scope inherits an element and no lookup finds one. So "the
`0` defined earlier" has exactly one candidate, the receiver's own element 0,
and nothing to search.

- In a mutating method, `@0 5` sets element 0 of the receiver: in place through
  a mutable handle, and on the copy a functional update answers.
- In a method that is not mutating it is `$!.method-not-mutating @0`.
- Outside a method, or at a position the receiver does not have, there is no
  earlier definition, and it is `$!.name-missing`. An alias applied to a value
  never defines, so it never appends.

```hc
; .tally_ [.bump_ {@0 ((_^ .0) + 1);}; 10];
; tally_.bump_ ();
; tally_ .0
# 11
```

Record 16 built this and record 17 withdrew it, because it had been derived
without being asked for. The code is the same; the reason is the one above.

### What a method still cannot do

- **Append to its own receiver in place.** `@2 5` on two elements is
  `$!.name-missing`.
- **Set a Count held under `.#`.** `@#` does not lex, because an alias is
  spelled with identifier characters and `#` opens a comment. This belongs with
  the decision on the Denum layout (record 12).

## 4. `.` means this, and `..` means super

Ernie:

> "." means this and ".." means super -- didn't we go over this?

The repository records the opposite, so this is a new ruling, and it reverses an
old one. `spec/a06` and the changelog for v0.11.1 (#345) say: "bare `.` has no
separate `this` meaning", and made `.` the call-parameter ladder. Nothing has
supplied a parameter since v0.15.0, so today `.` always answers
`$!.name-missing` (#601).

It is not built. What follows is Claude's reading, to be confirmed:

- **`.` is a value: the receiver of the method it is written in.** It is what
  `_^` answers today, with the authority the call was given. So `. .x` selects
  the receiver's member `x`, and `. .0` its element 0.
- **`..` is a value: the declared parent of that receiver**, the frame `.^`
  named. `.. .x` selects the parent's `x`, which reaches a member the receiver
  hides.
- **The parameter ladder is removed**, with `...` and longer runs refused.

Three things this reading leaves to Ernie:

1. **Outside a method, what is `.`?** The frame the code is written in, or an
   error.
2. **Is `_^` then retired**, or kept as a second spelling?
3. **Is `.` ever a name?** As a value it cannot begin a path, so a method would
   still set its own state by alias, `@x 5` and `@0 5`. If `.` could begin a
   path, `. .x 5` would bind the receiver's member, and the tight spelling `..x`
   would collide with `..`.

## What changed in the interpreter

- `FrameSymbol.projectRead` gives a member read through a handle that handle's
  authority. It graded the member by its own name.
- `FrameSymbol.memberTarget` names the first name in a refusal.
- `FrameSymbol.keyAt`, used by `+` and `-` on a name, answers a name when the
  left side was written as one.
- `FrameAlias` answers the receiver's element for `@0`.
- The footprint walk reads the same forms, or a certified event would be
  refused: a member read through a path has the path's authority, a writable
  identity may be written through every member and element, a stored mutable
  handle carries its own, a path that ends in a computed name counts its holder
  written, and `@0` writes the receiver.
- `holdersOf` in `reference-tracking.ts` is unchanged. Its `mutable` flag still
  grades a key by its spelling. That now describes the key and not what a path
  may write, and its comment says so.

## Still open

1. What `.` and `..` mean exactly: section 4, and #601.
2. A method appending to its receiver in place, and a Count held under `.#`.
3. Whether to adopt the parent-based Denum layout (record 12).
