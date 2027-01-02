# 07d. A survey: which claims of the Hotel `folds` can take

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** What was run, after
[07c](07c-HCL-fits-by-reading-the-expression.md). At master `247ec73`
(v0.100.0). Nothing is ruled.

## 1. The answer

**Two of 52.** Of the claims of `hc/hotel.hc` about one or two rows of bits,
`fits` takes the two that 07a was written on, and refuses the other fifty.

`folds` works, and it reaches almost nothing yet. The reason is one thing, and
it is in section 3.

## 2. How it was run

The definitions of `hc/prover.hc` were put at the end of a copy of
`hc/hotel.hc`, so that every name of the Hotel is there. Then `fits` was asked
of each claim that the file asks with `?~` of names that are all `Bits` or
`<0b0.<>>`, one or two of them. The Hotel itself answered as it does, 301 and
one not built.

`hc/hotel.hc` has `ways`, `part` and `level` of its own. Mine came after, and
`fits` runs nothing, so only a word of those three would be read wrongly.

| `fits` answered             | Claims |
| --------------------------- | ------ |
| `<>`                        | 2      |
| `()`                        | 38     |
| An error, `$!.name-missing` | 12     |

The 12 errors were a fault of `fits`: it should refuse what it cannot read, and
it now does, by `$!`. I checked that on two small copies, and did not run the
Hotel again.

## 3. What the fifty are

| Kind                                                   | Claims | Lines of `hc/hotel.hc` |
| ------------------------------------------------------ | ------ | ---------------------- |
| Joining, the cartesian product, `value`, `sides`, `.#` | 22     | 457 to 1053            |
| A law handed to a closure, with rows                   | 27     | 1506 to 2574           |
| A fold beside a comparison of rows                     | 1      | 2340                   |

The 27 are the ones that 07 and 06e call "a fold that carries a state", and are
what `folds` was for. They look like this:

```hc
.with-identity (.law, .r)^{[law [identity r, r], law [r, identity r]] = [0b0, 0b0]};
.alone (.law, .r)^{.e (newer (identity r)); (law [e, e]) = 0b1};
; {alone [cayley, r]} ?~ (.r Bits)
```

Three things in them stop a reader:

1. **The law is handed over as a value**, and called by the name it was given,
   `law`. A word is read where the claim was bound, and `law` is bound only when
   `alone` is called. So the reader cannot find `cayley` from `law`.
2. **A row is given a name inside**, `e`. The reader does not follow a
   definition in a body.
3. **The rows are made from rows before they are folded.** `identity r` is a map
   of `r`. `newer` and `older` put a bit on an end. `lefts` and `rights` take a
   zip apart. `fits` allows a row in a zip or a fold, and nowhere else.

The third is not a wall. A map before a fold is a fold with another step. A bit
on the front is a fold from another start, and a bit on the end is one more
step. Every one of these is still a few states. **So these claims are of the
kind that 07a settles. What is missing is the way to them.**

## 4. The two ways, and what each cannot do

|                                   | Reading the claim (07c) | Calling it on rows that are objects (07b) |
| --------------------------------- | ----------------------- | ----------------------------------------- |
| A law handed over as a value      | Cannot find it          | The evaluator binds it                    |
| A row named inside a closure      | Does not follow it      | The evaluator binds it                    |
| A row on the right, `0b0 + x`     | Sees it                 | Is not asked                              |
| What a map or a join does to rows | Must be written in      | The object answers, on the left only      |

Each is strong where the other is weak. `newer` is `0b0 + x`: the row is on the
right. So calling alone cannot do the laws, and reading as it is cannot either.

## 5. What I think is next

**A reader that keeps what each name was given.** When it follows a call, it
keeps for each name of the closure the piece that was handed over, and where
that piece was written. Then `law` is found as `cayley`, and `e` as
`newer (identity r)`. It keeps reading where I now ask the evaluator to fold a
word to what it names.

Beside it, a `Row` that answers more: a map, a bit on an end, and the halves of
a zip, each kept as a step or a start and not as a refusal.

This is the Executive's answer, to ask the expression, taken one step further:
the expression is asked with what its names were given. It is a larger piece
than any so far in `hc/prover.hc`, which is 40 lines.

I would try it on `alone [cayley, r]` first. It has all three of the things of
section 3 and is the shortest of the laws.

## 6. What this does to the plan of 07

1. Step 4 does not fail, and is not done. The trial of 07a holds. The reach is
   two claims.
2. **The 22 of joining and numbers are the larger group after the laws**, and
   wait on counting, as 06e said.
3. Nothing here touches steps 1 to 3 of 07.

## 7. Limits

- The survey is of `hc/hotel.hc` alone, and of claims of one or two rows of
  bits. Claims of three rows, and of `Room`, were not asked.
- The kinds of section 3 are by reading the claims, and not by a rule.
- That the 27 are all of few states is argued from the definitions of five of
  the laws, and not run.
- The 12 were not run again in the Hotel after the fault was mended.
