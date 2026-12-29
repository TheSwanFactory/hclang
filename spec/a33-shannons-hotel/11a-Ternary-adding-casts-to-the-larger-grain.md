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

A **cast** writes a Xorridor of rank `r` at a higher rank `s`. Each entry is
followed by ID for the `s - r` axis bits that it lacks. The cast is a new
Xorridor of the larger grain. The one it was made from is not changed.

| Rank 1     | Cast to rank 2 |
| ---------- | -------------- |
| `p` of ID  | `p` of ID, ID  |
| `m` of CON | `m` of CON, ID |

```hc
.pad (.e, .k)^{(k = 0) ? {e} : {pad [e + 0b0, k - 1]}};
.cast (.x, .k)^{pack (x & {pad [_, k]})};
; [cast [0b0010, 1], cast [0b0010, 2]]
# [0b00001000, 0b000000100000]
; [(cast [0b0010, 2]) = 0o0040, diaphoric [0b0010, floor1], diaphoric [0o0040, floor3]]
# [<>, [3, 1], [3, 0, 0, 0, 1, 0, 0, 0]]
```

`cast [x, k]` adds `k` bits to every entry. The cast of `0b0010` to rank 3 has
the bits of `0o0040`.

- **Nothing is lost.** Every count is kept, and the new slots hold 0.
- **The new bits come last.** That agrees with the Hotel files, where a new
  Floor adds its bit at the end of a Room.
- **HC prints a cast at grain 1,** because it cannot yet write bits again at
  another grain (a29/02, section 4). `=` compares the bits whatever the grain.

## 4. The rule

**To add two Diaphoric Numbers, cast the one of lower rank to the larger grain,
and join.** The sum is a Xorridor of the larger grain, and its counts are the
sums of the counts.

```hc
; [0o0040 + 0o1757, diaphoric [0o0040 + 0o1757, floor3]]
# [0o00401757, [3, 1, 0, 0, 1, 1, 0, 2]]
; (diaphoric [0o0040 + 0o1757, floor3]) = (sum [diaphoric [0o0040, floor3], diaphoric [0o1757, floor3]])
# <>
```

That adds `3 - 1` of rank 1 to the number of rank 3 in record 11.

**It works, for these reasons.**

- **After the cast it is the rule of section 2:** one grain, and a join.
- **The order and the grouping do not change the counts,** though they change
  the Xorridor.
- **Casting in two steps is casting in one.** Both put ID in every bit that was
  lacking. This one is not run: HC would need the cast at grain 2, and it prints
  at grain 1.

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
