# Setters Compose, and an Alias Is a Name

**Author:** Claude, recording Ernie's rulings of 2026-11-29\
**Status:** Ruled and implemented in v0.62.8. It replaces how record 14 was
built, and corrects two of its statements.\
**Answers:** [14](14-Claude-member-writes.md).

## The objection

Record 14 shipped `.name.member value` by adding a rule to `FrameExpr`'s term
fold: when the next term was written as a dot name and the value so far was a
pending declaration, the fold skipped evaluating the name and built a member
setter. Ernie:

> The whole idea of monadic parsing is that type is determined by syntax, and
> everything else is just group-eval-apply-dispatch. I worry special forms
> sneaked in.

That rule was a special form. It decided meaning by looking at a term that had
not been evaluated. It existed to keep `.k (.x)`, which stores an address, apart
from `.k .x`, which writes a member, and so it also made parentheses change
meaning.

## What `@` is for

Asked how a name should hold an address, if not by parentheses:

> A name holding an address was the only reason for @

> @ is meant as an alias.

`doc/LANGUAGE.md` carried an empty heading, "TODO: @Reference". The interpreter
already stored an alias as a name: `.x 1; .k @x; k` answered `.x`. What it could
not do was name something not bound where the alias was written:

```hc
; .o [.x 5]; .k @x; o k
# $!.name-missing “x”
```

It looked `x` up as soon as `@x` was evaluated, found none, and failed before
`.k` could store anything. Ernie accepted the proposal that an alias be resolved
when it is used, not when it is written:

> Okay. Write that up and make the changes.

## The rules

Each term evaluates to a value of the type its syntax gives it, and the two
values decide by dispatch, in `FrameSymbol.called_by`.

| Written  | Evaluates to                                         |
| -------- | ---------------------------------------------------- |
| `.name`  | a setter: a declaration waiting for its value        |
| `@name`  | an alias: a name that stands for an existing binding |
| `(term)` | whatever `term` evaluates to                         |

| A setter is handed          | It                                       |
| --------------------------- | ---------------------------------------- |
| a value                     | declares the name                        |
| another setter              | composes: the setter of that member      |
| a name that is not a setter | stores the name, with no write authority |

So:

```hc
; .shelf_ [.label “a”; 10, 20];
; .shelf_.1 5
# 5
; .shelf_ (.label) “b”
# “b”
; shelf_
# [.label “b”; 10, 5]
; .o [.x 5]; .k @x; o k
# 5
; .plus @+; 2 plus 3
# 5
```

`.shelf_ (.label) “b”` is the same write as `.shelf_.label “b”`, because
parentheses only group.

### An alias

- **Given a value, it writes the binding it stands for**, where that binding
  lives: `@x 5`. It never creates one, so `@nowhere 5` is `$!.name-missing`. In
  a method it writes the receiver, which needs a mutating method. This is
  unchanged.
- **Handed to a setter, it is stored as the name**, bound or not.
- **Applied by a receiver, it reads that member**: `o @x` is `o.x`.
- **It is resolved when it is given a value and not before.** An alias that is
  only named looks nothing up, so it cannot fail. `@nowhere` alone answers
  `@nowhere`; it used to answer `$!.name-missing`.
- **It spells whatever a dot name can.** `@x`, `@0`, `@+`, `@%%`, `@#` and `@<`
  all lex. Before, only an identifier did, and `@#` began a comment.

The stored name is what #566 stored: a fresh address, which `o k` applies to
read a member and which carries no authority to write. `.x 1; .k @x; k 7` still
leaves `x` at `1`.

Everything record 14 says about what a member write does is unchanged: the three
ruled cases, the authority table, the member's schema, visibility and constancy,
and the functional update.

## Corrections to record 14

1. **"An address in parentheses is a value."** It is not. `(.x)` evaluates to
   the same setter as `.x`, so `.k (.x)` composes, and with no `k` bound it is
   `$!.name-missing`. The spelling for a stored name is `.k @x`.
2. **"`FrameExpr`'s term fold recognizes the form."** The fold has no such rule
   now. `FrameSymbol.called_by` decides, and `FrameSymbol.memberSetter` builds
   the setter. A setter records the scope it was written in, so it can read its
   own name there when another setter arrives.

## What it cost

One consequence was not foreseen when the change was proposed, and it reaches an
idiom older than this branch.

**A single-name signature can no longer be written `(.n)`.** `.f (.n) ^ {…}` is
`.f .n ^ {…}`, and `.f .n` is now member `n` of `f`. A signature of one name is
written as an array of one, or as an alias:

```hc
; .double [.n] ^ {n + n}; double 5
# 10
; .double @n ^ {n + n}; double 5
# 10
```

Both already worked; `^` reads a group, an array or a single name, and an alias
stores a single name. A signature of several names, `(.a, .b)`, is unchanged,
because a group of two terms is not a setter.

The parenthesised form was in `hc/white-paper.hc` (`.small (.x) ^ {x} ^^ <…>`),
`hc/testdoc.hc`, `doc/GRAMMAR.md`, and twenty-three places in
`evaluate.boolean-types.test.ts` and `evaluate.signatures.test.ts`. All now use
`[.n]`. Record 08 and older changelog entries still show `(.n)`; they describe
what was true when they were written.

The rest:

- The six programs and the `hc/apply.hc` section that record 14 moved to
  `.k (.x)` now use `.k @x`, `.plus @+` and `.k @1`.
- Two unit tests of `FrameAlias` asserted that evaluating an alias answers a
  setter, or fails at once. They now assert the name, and the failure on a
  value.

## The footprint walk

A certified event's accesses are checked against what the walk read off its
code, so the walk reads the same forms:

- A setter followed by setters is a member write, through a group of one term.
- An alias is a write only when a term follows it at the head of a path. Applied
  by the path it is a member read. As a last term it is a name and touches
  nothing, which matches the evaluator: an alias that is only named reads no
  frame.

A setter that reaches another setter by a route the walk cannot see, such as the
answer of a call, is not counted. The event's write is then refused as
uncertified, so the gap fails closed.

## Special forms that remain

These predate this record and are listed, not changed:

- `FrameExpr.evaluate` matches two unevaluated terms for the schema statements
  `name .<^>` and `.name <schema>`.
- The term fold has branches for a leading size operator, for nil followed by a
  size operator, for a term flagged as an operator, and for the catch operator.
- `FrameSymbol.called_by`, `FrameName.in` and `FrameSymbol.apply` branch on
  spelling at run time: `<>`, the size keys, the dotted operators, a run of
  dots, `^`, and an integer key.

## What is still open

1. **Which name sets a path's authority.** The interpreter grades each step by
   its own key, so the last name decides. Ernie expected the first. `spec/a12`
   records the present behaviour as observed, not ruled. A one-line experiment
   that makes the first name decide breaks one existing test.
2. **A method's write to its own elements and Count** (record 13). `@0` and `@#`
   now lex, and inside a mutating method they resolve as aliases do, but an
   alias still cannot replace an element: `@0 5` answers `$!.name-missing`.
3. **A write through a computed key**, `xs_ (.0 + i)` as a target.
