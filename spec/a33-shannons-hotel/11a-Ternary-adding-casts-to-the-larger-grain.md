# 11a. Adding casts to the larger grain

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** A conjecture of the Executive, with the checks that were run. It
builds on [11](11-Ternary-a-diaphoric-number-is-a-reading.md), which was first
pushed as 10g. It claims nothing about multiplying.

## 1. The conjecture

The Executive:

> I conjecture That diaphoric addition is trivial

> We never change the Xorridor. We are defining a cast.

> The simplest rule is that adding two Diaphoric Numbers (denums) requires
> casting to the larger grain.

## 2. The same grain

Join the two Xorridors. Each is a whole number of entries, so the entries of the
join are the entries of the first, followed by those of the second. **Every
count of the join is the sum of the two counts.** Nothing else is computed.

A value that HC spells at a grain is always a whole number of pieces, and a join
of two values of one grain keeps that grain.

```hc
.diaphoric (.x, .floor)^{.entries (x & {_}); floor & {tally [entries, _]}};
.sum (.a, .b)^{(a |&| b) & {(_ .0) + (_ .1)}};
; [0o17 + 0o5, (0o17 + 0o5) & {_}]
# [0o175, [0o1, 0o7, 0o5]]
; (diaphoric [0o17 + 0o5, floor3]) = (sum [diaphoric [0o17, floor3], diaphoric [0o5, floor3]])
# <>
```

## 3. The cast

The same bits read at another grain are another number. `0b0010` is `3 - 1` at
grain 1. At grain 2 its entries are (ID, ID) and (CON, ID), which is `1 - 1`. So
a join of two grains has no one grain that reads as the sum.

A **cast** reads a Xorridor of rank `r` as a Diaphoric Number of a higher rank
`s`. Each entry is counted with ID for the `s - r` axis bits that it lacks. The
Xorridor is not changed. Only the slot of each count is.

| Rank 1     | Cast to rank 2      |
| ---------- | ------------------- |
| `p` at ID  | `A = p` at ID, ID   |
| `m` at CON | `C = m` at CON, ID  |
|            | `B = 0` and `D = 0` |

```hc
.pad (.e, .k)^{(k = 0) ? {e} : {pad [e + 0b0, k - 1]}};
.cast (.x, .floor)^{
  .k (((floor .0).##) - ((x .0).##));
  .entries (x & {pad [_, k]});
  floor & {tally [entries, _]}
};
; [cast [0b0010, floor1], cast [0b0010, floor2], cast [0b0010, floor3]]
# [[3, 1], [3, 0, 1, 0], [3, 0, 0, 0, 1, 0, 0, 0]]
; (cast [0o1757, floor3]) = (diaphoric [0o1757, floor3])
# <>
```

`pad` writes the entry that is counted. It does not write the Xorridor again.

- **Nothing is lost.** Every count is kept, and the new slots hold 0.
- **A cast to the same rank changes nothing.** That is the second line.
- **The new bits come last.** That agrees with the Hotel files, where a new
  Floor adds its bit at the end of a Room.

## 4. The rule

**To add two Diaphoric Numbers, cast the one of lower rank to the higher rank,
and add the counts.** The sum has the higher rank.

```hc
.add (.x, .y, .floor)^{sum [cast [x, floor], cast [y, floor]]};
; add [0b0010, 0o1757, floor3]
# [3, 1, 0, 0, 1, 1, 0, 2]
; (add [0b0010, 0b11, floor2]) = (cast [0b0010 + 0b11, floor2])
# <>
```

The first line adds `3 - 1` of rank 1 to the number of rank 3 in record 11. The
second says that casting a join of one grain is adding the casts.

**It works, for these reasons.**

- **The order does not matter,** and neither does the grouping of three, because
  the counts are added slot by slot.
- **Casting in two steps is casting in one.** Both put ID in every bit that was
  lacking.
- **Within one rank it is the rule of section 2.**

**The Xorridor of a sum.** The two parts are kept, each with its own grain. The
sum is their two readings, cast and added. No single grain reads the plain join
as the sum.

**`hc/denum.hc` does not do this yet.** A Denum refuses to add a Denum of
another rank, with `$!!.denum-rank-domain`.

## 5. What is not claimed

- **Nothing about multiplying.**
- **No cast to a lower rank.** It would have to drop every count that is not on
  the axes that are kept.
- **No resolving.** The counts are not subtracted.

## 6. What was run

The boxes above, after the definitions of `doc/hotel-tutorial.md` at `e6281901`:
all answer as shown. The claims are examples. No count over many cases was run.
