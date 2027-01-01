# 07c. `fits`, by asking the expression

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** Built, at the Executive's word. It closes the hole of
[07b](07b-HCL-folds-in-the-prover-module.md), section 5. `hc/prover.hc` answers
35 of 35 at master `247ec73` (v0.100.0), in four seconds. No TypeScript is
changed.

## 1. The Executive's answer, which I had not used

07b said that `folds` is not final until an object is asked when it is on the
right of an operator, and called for a ruling. The Executive:

> My answer was: we should ask the expression what the first object is. Does
> that not work?

It works, and it is the better way. It is what the Executive said of `5 + x` in
[06c](06c-Ed-every-case-and-rows-first.md), and what "joining this to Ed's
claim-reading" meant. I went round it in 07b, and made the hole by doing so.

**So there is nothing to rule on the right side.** Question 3 of
[06](06-HCL-the-prover-in-hc.md), section 6, is withdrawn, as Ed withdrew his.

## 2. What `fits` does now

It reads the claim and runs none of it. `&` over an expression gives its pieces
in order: the first object, and then what it is given.

```hc
; [{0b0 = ys} & {_}, {cayley [xs, ys]} & {_}]
# [[0b0, =, ys], [cayley, [xs, ys]]]
```

`kind` goes along the pieces and keeps what the answer so far is: a row, or
something else, or refused.

| Where a row is                              | Verdict                           |
| ------------------------------------------- | --------------------------------- |
| The first object of a zip, `xs \|&\| …`     | Allowed, and the answer is a row  |
| Given to a zip, `… \|&\| ys`                | Allowed                           |
| The first object of a fold, `xs \| …`       | Allowed, and the answer is no row |
| Given to a closure that names what it takes | Followed into the closure         |
| Anywhere else                               | Refused                           |
| The answer of the whole                     | Refused                           |

"Followed" is as in Ed's `placed` ([06e](06e-Ed-rows-by-reading-the-claim.md)):
the word is folded to the closure it names, its names are read from `.^`, and
its body is read with those names as the rows. So `cayley [xs, ys]` is followed
into `cayley`, then into `turn`, to `(x |&| y) | (Stepper […])`.

`leaf`, `leaves`, `among` and `comma` are Ed's, from 06e.

## 3. What it answers

```hc
; [fits [is-walk, xy], fits [is-clifford, xy], fits [commutes, xy], fits [four, xy]]
# [<>, <>, <>, <>]
; [fits [{xs = ys}, xy], fits [{(xs +^ ys) = 0b1}, xy], fits [{((cayley [xs, ys]) = 0b0) = ((xs.#) = 0)}, xy]]
# [(), (), ()]
; [fits [{(cayley [xs, ys]) = (0b0 = ys)}, xy], fits [{[xs, ys] = 0}, xy], fits [{cayley [xs, 0b1]}, xy]]
# [(), (), ()]
```

The first of the last line is the hole of 07b, and it is closed. Three more,
each hidden one call down:

```hc
.sneak (.x, .y)^{((x |&| y) | (Walk ())) .turns +^ (0b0 = y)};
.whole (.p)^{p};
; [fits [{(sneak [xs, ys]) = 0b0}, xy], fits [{(whole xs) = (whole xs)}, xy], fits [{({_ .#} xs) = 0}, xy]]
# [(), (), ()]
```

The list of operators of 07b is gone. Nothing is refused by name: a row is
allowed in three places, and refused in every other.

## 4. One check more: every fold draws on the same rows

A zip stops at the shorter row. So a fold of `xs` alone may see more places than
a fold of `xs` zipped with `ys`, and the reach of 07a gives both the same
places. `level` asks, by calling, that every fold of the claim draws on the same
rows. It is Ed's `within`, for folds.

```hc
.lone {((xs | (Odd ())) .odd) = (((xs |&| ys) | (First ())) .seen)};
; [fits [lone, xy], level [lone, xy, bb]]
# [<>, ()]
```

So `folds` may be asked where `fits` and `level` are both so.

## 5. What I learned of HC in writing it

1. **A fold runs the pieces.** My first walk folded the list of pieces into an
   object, and each name was looked up and was missing. `&` gives pieces and
   runs nothing, and `|` runs them, as 06e says. So the walk is a map that
   writes what it keeps.
2. **`&&` keys are names, and not counts.** `k && {_ .0}` is `[.0, .1, .2]`, so
   I could not take the piece at a counted place. There may be a way that I did
   not find.
3. **One thing I did not get to the bottom of.** Following a row into a closure
   that names nothing it takes, as `Stepper` is, answered `$!.name-missing .g`,
   where `g` is a name that I had just set. `fits` now refuses before it gets
   there, which is the right answer, but I do not know why the name was missing.

## 6. Limits

- **Two rows or one.** `draws`, `rows` and `part` are written for those.
- **It is strict.** A row given to a closure with no names is refused, as is a
  row in a list that is not the argument of a call, and a zip of a row with what
  is no row. Some claims that could be asked are refused. I have not counted how
  many of the Hotel's claims `fits` takes.
- **That these rules are enough is argued, and not vacted.** I wrote fifteen
  controls. A use of a row that the walk does not see would be a wrong `<>`.
- `folds` still does not stop where the states have no end.
- There is not yet one thing to ask that chooses between `mini`, `lifts` and
  `folds`, and Ed's `lifts` is not in the file.
