# Ruling on Question 5: A Signature's Names Can Be Filled by Position

**Author:** Claude, recording Ernie's rulings of 2026-11-29\
**Status:** Ruled and implemented in v0.62.8. Every question in 01 is now
settled.\
**Answers:** [01](01-Claude-design-questions.md), question 5.

## The question 01 should have asked

01 compared unpacking a tuple by hand, `.s (_ .0); .ways (_ .1)`, with applying
a schema to positions, and recommended leaving it. Ernie asked the better
question:

> If I call with positions a function with named args, do the auto-map?

HC already had named arguments, which 01 missed. `^` gives a closure a
signature, and its names are in scope in the body:

```hc
; .spread (.s, .ways) ^ {s %% ways};
; spread (.s 10, .ways 3)
# 1
```

On v0.62.8 before this record, the positional call `spread [10, 3]` was refused
with `$!invalid-argument-list`.

## Rulings

**A closure takes one argument. A signature with one name names that argument. A
signature with several names names its elements.**

The first draft spread every list over the names, which made a one-name
signature unwrap a one-element array without a word. Ernie, shown
`.double (.n) ^ {n + n}` called with `double [5, 6]`:

> I would expect line 5 to bind and to the whole array.

So one name binds whatever was passed, and that also settled whether a lone
value counts as a position: with one name it is the argument, and with several
it is not a list.

**Positions fill the names not given by name, in written order, defaults
included.** I had said a default could only be given by name, because the
signature did not keep where it was written. Ernie: "Feels wrong. Is this a
structural problem?" It was not. The data plane keeps the written order, with
the default's declaration in its place; I had misread a printout that lists
properties first.

**An element left over is refused.** Ernie: "Agree: refuse."

**There is no way to skip a position.** I had offered a nil element as a skip.
Ernie:

> Let's not over engineer. Positional arguments are a convenience not a right.

A nil element is a value and fills its name. A name past a default is reached by
naming it.

**`^` records whatever names it is given.** It kept a signature only when the
value was a parenthesised group. Ernie: "Why/how is `^` caring at all about its
input syntax??" It sees a value, not syntax, and it was checking the value's
class.

## The rule

| Call, with `.double (.n) ^ {n + n}` | Answer                           |
| ----------------------------------- | -------------------------------- |
| `double 5`                          | `10`                             |
| `double (.n 5)`                     | `10`, by name                    |
| `double [5, 6]`                     | `n` is `[5, 6]`                  |
| `double ()`                         | `.n` is missing; nil is no value |
| `double (.m 5)`                     | `.n` is missing                  |

| Call, with `.spread (.s, .ways) ^ {[s, ways]}` | Answer                         |
| ---------------------------------------------- | ------------------------------ |
| `spread [10, 3]`, `spread (10, 3)`             | `[10, 3]`                      |
| `spread (.ways 3, 10)`                         | `[10, 3]`                      |
| `spread [10]`                                  | `.ways` is missing             |
| `spread [10, 3, 99]`                           | `$!unexpected-argument 99;`    |
| `spread 10`                                    | `.s` and `.ways` are missing   |
| `[[1, 2], [3, 4]] & add`, two names            | `[3, 7]`: a map over the pairs |

Consequences that were chosen, not overlooked:

- **Adding a second name changes how the argument is read**, even when the new
  name has a default. `.size (.xs) ^ {…}` takes `size [1, 2, 3]` whole;
  `.size (.xs, .scale 1) ^ {…}` reads it as three positions and refuses it. The
  caller writes `size [[1, 2, 3]]` or `size (.xs [1, 2, 3])`. Every name counts,
  so that a default can still be given by position.
- **A default written first takes the first position.**
  `.join-name (.first “Jane”, .last)` called as `join-name [“Doe”]` reports
  `.last` missing. Write defaults last.

## One departure from what was agreed

I proposed, and Ernie accepted, that with one name "an argument made only of
named properties is a named call", so that `double (.m 5)` stays a refusal. As
written, that rule refuses every object: a class instance is all properties, so
`.name-of (.o) ^ {o.name}` could not be handed `[.name “x”]`. The rule as
shipped is narrower. A lone declaration such as `(.m 5)` is an argument given by
name, because parentheses around one term are that term and the term is a
declaration. An array or a group binds whole, whatever it holds. `double (.m 5)`
is still refused, as the table Ernie saw says.

## Three gaps in signatures, closed together

The positional rule could not work until the last of these was fixed, so all
three went in one commit.

1. **`^` dropped an array and a single name.** `[.a, .b] ^ {…}` and `(.n) ^ {…}`
   recorded nothing, so nothing was required of the caller. The white paper's
   own `.small (.x) ^ {x} ^^ <1, 2, 3>` was one of them. The check came with the
   first implementation (#308); no document gives a reason.
2. **A signature could not read an argument held under a name.**
   `.args [.s 10; .ways 3]; spread args` reported both names missing. A named
   aggregate arrives as a handle, and the signature asked `get_here`, which a
   handle answers as missing. A call reads its argument through `getOwn`
   (`doc/extra/ARCHITECTURE.md`, "Context"), and now the signature does too.
3. **Positions**, as ruled above.

## How it is built

`ClosureSignature` in `lib/frames/closure-signature.ts` owns both decisions:
which names a written signature declares, and how an argument supplies them.
`FrameLazy` holds one and asks it. The names are set on a copy of the argument,
as #308 designed, so the caller's value is untouched and the body's `_` is that
copy.

Measured before it was written, as an uncommitted experiment: the lib, CLI and
testdoc suites passed unchanged under each version of the rule, including the
refusal of leftover elements. No test or bundled file passed a spare element to
a named call.

## In the bundled files

`add-at`, `spread`, `denum-instance` and `valid-denum` in `hc/denum.hc`, and
`round-robin` in `hc/rotor-router.hc`, declare their arguments. Call sites did
not change.

```hc
.add-at (.e, .i, .k) ^ {.at (.0 + i);
  e && {.key (_ .0); .v (_ .1); (key = at) ? {v + k} : {v}}};
```

Both files pass their testdocs, and the Denum answers the same on every probe as
before the change.

## Found, not fixed

- `doc/GRAMMAR.md` still carries iteration examples from before v0.15.0, when
  `|` and `&` were the other way around: `[1, 2, 3] & { . + _ }` under "Special
  Identifiers" and the map and reduce lines under "Example Patterns". Issue #600
  would catch them.
- Argument schemas in a signature, `(.x <i32>)`, are still not checked.
