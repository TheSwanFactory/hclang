# 07b. `folds`, in `hc/prover.hc`: a claim of folds, asked as it is written

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** Built, at the Executive's word: "Keep implementing in prover.hc.
Joining this to Ed's claim-reading is the next piece." It follows
[07a](07a-HCL-a-fold-that-carries-a-state.md). `hc/prover.hc` answers 31 of 31
at master `247ec73` (v0.100.0), in three seconds. No TypeScript is changed.

## 1. What is new

In 07a I took each claim apart by hand: the two folds, and what is read from
them. Now `folds` is given the claim as `?~` is:

```hc
.is-walk {(cayley [xs, ys]) = ((xs |&| ys) | (Walk ())).turns};
; [folds [is-walk, (.xs, .ys), [Bit, Bit]], is-walk ?~ (.xs Bits, .ys Bits)]
# [<>, <>]
```

That is the claim of `hc/hotel.hc`, line 1448, word for word.

## 2. How the claim is joined to the folds

**The claim is not read. It is called, on rows that are objects.**

```hc
.Zip (.h, .ks)^{[.| {h [_, ks]}; 0]};
.Row (.h, .i)^{.foul {h [0, []]}; [.tag i; .|&| {Zip [h, [i, _ .tag]]}; .| {h [_, [i]]};
  .= foul; .+^ foul; … 0]};
```

A `Row` stands for a row of any length. It answers `|&|` and `|` itself, and
both lead to `h`, a closure that `folds` supplies. `cayley [xs, ys]` is called
on two of them. The evaluator unfolds `cayley`, then `turn`, and arrives at
`(x |&| y) | (Stepper […])`, where `h` is given what the fold starts from, and
which rows were zipped.

`folds` calls the claim in two ways:

1. **Once, to find the folds.** `h` keeps each start, with its rows, and gives
   it back.
2. **For each state reached.** `h` gives each fold its state, in place of
   folding, and the claim answers for those states.

Between the two is the reach of 07a: every step, from every state, for every
element.

This is what [06](06-HCL-the-prover-in-hc.md), section 2.1, found could be done,
an object that answers operators itself. It is also what
[06c](06c-Ed-every-case-and-rows-first.md), section 4, asked for before it was
withdrawn: the expression is asked as it is applied. HC could do it already,
with an object.

So this is **not** a joining to Ed's reading of a claim, as the Executive put
it. I found that calling needs less: no shape of the claim is assumed but that
its rows are zipped and folded. Ed's `lifts` reads, and is for the claims that
go place by place. The two are side by side, and `lifts` is not in the file.

## 3. What it answers

| Claim                                      | `folds` | `?~`      |
| ------------------------------------------ | ------- | --------- |
| `cayley` is `Walk`                         | `<>`    | `<>`      |
| `marked` is `Clifford`                     | `<>`    | `<>`      |
| `cayley` is `Walk` with the rows exchanged | refused | sometimes |
| `marked` is `Walk`                         | refused | sometimes |
| `cayley` commutes                          | refused | sometimes |
| Four folds in one claim, joined by `+^`    | `<>`    | not asked |
| A fold of one row, equal to itself         | `<>`    | not asked |
| A fold of one row is always `0b0`          | refused | not asked |

Where it refuses, it answers the states of which the claim is not so.

## 4. Two faults that I made, and the tests caught

1. **A name that was the argument's.** Inside `.|&| {… k …}`, `k` was read from
   the row on the right, and not from the `Row` it was written in. Both rows
   came out with the same tag. I named the member `tag`, and the argument `i`. I
   do not know whether that lookup is as meant.
2. **Two folds that start alike.** I told a fold by what it starts from. In
   `(cayley [xs, ys]) = (cayley [ys, xs])` both start alike, so both were given
   one state, and the claim came out `<>`. It is false. A fold is now told by
   its start and its rows together.

The second would have been a wrong `<>`. It is the kind of fault that a sweep
was for, and here one written control found it.

## 5. The hole, which is the right side

`folds` may be asked only of a claim that uses its rows by zip and fold alone.
`fits` asks that: there is a fold, and no `Row` kept a foul. A `Row` keeps a
foul for `=`, `+^`, `+&`, `+|`, `+`, `-`, `*`, `&`, `|&`, `&|&`, `~`, `.!`, `.#`
and `.##`.

```hc
; [fits [{xs = ys}, xy, bb], fits [{(xs +^ ys) = 0b1}, xy, bb]]
# [(), ()]
; fits [{(cayley [xs, ys]) = (0b0 = ys)}, xy, bb]
# <>
```

**The last is wrong.** `ys` is on the right of `=`, an object on the right is
not asked, and so no foul is kept. Without `fits`, `folds` answers `<>` for
`(xs +^ ys) = 0b1`, which is false.

So until an object is asked on the right, or some other way is found, **the
answer of `folds` is not final**. This is the first use that needs the ruling 06
asked for. The list of operators is also a list, and a `Row` cannot keep a foul
for one that I did not think of.

## 6. What else it does not do

1. It does not stop where the states have no end.
2. It is for two rows, or one. `rows` and `part` are written for those.
3. The types of one place are given by hand, `[Bit, Bit]`. They are not taken
   from the types of the rows.
4. The folds of the Hotel are copied into the file, since to import
   `hc/hotel.hc` runs the whole of it.
5. A fold whose step looks at the whole row, or at another fold, was not tried.

## 7. For whoever goes on

1. The ruling on the right side, since `fits` rests on it.
2. Ed's `lifts`, into the file, beside `folds`.
3. Then one that asks a claim and chooses: `mini` where `sure`, `lifts` where it
   lifts, `folds` where it `fits`.
4. How many of the 35 claims of this kind `folds` takes. I asked two.

## 8. Limits

- Eight claims, of which five were also asked of `?~`.
- That what holds of every state reached holds of every row is still argued, and
  not vacted.
- I ran the file with the CLI. CI is the check of the rest.
