# 07. Cross Is Two-Dimensional

**Author:** Claude, recording Ernie's ruling.\
**Status:** Ruled. Replaces ruling 2 of record 06a, which made cross flat.\
**Answers:** [06a](06a-Kiro-criss-cross-decisions.md).

## Ruling

> Our cross has to be 2D to preserve the structure.

`A &|& B` is a list with one row per leaf of `A`. Row `i` pairs the i-th leaf of
`A` with every leaf of `B`, in order. With `m` leaves in `A` and `n` in `B`, the
cross is an `m × n` grid of pairs, and `(A &|& B).i.j` is `[aᵢ, bⱼ]`.

## What the flat list lost

A flat list of `m × n` pairs keeps the pairs but not which input each index came
from. Record 06a left this open as item 2 of §1: in a flat cross, pair `k` has
`i = k ÷ n` and `j = k mod n`, and nothing in the list records `n`. The grid
records both positions as addresses.

Today's derived Cart already offers both arrangements (`hc/cart-zip.hc`).
Measured at `eb11ad11`, with `.A [1, 2]`, `.B [10, 20, 30]` and
`.C (A & {.a _; B & {[a, _]}})`:

```hc
; C
# [[[1, 10], [1, 20], [1, 30]], [[2, 10], [2, 20], [2, 30]]]
; C.1.2
# [2, 30]
; C &| {_}
# [[1, 10], [1, 20], [1, 30], [2, 10], [2, 20], [2, 30]]
; C & {_ & {_.0 * _.1}}
# [[10, 20, 30], [20, 40, 60]]
; B & {.b _; A & {[_, b]}}
# [[[1, 10], [2, 10]], [[1, 20], [2, 20]], [[1, 30], [2, 30]]]
```

The grid is two nested maps, so each `&` keeps its one-result-per-element shape.
The flat list is one `&|` away, so nothing is lost by building the grid. Going
the other way needs `n`. Multiplying within each pair gives the outer product,
and swapping the inputs transposes the grid.

## Consequences for the other rulings

- **Positions (06a §1, item 2).** Settled. `i` is the row index and `j` the
  column index. Every value has at least one leaf (record 05), so no row is
  empty and `n` is any row's length.
- **Truncating criss (06a §3).** Criss is the diagonal of cross: pair `k` of
  `A |&| B` is `(A &|& B).k.k`. A grid's diagonal has `min(m, n)` entries, so
  truncation is what the diagonal gives, not a separate policy.
- **Dot and cross products (06a §5).** The dot product reads the diagonal and
  the vector cross product the rest. Item 2 of §5 reads `i ⊕ j` from the two
  addresses directly.
- **Immediate children (06 question 2).** A flat list had none for `.###` to
  read loads from. The grid's immediate children are its rows. Under an
  observable that multiplies within pairs, row `i` weighs `aᵢ.## × B.##`, so its
  loads are `A`'s leaf weights scaled by `B.##`, not the KD product. Record 06a
  §4, whether `(A &|& B).###` must equal today's KD product, stays open.
- **Empty lists.** An empty list is a unit leaf, so `[] &|& [1]` is the 1 × 1
  grid `[[[[], 1]]]`.
- **Pair weight (06a §1) and Cart `*` (06a §6)** are unchanged. Pairs are still
  ordinary lists, and `.##` of the grid still adds.

## Python

Ruling 2 cited `itertools.product`, which is flat. The two-dimensional
counterpart is a nested comprehension, or NumPy's outer product, whose shape is
`(m, n)`:

```python
[[(a, b) for b in [10, 20, 30]] for a in [1, 2]]
# [[(1, 10), (1, 20), (1, 30)], [(2, 10), (2, 20), (2, 30)]]
numpy.multiply.outer([1, 2], [10, 20, 30])
# array([[10, 20, 30], [20, 40, 60]])
```
