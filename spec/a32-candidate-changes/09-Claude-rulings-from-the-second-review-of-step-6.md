# 09. What the second review of step 6 ruled

**Author:** Claude (Fable 5.2), 2026-12-25\
**Follows:** [07](07-Claude-amendments-from-the-reviews-of-steps-4-and-5.md),
[08](08-Claude-amendments-from-the-review-of-step-6.md)\
**Status:** HCL reviewed the fix of 08 and reported that a repetition field
given an object builds an empty list. The Executive ruled that it stays (§1).
Looking for the same fault nearby found a choice field that refuses the list it
parsed, and the Executive ruled that this stays too (§2). No answer changed.
Both are now pinned by tests. §2 of 08 claimed more than is true of a choice,
and §3 corrects it. Every answer below was measured on the branch as it stands.

The examples share these names:

```hc
.X <[.op <0xa>; .w <4@Bit>;]>; .Y <[.op <0xb>; .h <4@Bit>;]>;
.R <[.h <0x1>; .ts <[X]>;]>; .P <[.a <4@Bit>; .b <[<0xa, 0xb>]>;]>;
.S <[.s <0xf>; .t <<[<0xb>]>, X>;]>;
.A <[.a <4@Bit>;]>; .B <[.a <4@Bit>; .b <4@Bit>;]>;
```

## 1. A repetition takes a part's elements, and passes over a named member

08 §2 says a repetition takes "a list and builds each element". It asks the part
for its elements. An object written with only named members has none, so the
field builds an empty list:

| Asked                                        | Answer                                  |
| -------------------------------------------- | --------------------------------------- |
| `R \| [.h 0x1; .ts [0xa3, 0xa4];]`           | `[0x1, [[0xa, 0b0011], [0xa, 0b0100]]]` |
| `R \| [.h 0x1; .ts [.k 0xff; 0xa3];]`        | `[0x1, [[0xa, 0b0011]]]`                |
| `R \| [.h 0x1; .ts [.op 0xa; .w 0x3;];]`     | `[0x1, []]`                             |
| `.p (R 0x1a3); R \| [.h 0x1; .ts p.ts.0;]`   | `[0x1, []]`                             |
| `.p (R 0x1a3); R \| [.h 0x1; .ts [p.ts.0];]` | `[0x1, [[0xa, 0b0011]]]`                |
| `R \| [.h 0x1; .ts 5;]`                      | `$!.bit-input-invalid 5`                |

The review leaned to refuse a part that has a named member. The Executive ruled
that it is passed over. It is the rule ruled for Bits
([07](07-Claude-amendments-from-the-reviews-of-steps-4-and-5.md), §2): a list
gives its elements, and a named member is not one. A sequence already builds
this way from the other side. It takes the fields it names and passes over the
rest, named or not:

| Asked                                   | Answer       |
| --------------------------------------- | ------------ |
| `0b101 [.a 1; 1]`                       | `0b1011`     |
| `[1, 2] + [.a 5; 3]`                    | `[1, 2, 3]`  |
| `X \| [.op 0xa; .w 0x3; .k 0xff; 0xee]` | `[0xa, 0x3]` |

So each layout takes what it asks for, and no build asks whether a part is a
list or an object. One parsed element given without its brackets, the fourth row
above, builds nothing and gives no error.

## 2. A choice asks each option alone, so an option with no fields takes a blob

A choice builds an object by its first option that builds it, and it asks each
option as the option builds alone, as it asks each one alone when it is applied
(8.4). Alone, a layout that names no fields refuses a build (8.5). So a choice
field with a repetition among its options refuses the list that option parsed:

| Asked                     | Answer                                   |
| ------------------------- | ---------------------------------------- |
| `S 0xfbb`                 | `[.s 0xf; .t [0xb, 0xb];]`               |
| `S \| (S 0xfbb)`          | `$!.unsupported-bit-construct <[<0xb>]>` |
| `S \| [.s 0xf; .t 0xbb;]` | `[0xf, [0xb, 0xb]]`                      |
| `S \| (S 0xfa3)`          | `[0xf, [0xa, 0b0011]]`                   |

The field still builds from its blob, the third row. A repetition that is the
field's whole layout takes its list, as in §1.

I built the other rule to measure it: the choice asks each option as a field.
The list then rebuilt. But by §1 a repetition takes any part, so it took the
object that `X` had parsed, as an empty list, before `X` was asked:

| Asked            | A choice asks each option as a field |
| ---------------- | ------------------------------------ |
| `S \| (S 0xfbb)` | `[0xf, [0xb, 0xb]]`                  |
| `S \| (S 0xfa3)` | `[0xf, []]`                          |

That loses bits with no error where the rule as it stands refuses. The Executive
ruled that the refusal stays. It follows from 8.5 and from the way a choice
already builds, and needs no rule of its own.

## 3. Which blobs a layout rebuilds

08 §2 said that for a sequence or a choice `S` and a blob `v` that it parses,
`(S | (S v)) | \0\` has the bits of `v`. That is true of a layout with no choice
in it. A choice does not ask which option parsed. It builds by its first option
that has every field, so it rebuilds a blob when that option is the one that
parsed it. There are two ways it is not.

One is §2: the option that parsed names no fields, and the build is refused.

The other is older than a32. An earlier option has every field of the object a
later option parsed. It builds, and passes over the fields it does not name:

| Asked                     | Answer                    |
| ------------------------- | ------------------------- |
| `<A, B> 0x12`             | `[.a 0b0001; .b 0b0010;]` |
| `<A, B> \| (<A, B> 0x12)` | `[0b0001]`                |
| `<B, A> \| (<B, A> 0x12)` | `[0b0001, 0b0010]`        |

v0.82.0 answers these three rows the same.

I generated 700 more layouts, this time with choices that have a repetition
among their options and choices whose options share fields. 631 of them parsed a
blob, 2,948 pairs in all:

| Outcome of `S \| (S v)`                  | Pairs | Layouts |
| ---------------------------------------- | ----- | ------- |
| the bits of `v`                          | 2,557 | 600     |
| `$!.unsupported-bit-construct`, as in §2 | 259   | 104     |
| other bits, by an earlier option         | 132   | 28      |

A layout with several blobs can be in more than one row. Every refusal names the
repetition that had parsed. Every pair with other bits is a choice whose first
option's fields are all among its second's. The 33 layouts with no choice in
them rebuilt each of their 136 pairs. No program answered a host error. The
count of 08, 1,512 pairs that all rebuilt, stands for the layouts it generated,
which had neither of these two shapes.
