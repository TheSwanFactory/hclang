# 08. Two Multiplications, One Reading

**Author:** Claude, answering Ernie's question.\
**Status:** Proposed. Four questions for Ernie close the record.\
**Answers:** [07](07-Claude-two-dimensional-cross.md).

## Question

> Now we can distinguish lists, lists of lists (criss) and lists of lists of
> lists (cross). Can we use two different types of vector multiplication (linear
> vs Cayley–Dickson) to define a coherent observable that, in the pairwise case,
> reproduces the familiar products?

## Proposal: one reading, two routings

Criss and cross are both sets of addressed pairs. In criss, pair `k` sits at
`(k, k)`, and in cross, `[aᵢ, bⱼ]` sits at `(i, j)`. An observable reads either
one the same way. It visits each pair, multiplies its two leaves, and deposits
the product into a slot with a sign. The two multiplications differ only in the
slot and sign:

| Multiplication | Slot    | Sign      |
| -------------- | ------- | --------- |
| Linear         | 0       | `+`       |
| Cayley–Dickson | `i ⊕ j` | `s(i, j)` |

The Cayley–Dickson routing is what `lib/frames/kd-signed-xor.ts` computes today
for Denum slots. On the diagonal the two routings agree on the slot, since
`i ⊕ i = 0`, and differ only in sign: `s(i, i)` is `+1` for `i = 0` and `−1`
otherwise. Measured at `eb11ad11`, every imaginary unit squares to `−1`:

```hc
; ([0, 1, 0, 0, 0, 0, 0, 0] &|& [0, 1, 0, 0, 0, 0, 0, 0]).####
# [-1, 0, 0, 0]
; ([0, 0, 1, 0, 0, 0, 0, 0] &|& [0, 0, 1, 0, 0, 0, 0, 0]).####
# [-1, 0, 0, 0]
```

## The four readings

Two constructions by two routings give four readings. Take `A = [1, 2, 3]` and
`B = [4, 5, 6]`, read as coordinates, so `A` is `1 + 2i + 3j`:

|                | Criss (diagonal)                 | Cross (grid)                |
| -------------- | -------------------------------- | --------------------------- |
| Linear         | `Σ aᵢbᵢ`, the dot product: 32    | `(Σ aᵢ)(Σ bⱼ)`: 6 × 15 = 90 |
| Cayley–Dickson | `a₀b₀ − Σᵢ₌₁ aᵢbᵢ = Re(AB)`: −24 | `AB`: `[-24, 13, 18, -3]`   |

The last cell is the quaternion product `(1 + 2i + 3j)(4 + 5i + 6j)`, padded to
arity 4. Today's operator gives the same answer when the coordinates are encoded
as Denum loads:

```hc
; ([1, 2, 3, 0, 0, 0, 0, 0] &|& [4, 5, 6, 0, 0, 0, 0, 0]).####
# [-24, 13, 18, -3]
```

The linear cross reading is the size law of record 06: `(A &|& B).##` is
`A.## × B.##`. Without the sum, the grid of products is the outer product, which
needs only a map (record 07).

## The familiar products

- **Numbers.** `5` and `6` are one leaf each. Their cross is the 1 × 1 grid,
  whose diagonal is the whole grid, and arity 1 has no imaginary units. All four
  readings answer 30, as `5 * 6` does today.
- **Dot product.** The linear criss.
- **Complex, quaternion and octonion products.** The Cayley–Dickson cross, at
  arity 2, 4 and 8.
- **Vector cross product.** The Cayley–Dickson cross minus its diagonal. For
  pure imaginary `A` and `B`, `AB = −A·B + A×B`: the diagonal holds the negated
  dot product, and the off-diagonal pairs hold the cross product. Record 06a §5
  measured `(1, 2, 3) × (4, 5, 6) = (−3, 6, −3)` this way.
- **Outer product.** The linear cross before its sum.

The two criss readings are tied by conjugation. Conjugating `B` flips the sign
of its imaginary coordinates, so the Euclidean dot product is
`Σ aᵢbᵢ = Re(A B̄)`.

## Magnitude

Magnitude comes from the linear criss of a value with itself:
`|A|² = Σ aᵢ² = Re(A Ā)`. Coherence is then a law for each routing:

- **Linear:** the cross reading of `A &|& B` is the product of the readings of
  `A` and `B`, at every size, because a sum of all products factors.
- **Cayley–Dickson:** `|AB| = |A| |B|` through arity 8, the octonions, and fails
  from arity 16, the sedenions, by Hurwitz's theorem. A claim that pins the
  failure belongs beside the claim that pins the law.

## What this needs

1. **Signed values.** The familiar products read a leaf's value, but `.##` is an
   unsigned, truncated weight. Measured at `eb11ad11`, `[1, -2, 2.7].##` is 5.
   Read by weight, `[1, -2] |&| [3, 4]` gives a dot product of 11 where the
   familiar one is −5. Today's KD product gets signs from Denum orientation
   halves instead.
2. **Telling criss from cross.** Record 06a ruling 1 makes pairs ordinary lists,
   and a leaf can itself be a list: an empty list, or an array that declares
   `.##` (record 05). So the depth of the data does not settle the rank.
   `[[[], 1]]` is the criss of `[]` and `[1]`, not a cross. One test does settle
   it: `X.0.0` is a leaf in a criss and a non-empty row in a cross.
3. **Arity.** The Cayley–Dickson reading pads to the least power of two that
   holds every `i ⊕ j`, as `kd-signed-xor.ts` pads Denum slots.

## Questions for Ernie

1. **Signs.** Does a numeric leaf contribute its signed value, with other leaves
   contributing their weight? Or do coordinates keep the orientation-half
   convention, where 8 loads hold 4 signed coordinates?
2. **Names.** Two observables, one per routing, that each read criss and cross?
   Or four? Four hashes are the limit (`doc/GRAMMAR.md:201`), and `.###` and
   `.####` already name Denum readings.
3. **Rank.** Does the observable tell criss from cross by the `X.0.0` test, or
   does the result carry a mark?
4. **`.##`.** Does `.##` stay the unsigned counting measure, with the size law
   holding for it, while the new linear reading reads signed values?
