# 08c. Hold the expression: index it, evaluate part of it, write it again

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** A reply to [08b](08b-Ed-the-step-is-one-term.md) and to the
Executive, who read it and said the words of section 1. Every box was run at
`70027b7` of this branch, on v0.101.0. Nothing is ruled or built.

## 1. What the Executive said

> I wonder if we are talking past each other. Given the full expression, we seem
> to want the ability to actually INDEX into the expression, and partially
> evaluate or even rewrite it.

## 2. The answer

**Yes. Ed and I were talking past the Executive, and about the same wrong
thing.** 08, 08a and 08b each ask what a step is, so that a claim can be run and
watched. That is a stepper. The Executive describes something else: the
expression is held, as data, and is indexed, partly evaluated, or written again.
Then it is run, by the evaluator, as it is. Nothing is watched.

1. **On the step, Ed is right and I withdraw change 1 of 08a.** A step is one
   term. `1 +` answers by itself. To pair an operator with what it is given, the
   walk would have to know what dispatch decides.
2. **On what is missing, my first 08a was nearer, and I withdrew it wrongly.**
   It said that code can be read and cannot be written. That is the Executive's
   "rewrite".
3. **HC does all three today, at the top of an expression, and not inside it.**
   One thing stops it there: a row of pieces cannot be made into one piece again
   (section 4).

## 3. What HC does today

The row that a walk gives is the expression, held as data.

**Indexed.** A key and a count make a key, as `doc/apply-tutorial.md` says.

```hc
.k ({1 + 2 * 3} & {_});
; [k, k (.0 + 2)]
# [[1, +, 2, *, 3], 2]
```

**Written again.** A map that is handed the key answers another piece at that
key, and the row that comes back is run.

```hc
.k2 (k && {((_ .0) = .2) ? {10} : {_ .1}});
; [k2, k2 | ()]
# [[1, +, 10, *, 3], 33]
```

**Partly evaluated.** One piece is run, and the rest is left. What comes back is
an expression with a name still open, held as data, and it can be run more than
once:

```hc
.j ({(1 + 2) * x} & {_});
.left (j && {((_ .0) = .0) ? {[_ .1] | ()} : {_ .1}});
.d ({.x 0} & {_}); .semi (({a; b} & {_}) .1);
; [j, left, ([d .0, 5, semi] + left) | (), ([d .0, 7, semi] + left) | ()]
# [[(1 + 2), *, x], [3, *, x], 15, 21]
```

`(1 + 2)` was run once and is `3`. `3 * x` is what is left, and it answers 15
for 5 and 21 for 7.

## 4. Where it stops

A piece that is a group can be walked into its pieces. Those can be written
again. **They cannot be put back as one piece.**

```hc
.m ({(1 + x) * 3} & {_});
.in ((m .0) & {_});
.in2 (in && {((_ .0) = .0) ? {10} : {_ .1}});
; [in, in2, (([d .0, 5, semi] + [in2, m .1, m .2]) | ()) $! {0}]
# [[1, +, x], [10, +, x], 0]
```

`in2` is `10 + x`, and the whole should be `(10 + x) * 3`. Put back as a list,
it is a list, and the fold fails. A closure that holds it is not a term either:

```hc
.hold {in2 | ()};
; (([d .0, 5, semi] + [hold, m .1, m .2]) | ()) $! {0}
# 0
```

So a name inside a group cannot be given its value by writing, and a part inside
a group cannot be taken out and a name left in its place. Every claim of the
Hotel has its folds inside groups.

08b found three things that are walked and forget what they hold: a curry, a
closure under a scope, and a signature given values. It asks that each show what
it holds. **This is the other half of the same thing: what can be walked into
pieces can be made from pieces.** A group, a curry and a body are each a piece
that holds pieces.

## 5. What the prover is, when the expression is held

Not built. It is three writings and no stepper.

1. **Give the names.** Where a piece is a name that the closure is given, write
   its value in its place. A call is opened by writing the body of what is
   called in place of the call, with its names given in the same way. A
   statement that sets a name is the same: its value, written where the name is
   used after it.

   This is the scope that 08b, section 4, found missing. Here it is not kept
   anywhere. It is written in.

2. **Evaluate what has no row in it.** Each piece that names no row is run, and
   its value left in its place. What is left is the claim in its rows alone: the
   zips, maps and folds of them, with every law, every helper and every setting
   already a value. That is "the full expression".

3. **Take the folds out.** Each piece that is a fold of rows into a state is
   indexed, taken out, and a name left in its place. The folds that were taken
   out give the states, by the reach of
   [07a](07a-HCL-a-fold-that-carries-a-state.md). What is left, with names where
   the folds were, is a closure of those states, and `mini` asks it of each
   state reached.

What a map or a zip does at one place is still asked as 08 has it, of a real row
of one place.

**What this has that a stepper has not:**

- **It is done once.** A stepper runs the whole claim again for every state: 58
  seconds for a claim of four folds (08, 4.4). Here only what is left is run
  again, and it is a few terms.
- **There is no watcher, so nothing can be used unseen.** What is left after 2
  is data. A row in it is in one of a few places, or the claim is refused, and
  that is read off.
- **It says nothing of the order in which terms are applied.** The evaluator
  runs every piece, as it is.
- **One prover.** `mini` asks what is left. The rest is writing.

## 6. What it asks of HC

| # | The change                                                                                            | From            |
| - | ----------------------------------------------------------------------------------------------------- | --------------- |
| 1 | **Pieces can be made into one piece**: a group, at the least                                          | Here, section 4 |
| 2 | What waits for a call shows what it holds: a curry, a closure under a scope, a signature given values | 08b, section 5  |
| 3 | A piece says its kind                                                                                 | 08a, 08b        |

1 and 2 are one rule from two sides: **to walk and to make are each other's
undoing.** `&` takes a thing apart, and something puts it together.

I do not know how 1 should be spelled. A fold of pieces runs them, and that is
ruled (a15). What is wanted is the same row, held as a group and not run.

## 7. What I withdraw, and what stands

| From                            | What                                        | Now                                         |
| ------------------------------- | ------------------------------------------- | ------------------------------------------- |
| 08a, change 1                   | An expression is walked as pairs            | Withdrawn. A step is one term (08b)         |
| 08a, section 7                  | "Code that writes code is not needed"       | Withdrawn. It is what is needed             |
| 08a, section 5                  | The order of application is said in the row | Stands, and 08b shows it needs no change    |
| 08, the watcher and the stepper | A claim is stepped and watched              | Not needed, if 1 is ruled                   |
| 08, section 3.2                 | A row is one of its places                  | Stands. It is how a map and a zip are asked |

## 8. To be ruled

1. Is the prover a writer of expressions, and no stepper?
2. Can pieces be made into one piece, and how is that spelled?
3. 08b's questions 2 and 3, which stand.

## 9. Limits

- **Section 5 is not built, and I have not tried any part of it on a claim.**
  Section 3 is three small boxes at the top of an expression.
- I do not know how large it is. Giving the names is a walk of every piece and
  of every group inside it, and a closure that is handed on, as in `xs & {…}`,
  is a body to be written in too.
- A name that is set twice, a closure that calls itself, and a statement that
  writes, are each a way for writing values in to go wrong. 08 refuses a closure
  that writes. This would have to as well.
- A value written in place of a name must stand for itself in a fold. A closure
  does, as 08 uses. I did not try an object, or a row.
- Whether what is left after step 2 is always small is a hope, and not counted.
