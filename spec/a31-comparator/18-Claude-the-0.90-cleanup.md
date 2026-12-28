# 18. The 0.90 cleanup

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-28\
**Status:** Ruled by Ernie on 2026-12-28, and to be built in
[#702](https://github.com/TheSwanFactory/hclang/pull/702).

## 1. In short

| Spelling            | Means                                              |
| ------------------- | -------------------------------------------------- |
| `x.!`               | the opposite of `x`                                |
| `-x`                | the negative of a number, and of nothing else      |
| `<^C>`              | the schema of what has `C` as its immediate parent |
| `<[T]>`             | the schema of a list of `T`s, of any length        |
| `{claim} ?~ (.s T)` | whether the claim holds of every `s` of schema `T` |
| `?:`                | retired, and nothing replaces it                   |

`?^`, and names that hold no value, are not part of 0.90. HC still answers
`$!.name-unset` for a name that was declared with a schema and has no value.

## 2. Opposite is `.!`

Minus did two jobs. It negated numbers, and it answered the other of two things.
The second job is now `.!` alone.

- `().!` is `<>`, and `<>.!` is `()`. The opposite of Bits exchanges every bit.
- An object declares `.!`, as the constructor in §3 does.
- A number has no `.!`. `5.!` would read as a factorial.
- Minus in front of `()`, `<>` or Bits is refused, as it is for text:
  `$!.operator-operand-missing -`.

This reverses [03](03-HCL-minus-complements-bits.md), and the part of
[04](04-Claude-three-rulings-built.md) that gave minus a meaning on `()` and
`<>`.

## 3. `<^C>` tests the parent

`<^C>` admits a value when the value's immediate parent, `.^`, is `C`. **It is a
parent test and not a contract about behaviour.** A constructor names itself as
the parent in what it makes:

```hc
.Contrast (.mark <<>, []>)^{[
  .^ Contrast;
  .! {Contrast ((mark = <>) ? [] : <>)};
  .- .t^{(mark = (t .0)) ? 0b0 : 0b1};
  mark
]};
.heads (Contrast <>); .tails (Contrast []);
```

- `heads ~ <^Contrast>` is `<>`, and so is `heads.! ~ <^Contrast>`.
- A child of `heads`, `[.^ heads;]`, is refused. Its parent is `heads`.
- `.fake [.^ Contrast; .- {42}; <>]` is admitted, though `fake - fake` is `42`.

The last line is the ruling and not an oversight. Anybody may write a parent, so
the test says who the value names and nothing about what it does.

It differs from `<C>`, which admits whatever `C` accepts, because a closure in a
schema is a test.

`^ C` with nothing before it answers the parent test. So `<[^C]>` is a list of
what `C` makes, with no rule of its own.

## 4. `<[T]>` is a list of any length

A list in a schema that holds one schema, or one test, admits any list whose
every element it admits. `[]` is always admitted. A list of anything else is
still the value it was: `<[1]>` admits `[1]`, and `<[]>` admits `[]`.

`<>` in the list is the value `<>` and not a schema, as it is in `<<>, []>`.

When `T` is a bit layout, `<[T]>` already admitted Bits that repeat it, and
still does. `<[<0b0, 0b1>]>` admits both `0b01` and `[0b0, 0b1]`.

## 5. `?~` judges

`{claim} ?~ (.s S, .t T)` is an ordinary operator with two operands. On its left
is a closure. On its right are the names the claim is about, each with its
schema, written as a signature is. It answers:

- `<>` when the claim always holds;
- `()` when it never holds;
- the claim's own error, when it answers one;
- `$!.type-error <<>, ()>` and the answer, when the claim answers something that
  is neither yes nor no;
- `$!.unsettled` and the claim, otherwise.

HC derives the answer from the definitions the claim uses. It runs the claim on
names that stand for any value of their schemas, and it does not guess.

A claim must answer `<>` or `()`. `?` would read any list as yes, so a claim
that answered a list of answers would always hold, whatever was in it.

What is not a closure on the left is `$!.claim-missing`. What gives no names on
the right is `$!.claim-names-missing`, and so is `()` when the closure has names
of its own. A name given twice is `$!.duplicate-argument-name`.

**The names are in the list and nowhere else.** A name declared elsewhere with
no value is `$!.name-unset` in a claim, as it is everywhere. A name with a value
is that value. `?~ ()` asks a claim about no names.

**What a name stands for** follows from its schema.

- _A list of values, as `<0b0, 0b1>`._ The name is one of them.
- _`<^C>`._ The name is what `C` answers for arguments that stand for anything
  its signature admits. So `?~` vacts **what `C` makes, and not everything the
  parent test admits**. `fake` passes the test, and no claim is about it. When
  `C` is not a closure, has an argument with a default, or answers something
  whose parent is not `C`, the claim is unsettled.
- _`<[T]>`._ The name is a list with no length. Any one element stands for all
  of them, and is what a name of schema `T` is. It is a list and not Bits, even
  where `<[T]>` admits both. A claim about a list of lists, or a list of what
  passes a test, is unsettled.

Two made things are `=` when their members and elements are, as for any two
lists.

## 6. `?:` is retired

All of its uses go: asking a claim, converting a value (`x ?:`), the type
`<?:>`, and the Invariants read from it (`?:.?+`). It is now an unknown
operator, `$!.name-missing .?:`.

There is no Elvis operator. `?` and `:` are already "then" and "or else", and
`() : 7` is `7`. A second spelling would add nothing.

`.?+` and `.?-` stay. They are how any object states Invariants
([06](06-Claude-invariants.md)), and never depended on `?:`.

A program that converted a value says what it meant instead: `bit = 0b1`,
`count .> 0`.

## 7. What moves

- `hc/contrast.hc` defines the constructor, and is no longer read by the
  evaluator.
- `hc/hotel.hc` uses the constructor. `Side` and its laws go, because the laws
  are now what the definition does. `Loose` is a constructor with a third mark,
  for which the law does not hold. Its claims give their names in the `?~` list.
- Every `hc/` file that put minus before Bits, `()` or `<>` uses `.!`.
- `doc/hotel-tutorial.md` flips with `.!`, and loses "A name before its value".
  Its law `cayley` becomes a fold. The recursive definition it had needs
  induction over a definition that uses itself, which `?~` does not do.
