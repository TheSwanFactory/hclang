# 10f. The diaphoric number is the unresolved one

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** Rulings by the Executive, with the checks behind them. It adds to
the brief in section 5 of
[10e](10e-Ternary-contrast-precedes-orientation-again.md) and replaces its item
6. The Hotel files are not changed yet.

## 1. The rulings

The Executive:

> I think we lost the biggest insight. A diaphoric number is the unresolved
> axis: Eg A +Bi - C -Di

> This is precisely WHY we need a sign rule, to say that i^2 is -I

> Note that p - m IS the unresolved reading for integers.

> there IS a sign rule for 1 and -1, but it is forced by construction.

## 2. The number is the counts, before anything cancels

A diaphoric number has one count for each Xorridor of its rank. Both ends of
each axis are kept, and the minus signs are not carried out.

| Rank | Diaphoric number  | Resolved             |
| ---- | ----------------- | -------------------- |
| 1    | `p - m`           | one integer          |
| 2    | `A + Bi - C - Di` | `(A - C) + (B - D)i` |

The files already compute it, and do not name it. At rank 1 it is `sides`. At
rank 2 it is the tally over `moves`, called `four` here.

```hc
.four {.xs _; moves & {tally [xs, _]}};
; [sides [0b0, 0b0, 0b1], value [0b0, 0b0, 0b1]]
# [[2, 1], 1]
; [four walk, four (walk + [north, turned north])]
# [[3, 4, 0, 0], [3, 5, 0, 1]]
; [point walk, point (walk + [north, turned north])]
# [[3, 4], [3, 4]]
```

The last two lines are two diaphoric numbers with one resolved value. So there
are three layers, and each step forgets one thing:

1. **The strip** has its entries in an order.
2. **The diaphoric number** forgets the order.
3. **The resolved number** forgets the pairs that cancel. The Natural Count
   instead forgets which Xorridor each entry was.

## 3. The sign rule says how the counts multiply

To multiply, we must know where each pair of entries lands. XOR of their
Xorridors says which **axis**. The sign rule says which **end** of it.

- **Rank 1: forced by construction.** There is one axis, and the rule is the
  table of XOR. `-1 * -1` is +1 because equal bits give `0b0`.
- **Rank 2: one thing is left open.** The construction puts `i * i` on the axis
  of 1 and -1. It does not say at which end. Multiplying by 1 changes nothing,
  so every other product is settled. The two possible rules are `still`, where
  `i * i` is 1, and `cayley`, where it is -1.

Here is `3 + 4i` times its conjugate under each rule, as counts at 1, `i`, -1
and `-i`, and then resolved.

```hc
.under {times [_, walk, conjugate walk]};
; [still, cayley] & {four (under _)}
# [[9, 12, 16, 12], [25, 12, 0, 12]]
; [still, cayley] & {[(under _).#, point (under _)]}
# [[49, [-7, 0]], [49, [25, 0]]]
```

The rule moves the 16 from -1 to 1. The Natural Count is 49 under both, so only
the resolved number can tell the two rules apart.

**Why -1.** Under `still`, two numbers that are not zero can have the product
zero. Here is `(1 + i)(1 - i)`.

```hc
; [still, cayley] & {point (times [_, [east, north], [east, turned north]])}
# [[0, 0], [2, 0]]
```

So the squared length of a product could not be the product of the squared
lengths. With `cayley` it is, which the tutorial counts.

**It is not the orientation.** Both `i * i` and `-i * -i` are -1. The rule comes
before we choose which of the two is `i` (10e, section 3).

## 4. The counts are enough

Given the sign rule, the product of two diaphoric numbers needs only their
counts. Nothing is subtracted, and the order of the entries is not used.
`counted` in `hc/hotel.hc` does this at rank 1. This is rank 2.

```hc
.around (.a, .b)^{[
  (((a .0) * (b .0)) + ((a .2) * (b .2))) + (((a .1) * (b .3)) + ((a .3) * (b .1))),
  (((a .0) * (b .1)) + ((a .1) * (b .0))) + (((a .2) * (b .3)) + ((a .3) * (b .2))),
  (((a .0) * (b .2)) + ((a .2) * (b .0))) + (((a .1) * (b .1)) + ((a .3) * (b .3))),
  (((a .0) * (b .3)) + ((a .3) * (b .0))) + (((a .1) * (b .2)) + ((a .2) * (b .1)))
]};
; (walks &|& walks) |& failing((.xs, .ys)^{(four (times [cayley, xs, ys])) = (around [four xs, four ys])}) .#
# 0
; walks |& failing{.n (four _); (point _) = [(n .0) - (n .2), (n .1) - (n .3)]} .#
# 0
```

The first line of `around` is where the rule shows: `i` with `-i` lands at 1.
The third is the other half: `i` with `i` lands at -1.

## 5. Added to the brief for #704

11. **Name the diaphoric number** in step 5 of the tutorial, where `sides`
    appears: it is `p - m` with the subtraction not carried out. `value`
    resolves it.
12. **Rank 2:** introduce `A + Bi - C - Di` with `moves`, before `point`. Then
    say that `i * i = -1` is the sign rule, and that rank 1 had one already,
    forced by XOR.
13. **`hc/hotel.hc`, section 5:** "let opposites cancel" describes resolving.
    The diaphoric number is the pair, before that.

**Item 6 now reads:** 49 is the total of the diaphoric number `[25, 12, 0, 12]`,
and 25 is what it resolves to. The strip `3 + 4i` is one of many with the same
resolved value, as State says in 10b, section 3c.

**Two corrections to my records.** [10c](10c-Ternary-reply-to-10b.md) said the
tutorial could do without the two-step loss of State's 3c. That is withdrawn:
the loss is steps 2 and 3 of section 2 above. And 10e's "a strip writes a
number" went from the strip straight to the value, and skipped the diaphoric
number.

## 6. What was run

Every box above, after the definitions of `doc/hotel-tutorial.md` at `02e4e119`:
all answer as shown. Section 4 checks the 441 pairs of `walks`, not every pair.
The boxes use the names of that commit.
