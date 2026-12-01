# A Method Must Be Able to Write Its Receiver's Elements and Count

**Author:** Claude, recording Ernie's ruling of 2026-11-29\
**Status:** Ruled a bug. A fix is measured as an uncommitted experiment and
reverted; its spelling is not ruled.\
**Answers:** [12](12-Claude-denum-as-parent.md), gap G3.

## Ruling

Record 12 reported that a method can rewrite a field of its receiver but cannot
replace one of its elements or its declared Count. Ernie:

> That's a bug. We need that for classes.

## What exists

`@name value` rewrites a binding the receiver holds. It needs a mutating method:
reached through a mutable handle it writes the receiver, and through an
immutable one it writes the copy the call answers (`lib/frames/frame-alias.ts`).

On v0.62.8:

| In a method | Answer                                                |
| ----------- | ----------------------------------------------------- |
| `@n 5;`     | rewrites the field `n`                                |
| `@0 5;`     | `$!.name-missing “0”`, or nothing at all when mutable |
| `@.0 5;`    | `$!.name-missing “”`                                  |
| `@# 5;`     | does not parse: `#` starts a comment after `@`        |

`.0 9` as a declaration is refused with `$!.numeric-key`, and that stays right.
Its reason (#368) is that a `.0` property would give one address two meanings.
Rewriting the element that `.0` already addresses creates no property, so the
reason does not reach it.

## The experiment

Three spellings, each the `@` form of something a dot already names:

| Spelling        | Meaning                                               |
| --------------- | ----------------------------------------------------- |
| `@0 value`      | write element 0 of the receiver, as `.0` addresses it |
| `@ (key) value` | write through a computed key: `@ (.0 + i) value`      |
| `@# value`      | rewrite the declared Count, as `.#` declares it       |

`@ (key)` is the general form: `@n` is `@ (.n)` and `@0` is `@ (.0)`. It is what
a class needs, because the position is usually computed. It builds on record 07,
where a key became a value that arithmetic can make.

_Measured_, with `.K [.put_ (.i, .v) ^ {@ (.0 + i) v;}; …]`:

| Program                                  | Answer                           |
| ---------------------------------------- | -------------------------------- |
| mutable `A_.put_ [1, 7]` on `[…; 9, 1]`  | `A_` is `[…; 9, 7]`              |
| the same on an immutable `B`             | answers a copy; `B` is unchanged |
| `put_ [2, 5]`, one past the end          | appends                          |
| `put_ [9, 5]`, further out               | `$!.bounds-exceeded “[0..3].9”`  |
| `@0 9;` in a method that is not mutating | `$!.method-not-mutating @0`      |
| `@0 5;` outside any method               | refused                          |
| `@ (.n) 4;`                              | rewrites the field `n`           |

The lib, CLI and testdoc suites all pass with these three added and nothing else
changed. Each spelling was an error before.

## What it does for the Denum

With these writes and the layout of record 12, Apply is one method, and it does
what Ernie intended: the handle decides.

```hc
.apply_ {.s (_.##); .count (_^ .#); .loads (_^ & {_}); .k (loads.#);
  (is-count s) ? {
    .at (.0 + ((k = 0) ? 0 : {count %% k}));
    @ at (((k = 0) ? 0 : {loads at}) + s);
    @# (count + 1);
  } : {s}};
```

_Measured:_ the Denum testdoc passes 30 of 30. `D_ 5;` advances a mutable `D_`
in place, `d 5` answers an advanced copy and leaves `d` alone, and three Applies
to an empty mutable Denum give `Denum(3,[14])`. The failures elsewhere are
exactly those of record 12, the readers of `.count` and `.loads`.

So the dispatch Ernie described was already well-defined. Only the writes were
missing.

## Choices inside the experiment, for Ernie

1. **The spelling of a computed write.** `@ (key) value` is my proposal. The key
   must be parenthesised, because `@at` already means "rewrite the name `at`".
2. **One past the end appends.** Without it a method has no way to add an
   element to its own receiver in place: applying the receiver runs its declared
   Apply, and collects onto a copy otherwise. The alternative is a separate
   spelling for append.
3. **`@#` needs record 12's G1.** `@# 6` stores a plain value, and a Count
   declared as a plain value is ignored today. The two go together.
4. **A nil value.** Not decided: the experiment writes whatever it is given.

The experiment is saved as two patches beside this session's notes: the writes
alone, and the writes with the Denum layout.

## Corrections

- **`@0 5;` is refused through a mutable handle too.** The table above says "or
  nothing at all when mutable". My probe ended the call with `;`, which
  discarded the answer. Printed, it is `$!.name-missing “0”` for a mutable and
  an immutable receiver alike. The write is refused, never silently dropped.
- **Appending through a name is a documented rule, not a gap.**
  `doc/extra/ARCHITECTURE.md`, "Handles": "Application never writes through the
  name: a collect lands on the target's `collectingCopy()` … whether or not the
  name is mutable." So `X_ 3` answering a copy is by design.
- **`X_.1 5` already has a meaning.** It reads element 1 and applies it to `5`,
  the same form as a method call: `fs.1 5` calls the closure at position 1, and
  `[10, 20].1 5` is `100`. It cannot also mean "replace element 1".
