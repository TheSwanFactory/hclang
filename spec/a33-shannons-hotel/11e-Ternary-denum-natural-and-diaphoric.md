# 11e. A Denum is unresolved, and it has two readings

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** Ruled by the Executive. It renames what records
[10f](10f-Ternary-the-diaphoric-number-is-unresolved.md) to
[11d](11d-Ternary-the-natural-count-is-the-number-of-entries.md) call a
Diaphoric Number. Their mathematics stands.

## 1. The ruling

The Executive:

> maybe we use Denum for the unresolved number, And Natural and Diaphoric as the
> two (resolved) readings. Denums have construction rules rather than
> arithmetic?

And, asked whether to rule it: "Yes. Rule."

## 2. The names

| Layer                                       | Name                      |
| ------------------------------------------- | ------------------------- |
| The bits, fixed and in order                | **Xorridor**              |
| The count of each kind of entry, at a grain | **Denum**                 |
| The total of the counts                     | the **Natural** reading   |
| Each axis, with its two ends cancelled      | the **Diaphoric** reading |

- **A Denum is unresolved.** It keeps every count, and nothing is subtracted.
- **Both readings are resolved.** Each is read from a Denum, and neither gives
  the other.
- **In the earlier records,** read "Denum" for "Diaphoric Number", from 10f to
  11d. "Diaphoric" now means what it means in the white paper and in
  `hc/hotel.hc`: what is left when opposites cancel.

At rank 2 the Denum is `A + Bi - C - Di`, written as its four counts. Its
Natural reading is `A + B + C + D`, and its Diaphoric reading is `A - C` and
`B - D`.

## 3. `hc/denum.hc` already has all three

```hc
KD <- './hc/denum.hc';
.counts {.xs _; moves & {tally [xs, _]}};
.denum {KD.ranked [2, counts _]};
; [counts walk, (denum walk).##, (denum walk).####]
# [[3, 4, 0, 0], 7, [3, 4]]
; [walk.#, point walk]
# [7, [3, 4]]
```

`walk` is the Xorridor for `3 + 4i` in the tutorial. Its Denum has the loads
`[3, 4, 0, 0]`, in the order 1, `i`, -1 and `-i`. `.##` is the Natural reading
and `.####` is the Diaphoric one, and they agree with the tutorial's `.#` and
`point`.

**Two differences remain.** `hc/denum.hc` puts a child at the address of its
position, so a longer list wraps. And it refuses to combine two Denums of
different ranks, where 11a casts.

## 4. Constructions, and arithmetic

**A Denum is constructed.** Three rules make one from others, and each keeps
every count.

| Construction | On the Xorridors                               | On the Denums                       |
| ------------ | ---------------------------------------------- | ----------------------------------- |
| join         | one after the other (11a)                      | the counts add                      |
| cast         | ID for the axis bits that an entry lacks (11a) | each count moves to its new slot    |
| meet         | every entry meets every entry (11b)            | the counts combine by the sign rule |

**Arithmetic belongs to the readings.** A reading **respects** a construction
when the reading of what is built depends only on the readings of the parts.

- **The Natural reading** respects all three. A join adds it, a meeting
  multiplies it, and a cast leaves it as it was (11d). That is the arithmetic of
  the whole numbers.
- **The Diaphoric reading** respects them too. A join adds it axis by axis. A
  meeting multiplies it, by the sign rule. That is the arithmetic of the
  integers at rank 1, and of the Gaussian integers at rank 2.

Here are both, on the 441 pairs of the tutorial's `walks`. `gauss` multiplies
two pairs of integers as complex numbers.

```hc
.gauss (.p, .q)^{[((p .0) * (q .0)) - ((p .1) * (q .1)), ((p .0) * (q .1)) + ((p .1) * (q .0))]};
.plus (.p, .q)^{[(p .0) + (q .0), (p .1) + (q .1)]};
; (walks &|& walks) |& failing((.xs, .ys)^{[(xs + ys).#, (times [cayley, xs, ys]).#] = [xs.# + (ys.#), xs.# * (ys.#)]}) .#
# 0
; (walks &|& walks) |& failing((.xs, .ys)^{[point (xs + ys), point (times [cayley, xs, ys])] = [plus [point xs, point ys], gauss [point xs, point ys]]}) .#
# 0
; (walks &|& walks) |& failing((.xs, .ys)^{(KD.loads-of ((denum xs) * (denum ys))) = (counts (times [cayley, xs, ys]))}) .#
# 0
```

The last line says that `*` of `hc/denum.hc` is the meeting of this record, at
rank 2.

**So cancelling needs no rule of its own.** Opposites are not removed from a
Denum. They cancel in the Diaphoric reading, and only there. Zero is a reading:
the Denum `1 - 1` reads 0 diaphorically, and 2 naturally.

## 5. What was run

The boxes above, after the definitions of `doc/hotel-tutorial.md` at `8c306ff2`:
all answer as shown. They are at rank 2. That the Diaphoric reading respects a
meeting at every rank is argued, from "opposites stay opposite" (11b, section
2), and was not run above rank 2 here.
