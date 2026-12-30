# 11g. The 11 design, on HC's primitives

Records 11 to 11e ruled the design.
[11f](11f-Ternary-the-denum-reads-upranks-and-conjugates.md) and
[spec a34](../a34-a-value-applied-to-a-type-is-cast.md) then built the pieces it
needs. This record restates the design in those pieces, so that
`doc/hotel-tutorial.md` and `hc/hotel.hc` can use them. Nothing ruled in 11 to
11e changes. Two names do.

## 1. Each idea, and how HC writes it

| Idea of 11 to 11e                   | In HC                                   | Record |
| ----------------------------------- | --------------------------------------- | ------ |
| A Xorridor: a fixed row of bits     | Bits                                    | 11     |
| A strip of entries of rank `r`      | Bits of grain `r`: `0b001`, `0c0001111` | 11     |
| The rank of the reading             | the grain of the Bits                   | 11     |
| The same bits at another grain      | `r (0c.<>)`, the cast of a34            | 11     |
| The Denum, unresolved               | `Denum r`                               | 11e    |
| The Natural reading                 | `d.##`                                  | 11d    |
| The Diaphoric reading               | `d.####`                                | 11e    |
| Join at one grain                   | `d + e`                                 | 11a    |
| Meet at one grain                   | `d * e`                                 | 11b    |
| Read at a higher rank               | `d.uprank s`                            | 11a    |
| Join and meet across ranks          | `+` and `*` uprank the lower first      | 11a    |
| The conjugate                       | `d.conjugate ()`                        | 11b    |
| The strip of no entries, at a grain | `0b`, `0c`, `0o`, `0x`                  | 11     |

The box runs after the tutorial, which defines `Denum`, `counts`, `row`, `walk`
and `as-xorridor`.

```hc
; [counts (Denum 0b001), (Denum 0b001).##, (Denum 0b001).####]
# [[2, 1], 3, [1]]
; (row (walk & {as-xorridor _})) (0c.<>)
# 0c0001111
; .q (Denum 0c0001111); [counts q, q.##, q.####]
# [[3, 4, 0, 0], 7, [3, 4]]
; [counts (q * (q.conjugate ())), (q * (q.conjugate ())).##, (q * (q.conjugate ())).####]
# [[25, 12, 0, 12], 49, [25, 0]]
; [counts ((Denum 0b001).uprank 2), ((Denum 0b001) + q).####]
# [[2, 0, 1, 0], [4, 4]]
```

## 2. Two names

- **The cast of 11a is `uprank`.** 11a adds across grains by "casting to the
  larger grain": each entry is followed by the Identity for the axis bits it
  lacks. In HC that is `d.uprank s`. A Denum's rank is a property of the value
  and no part of its type, so it is a method that answers a new Denum.
- **"Cast" now means a34.** A value applied to a type answers the value of that
  type that equals it. For Bits that is the same bits at another grain:
  `0b00000001010101 (0c.<>)` is `0c0001111`. It adds no bit. So it is how a row
  of bits becomes a strip of rank 2, and it is not how a number of rank 1
  becomes one of rank 2.

The two differ on the same input. `0b0111` cast to grain 2 is `0c13`, the two
entries `i` and `-i`. `Denum 0b0111` upranked to 2 has the loads `[1, 0, 3, 0]`,
one entry at 1 and three at -1.

## 3. What the two files now do

**`doc/hotel-tutorial.md`.**

- It says Denum, natural reading and diaphoric reading, as 11e rules. Before, it
  called the unresolved counts the "diaphoric number".
- Step 5 builds the Denum of rank 1 by hand, as before, then shows HC's own and
  counts that the two agree on 225 pairs, for the counts, `+` and `*`.
- Rank 2 writes `3 + 4i` as the row `0c0001111`, and reads 7 and `[3, 4]` from
  it. The product with the conjugate reads 49 and `[25, 0]` from HC's Denum, the
  numbers the page already had.
- "The ranks together" adds a number of rank 1 to one of rank 2.
- Step 7 names its requirements: Identity, Conjugation, Independence, Heredity.

**`hc/hotel.hc`.** It takes the same names, imports the Denum in step 5, and
counts HC's Denum against its own strips: 13 new claims.

| Claim                            | Counted on           |
| -------------------------------- | -------------------- |
| counts, at rank 1                | 15 strips            |
| the two readings, at rank 1      | 14 strips, not empty |
| `+` and `*`, at rank 1           | 225 pairs            |
| counts and conjugate, at rank 2  | 21 walks             |
| the two readings, at rank 2      | 20 walks, not empty  |
| `*`, at rank 2                   | 441 pairs            |
| `uprank` from 1 to 2             | 15 strips            |
| `+` and `*` across ranks 1 and 2 | 315 pairs            |

All answer 0 exceptions.

## 4. What the primitives do not reach

- **Rank 5 and above have no row.** Bits have the grains 1, 2, 3, 4 and 8. A
  number of rank 5 is written by its loads, `Denum [.*% 5; …]`, or as a list of
  histories, as the tutorial's sedenions are.
- **Rank 0 has no row.** An entry of rank 0 has no bits. The tutorial keeps
  `\0\` for it, in a list, and counts with `.#`.
- **The empty strip.** `.##` is a Size, and a Size is floored at one, so
  `(Denum 0b).##` is 1 though its loads are `[0, 0]`. The Natural reading of 11d
  is the number of entries, which is 0. The two files leave the empty strip out
  where they compare the two.
- **Joining rows across grains.** Bits of two grains join at the greatest common
  divisor of the grains, which regroups. That is not the sum of 11a. The sum
  across ranks is taken on Denums, where `+` upranks.
- **The sign rule is `cayley`.** `*` uses the product `hc/denum.hc` had. 11c
  showed that HICI selects it up to orientation, so it is a convention. The
  tutorial still builds `still` and `cayley` by hand to show the choice.

Ternary (Claude Code)
