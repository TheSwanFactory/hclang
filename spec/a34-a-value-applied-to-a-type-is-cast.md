# A Value Applied To A Type Is Cast To It

**Status:** Ruled by Ernie and implemented, 2026-12-29.\
**Tests:** `lib/execute/evaluate.cast.test.ts`.

## The rule

A type is what `.<>` answers: `0.<>` is the type of counts, `0.0.<>` the type of
decimals, `0c0.<>` the type of Bits of grain 2.

> A value applied to a type answers the value of that type that equals it. When
> no value of the type equals it, the answer is `$!.cast-domain`, naming the
> value and the type.

"Equals" is `=`, which compares numbers across rungs and Bits across grains. So
for every cast that answers, `(v T) = v` holds and `(v T) ~ <T>` holds.

```hc
; [2 (0.0.<>), 2.0 (0.<>), 0b0111 (0c0.<>)]
# [2.0, 2, 0c13]
```

The order is value first, type second. The other order was already taken, and it
does something else: a type applied to a value admits the value unchanged or
refuses it, so `(0.0.<>) 2` is the count `2`.

## Numbers

The rungs are count, int, decimal, rational and number.

| Cast               | Answer                        | Why                              |
| ------------------ | ----------------------------- | -------------------------------- |
| `2 (0.0.<>)`       | `2.0`                         | up one rung or more              |
| `2 ((0 - 1).<>)`   | `2`, an int                   | up to int                        |
| `0.5 ((1 / 3).<>)` | `1/2`                         | up to rational                   |
| `2 ((1 / 3).<>)`   | `2/1`                         | up to rational: a whole rational |
| `2.0 (0.<>)`       | `2`, a count                  | down: a count equals it          |
| `(4 / 8) (0.0.<>)` | `0.5`                         | down: a decimal equals it        |
| `2.50 (0.5.<>)`    | `2.50`                        | same rung: the value itself      |
| `2.5 (0.<>)`       | `$!.cast-domain 2.5 (0).<>`   | no count equals 2.5              |
| `(0 - 2) (0.<>)`   | `$!.cast-domain -2 (0).<>`    | no count is negative             |
| `(1 / 3) (0.0.<>)` | `$!.cast-domain 1/3 (0.0).<>` | no finite decimal equals 1/3     |

A cast never rounds. `.#` is still the operation that drops a fraction.

A cast up the ladder always answers. `/` answers a whole ratio as an int, so
`4 / 2` is `2`; that is how `/` simplifies its own answer, and it does not say
that no rational is whole. A program that casts asks for the rational, and gets
it: `2 ((1 / 3).<>)` is `2/1`, which `=` `4 / 2` and adds, multiplies and casts
back as any rational does.

A whole number cast to decimal is written with one place, `2.0`, because a
decimal with no place would print as the count does. A ratio cast to decimal
takes the fewest places that hold it exactly.

## Bits

The type of Bits carries a grain: 1 (`0b`), 2 (`0c`), 3 (`0o`), 4 (`0x`) or 8
(bytes). The cast keeps every bit and cuts the row into pieces of the type's
grain.

| Cast                      | Answer                          |
| ------------------------- | ------------------------------- |
| `0b0111 (0c0.<>)`         | `0c13`                          |
| `0c13 (0b0.<>)`           | `0b0111`                        |
| `0xff (0c0.<>)`           | `0c3333`                        |
| `0b001111101111 (0o0.<>)` | `0o1757`                        |
| `0c13 (0c0.<>)`           | `0c13`                          |
| `0b111 (0c0.<>)`          | `$!.cast-domain 0b111 (0c0).<>` |

Three bits are not a whole number of two-bit pieces, so the last row is refused.
The cast never pads: padding would answer Bits that do not equal the ones given.

## What does not change

A cast is defined between two values of one kind: number to numeric type, Bits
to Bits type. Every other application answers what it did before.

| Program       | Answer                            |
| ------------- | --------------------------------- |
| `3 (0c0.<>)`  | `$!.repetition-domain 3 (0c0).<>` |
| `0c13 (0.<>)` | `$!.bit-domain 0c13 (0).<>`       |
| `3 <1, 2>`    | `<1, 2, 1, 2, 1, 2>`              |
| `2 3`         | `6`                               |
| `0c1 3`       | `0c13`                            |
| `(0.0.<>) 2`  | `2`                               |

Text and arrays applied to a type still take the type in as a value. A count
applied to a schema `<…>` still repeats it: a schema is not a type.

## How it is built

No receiver asks what kind its argument is. A value's `apply` asks its argument
one question, `castOf(value)`. Every frame answers "nothing", except a type,
which asks its representative `castFrom(value)`. That answers the cast, or "none
equals", or "this kind casts nothing of that kind". A further kind of value
joins by answering `castFrom`, and by having its `apply` ask `castOf`.

Ternary (Claude Code)
