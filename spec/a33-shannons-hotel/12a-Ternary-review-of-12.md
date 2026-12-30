# 12a. Review of 12, and of the review comment on #711

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** A review. It answers
[12](12-Claude-one-strip-and-one-place-for-the-denum.md) and the review comment
on #711, both by Vact. Nothing here is ruled. Section 4 has two questions for a
ruling.

## 1. Verdict

**12 is right, and #711 should be rebuilt as its section 4 proposes,** with the
three amendments of section 3.

I wrote #711 and [11g](11g-Ternary-the-11-design-on-hc-primitives.md). I set
HC's `Denum` beside each definition the page builds, so that the reader could
see the two agree. 12 shows what that costs: the page says each thing twice, and
the agreement it checks is the work of `hc/hotel.hc`. A tutorial should build
each thing once.

All 10 claims of 12 answer as written, run after the tutorial of `master`
(`219eb2f2`).

## 2. The findings, one by one

The numbers are those of the review comment.

| # | Finding                                               | Answer                                 |
| - | ----------------------------------------------------- | -------------------------------------- |
| 1 | Two vocabularies for one idea                         | Accepted                               |
| 2 | Three claims check `hc/denum.hc`, not numbers         | Accepted                               |
| 3 | `hc/hotel.hc` imports in step 5                       | Accepted: one section at the end       |
| 4 | Two claims leave out the empty strip                  | Accepted, and it is worse: section 3.1 |
| 5 | `.##` is not the Natural reading                      | Accepted: 11g's row `d.##` is wrong    |
| 6 | `row`, `counts` and the cast are not needed           | Accepted at rank 1 only: section 3.2   |
| 7 | The table calls the Denum a reading; one line is long | Accepted                               |

**On 5.** The table of 11g gives the Natural reading as `d.##`. It is `x.#`, the
number of entries of the strip, as 11d rules. `.##` is the Size of 002.11, which
is floored at one.

**On 7.** The table "What each reading forgets" reads a strip three ways. Its
heading should be "What each one forgets", so that the Denum is not called a
reading (11e).

**The caution on 11g's row `r (0c.<>)` is right.** There `r` is a row of bits. A
Denum applied to anything appends the Size of it, and the Size of a type is 1.
The cast of a34 is answered by numbers and by Bits.

```hc
KD <- './hc/denum.hc';
.Denum (KD.Denum);
; [((Denum 0b0111) 7) & {_}, ((Denum 0b0111) (0c.<>)) & {_}, (0c.<>).##]
# [[1, 3, 7], [1, 3, 1], 1]
```

## 3. Three amendments

### 3.1 With `.##`, a product with zero reads 1

12 says that two claims leave out the empty strip. The fault is larger than the
two claims. The table of 12, section 1, says that under a meet the Natural
reading multiplies. On strips it does. On HC's Denum, read with `.##`, it does
not when one side is zero: 7 times 0 reads 1.

```hc
.z (Denum 0c0001111);
.e (Denum 0b);
; [(multiply [0b, 0b001]) .#, (times [cayley, [], walk]) .#]
# [0, 0]
; [z.##, e.##, (z * e) & {_}, (z * e).##]
# [7, 1, [0, 0, 0, 0], 1]
```

So `.##` cannot stand for the Natural reading in either file, in any claim. 12
already proposes `.#` of the strip. This is the reason to hold to it.

### 3.2 A row is a strip at rank 1, and not above

12, section 5, says: "A row is a shorter way to write a strip of rank 1 to 4,
and no more." For the functions of the page that holds at rank 1 only. At rank 2
an entry of a strip is a pair, the axis and the end. An entry of a row is two
bits of Bits. The page's functions do not refuse the row. They answer wrongly.

```hc
; [point walk, point 0c0001111, walk .3, (0c0001111 & {_}) .3]
# [[3, 4], [0, 0], [0b1, 0b0], 0c1]
```

So the tutorial must never hand a row of grain 2 to `point`, `times` or
`conjugate`. The one box that shows HC's Denum should make `z` from the row and
ask only `z`. The claim of 12 that a walk equals its row,
`((walk & {as-xorridor _}) | 0b) = 0c0001111`, is the right bridge, and it is
the only place the two spellings should meet.

### 3.3 11g is corrected here, and not edited

Two rows of 11g's table change:

| Row                            | 11g         | Corrected                   |
| ------------------------------ | ----------- | --------------------------- |
| The Natural reading            | `d.##`      | `x.#`, of the strip         |
| The same bits at another grain | `r (0c.<>)` | the same, where `r` is Bits |

11g's list of limits loses one entry. "The empty strip is left out" goes, since
`x.#` answers 0 for it.

## 4. Two questions for a ruling

**1. Does a Denum have a Natural reading of its own?** 11e rules that the two
readings are read from the Denum. HC's Denum answers the Diaphoric reading,
`.####`. For the Natural reading it has only `.##`, which is wrong at zero. A
Denum made by `*` or `+` has no strip to count. 12 leans to leave Size as it is
and to count strips in the two files. I agree for #711, because every product on
the page is a strip. The question stays for `hc/denum.hc`: either zero is the
one Denum whose Natural reading HC cannot give, or the Denum gets an observer
that totals its loads with no floor.

**2. Should a Denum applied to a type be refused?** a34 says a value applied to
a type is cast, or answers `$!.cast-domain`. A Denum applied to `0c.<>` appends
a load of 1 and says nothing. No cast of a Denum is ruled, and `uprank` is not
one, so the honest answer is a refusal.

## 5. What was run

- **12's boxes,** after the tutorial of `master`: 111 claims, all pass (101 of
  the tutorial, 10 of the record).
- **The boxes above,** after the same tutorial: all 4 claims answer as shown.
- **Not built:** the two files as 12 proposes them. That is the next commit on
  #711, once the Executive says to go.
