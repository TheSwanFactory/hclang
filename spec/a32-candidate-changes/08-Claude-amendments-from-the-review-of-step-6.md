# 08. What the review of step 6 amended

**Author:** Claude (Fable 5.2), 2026-12-25\
**Follows:** [02](02-HCL-rulings-and-sequence.md),
[04](04-Claude-corrections-from-step-6.md),
[07](07-Claude-amendments-from-the-reviews-of-steps-4-and-5.md)\
**Status:** HCL reviewed step 6 (#670) and found one fault, which is fixed here
with tests that failed first. The fix also answers the first of the two
questions 04 left open, and §5 of 04 is amended by it. The second question was
ruled in the review of #669
([07](07-Claude-amendments-from-the-reviews-of-steps-4-and-5.md), §5). Every
answer below was measured: "before" on the branch as it was reviewed, and "now"
on the branch as it stands.

The examples share these names:

```hc
.X <[.op <0xa>; .w <4@Bit>;]>; .Y <[.op <0xb>; .h <4@Bit>;]>;
.H <[.h <0x1>; .t <X>;]>; .R <[.h <0x1>; .ts <[X]>;]>;
.P <[.a <4@Bit>; .b <[<0xa, 0xb>]>;]>; .C <[.c <X, Y>; .d <4@Bit>;]>;
```

## 1. The fault: a nested build lost its bits

04 §5 gave a nested field "what it parsed", so a nested sequence was built into
an object. A named member gives Bits nothing
([07](07-Claude-amendments-from-the-reviews-of-steps-4-and-5.md), §2). So when
the build was joined, the nested field's bits went with no error:

| Asked                                             | Before                         | Now                                     |
| ------------------------------------------------- | ------------------------------ | --------------------------------------- |
| `H \| [.h 0x1; .t 0xa3;]`                         | `[0x1, [.op 0xa; .w 0b0011;]]` | `[0x1, [0xa, 0b0011]]`                  |
| `(H \| [.h 0x1; .t 0xa3;]) \| \0\`                | `0x1`                          | `0b000110100011`                        |
| `((H \| [.h 0x1; .t 0xa3;]) \| \0\) = 0x1a3`      | `()`                           | `<>`                                    |
| `R \| [.h 0x1; .ts 0xa3a4;]`                      | a list of two objects          | `[0x1, [[0xa, 0b0011], [0xa, 0b0100]]]` |
| `((R \| [.h 0x1; .ts 0xa3a4;]) \| \0\) = 0x1a3a4` | `()`                           | `<>`                                    |
| `C \| [.c 0xb3; .d 0x1;]`                         | `[[.op 0xb; .h 0b0011;], 0x1]` | `[[0xb, 0b0011], 0x1]`                  |

**A build answers bits alone, a list at every depth.** A nested sequence or
repetition answers the list of its bits. A join has the finest grain of its
parts, so the second row prints in binary; it has the bits of `0x1a3`.

## 2. A field takes what its layout parsed

04 §5 said "a field is built from bits, and only from bits", and asked whether a
nested field should rebuild from what it parsed. The review answered yes: the
reason the Executive agreed to for 8.7 is that a layout should rebuild what it
parsed, and the example he was given had a repetition inside. So a sequence or a
choice takes an object and builds it by its own rule, and a repetition takes a
list and builds each element as its layout builds a field.

| Asked                                         | Before                                       | Now                    |
| --------------------------------------------- | -------------------------------------------- | ---------------------- |
| `H \| (H 0x1a3)`                              | `$!.bit-input-invalid [.op 0xa; .w 0b0011;]` | `[0x1, [0xa, 0b0011]]` |
| `P \| (P 0x1ab)`                              | `$!.bit-input-invalid [0xa, 0xb]`            | `[0b0001, [0xa, 0xb]]` |
| `P \| [.a 0x1; .b [0xa, 0xb];]`               | `$!.bit-input-invalid [0xa, 0xb]`            | `[0x1, [0xa, 0xb]]`    |
| `H \| [.h 0b0001; .t [.op 0b1010; .w 0x3;];]` | `$!.bit-input-invalid [.op 0b1010; .w 0x3;]` | `[0x1, [0xa, 0x3]]`    |
| `R \| [.h 0x1; .ts [];]`                      | `$!.bit-input-invalid []`                    | `[0x1, []]`            |

A nested object is built as its layout builds it alone. So a literal answers as
it was declared and a width as the object spelled it, in the fourth row as at
the top.

**For a sequence or a choice `S` and a blob `v` that it parses,
`(S | (S v)) | \0\` has the bits of `v`.** A test pins it for thirteen layouts.
I also generated 400 layouts, each with blobs it parses: 1,512 pairs over 254
layouts parsed, and every one was rebuilt. Parsing and membership did not
change: 19,120 programs answer the same before and now.

## 3. What is refused, and by what

A nested object is refused as its layout refuses it alone. What is neither a
blob nor what the layout parses is refused as input, as before:

| Asked                              | Before                              | Now                      |
| ---------------------------------- | ----------------------------------- | ------------------------ |
| `H \| [.h 0x1; .t [.op 0xa;];]`    | `$!.bit-input-invalid [.op 0xa;]`   | `$!.property-missing .w` |
| `H \| [.h 0x1; .t 5;]`             | `$!.bit-input-invalid 5`            | the same                 |
| `X \| [.op 0xa; .w [0b00, 0b11];]` | `$!.bit-input-invalid [0b00, 0b11]` | the same                 |

## 4. A layout with no fields still refuses a build alone

8.5 is not changed. A repetition takes a list as a field, and alone it names no
fields and refuses, as a width does:

| Asked                                 | Answer                                     |
| ------------------------------------- | ------------------------------------------ |
| `<[<8@Bit>]> \| [0x12, 0x34]`         | `$!.unsupported-bit-construct <[<8@Bit>]>` |
| `<[<8@Bit>]> \| (<[<8@Bit>]> 0x1234)` | `$!.unsupported-bit-construct <[<8@Bit>]>` |

So the property of §2 holds for a layout that builds alone, a sequence or a
choice of sequences, and not for a repetition or a width alone.

## 5. One owner

`BitLayout.buildField` builds one field. It answers a `BitBuild`: what a match
would capture there, which the fields after it read, and the bits. A layout that
captures bits takes a blob and matches it whole, as 8.7 rules. A sequence, a
choice and a repetition also take what they parse. `construct` answers the bits
of `build`. So "the capture is what the match answers" (04 §5) still holds for
the capture, and the build answers the bits.

## 6. Written down, and not changed: a recursive layout with choices

A closure may answer any layout (8.6), so a layout can hold itself, and a choice
inside one tries again from the same place. The review measured the time such a
layout takes to refuse. With
`.Q <[.a <1@Bit>; .b {<Q, <1@Bit>>}; .c {<Q, <1@Bit>>};]>`, a blob of 24 bits
takes 0.1 s here and one of 30 bits 0.65 s, and the review saw more than 60 s at
60 bits. The time doubles with about every two bits. The parse ends, and it
takes a layout written this way. If it matters later, a limit on the steps of
one parse would answer an error in place of a wait.
