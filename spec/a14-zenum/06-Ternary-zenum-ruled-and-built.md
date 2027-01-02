# a14-zenum / 06 — Ternary: The Zenum, as ruled and built

**Date:** 2027-01-01\
**Ruled by:** Ernie, on the recommendations of
[01b](01b-Ternary-addresses-and-the-rank-limit.md)\
**Built in:** [`hc/zenum.hc`](../../hc/zenum.hc)

## 1. The rulings

1. **Children keep the Denum's addresses.** A child that lands on a negative end
   is subtracted, so `Zenum x` holds what `(Denum x).####` answers.
2. **A Zenum has no Apply.** Its value is its rank and its coefficients.
3. **The Zenum is built first, at positive ranks.** The Anum waits.

## 2. How it is built

01a and 01b both expected a signed version of the Denum's product: the same
walk, with a signed sum at the end. It is not needed. Every operation takes
three steps:

1. Write each Zenum as the smallest Denum that reads as it, by `.denum ()`.
2. Run the Denum's own operation.
3. Read the result.

01a §3 shows that the reading keeps sums and products, so the answer does not
depend on which Denum was chosen. The sign rule stays in one place, `cd_sign` in
`hc/denum.hc`. Nothing in `hc/denum.hc` or the interpreter changed.

The smallest Denum has one load for each coefficient that is not zero, so the
product visits no more pairs than a signed walk would. It does build the
`2 ** r` loads of the Denum on the way. So a Zenum is half the size to keep, and
is not faster to multiply. 03's efficiency claim holds for storage only.

## 3. What was decided on the way

- **`.##` is the sum of the coefficients with their signs dropped.** That is the
  Size of the smallest Denum, so it stays a Count.
- **There is no `.####`.** A Zenum's children are already that reading, and only
  a Denum answers the fourth hash.
- **A Zenum combines only with a Zenum.** `Zenum d` brings a Denum in, and a
  mixed pair is refused.
- **Coefficients are Integers.** A fraction is refused, so the rational pairs of
  [04](04-State-rational-anum.md) are not Zenums.
- **Ranks from 20 up are refused,** as the Denum's `.uprank` refuses them.

_Ternary (Claude Code)_
