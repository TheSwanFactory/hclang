# 06a. Criss-Cross Decisions

**Author:** Kiro, recording Ernie's answers to record 06 and the facts he asked
for.\
**Status:** Partly ruled. Questions 1, 2, 3, 7 and 8 are ruled, and 5 is ruled
to build at leaf level. 6 leans one way, and 4 is open.\
**Answers:** [06](06-Kiro-native-multiplication.md).

## 1. Pair weight

**Ruled:** the product comes from the observable. A criss or cross pair is an
ordinary list `[a, b]`.

The pairs hold the actual leaves, which already answer their weights, so nothing
else needs storing. The pipeline is: iterate the leaves (`&&&`), pair them
(criss or cross), then read the result with an observable whose rule multiplies
within each pair.

That observable cannot be plain `.##`, which only adds. Measured at `eb11ad11`:

```hc
; [1, 2, 3] |&| [4, 5, 6]
# [[1, 4], [2, 5], [3, 6]]
; ([1, 2, 3] |&| [4, 5, 6]) & {_.##}
# [5, 7, 9]
; ([1, 2, 3] |&| [4, 5, 6]).##
# 21
; ([1, 2, 3] |&| [4, 5, 6]) & {_.0.## * _.1.##}
# [4, 10, 18]
```

The products sum to 32, the dot product, where `.##` answers 21.

Two choices remain:

1. **Which observable.** A new name that reads any list of pairs, or `.##` on a
   criss or cross result that multiplies within its pairs.
2. **Positions in cross.** The KD routing needs each pair's `i` and `j`. In
   criss, pair k has `i = j = k`. In cross, `i = k ÷ n` and `j = k mod n`, where
   n is B's leaf count, which a flat list of pairs does not record.

## 2. Shape of cross

**Ruled:** flat, which matches iteration. Use flat.

Python's `itertools.product` is flat and left-major, like nested loops with the
last input varying fastest. It pairs the items of each input as whole values:

```python
list(product([1, 2], [10, 20, 30]))
# [(1, 10), (1, 20), (1, 30), (2, 10), (2, 20), (2, 30)]
list(product([1, [2, 3]], [10, 20]))
# [(1, 10), (1, 20), ([2, 3], 10), ([2, 3], 20)]
list(product([], [1]))   # []
list(product())          # [()]
```

Today's Cart `*` has the same order. Cross differs in what it pairs: the leaves
`&&&` visits. One consequence follows from record 05: an empty list is a unit
leaf, so `[] &|& [1]` would be `[[[], 1]]` where Python answers `[]`.

## 3. Unequal leaf counts in criss

**Ruled:** truncate, as Python does by default. This settles #498.

Python offers all three choices:

```python
list(zip([1, 2, 3], [10, 20]))          # [(1, 10), (2, 20)]: truncate
zip([1, 2, 3], [10, 20], strict=True)   # ValueError: refuse
list(zip_longest([1, 2, 3], [10, 20]))  # [(1, 10), (2, 20), (3, None)]: fill
```

Today's `|&|` truncates, which matches the default.

## 4. Today's observables

**Open.** Ernie is unsure whether `(A &|& B).###` must equal today's KD product
exactly.

One difference is already visible. Today's KD product reads the Denums of `A`
and `B`, whose loads are the weights of their immediate children. A leaf cross
pairs leaves. The two agree when every immediate child is a leaf, as in a flat
list of numbers, and differ otherwise: the loads of `[1, [2, 3]]` are `[1, 5]`,
while its leaves weigh 1, 2 and 3.

## 5. Dot and cross products

**Ruled:** implement the leaf-level version described below. Ernie asked what
capturing the dot and vector cross products needs.

Today's KD product already yields both. In arity 4, the quaternions, the product
of two pure imaginary vectors is the negated dot product in the real part and
the vector cross product in the rest. An 8-load Denum holds 4 signed
coordinates, since each coordinate is a load in the first half minus its
opposite in the second. Measured at `eb11ad11`:

```hc
; ([0, 1, 0, 0, 0, 0, 0, 0] &|& [0, 0, 1, 0, 0, 0, 0, 0]).####
# [0, 0, 0, 1]
; ([0, 1, 2, 3, 0, 0, 0, 0] &|& [0, 4, 5, 6, 0, 0, 0, 0]).####
# [-32, -3, 6, -3]
```

The first is `i j = k`. In the second, `(1, 2, 3) · (4, 5, 6)` is 32 and
`(1, 2, 3) × (4, 5, 6)` is `(-3, 6, -3)`. Arity 8, the octonions, gives the
seven-dimensional cross product the same way.

The KD product is itself a cross followed by an observable. `doc/FRAME-DENUM.md`
§4 describes it as visiting every pair of slots `i` and `j`, which is the
Cartesian product, and depositing `aᵢ × bⱼ` at basis `i ⊕ j` with a sign. Two
consequences:

- **Dot is the diagonal of cross.** The pairs with `i = j` land on basis 0, the
  real part. Those are exactly the pairs criss makes, so the dot product is
  criss followed by the sum of products.
- **The vector cross product is the rest of cross,** the pairs with `i ≠ j`,
  routed by XOR with their signs.

So a leaf construction captures both if it has:

1. **Cross of leaves,** for every product `aᵢ × bⱼ`.
2. **Each leaf's position,** for `i ⊕ j`. The flat list supplies it as the
   index, so no path is needed.
3. **A sign per coordinate.** `.##` is an unsigned magnitude, so `-2.7` weighs
   2. Today signs come from position, the orientation halves of a Denum. A leaf
   version needs either the same convention or signed leaf weights.
4. **An observable that routes the products,** by XOR with the Cayley–Dickson
   sign, padded to a power-of-two arity. `lib/frames/kd-signed-xor.ts` already
   does this for Denum slots.

## 6. Cart `*`

**Leaning:** `*` becomes cross followed by size. Ernie is uncertain.

On numbers this is ordinary multiplication: `5` and `6` are one leaf each, the
cross has one pair, and its product is 30, as `5 * 6` answers today. On
aggregates `*` would answer a weight, such as 180 for `[1, [2, 3]] * [10, 20]`,
instead of today's list of pairs. The list of pairs would remain available as
`&|&`.

## 7. `&&&` and `|||`

**Ruled:** keep both. They keep the map and reduce roles of `&` and `|`.
`X &&& f` maps `f` over the leaves of `X`, and `X ||| R` folds the leaves of `X`
into `R`, as `X | R` folds its children. One leaf walk serves both, so building
both costs little more than building one.

## 8. Today's operators

**Ruled:** there are no existing users. Change `|&|` and `&|&` in one breaking
release, and document it. `hc/native-cart-zip.hc` and `hc/foist-19a.hc` change
with them.
