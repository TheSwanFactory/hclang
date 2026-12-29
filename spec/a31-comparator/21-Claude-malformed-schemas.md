# 21. Malformed schemas, and laws that are inherited

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-28\
**Status:** Ruled by Ernie on 2026-12-28, on
[#697](https://github.com/TheSwanFactory/hclang/issues/697). It replaces
[20](20-Claude-errors-in-a-claim.md) §2 with a general rule, and settles three
points that [06](06-Claude-invariants.md) §3 left open.

## 1. Malformed schemas

The ruling:

1. Valid schemas can contain actual error notes.
2. A malformed schema is never created. It returns an error instead.

An error note is an error written in the schema, as in `<$!.name-missing>`. It
names a kind of error to match. A schema is malformed when some part of it fails
while it is being created.

```hc
; nope $!{$# ~ <$!.name-missing>}
# <>
; <nope>
# $!.name-missing .nope
; 0 ~ <.?- nope; 0, 1>
# $!.name-missing .nope
```

Before, the error stayed in the schema as if it had been written there. Where it
then went wrong depended on its place:

| Schema             | Asked | Answered | Because                       |
| ------------------ | ----- | -------- | ----------------------------- |
| `<nope>`           | `5`   | `()`     | it listed a kind of error     |
| `<.?- nope; 0, 1>` | `0`   | `<>`     | the declaration was not there |
| `<.^ nope; 0, 1>`  | `0`   | `<>`     | the parent, and its laws, too |

## 2. What counts as a part

- **A term,** whether it is a value, a type or a declaration.
- **A term of a list or group written in the schema,** wherever it is written:
  `<[nope]>`, `<[.a <1, 2>; .b <nope>;]>`, or the laws in
  `<.?- [nope, 1]; 0, 1>`. A list made earlier is a value the schema lists,
  whatever that list holds, so `.l [nope, 5]; <l>` is created.
- **Not the body of a closure,** which has not run. `<{_ = nope}>` is created,
  and answers the error when it is asked.
- **Not a note.** What tells them apart is where the error comes from, and not
  its kind. A call that raises `$!!.oops` in a schema has failed there, though
  `<$!!.oops>` lists that kind.

A schema is a value like any other, so its error goes where any error does. A
line that binds a name to it fails, and does not bind the name.

## 3. Laws that are inherited

**The nearest declaration is the one used,** as 06 §3 says. A child therefore
says by what it writes whether it keeps its parent's:

| The child writes           | It has                 |
| -------------------------- | ---------------------- |
| no `.?-`                   | its parent's           |
| `.?- {_ = 99}`             | that law only          |
| `.?- [(Odd.?-), {_ = 99}]` | its parent's, and that |
| `.?- []`                   | none                   |

**A law in a list may be a list of laws.** Before, the third row checked nothing
of a parent that had stated several, since a list in a list was a value to
equal. `.?- [[1, 2]]` now states two laws, 1 and 2. To say "never the list
`[1, 2]`", write `.?- <[1, 2]>`.

## 4. Laws written later

**A schema keeps what it was built with.** Binding shares a value, and a write
never shows through another binding. So a law written later on `F_` is not in a
schema already built from it: `<F_>`, `<[F_]>`, or a bit layout with a field of
that type. `<{_ ~ F_}>` asks again, because a closure reads the name when it
runs.
