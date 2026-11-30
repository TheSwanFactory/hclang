# Names and Values

**Author:** Claude, recording Ernie's rulings of 2026-11-29\
**Status:** Ruled and implemented in v0.62.8. It corrects records 15 and 16.\
**Answers:** [15](15-Claude-setters-compose-aliases-name.md),
[16](16-Claude-forced-by-the-rulings.md).

## The ruling

Ernie, after I had begun building a rule of my own from records 15 and 16:

> I think you are missing something profound:
>
> - foo is a value
> - .foo is name

and, on what `@` is:

> @foo is a name that can hold a name

> @name binds to the earlier definition of name, and can set it

and, on signatures:

> The INTENT is that signatures bind to the closure. Space-grouping should work:
> `.fun .sig^{closure}`

He approved this vocabulary: **name, value, path, select (or member), alias,
call**. Nothing below uses another word for a kind of thing.

## The table

There are two kinds of thing, fixed by how they are written.

| Written | Kind  |
| ------- | ----- |
| `foo`   | value |
| `.foo`  | name  |
| `@foo`  | name  |

Everything else is one applied to the other.

| Applied        | Written  | Meaning         |
| -------------- | -------- | --------------- |
| name to value  | `.foo 5` | bind            |
| value to name  | `o .foo` | select a member |
| name to name   | `.a .b`  | a path          |
| value to value | `f 5`    | call            |

Parentheses only group, and no rule looks at a term before it is evaluated.

## An alias

`@name` is a name that refers to the `name` defined earlier.

- **Applied to a value, it sets that earlier definition.** It never defines a
  name: `@nowhere 5` is `$!.name-missing`. In a method it sets the receiver's
  member, which needs a mutating method. This is as it was before this branch.
- **Applied to a name, it holds that name.** A dot name cannot, because a name
  applied to a name is a path. Since an alias is the only thing that can hold a
  name, it may define itself when nothing defined it earlier.

```hc
; @plus .+; 2 plus 3
# 5
; .o [.x 5]; @k .x; o k
# 5
; .x 1; @x 5; x
# 5
```

`k` holds the name `x`, not what any `x` is bound to. Read back, `k` is a value,
so a name can bind it, `.j k`, and it carries no authority to bind anything
itself.

## A signature binds to the closure

`^` applied to a signature and a closure answers the closure with those argument
names. That is a value, so a name can be bound to it. Tight terms group before
spaced ones:

```hc
; .double .n^{n + n}; double 5
# 10
; .small .x^{x}^^<1, 2, 3>; [small 2, small 9]
# [2, $!.type-error <1, 2, 3> 9]
```

`.double .n^{n + n}` is `.double (.n ^ {n + n})`: the inner term is a value, and
`.double` applied to it binds. No name is applied to a name, so one argument
name needs no spelling of its own.

The lexer already grouped tight terms this way. The one change is in `^` itself,
which did nothing unless its left operand was a declaration's answer.

The spaced form with a group, `.f (.a, .b) ^ {…}`, is kept as it was: `.f` is
bound to the group, a value, and `^` then rebinds `f`. A spaced single name,
`.f .n ^ {…}`, is a path, as the table says.

## Corrections

To record 15:

1. **"An alias is a name, not a setter … handed to a setter it is stored."**
   Backwards. I treated `@x` as a value handed to `.k`, and wrote `.k @x` and
   `.plus @+`. An alias is a name, and it is the alias that holds: `@k .x`,
   `@plus .+`. `.k @x` is a name applied to a name, a path.
2. **"It spells whatever a dot name can."** Withdrawn. `@plus .+` needs no `@+`,
   so an alias is spelled with an identifier, as before this branch.
3. **"`@nowhere` alone answers `@nowhere`."** That followed from treating an
   alias as a value. It is a name; alone it is not applied to anything.
4. **"A single-name signature is `[.n]` or `@n`."** Withdrawn. It is
   `.f .n^{…}`. The white paper testdoc, `hc/testdoc.hc`, the grammar and the
   tests, which record 15 moved to `[.n]`, are moved to the tight form.
5. **The words "setter", "key", "address" and "stored name"** named kinds of
   thing that do not exist. There are names and values.

To record 16:

1. **Item 1, `@0 5` replaces the receiver's element, is removed from the
   branch.** `@name` refers to an earlier definition of `name`, and an element
   was never defined under one. Ernie: "@0 could in theory bind an earlier .0,
   but I'm not confident it is well-defined." It is open, not forced.
2. **Item 2, authority, is not derived here.** I began building "values are
   graded and names are not" from the two-line ruling without confirming it, and
   Ernie stopped me. That change was discarded uncommitted. The interpreter
   still grades each step of a path by its own name, as record 16 describes, and
   what it should do is open.
3. **Item 3, a computed name.** Record 16 argued it could not be a path because
   "a setter stores a name". That reasoning used a kind of thing that does not
   exist. The question is open and is not argued here.

## What it cost

- `.k (.x)`, `.plus (.+)` from record 14, and `.k @x`, `.plus @+` from record
  15, are now `@k .x`, `@plus .+` in six test programs and `hc/apply.hc`.
- Twenty-three single-name signatures in two test files, two in
  `hc/white-paper.hc`, two in `hc/testdoc.hc` and two in `doc/GRAMMAR.md` are
  written tight. Before this branch they were `(.x) ^ {…}`.
- The code still calls the frame a name evaluates to a "setter"
  (`FrameSymbol.setter`, `memberSetter`). Those identifiers predate this branch
  or were added by record 14, and are not renamed here.

## Open

1. What decides whether a path may bind: record 16, item 2.
2. How a method binds its own receiver's element or Count: record 13.
3. A path through a computed name.
4. What `.` alone means (#601).
