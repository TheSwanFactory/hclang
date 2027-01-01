# 07a. The trial: a fold that carries a state

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** A trial, asked for by the Executive. It is the "next trial" of
[07](07-HCL-from-here-to-no-typescript-prover.md), step 4, and of
[06e](06e-Ed-rows-by-reading-the-claim.md), section 6. Every box was run at
master `247ec73` (v0.100.0). The trial is in this record only: `hc/prover.hc` is
not changed. Nothing is ruled.

## 1. The answer

**It works, in four definitions.** The claim that `cayley` and `Walk` agree for
rows of any length settles in HC, with no rule of the TypeScript prover. So does
the same claim of `marked` and `Clifford`. Two wrong claims are refused. All
four answers are those of `?~`.

The Executive asked of this trial: "Why isn't that just a reduce?" **It is.**
Section 2 says what is added to one.

## 2. The idea

A fold over a row is a reduce: a state, and a step for each element. A claim of
it for every row cannot be run on every row. But the step does not know the row.
It knows the state and one element.

So where the states are few and the elements are few:

> Start from the first state. Take every step from every state that was reached,
> for every element there could be, until no state is new. If the claim is so of
> each state that was reached, it is so of every row.

The states that can be reached are all that a row of any length can leave
behind, the empty row too. That is the reduce, run for all rows at once.

Two folds over one row are one fold of a pair of states.

## 3. The four definitions

```hc
.Seen {[.all _; .apply {.s _; (((all |& {_ = s}) .#) = 0) ? {Seen (all + [s])}}]};
.next (.states, .inputs)^{(states &|& inputs) & (.st, .p)^{st & {[p] | _}}};
.reach (.seen, .inputs)^{.more (((next [seen, inputs]) | (Seen seen)) .all);
  ((more.#) = (seen.#)) ? {seen} : {reach [more, inputs]}};
.holds (.seed, .inputs, .read)^{.all (reach [[seed], inputs]);
  .no (all |& {(read _).!}); ((no.#) = 0) ? {<>} : {no .0}};
```

- A state is the folded object itself. `[p] | m` is one step: the fold of a row
  of one element into `m`. Nothing is taken out of the object, and nothing is
  known of what it holds.
- `=` tells two states apart. `(Walk ()) = (Walk ())` is `<>`, and it is `()`
  after a step that changes one.
- `Seen` keeps a state if none that it holds is `=` to it.
- `next` takes every step from every state. `reach` goes on until a round adds
  nothing.
- `holds` asks the claim of each state that was reached. It answers `<>`, or the
  first state of which the claim is not so.

They name no operation. `ways` of `hc/prover.hc` gives the elements.

## 4. What was asked

The definitions are those of `hc/hotel.hc`, copied: `step`, `Stepper`, `Walk`,
`Clifford`, `at-right`, `any`, `never`, `odd`. With them:

```hc
.Bit <0b0, 0b1>; .ins (ways [Bit, Bit]);
.same (.c, .w)^{(c .state .0) = (w .turns)};
; holds [[Stepper [at-right, any, 0b1], Walk ()], ins, same]
# <>
; holds [[Stepper [never, odd, 0b1], Clifford ()], ins, same]
# <>
```

The first is the claim of `hc/hotel.hc`, line 1448, that `cayley` is `Walk`
however long the rows are. The second is that of `marked` and `Clifford`.

| Claim                       | States reached | `holds` | `?~`      |
| --------------------------- | -------------- | ------- | --------- |
| `cayley` is `Walk`          | 6              | `<>`    | `<>`      |
| `marked` is `Clifford`      | 16             | `<>`    | `<>`      |
| `marked` is `Walk` (false)  | 41             | a state | sometimes |
| `cayley` is `Wrong` (false) | 24             | a state | sometimes |

`Wrong` is `Walk` with one sign changed in its last line, `+^` for `+|`.

For `marked` and `Walk`, the state that `holds` shows has `[0b0, 0b0, 0b1, 0b0]`
on one side and turns of `0b1` on the other. `?~` shows the rows `0b001` and
`0b110`.

Each of the four took about a second or less. `?~` took 0.6 to 0.9 seconds for
the same.

## 5. What this says

1. **A fold that carries a state is within reach of HC.** 06e counted 35 claims
   of this kind, the most after numbers.
2. **It needed nothing new.** A fold of one element is a step. `=` of two
   objects is part by part. `&|&`, `|&` and a fold into an object did the rest.
3. **It is agnostic.** The four definitions do not know what a `Stepper` is.
4. **With 06e the two join.** 06e reads a claim and finds its shape. This is
   what to do when the shape is a fold. Here I took the claim apart by hand.

## 6. What it does not do

1. **It does not read the claim.** I wrote the two folds and `same` myself, from
   the claim. To find them in a claim is the work of 06e's kind, and is not done
   for folds.
2. **It shows a state, and not the rows.** `?~` shows rows that reach it.
3. **It does not stop where the states are many.** A fold that counts has a new
   state at every step, and `reach` would go on until the recursion limit. It
   needs a limit, and then an answer for "not settled".
4. **The elements must be listed.** A row of `0x` has 16 pieces, and a pair of
   them 256 cases a step.
5. **One row, zipped.** The claims of three rows, as `regroup` is, and of rows
   that are joined or multiplied, were not tried.

## 7. What I would do next

1. Join this to 06e: read a claim of two folds over one zip, and give `holds`
   what it needs.
2. Count again which of the 35 are of this shape. My guess is not all: the laws
   of section 8 of `hc/hotel.hc` are asked through `asked`, a claim made by a
   closure.
3. Put a limit in `reach`.

By 06e's lean I did not put this in `hc/prover.hc`.

## 8. Limits

- Two claims that hold and two that do not. No more were asked.
- That what holds of every state reached holds of every row is argued in section
  2, and is not vacted. The answers of `?~` agree with it in all four.
- The definitions of the Hotel were copied into the run, and not imported, since
  to import `hc/hotel.hc` runs the whole of it.
- Times are of one run each, starting included.
