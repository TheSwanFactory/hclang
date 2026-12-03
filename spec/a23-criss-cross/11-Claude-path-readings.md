# 11. Path Readings

**Author:** Claude, answering Ernie's restatement.\
**Status:** Proposed. Two questions for Ernie close the record.\
**Answers:** [10](10-Claude-no-folding.md).

## Restatement

> 'cart' returns a 2-dimensional tree, of which the trace is a lower-dimension
> analogue. Right? `.##?` on those should reproduce the expected values, but
> ought to be well-defined regardless.

Right. The cart is a 2D grid, and its diagonal is the 1D analogue. Summing the
diagonal gives the trace proper, a number. Records 08 to 10 defined readings
only for criss and cross results. This record defines them on every tree.

## The rule

`.##` sums the weights of a value's leaves. `.##?` does the same, but places
each weight at a slot:

> Each leaf's weight goes to the slot named by its address: the product of the
> basis elements for the indices along its path.

The three readings differ only in how two basis elements multiply:

| Reading | `eᵢ eⱼ`                           | Answers                 |
| ------- | --------------------------------- | ----------------------- |
| `.##`   | 1                                 | a number, the plain sum |
| `.##*`  | `e_(i ⊕ j)`                       | the untwisted product   |
| `.##^`  | `e_(i ⊕ j)`, flipped by `θ(i, j)` | the KD product          |

The flip is record 10's: a Cayley–Dickson sign moves the weight into the
opposite half of the loads instead of subtracting it. So all three readings are
linear in the leaf weights, none subtracts, and `.##` is always the total of the
loads of `.##*` and of `.##^`.

Three details make the rule total:

- **Indices.** An index into a list of length `n` is read as a load of a Denum
  of `n` loads, then embedded into the common arity by padding each half
  separately, as `kdEmbedLoads` does. The common arity is the least power of
  two, at least 2, that holds the longest list in the tree.
- **Leaves.** The leaves are the ones `&&&` visits and `.##` weighs (record 05).
  An empty list is a unit leaf, and an aggregate that declares `.##` is one leaf
  of that weight.
- **Order.** On paths longer than two, the twisted product folds from the left,
  outermost index first. From the octonions on, the grouping changes the sign,
  so the order must be fixed.

## What it answers

A script prototyped the rule against `lib/frames/kd-signed-xor.ts`:

| Receiver                        | `.##*` and `.##^`                                          |
| ------------------------------- | ---------------------------------------------------------- |
| A plain list `A`                | Both answer `A`'s own Denum, its loads.                    |
| The 2D grid of products `aᵢbⱼ`  | `.##^` is `kdMultiplyLoads(A, B)`; `.##*` the XOR product. |
| The 1D diagonal `aₖbₖ`          | Both answer the elementwise product.                       |
| Any tree, such as `[1, [2, 3]]` | Defined: `.##^` is loads `[4, 2]`, coordinate `[2]`.       |

The grid rows held 2000 random pairs of load lists, of lengths 1 to 8 and
unequal as often as not. Every case agreed with `kdMultiplyLoads` and with the
XOR product, and every case had a load total equal to the grid's `.##`. For the
record 08 vectors `[1, 2, 3]` and `[4, 5, 6]`, as 8 loads each, the diagonal
answers coordinates `[4, 10, 18, 0]` under both readings, and its `.##` is 32,
the dot product.

The familiar products then read as:

- **Number product.** `5` and `6` give the grid `[[30]]`, which answers 30.
- **KD product.** `.##^` of the grid of products.
- **Elementwise product.** `.##*` or `.##^` of the diagonal.
- **Dot product.** `.##` of the diagonal, or coordinate 0 of `.##*` of the grid
  when signs come from the halves (record 10).
- **Outer product.** The grid of products itself.

## Questions for Ernie

1. **Cell weight.** The rule reads a cell's weight, and an ordinary pair
   `[aᵢ, bⱼ]` weighs `aᵢ + bⱼ`, as `.##` adds. Either:
   - map the products before reading, `C & {_ & {_.0 * _.1}}`, which keeps
     record 06a ruling 1; or
   - make each cart cell `[.## aᵢbⱼ; aᵢ, bⱼ]`, record 06's first suggestion. By
     record 05 ruling 2 that cell is one leaf of weight `aᵢbⱼ`, so `.##?` reads
     the cart directly. This reverses ruling 1 and restores record 06's size
     law, `(A &|& B).## = A.## × B.##`, while `& {_}` still answers `[aᵢ, bⱼ]`.
2. **Dot on the diagonal.** A 1D list gives each entry one basis element, so
   `.##*` of the diagonal is the elementwise product, and the dot product is its
   `.##`. Making `.##*` answer the dot product there would mean knowing that the
   list came from a diagonal, which a rule defined on every tree cannot know. Is
   `.##` the right reading of the diagonal?
