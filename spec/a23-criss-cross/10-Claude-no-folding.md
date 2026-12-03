# 10. No Folding: XOR, Twisted or Not

**Author:** Claude, answering Ernie's question.\
**Status:** Proposed. Replaces record 09's step of folding the halves before
reading. Record 09's open questions stand.\
**Answers:** [09](09-Claude-cross-alone.md).

## Question

> Is there really no clean way to do this WITHOUT folding???

There is, and today's KD product already uses it. Both readings route each load
pair of the cross by XOR on load indices. The two multiplications differ by one
term, the Cayley–Dickson twist. No load is ever subtracted, and coordinates
appear only when `.####` reads the result.

## How today's product avoids folding

`kdMultiplyLoads` (`lib/frames/kd-signed-xor.ts`) writes load `i` of a `2d`-load
Denum as an orientation bit `s` and a basis index `u`, so `i = s·d + u`. It
multiplies the nonnegative loads `aᵢ` and `bⱼ` and adds the product to load

`(s ⊕ t ⊕ θ(u, v))·d + (u ⊕ v)`

where `θ` is the Cayley–Dickson sign bit, `kdCdSign`. A negative sign does not
subtract. It flips the product into the opposite half. In indices:

- **`.##^`, twisted:** load pair `(i, j)` goes to `i ⊕ j ⊕ θ(u, v)·d`.
- **`.##*`, untwisted:** load pair `(i, j)` goes to `i ⊕ j`.

Both answer loads, as `&|&` answers a Denum today.

## The dot product appears unfolded

In the untwisted product, load 0 collects the pairs with `i ⊕ j = 0`, which is
`i = j`. That is the leaf criss: `Σ aᵢbᵢ` over every load. Load `d` collects the
pairs with `i ⊕ j = d`, which are a load and its opposite. Coordinate 0 is load
0 minus load `d`:

`Σₖ (aₖbₖ + aₖ₊ₕbₖ₊ₕ) − Σₖ (aₖbₖ₊ₕ + aₖ₊ₕbₖ) = Σₖ cₖdₖ`

where `h` is the code's `d`, half the arity, as in record 09. That is the dot
product of the coordinates. Every basis squares to `+1` without the twist, so
the diagonal adds. With the twist, every basis except 0 squares to `−1`, so
coordinate 0 of `.##^` is `Re(AB)`.

A script compared both routings with coordinates computed by `kdCoordinates`, on
1000 random pairs of nonnegative load lists of lengths 2, 4, 8 and 16. Every
case agreed:

- Untwisted, load 0 equals the leaf criss sum `Σ aᵢbᵢ`.
- Untwisted, coordinate 0 equals the dot product.
- Twisted, using `kdMultiplyLoads` itself, coordinate 0 equals `Re(AB)`.

## What this settles

- **Criss.** Its sum is load 0 of `.##*`. The pairs it lacks under halves
  (record 09) land on load `d`, the same reading's other half. A separate
  construction is still not needed.
- **Linear and Cayley–Dickson.** Both are bilinear, so what separates them is
  the twist. Without it the product is commutative and associative, and each
  basis squares to `+1`. At arity 2 that is the split-complex numbers. With the
  twist it is Cayley–Dickson.
- **Numbers.** One load each, with no orientation bit, so both readings answer
  `5 × 6 = 30`. `kdMultiplyLoads` already keeps two one-load scalars unsigned.
- **Magnitude.** `|A|²` is coordinate 0 of `(A &|& A).##*`.

## Question for Ernie

`.##*` gives the full untwisted product, whose coordinate 0 is the dot product.
Should `.##*` answer that whole Denum, or only loads 0 and `d`, a one-coordinate
Denum whose `.####` is `[dot]`?
