# 11b. Identity, Conjugation and Heredity constrain the sign rule

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** The assumptions, as agreed with the Executive, and what follows from
them. It builds on [11](11-Ternary-a-diaphoric-number-is-a-reading.md) and
[11a](11a-Ternary-adding-casts-to-the-larger-grain.md). Section 6 corrects
[10f](10f-Ternary-the-diaphoric-number-is-unresolved.md).

## 1. The rulings

The Executive:

> Multiplication At same grain requires a sign rule.

> We can't exclude zero divisors Or else else disallow sedenions.

> I feel like we are asking the wrong question. Stop trying to force or justify
> things. If we assume: Id is identity Self-conjugation is not zero
>
> What families of signs exist at all levels?

> So now we have Identity, Conjugation, and Heredity as constraints on our sign
> rule?

> I meant the strong form. I agree with making the other assumptions explicit.

## 2. What multiplying is

Two Xorridors of one grain are multiplied as in the white paper. Every entry of
the first meets every entry of the second, and each encounter gives one entry.
An entry is an end bit and its axis bits (record 11). Two things are assumed of
every encounter.

- **Axes combine by XOR.** The axis bits of the product are the XOR of the axis
  bits of the two entries.
- **Opposites stay opposite.** Flip the end of either entry, and the end of the
  product flips.

Then one thing is left to say: for each pair of axes, whether the end is flipped
once more. That is a **sign rule**. Call the axis whose bits are all ID the
**first axis**, and the others the **later axes**.

The **conjugate** of a Xorridor flips the end of every entry on a later axis.

## 3. The three constraints

| Constraint      | Statement                                                                              |
| --------------- | -------------------------------------------------------------------------------------- |
| **Identity**    | Meeting the entry that is all ID changes nothing                                       |
| **Conjugation** | A number that is not zero, times its conjugate, is not zero and lies on the first axis |
| **Heredity**    | A cast entry keeps the signs it had at the smaller grain                               |

In Conjugation, "zero" and "lies on" are said of the product after its opposite
entries cancel.

## 4. What they leave

**Conjugation holds exactly when these two do.**

- **Every later axis squares to the opposite of ID.** Suppose a later axis `e`
  had the square +1. Then `1 + e` times its conjugate `1 - e` is `1 - 1`, which
  is zero.
- **Two different later axes give opposite signs in the two orders.** Otherwise
  their two products add, and a number with both has a product off the first
  axis.

When both hold, a number times its conjugate is **the sum of the squares of its
parts**, on the first axis. That is so under every rule that is left, at every
grain.

**So a sign rule is one free sign for each pair of different later axes.**

| Grain | Later axes | Free signs | Sign rules |
| ----- | ---------- | ---------- | ---------- |
| 1     | 0          | 0          | 1          |
| 2     | 1          | 0          | 1          |
| 3     | 3          | 3          | 8          |
| 4     | 7          | 21         | `2 ** 21`  |
| 5     | 15         | 105        | `2 ** 105` |

- **Grains 1 and 2 are fixed.** They are the integers and the Gaussian integers.
- **Grain 3 has 8 rules.** Two of them do not depend on the grouping of three
  factors. They are `cayley`, and `cayley` with its factors in the other order.
- **Nothing is said about zero divisors.** Two different numbers may have the
  product zero, as happens among the sedenions at grain 5.

At grain 2 there are two candidates: `still`, where the later axis squares to
+1, and `cayley`. Here they are on the 16 strips of `walks` that are not zero.

```hc
.nonzero (walks |& failing{(point _) = [0, 0]});
.self {times [_ .0, _ .1, conjugate (_ .1)]};
; [still, cayley] & {.law _; (nonzero |& {(point (self [law, _])) = [0, 0]}).#}
# [8, 0]
; [still, cayley] & {.law _; (nonzero |& failing{(part [self [law, _], 0b1]) = 0}).#}
# [0, 0]
```

Under `still`, 8 of the 16 have a product with their conjugate that is zero.
Under `cayley`, none has. Under both, the product lies on the first axis.

## 5. Heredity and the cast

Take two cast entries (11a). Their new axis bits are ID.

- **The product is a cast entry,** because ID with ID is ID.
- **Its end is the same as before the cast,** by Heredity.

So casting and then multiplying is multiplying and then casting. The cast also
keeps ID as ID, and keeps a later axis as a later axis, so it respects the
conjugate.

**Heredity removes no rule.** Take any rule of the table at the larger grain,
and look only at the cast entries. Identity and Conjugation still hold there. So
a rule at one grain contains its rules at every smaller grain, and those are not
chosen again.

**To multiply across grains,** cast to the larger grain and multiply there, as
for adding.

## 6. Correction to 10f

Section 3 of 10f says that under `still` the squared length of a product could
not be the product of the squared lengths. That is wrong. Under `still` a number
`a + bi` times its conjugate is `a * a - b * b`, and that does respect products.
What `still` breaks is Conjugation: the first box above.

Lengths that multiply are not a constraint here. They are noticed at grains 1 to
4, and they fail at grain 5.

## 7. What was run

- **The box in section 4,** after the definitions of `doc/hotel-tutorial.md` at
  `72898f8f`: it answers as shown.
- **Grains 2 and 3, in Python:** every rule that keeps Identity was listed, and
  tried on every number with parts from -2 to 2. At grain 3, 8 of the 512 keep
  Conjugation, and they are the 8 of the table. 2 of the 8 do not depend on the
  grouping.
- **Grains 4 and 5, in Python:** 200 rules of the table were drawn at random at
  each grain, with 20 numbers each. Every product with the conjugate was the sum
  of the squares, on the first axis. Every restriction to the cast entries was a
  rule of the table.
- **Not run:** the counts `2 ** 21` and `2 ** 105` come from the argument. The
  fact about sedenions is standard, and was not checked here.
