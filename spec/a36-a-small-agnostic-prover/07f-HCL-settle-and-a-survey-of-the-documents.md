# 07f. `settle`, and what it answers of every document

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** Built, while the Executive reviews the choices of
[07e](07e-HCL-the-laws-and-where-code-must-change.md). Nothing here waits on
them. `hc/prover.hc` answers 52 of 52 at master `247ec73` (v0.100.0).

## 1. The answer

**`settle` answers 18 of the 128 claims of the documents, and none of them
wrongly.** The other 110 it leaves as `$!.unsettled`. With `laws`, whose answer
is not final, 20 more of the Hotel would settle.

## 2. What was built

### 2.1 `settle`, the one thing to ask

```hc
settle [claim, names, types]
```

It chooses, and it answers only where the answer is final:

| Where                                                            | It asks                 |
| ---------------------------------------------------------------- | ----------------------- |
| Every type lists all its values (`sure`)                         | `mini`                  |
| Every name is a row of bits, and the claim `fits` and is `level` | `folds`                 |
| Anything else                                                    | Nothing: `$!.unsettled` |

It does not ask `laws`. HC can answer "not settled" as `?~` does: `$!.unsettled`
in a closure is an error, and `$!` catches it.

### 2.2 The two gaps of 06c are closed

`listed` now asks three things of a type: it lists something, it admits each
thing that it lists, and each is a value and no test.

**A value given nothing answers itself, and a test does not.** `5 ()` is `5`,
and `{<>} ()` is `<>`. That is how a test is told from a value, which 06c and I
had not found.

```hc
.Law <.?+ {_ = _.!.!};>; .Any <{<>}>; .Big <1, {_ .> 5}>;
; [Law, Any, Big] & {listed _}
# [(), (), ()]
```

### 2.3 A case that errors

`mini` sets aside each case for which the claim errors, since a claim is not
about those (a31/20). If every case errors, the first error is the answer.

### 2.4 `folds` answers as `mini` does

`<>`, or `()` when the claim is so of no state that is reached, or one state of
each. The first state is that of rows with no places, so "never" is never for
every row. That is the trap 06e found in `lifts`, and it does not arise here.

## 3. The survey

The prover was put at the end of a copy of each document, and `settle` was asked
of every claim that the document asks with `?~`. Where a claim is alone on its
line, the document's own answer is under it.

| Document                | Claims | `settle` answers | Agrees | Differs |
| ----------------------- | ------ | ---------------- | ------ | ------- |
| `hc/hotel.hc`           | 74     | 11               | 11     | 0       |
| `doc/hotel-tutorial.md` | 18     | 3                | 3      | 0       |
| `doc/LANGUAGE.md`       | 26     | 4                | 3      | 0       |
| `hc/contrast.hc`        | 8      | 0                |        |         |
| `doc/one-box.md`        | 2      | 0                |        |         |
| **All**                 | 128    | 18               | 17     | 0       |

The one of `doc/LANGUAGE.md` that neither agrees nor differs is
`{(n + 1) = (1 + n)} ?~ (.n <0, 1>)`. The document has it as `$!.unsettled`, and
`settle` answers `<>`. It is so.

06a counted 135 claims. This count is 128, by a reader that takes braces inside
a claim. I have not found which seven differ.

## 4. What the 110 are

| Why `settle` does not answer                                                                                                   | Claims |
| ------------------------------------------------------------------------------------------------------------------------------ | ------ |
| Rows of bits, and the claim does not fit: a law handed over, joining, products, numbers, or an operator of Bits on a whole row | 82     |
| Lists, as `Room`, `Strip` and `Flips` are                                                                                      | 18     |
| What a constructor makes, `<^C>`                                                                                               | 6      |
| Other types: `Notices`, `Even`, `Sized`                                                                                        | 4      |

Three things would each move many of them, and none is mine to do alone:

1. **The ruling of 07e.** `laws` takes 20 of the Hotel, and the tutorial has the
   same laws.
2. **Operators of Bits defined in HC.** `{(xs +| ys) = (ys +| xs)}` is of a
   built-in operator on whole rows. There is no closure to call or to read. Were
   `+|` defined as `O` of [02](02-HCL-audit-of-the-prover.md) is, it would go
   place by place, and Ed's `lifts` would take it. This is step 3 of
   [07](07-HCL-from-here-to-no-typescript-prover.md).
3. **Counting** ([05a](05a-HCL-the-prover-knows-no-numbers.md)).

And one smaller: **a signature that hands over the types of its names.** It
would give the six of `<^C>`, and take the second list of types out of every
call here.

## 5. Limits

- Where several claims are on one line the document's answer for each was not
  read. Those are counted as answered or not, and not as agreeing.
- The kinds of section 4 are counted by the names of the types. What is in the
  first row is from 07d and 07e, and is not counted apart.
- The names of the prover that a document also uses were given other names in
  the copy, by a pattern.
- `settle` takes rows of bits only, and of grain 1.
- `laws` still does not ask that every fold draws on the same rows.
