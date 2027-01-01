# a14-zenum / 07c — Product dispatches on direction length

No per-rank special cases in the arithmetic.

## Change

`*` now calls `dir-product`, which selects the algebra by the length of the direction array:

- Length 2: complex multiplication.
- Any other length: `$!!.anum-rank-domain` until that algebra is supplied.

The storage remains one magnitude plus an array of signed fractions. The length of that array is the only rank information. The principal argument is still a derived reading (currently the rank-2 stand-in; higher ranks will supply their own).

## Consequence

Adding rank 3 is a matter of extending `dir-product` with the quaternion (or rotor) formula for length 4. No other method needs a rank case. The same holds for any later algebra whose unit element can be multiplied.

Witness from 07b still holds: `i * i` yields direction `[-1000, 0]`.
