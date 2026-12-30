# 07. Does the Hotel vact what the tutorial says?

**Author:** Ternary (Claude Code), 2026-12-30\
**Status:** Audit of `doc/hotel-tutorial.md` against `hc/hotel.hc`, on
`hotel-review` at `30aed8dd`. Section 8 says what was changed after it.

## 1. Answer

**Nearly.** The tutorial makes 110 claims, and every one of them passes when it
is run on the definitions in `hc/hotel.hc`. But a claim that would pass there is
not always a claim the file makes. `hc/hotel.hc` lacks:

1. **One definition.** The tutorial writes Clifford's law, `marked`, as a fold
   of its own. `hc/hotel.hc` never says that the two are the same law.
2. **One general fact.** The tutorial says that from rank 3 up the conjugate of
   a product is the product of the conjugates in the other order. `hc/hotel.hc`
   counts that at rank 3 only.
3. **Seven worked examples,** which the file's claims do not reach.

The first two can be vacted now, on every Floor (section 4). HC answers `<>` to
both.

## 2. The 110 claims

| In `hc/hotel.hc`                                              | Claims |
| ------------------------------------------------------------- | -----: |
| the same claim, word for word                                 |     29 |
| the same fact, grouped or named differently                   |     41 |
| not made, but follows from a wider claim that is              |     23 |
| not made, and not reached by one that is                      |      7 |
| not about the Hotel: what a sign of HC does, or how to filter |     10 |

The first row was matched by program, and the answers agree too. The other rows
were sorted by reading, so another reader might move a claim or two.

Some of the wider claims are much wider:

| The tutorial shows                             | `hc/hotel.hc` says                                       |
| ---------------------------------------------- | -------------------------------------------------------- |
| `room2` to `room3`, by XOR from `room1`        | of any three Rooms, asked                                |
| one Room and its opposite differ at each place | of any two Rooms, asked                                  |
| `0b00` times `0b000` is all `0b0`              | of any two rows, asked                                   |
| `squares` and `orders` on Floors 1 to 4        | Presence and `order` on every Floor, asked               |
| `i * j` is `k`, and `j * i` is `-k`            | the Cayley-Dickson product, on each pair through Floor 4 |

## 3. The gaps

**`marked` is defined twice.** Appendix D of the tutorial folds with `Clifford`.
`hc/hotel.hc` uses `turn [never, odd, 0b1, x, y]`. For `cayley`, which is also
written two ways, the file asks whether they agree on rows of any length, and
they do. For `marked` it does not ask. Two claims rest on it.

**The conjugate of a product.** `breaks-under [reordered, conjugate, es3]` is 0,
which is the 64 pairs of rank 3. The tutorial's sentence is about every rank
from 3 up.

**Seven examples.** Each passes. None is printed by `hc/hotel.hc`, and each is
outside the cases that it counts.

| Tutorial | Example                                                | What the file counts instead        |
| -------- | ------------------------------------------------------ | ----------------------------------- |
| step 5   | 3 and -5 join to -2                                    | rows of up to 3 bits                |
| rank 5   | the squared length of `1 + 2i + 3j + k` is 15          | rows of up to 2 entries, at rank 3  |
| rank 5   | the four entries of `first` times `second`             | only that the product is `level`    |
| ranks    | 1 at rank 2, added to and multiplied by `3 + 4i`       | walks of up to 2 steps              |
| ranks    | the `Denum` of `3 + 4i` times its conjugate            | walks of up to 2 steps              |
| ranks    | the `Denum` of 1 added to and multiplied by `3 + 4i`   | walks of up to 2 steps              |
| shadows  | the shadow of each Xorridor of Floor 3, in Floor order | how many Xorridors have each shadow |

**The names.** The tutorial says that the two files use the same names. Two do
not mean the same thing. `Walk` in the tutorial is `Direct` in `hc/hotel.hc`,
where `Walk` is the fold with settings. `value` in the tutorial is `excess`,
where `value` counts what is left after `settle`. The file does show that both
pairs agree: `cayley` on rows of any length, and `value` on 15 rows.

## 4. The two that can be vacted now

These run after the definitions in `hc/hotel.hc`.

```hc
.Clifford {[
  .turns 0b0; .right-odd 0b0;
  .apply_ (.i, .j)^{
    .t turns; .r right-odd;
    @turns ((i +& (j +^ r)) +^ t);
    @right-odd (r +^ j)
  }
]};
; {(marked [xs, ys]) = ((xs |&| ys) | (Clifford ())).turns} ?~ (.xs Bits, .ys Bits)
# <>
```

For the conjugate, only the sign is in question, since both orders land at the
same Xorridor. `left-home` is `0b1` for a Xorridor that is not the Identity,
which is where the conjugate flips the sign. So the sign of the conjugate of a
product, on the left, should be the sign of the other order with both factors
conjugated, on the right.

```hc
.reverses (.law, .ps)^{.p (lefts ps); .q (rights ps);
  ((law [p, q]) +^ (left-home (apart [p, q]))) = (((law [q, p]) +^ (left-home p)) +^ (left-home q))
};
; {reverses [cayley, xs |&| ys]} ?~ (.xs Bits, .ys Bits)
# <>
; {reverses [still, xs |&| ys]} ?~ (.xs Bits, .ys Bits)
# $!.sometimes...
```

`still` is the control: the claim can fail, and it does. As a second check,
`breaks-under [reordered, conjugate, _]` is also 0 on all 256 pairs of rank 4,
where `breaks-under [cayley, conjugate, _]` is 168.

## 5. What neither file vacts

The tutorial says so of the first three, and `hc/hotel.hc` of all four.

- `cayley` is the only law on every Floor. It is a conjecture: vacted on Floor
  2, and argued beyond it.
- The squared length of a product is the product of the squared lengths, at
  ranks 3 and 4. It is cited, and `hc/hotel.hc` counts it on samples.
- The Hotel is the Cayley-Dickson construction on every Floor. The four cases
  are asked, and the step from them to the formula is argued.
- Both readings respect sums and products of rows of any length. The tutorial
  gives the algebra, and both files count 225 pairs. Asked of any two rows, HC
  answers `$!.unsettled`.

## 6. Recommendation

Add both claims of section 4 to `hc/hotel.hc`: the first beside `marked`, in
step 7, and the second with the conjugate, in step 8. Then every fact that the
tutorial states about the Hotel is vacted in the file, or marked there as argued
or cited.

Leave the seven examples where they are. They illustrate rules that the file
counts or asks, and copying them would make it longer and no stronger.

In the tutorial, say that `Walk` and `value` are named differently in
`hc/hotel.hc`.

## 7. How it was done

- The claims were matched by their text, ignoring spaces, and then by reading.
- All 110 were run on `hc/hotel.hc`'s definitions, with its own claims taken
  out. Only names that the file lacks came from the tutorial: the three Rooms,
  `a`, `kept`, `squares`, `sample`, `z` and `Clifford`. 110 pass.
- The claims of section 4 were run the same way.

## 8. What was changed

- `hc/hotel.hc` makes both claims of section 4. `left-home` moved up to rank 3,
  where the second one needs it.
- **The names were aligned,** in place of the note that section 6 asks for. In
  `hc/hotel.hc`, `Walk` and `value` are now the tutorial's. The fold with
  settings is `Stepper`, and the count of what `settle` leaves is `unmatched`.
  Its claims about sums and products are made of both `value` and `unmatched`.
- **Rank 5 is written in rows,** now that HC has `0v` (v0.97.0). Both files
  write `first` as `0v85` and `second` as `0va7`, and `hc/hotel.hc` prints their
  product, `0vifv2`. That was one of the seven examples of section 3. Lists stay
  where `hc/hotel.hc` counts at several ranks in one way.
