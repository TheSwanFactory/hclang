# 12. A choice builds by an option that names every field

**Author:** Claude (Fable 5.2), 2026-12-25\
**Follows:** [09](09-Claude-rulings-from-the-second-review-of-step-6.md)\
**Status:** Ruled by the Executive and built. 09 §3 recorded that a choice does
not always rebuild the blob it parses, and that one of the two ways is older
than a32. This record closes that one. Every answer below was measured:
"v0.83.3" on the release, and "now" on the branch as it stands.

## 1. What was wrong

A choice applied alone parses by the one option that matches the whole blob. It
built by its first option that has every field. A sequence passes over a field
it does not name. So an earlier option that has the fields of a later one, and
fewer, built what the later one parsed, and dropped the rest with no error.

With `.A <[.a <4@Bit>;]>` and `.B <[.a <4@Bit>; .b <4@Bit>;]>`:

| Asked                     | v0.83.3                   | Now                |
| ------------------------- | ------------------------- | ------------------ |
| `<A, B> 0x12`             | `[.a 0b0001; .b 0b0010;]` | same               |
| `<A, B> \| (<A, B> 0x12)` | `[0b0001]`                | `[0b0001, 0b0010]` |
| `<B, A> \| (<B, A> 0x12)` | `[0b0001, 0b0010]`        | same               |
| `<A, B> \| (<A, B> 0x1)`  | `[0b0001]`                | same               |

Writing the wider option first was the way round it.

## 2. The rule

A choice asks first the options that name every field the object holds, and then
the others, each in the order written. The first that builds answers.

The reason is the one a32/04 gave for the parse. A parse is the one whole match,
the one that uses every bit. A build that passes over no field is the one that
uses every field, and so the one that undoes that parse.

"Holds" is the object's own named members. A sequence names its captures. A
choice names every field that one of its options does. A layout that names no
fields, a width or a repetition, names every field of a value that holds none.

The Executive ruled it on the measurements of §4, in place of two others:

- **Refuse a build that more than one option could make.** It also ends the
  loss, but it refuses objects that build today, and it needs a rule for which
  builds count as the same across nested choices.
- **Leave it, and say to write the wider option first.** The loss stays, with no
  error to say so.

## 3. What does not change

The rule orders the options and changes nothing else.

| Asked                                                | v0.83.3 and now          | Why                                                       |
| ---------------------------------------------------- | ------------------------ | --------------------------------------------------------- |
| `<A, B> \| [.a 0x1; .b 0x2; .zz 0x3;]`               | `[0x1]`                  | no option names `.zz`, so none is asked ahead             |
| `<A, B> \| [.a 0x1; .b 0x123;]`                      | `[0x1]`                  | `B` is asked first, refuses the width, and `A` builds     |
| `<A> \| [.a 0x1; .b 0x2;]`                           | `[0x1]`                  | a choice of one option is that option                     |
| `A \| [.a 0x1; .b 0x2;]`                             | `[0x1]`                  | a sequence passes over a field it does not name           |
| `<A, W> \| (<A, W> 0x12)`, with `.W <[.a <8@Bit>;]>` | `[0b00010010]`           | both name `.a`, and the first that takes the width builds |
| `<A, B> \| [.b 0x2;]`                                | `$!.property-missing .a` |                                                           |

The reason a refused build gives is still the first refusal as the options are
written, and not as they are asked. With `.Q <[.a <8@Bit>; .b <4@Bit>;]>`,
`<A, Q> | [.a 0x123; .b 0x2;]` is `$!.unconsumed-bits .a 8`, which is `A`'s, and
`<Q, A>` gives `Q`'s, `$!.unconsumed-bits .a 4`.

An object written by hand is built by the same rule, so one answer does change
there: `<A, B> | [.a 0x1; .b 0x2;]` was `[0x1]` and is `[0x1, 0x2]`.

The rule holds wherever a choice builds an object: as an option of another
choice, as a field, and as the element of a repetition.

| Asked                                                                                | v0.83.3          | Now                   |
| ------------------------------------------------------------------------------------ | ---------------- | --------------------- |
| `<C, <A, B>> \| (<C, <A, B>> 0x12)`, with `.C <[.c <12@Bit>;]>`                      | `[0b0001]`       | `[0b0001, 0b0010]`    |
| `S \| [.h 0xf; .t [.a 0x1; .b 0x2;];]`, with `.S <[.h <4@Bit>; .t <A, B>;]>`         | `[0xf, [0x1]]`   | `[0xf, [0x1, 0x2]]`   |
| `R \| [.h 0xf; .ts [[.a 0x1; .b 0x2;]];]`, with `.R <[.h <4@Bit>; .ts <[<A, B>]>;]>` | `[0xf, [[0x1]]]` | `[0xf, [[0x1, 0x2]]]` |

A choice inside a layout still parses by its first option that matches at the
cursor, so `S 0xf12` is `$!.unconsumed-bits 4` as it was: there the wider option
is written first to parse at all.

## 4. What was measured

The 700 layouts of 09 §3, 3,296 programs of the form `S | (S v)`:

| Outcome of `S \| (S v)`                         | v0.83.3 | Now   |
| ----------------------------------------------- | ------- | ----- |
| rebuilt: the bits of `v`                        | 2,557   | 2,689 |
| other bits                                      | 132     | 0     |
| refused, `$!.unsupported-bit-construct` (09 §2) | 259     | 259   |
| `v` is not parsed into an object                | 348     | 348   |

132 answers differ, and each is a pair that built other bits and now rebuilds
`v`. No other answer in the 3,296 changes.

What the corpus holds: 223 of its layouts are a choice of two sequences. The
options' names are apart in 81, share some in 22, are the first's within the
second's in 58, the second's within the first's in 61, and are the same in 1.
The 132 are in 28 of the 58. What it does not hold is an object written by hand.
The rows of §3 have one, and one more choice of two options with the same names.

09 §3 stands as a record of v0.83.0. Of its two ways a choice does not rebuild a
blob, the first remains: the option that parsed names no fields, and the build
is refused.
