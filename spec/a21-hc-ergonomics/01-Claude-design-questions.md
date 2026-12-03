# Design Questions from the Denum Rewrite

**Author:** Claude\
**Status:** Open; each question awaits a ruling.\
**Measured at:** v0.62.7, on the `refactor/denum-readable` branch.

Rewriting `hc/denum.hc` for readability without changing its behavior removed
most of its noise in HC alone: fields read bare inside methods, one `add-at`
helper replaced two copies of an index cursor, named predicates replaced nested
conditionals, and mutating methods dropped their `_^^` returns because a
trailing-underscore method already answers its updated receiver. What remains
awkward traces to the six behaviors below. Each reproduction shows what
`deno task hc` answers today, with the echoed declarations trimmed.

The first two cost the most. Questions 3 to 6 are smaller.

## 1. Binding nil removes the name

A declaration whose value is nil binds nothing, so a later read is a missing
name, not nil. A false comparison answers nil, so a stored test is lost too.

```
; .x (1 = 2); x
# ((.x); $!.name-missing “$:Frame.31.x”;)
; .f {.a _; a}; f ()
# $!.name-missing “$:Frame.0.a”;
```

**Cost.** A test cannot be named, so `size-ratio` and `residual-ratio` encode
one as a Count, `.u ((_ = ()) ? {1} : {0})`, and compare `u = 1` later. A
constructor cannot name its argument before checking it, because `Denum ()`
would then answer `name-missing` instead of `$!!.invalid-denum`; the rewrite
regressed that way until `denum-args` tested before binding.

**Options.**

- (a) A declaration always binds, nil included, and reading the name answers
  nil.
- (b) Keep the rule, and add a spelling that binds nil explicitly.
- (c) Keep the rule, and record it in `doc/extra/ARCHITECTURE.md`, where it is
  not written down today.

**Recommendation.** (a). Before ruling, find any code that relies on a nil
declaration to remove a name.

## 2. A branch body is a closure of its own

The braces after `?` and `:` are closures. Inside one, `_` is not the enclosing
closure's argument, `__` is, and each `^` in `_^` counts one more enclosing
block.

```
; .f {(1 = 1) ? {_}}; f 5
# ()
; .f {(1 = 1) ? {__}}; f 5
# 5
; .o [.n 1; .m {(1 = 1) ? {_^^ .n}}]; o.m ()
# 1
; .o [.n 1; .m {(1 = 1) ? {(1 = 1) ? {_^^^ .n}}}]; o.m ()
# 1
```

**Cost.** `denum-args` reads its argument as `__` inside a branch. Before the
rewrite, the class returned its receiver as `_^^` from one method and `_^^^`
from another because their branches nested to different depths. Bare field reads
and implicit receiver returns removed most of it, but the argument still changes
spelling when code moves into or out of a branch.

**Options.**

- (a) Branch bodies are transparent: `_`, `__` and `_^` inside them mean what
  they mean just outside.
- (b) Keep the rule.

**Recommendation.** (a), but it breaks existing code: the filter idiom
`[1, 2, 3, 4] &| {(_ = 2) ? {__}}` in `doc/apply-tutorial.md` reads the element
as `__`, and under (a) it would read it as `_`. Every bundled file and test
would need the same audit.

## 3. A conditional is two binary operators

`?` answers its branch when the condition holds, and nil otherwise; `:` runs its
branch when its left side is nil. So `c ? {x} : {y}` runs `y` whenever `x`
answers nil, even though `c` held.

```
; (1 = 1) ? {1 = 2} : {“else ran”}
# “else ran”
; (1 = 1) ? {()} : {“else ran”}
# “else ran”
```

**Cost.** The rewrite's first validity check,
`((e.#) = 0) ? {c = 0} : {all-counts e}`, accepted `Denum [2, []]`: the
then-branch answered nil and the else-branch answered true. The same reading
makes `a ? {b}` a short-circuit "and" and `a : {b}` a short-circuit "or", which
the final check uses on purpose: `(all-counts e) ? {(c = 0) : {(e.#) .> 0}}`.

**Options.**

- (a) Parse `c ? {x} : {y}` as one if-then-else that branches on `c` alone,
  while `?` and `:` written alone keep their and/or readings. Then
  `c ? {x} : {y}` and `(c ? {x}) : {y}` differ.
- (b) Keep the two operators, and teach them as "and then" and "or else" in the
  tutorial, with the nil then-branch called out.

**Recommendation.** (b) unless more code turns up with this mistake, since (a)
makes adding parentheses change the meaning.

## 4. An index cannot be compared with a Count

`&&` streams `[key, value]` tuples, but the key is a name such as `.1`, which
equals the address `.1` and not the Count `1`. So no stream can update an
element by its position.

```
; [10, 20] && {(_ .0) = 1}
# [(), ()]
; [10, 20] && {(_ .0) = .1}
# [(), <>]
```

**Cost.** `add-at`, which adds `k` at position `at`, reduces into a cursor that
uses the length of what it has built so far as the index:

```
.add-at {.e (_ .0); .at (_ .1); .k (_ .2);
  (e | [.out []; .apply_ {.v _; @out (out (((out.#) = at) ? {v + k} : {v}));}]) .out};
```

`hc/rotor-router.hc` carries a cursor of the same shape to append at a channel.

**Options.**

- (a) An observer that answers an element key's position as a Count.
- (b) A primitive that updates the element at a position.
- (c) Keep the helper.

**Recommendation.** (c) for now. Two modules sharing one shape is not yet enough
to justify a primitive.

## 5. Positional arguments are unpacked one at a time

A closure that takes a tuple names each element with its own declaration.

```
.spread {.s (_ .0); .ways (_ .1); …};
```

**Cost.** `add-at`, `spread`, `denum-instance` and `valid-denum` each open this
way. It is noise, not a hazard. [Spec 9](../9-minimal-schema-deconstruction.md)
selects named properties with a schema but not positions.

**Options.**

- (a) Extend schema application to positions.
- (b) Keep it.

**Recommendation.** (b) until a module needs more than three positions.

## 6. A comment ends at a newline inside an aggregate

At the top level a `# … #` comment can span lines. Inside an aggregate, the
second line is read as code. A fenced paragraph followed by `;` does span lines
there, as a statement, and leaves the Count alone.

```
; .o [.a 1;
  # one
    two #
  .b 2;];
; o
# [.a 1; .b 2; $!.name-missing “$:Frame.31.two”;]
```

**Cost.** Each method's note in `hc/denum.hc` had to fit on one line.

**Options.**

- (a) Let a comment span lines inside an aggregate as it does at the top level.
- (b) Rule that a fenced statement is the multi-line form, and make the
  unterminated comment a parse error instead of code.

**Recommendation.** (a). The difference between the top level and an aggregate
looks like a lexer defect, not a design.
