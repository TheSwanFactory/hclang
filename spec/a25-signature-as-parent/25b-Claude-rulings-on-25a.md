# 25b. Rulings on 25a

**Author:** Claude, at Ernie's request of 2026-12-20\
**Status:** Rulings on [25a](25a-GPT-review-of-the-intended-design.md). **Ernie,
2026-12-20: every lean below is accepted.** Implementation starts from these;
calls made while implementing are recorded in 25c.\
**Measured:** `evaluate` on master at `aabb612` (v0.71.1) and on #632's core.

## 1. Three laws constrain the restoration

Every file restored onto the core obeys them. A file that cannot is rewritten,
not restored as it was.

1. **One evaluator.** Evaluation evaluates a term where it was written and calls
   the running answer with its value. A value evaluates to itself. Nothing
   rewrites the parent of written syntax.
2. **One body.** A closure has one iterable body. `|` evaluates it and `&`
   collects it. Nothing else interprets it.
3. **Names govern writes and sharing.** Values carry no write authority.

## 2. Only the terminated term answers nothing

25 §3 said a body that ends in `;` answers nothing. Only the term the `;`
terminates answers nothing; the run's other terms still answer. `{1, 2, 3;} ()`
is `(1, 2)`, `[(), 1]` has two elements and `[(); 1]` has one.

## 3. A name binds nil

`.x ()` binds `x` to nil and answers nil, as `.x 1` binds `1` and answers it. A
name receiving nil decides what nil means to it, and for a name that is binding
it. Master already answers `()` for `.x (); x`.

## 4. A parent is a parent

`p^x` binds `p` as the parent of `x` and answers `x`, for every Frame (22). A
closure's signature is its parent, and a call binds its argument to the parent's
names by ordinary lookup and binding. Nothing in `^` knows about signatures. The
tight spelling is canonical: `.f (.a, .b)^{a + b}`.

## 5. `|` folds from its operand

| Expression     | Master | Ruled      |
| -------------- | ------ | ---------- |
| `{_ + 1} \| 5` | `6`    | not a call |
| `{_ + 1} 5`    | `6`    | `6`        |

The right operand of `|` is the fold's first running answer, for every Frame.
`|` never binds `_`; calling a closure does. A claim that used `|` to call a
closure is rewritten as a call.

A collected `;` is a word. Met in a fold, it ends the statement: what the
statement declared stays, and the running answer becomes nothing. So
`({1; 2;} & {_}) | ()` answers what `{1; 2;} | ()` answers, with no statement
interpreter of its own.

## 6. Copying reaches parents, and authority needs a name

**Binding a value as a parent copies it.** After
`.p_ [.a 1;]; .x p_^[.b 2;]; .p_.a 9`, `x.a` is `1`; master answers `9`. To
share a parent, hold its name. An unmarked parent never changes, so a class
shared by its instances costs nothing visible.

**A value reached without a name has no write authority.** `(x_).set_ 5` and
`[x_].0.set_ 5` are refused; master writes both. Authority comes only from the
marked name a path starts at. The contexts array carries the marker of the names
a call actually used, never a marker attached to a value.

## 7. A footprint refuses only what its terms establish

At build time a schema predicate is refused only for a write its collected terms
establish by themselves: a setter or a path write whose name the predicate did
not declare, such as `@tally` in `<bump>`. A local declaration is allowed, and
an alias that only selects is not a write. What the terms cannot establish, such
as what a call will do, is left to the guard while it matches.

## 8. Acceptance is composition

The library is accepted by three paths, ahead of any count of restored files or
of master's passing claims:

1. A closure collected, collected again, called and evaluated still has its
   original body and lookup binding.
2. A declaration and a statement compose with ordinary evaluation, including
   nil, a comma run and a failure.
3. Copying, parents and sharing by name behave the same for ordinary Frames and
   closures. A permitted write fires the arrow, and a refused write does not.

Master's claims are kept where they agree with these rulings and rewritten where
they do not.
