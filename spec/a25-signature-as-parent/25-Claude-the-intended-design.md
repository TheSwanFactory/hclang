# 25. The intended design

**Author:** Claude, at Ernie's request of 2026-12-20\
**Status:** The design #632 builds, stated on its own. Sources: records 20–24i.

## 1. No special cases

Each Frame supplies its own behavior. Nothing asks what kind of frame a value is
to decide a read, a write, a copy or a walk. When a design seems to need such a
test, the abstraction is wrong.

## 2. Evaluation

A term evaluates where it was written, and a value evaluates to itself. An
expression folds term by term: evaluate the term, then call the running answer
with it. `a.call(b)` asks `b.called_by(a)`, which by default answers
`a.apply(b)`, so the operand chooses. A symbol looks itself up on the receiver,
which is how `1 +` finds its operator.

Nothing, `()`, is an operand like any other value.

- **Nil as receiver** dispatches like any receiver. An operator takes it as its
  left operand and decides what it means.
- **Nil as operand** asks the receiver what nothing means to it. A closure runs;
  any other receiver is left as it was.

| Expression            | Answer                              |
| --------------------- | ----------------------------------- |
| `() + 1`              | `1`                                 |
| `+ 1`                 | a section awaiting its left operand |
| `2 + ()`              | `2`                                 |
| `() * 2`              | a domain error                      |
| `.f (.a 1)^{a}; f ()` | `1`                                 |
| `() 5`                | `5`                                 |

## 3. Statements and declarations

`;` is what answers nothing. A statement `s;` runs for its effect, so its
declarations land in the meta, but it is not an answer, not an element and not
held. A failed statement answers its failure. A body that ends in `;` answers
nothing.

A declaration answers the value it binds. Every unterminated term contributes
its value.

| Expression       | Answer         |
| ---------------- | -------------- |
| `(1; 2)`         | `2`            |
| `(1; 2) + 1`     | `3`            |
| `{1; 2} ()`      | `2`            |
| `{1; 2;} ()`     | nothing        |
| `{1; 2;} () + 1` | `1`            |
| `(.a 1;)`        | `(.a 1;)`      |
| `(.a 1)`         | `(.a 1; 1)`    |
| `(2, .a 1)`      | `(.a 1; 2, 1)` |
| `[2, .a 1]`      | `[.a 1; 2, 1]` |
| `{.a 1} ()`      | `1`            |
| `{1, 2, 3;} ()`  | `(1, 2)`       |
| `{2, 3;} ()`     | `2`            |

The terms of a comma run are elements. A group left with one term answers that
term. A list prints its members, then its elements, and every printed form reads
back to an equal value.

## 4. Iteration

`Closure |` evaluates and `Closure &` collects. Both iterate the same closure.

- **`&`** hands each element to the block with `apply`. Collecting a closure
  yields its terms unevaluated, and walking its source yields its words, `;`
  included: `{3;} & {_}` is `[3, ;]`.
- **`|`** takes the evaluator's own step for each term: evaluate it where it was
  written, then apply the running answer to it.

A footprint is collected with `&`: each collected term answers whether it reads
or writes. There is no other walker.

## 5. Calls

A call's contexts are an array of frames. `contexts[0]` is where the call's
frame hangs. The write target is the last context that declares. The running
closure is at index 2, and `_` finds outer calls by following `boundIn()` from
there. The file scope and `$$` are found by ordinary lookup from the session
root.

`p^x` binds `p` as the parent of `x` and answers `x`. Lookup asks the child
first, then its parent. A closure's signature is its declared parent, and a call
binds its argument to the signature's names by position or by name:
`.f (.a, .b) ^ {a + b}` answers 3 to `f [1, 2]`, `f (1, 2)` and
`f (.a 1, .b 2)`.

## 6. Names, markers and sharing

`foo` is a value, `.foo` a name, and `@foo` an alias. A trailing `_` marks a
name mutable. The marker is a property of the name.

- **A write is decided by the name its path starts from.** Through a marked name
  it lands in place: `.x_ [1]; .x_.0 9; x_` is `[9]`. Through an unmarked name
  it is refused: `.x [1]; .x.0 9` is `$!.not-mutable`.
- **A call carries the marker** of the name its receiver and argument were
  reached through. A mutating method writes its receiver, and a closure writes
  its caller's argument, only through a marked name: `{@key 113} base_` sets
  `base_.key`, and `{@key 113} fixed` is `$!.not-mutable @key`.
- **Binding a value a second time copies it,** to another name or into an
  aggregate. A value an unmarked name holds never changes: after
  `.x_ [1]; .y x_; .s [x_]; .x_.0 9`, `y` is `[1]` and `s` is `[[1]]`.
- **To share, hold the name.** `@c .owner_` makes `c` hold the name `owner_`. A
  path through `c` follows it, so `c.set_ 9` writes `owner_`'s value in place,
  and the held name's marker decides whether the write is allowed. Applied to a
  value, an alias selects: with `@k .x`, `o k` is `o.x`.

## 7. Effects

`A -> B` is the only effect syntax. It registers the callback `B` on the value
`A` holds. Every later committed write of that value, through its name or
through an alias holding that name, invokes `B` anew. Registering does not fire,
and a refused write does not fire.

A schema predicate is read-only. A predicate whose `&` collection contains a
write is refused when the schema is built, with `$!.schema-predicate-effect`.
While it matches, a write to anything the predicate did not create in that call
is refused before it lands, and the match fails with the same reason. Frames the
predicate creates stay writable.

## 8. Failures

A failure is a value, and a caller can tell it from a string. A failed statement
answers its failure. Inside a catch handler, `$#` is the observation of the
error being handled; `$#.!` is the original and `$#.#` its reason.
