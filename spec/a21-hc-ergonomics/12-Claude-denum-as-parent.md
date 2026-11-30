# Experiment: Denum as the Parent of an Array of Loads

**Author:** Claude, recording Ernie's direction of 2026-11-29\
**Status:** Measured as an uncommitted experiment and reverted. Nothing is
decided and no native code is deleted.\
**Answers:** [11](11-Claude-denum-structure.md), which asked what marks a Denum.

## Direction

Ernie answered record 11's question:

> The expectation was precisely that Denum is a constructor that becomes the
> parent of that data structure.

and on Apply:

> The intention all along was for "apply" semantics to depend on whether its
> handle was mutable or not; but that may not be well-defined.

So a Denum is `[.^ <the class>; .# C; w0, w1, …]`: an array of its loads that
declares its Count, with the class as its declared parent.

## A correction to record 11

Record 11 said "the Count may be declared as a value or as a closure" and showed
`[.# 2; 3, 1].#` answering `2`. That `2` was the arity. **A Count declared as a
plain value is ignored:** `[.# 5; 3, 1].#` is `2`, and only `[.# {5}; 3, 1].#`
is `5`. Every example in that table used a Count equal to its arity or the
closure form, so the rows are right and the sentence is wrong.

## The language already has the mechanism

`lib/frames/declared-protocol.ts` lets an aggregate's declared parent supply its
Apply (`apply`, `apply_`), its `+ - * /`, its `toText`, and its `.#` and `.##`.
`hc/denum.hc` uses none of that through a parent: it is a factory that stamps
every method on every instance and keeps the loads in a field.

## The experiment

The class, rebuilt (the helpers above it are unchanged):

```hc
.denum-class [
    .apply {.s (_.##); .count (_^ .#); .loads (_^ & {_});
      (is-count s) ? {
        Denum [count + 1, ((loads.#) = 0) ? {[s]} : {add-at [loads, count %% (loads.#), s]}]
      } : {s}};
    ./ {.ways _; .count (_^ .#); .size (_^ .##); .refusal ([] / ways);
      (is-array refusal) ? {Denum [count, spread [size, ways]]} : {refusal}};
    .toText {“Denum(” (_^ .#) “,” (_^ & {_}) “)”}
  ];
.denum-builder [.adopt_ {.^ _;}];
.Denum {.args _;
  (((is-array args) ? {(args.#) = 2}) ? {valid-denum args}) ? {
    ((args .1) | [.^ denum-builder; .# (args .0)]).adopt_ denum-class
  } : {$!!.invalid-denum}};
```

Two native changes made it run:

1. `observationDeclaredBy` answers a Count declared as a plain value.
2. `recognizeDenum` accepts an array whose declared parent is the shipped class,
   and reads its Count and its elements. It no longer reads `count` and `loads`
   fields or compares the whole instance against a rebuild.

## Measured

| Suite                               | Result                                  |
| ----------------------------------- | --------------------------------------- |
| `hc/denum.hc`                       | 30 of 30 claims, unchanged              |
| the other 23 testdocs               | all pass except one claim in `hc/kd.hc` |
| `test:lib`                          | 276 of 288 tests pass                   |
| `test:cli`                          | the recorded summary for `kd.hc`        |
| `experiments/007-observer-algebras` | its historical-binder tests fail        |

**Every failure is one thing: a reader of the `count` and `loads` fields.** The
tests' helpers, `hc/kd.hc`, one schema test and the 007 binder all write
`x.###.loads` or `x.###.count`. Under this layout the Count is `x.#` and the
loads are the Denum's own elements, `x & {_}`. Nothing failed for any other
reason.

What works with no further change: construction and its refusals, `.#`, `.##`,
`.###`, `.####`, `+`, `*`, binary and unary `-`, `&|&`, `/`, the printed form
through `“”`, typed equality between a constructed Denum and `[3, 1].###`, and a
record `[.count 4; .loads [3, 1]]` not being a Denum.

## What the experiment could not do

**G1. A value-declared Count is not honored.** Covered by native change 1. It is
what makes `[.# C; …]` a structure at all; without it the Count must be a
closure, which prints as its source, `[.# { c }; 3, 1]`, and so neither shows
the Count nor reads back.

**G2. An instance cannot be built from a list of loads once its parent declares
Apply.** `loads | [.^ denum-class; .# C]` runs the class's Apply on each load,
inside the class's own methods too, so it deposits and does not append. The
experiment collects the loads under a builder parent that declares no Apply and
then re-parents. That works, and is a workaround.

**G3. Apply cannot change a Denum in place.** This is the part of Ernie's note
that is not yet defined. The dispatch he describes exists: `apply_` reached
through a mutable handle writes the receiver, and reached through an immutable
one answers an updated copy (`applyDeclared`). What is missing is the write. A
method can rewrite a field with `@name`, but it cannot replace one of its
receiver's elements (`@.0 v` is `$!.name-missing`), and it cannot rewrite the
declared Count (`@# v` does not parse). So the experiment uses `apply`, which
answers a fresh Denum, and `D_ 5;` leaves a mutable `D_` unchanged where today
it advances it. No test pins the in-place behavior.

**G4. A re-parented aggregate prints its old parent.** After `x.adopt_ K`, the
declared chain of the result is the new parent, but its printed form still shows
`(.^ …)` of the old one. So a Denum built by the workaround of G2 prints the
builder as its parent.

**G5. The class is identified across two loads of its file.** `.###` builds its
Denum from the copy of the class the evaluator loaded; a program that imports
`hc/denum.hc` has another copy. The experiment accepts a parent that is the same
object or typed-equal to it, so the two agree. I did not test whether identity
alone would have failed. A parent that a program could name without loading the
file twice would remove the need.

## What becomes unnecessary

If this layout is adopted, the rebuild-and-compare recognition, the forgery
guard and the reading of `count` and `loads` go. `cartInputs` in
`lib/ops/pairings.ts` already falls through to the elements. An instance holds
its Count and its loads and nothing else, where today it holds seven entries.

Unary `-` still has to know that an array is a Denum, so one test of the parent
stays native unless negation is given to every array.

## For Ernie to decide

1. **Adopt the layout?** The cost is the readers of `.count` and `.loads`:
   `hc/kd.hc`, the tests listed above, and the 007 binder.
2. **G1:** should a Count declared as a plain value be honored? The layout
   depends on it.
3. **G3:** is functional Apply enough, or must a mutable Denum advance in place?
   In place needs a way for a method to write an element of its receiver and its
   declared Count.
4. **G2:** is the builder workaround acceptable, or should there be a way to
   collect onto an aggregate without running its declared Apply?
