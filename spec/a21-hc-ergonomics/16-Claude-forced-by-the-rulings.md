# What the Rulings Already Force

**Author:** Claude, answering Ernie's question of 2026-11-29\
**Status:** One item built in v0.62.8. One is forced in direction and waits on a
single choice. One is not forced.\
**Answers:** [15](15-Claude-setters-compose-aliases-name.md), "What is still
open".

## The question

Record 15 listed three things as open. Ernie:

> Aren't those forced by the other decisions?

Two mostly are. I had listed them without deriving them.

## 1. A method replaces its own element: forced, and built

The rulings it follows from:

- An alias stands for something that already exists, and given a value it writes
  that thing where it lives. In a method that is the receiver (record 15).
- An alias spells whatever a dot name can, so `@0` is a name (record 15).
- `.0` already addresses the receiver's first element.

So `@0 5` in a mutating method replaces element 0. It answered
`$!.name-missing “0”`, which was a bug under those rules.

```hc
; .tally_ [.bump_ {@0 ((_^ .0) + 1);}; 10];
; tally_.bump_ ();
; tally_ .0
# 11
; .frozen [.set-first_ {@0 _;}; 10, 20];
; (frozen.set-first_ 5) .0
# 5
; frozen .0
# 10
```

It has the gates every receiver write has. Through a mutable handle it writes
the receiver, and through an immutable one it writes the copy the call answers.
In a method that is not mutating it is `$!.method-not-mutating @0`. Where there
is no receiver, or the receiver has no element there, it stands for nothing and
is `$!.name-missing`.

### Two parts of record 13 that this does not settle

- **Appending in place.** An alias never creates, so `@2 5` on two elements is
  `$!.name-missing`. A member write does append at the position one past the
  end, `.xs_.2 5`, but a path starts from a name and a method has no name for
  its receiver. So a method still cannot add an element to its own receiver in
  place. The two rules pull opposite ways here, and neither forces an answer.
- **The Count.** `@# 7` already rewrites a property named `#`, like any alias.
  What is missing is on the reading side: a Count declared as a plain value,
  `[.# 2; 10, 20, 30]`, is ignored, and `.#` answers `3` (record 12, G1). That
  follows from the layout Ernie asked for, `[.# count; a, b…]`, and belongs with
  the decision to adopt it.

## 2. The first name sets a path's authority: forced in direction

The rulings it follows from:

- `doc/LANGUAGE.md`: "mutability is a property of the handle, not the object."
- Ernie, on the authority table of record 14: "I thought the rule was that the
  first member set the authority."

The interpreter does not do this. It grades each step of a path by that step's
own key, so the last name decides. `spec/a12` records that as a behaviour the
reference-tracking work "had to respect rather than idealize", verified by
running the interpreter. It was observed, never ruled.

| Program                         | Today             | First name decides |
| ------------------------------- | ----------------- | ------------------ |
| `h.inner_.set_ 9`, `h` unmarked | writes in place   | functional update  |
| `h_.inner.set_ 9`, `h_` marked  | functional update | writes in place    |
| `xs_.0.set_ 5`, literal element | functional update | writes in place    |
| `.outer.inner_.n 5`             | writes            | refused            |
| `.rows_.0.n 5`                  | refused           | writes             |

Measured as an uncommitted experiment: a member read through a handle inherits
that handle's authority, a one-line change in `FrameSymbol.projectRead`. One
existing test breaks, in `evaluate.access.test.ts`, which writes through an
unmarked `inner` with `inner.child_.write_ 9`. The other failures are the tests
and testdoc claims of record 14 that pin "the last name decides".

The experiment is not the whole change. The footprint walk grades a path by its
last key too, so under the new rule it would miss `h_.inner.set_ 9` and a
certified event would be refused. `doc/extra/ARCHITECTURE.md` and the holder
index in `reference-tracking.ts` describe the old rule as well.

### The one choice inside it that is not forced

Whether a field's own trailing underscore still matters.

- **First name only.** `h_.inner.set_ 9` writes. A field spelled `inner_` then
  says nothing about authority, and the underscore on a field is a reader's
  hint. This is what the experiment did.
- **Every name.** `h_.inner_.set_ 9` writes and `h_.inner.set_ 9` does not. The
  first name is necessary, and each field can still withhold.

Ernie's sentence reads as the first. It is stated here because the second is the
reading under which a class can keep a member read-only to its own mutable
handles.

### Two present behaviours the rule also reaches

- **A handle stored as an element keeps its authority.** After `.xs [c_]`,
  `xs.0.set_ 5` writes `c_` though `xs` is unmarked, because the array stores
  the mutable handle itself. Under either reading above, `xs` grants nothing.
- **A marked local on an unmarked value.** `.w_ x` makes `w_` a mutable handle
  on what `x` holds, and `spec/a12` lists that as observed too. I said earlier
  that it contradicts the rule. That was too strong: `w_` is the first name of
  its own path. Whether it should share `x`'s object or take a copy is a
  separate question, and nothing ruled so far answers it.

## 3. A write through a computed key: not forced

A computed key is a name and not a setter:

```hc
; .xs_ [10, 20, 30]; .i 1; .xs_ (.0 + i) 5; xs_
# .1
```

`.0 + i` evaluates to the key `.1`. Record 15's rule is that a setter handed a
name that is no setter stores it, so `xs_` is rebound to `.1`, and `5` is then
applied to the result. Storing a computed key is tested and wanted:
`.k (.0 + 1); [10, 20, 30] k` reads element 1.

For the same two values to compose instead, a computed key would have to be a
setter, and then it could not be stored. One value cannot do both, so this needs
a spelling or a type of its own.
