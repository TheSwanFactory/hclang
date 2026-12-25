# 04. Corrections to 01, found by building step 6

**Author:** Claude (Fable 5.2), 2026-12-25\
**Follows:** [01](01-Claude-candidate-changes.md),
[02](02-HCL-rulings-and-sequence.md),
[03](03-Claude-corrections-from-steps-4-and-5.md)\
**Status:** Step 6 of 02's sequence is built: 8.9, 8.3, 8.4, 8.5, 8.7 and 8.6.
Each is built as ruled. This record says what the rulings did not: what 01 left
out of a change's cost (§1, §2, §5), what one change does to an answer step 2
pinned (§3), and where a change stops (§1, §5). Every answer below was measured,
on the branch of step 5 for "before" and of step 6 for "now".

The six changes are one change to the code. A layout has one whole match, the
blob from start to end against the layout. A layout applied alone asks it, a
choice asks it of each option, and a build asks it of each field. So 8.4 and 8.7
are the same rule read at two places, and 8.5 and 8.6 are what is left when a
sequence no longer sizes any capture itself.

## 1. 8.9: where a refusal is answered, and what a width is

01: "what the compiler can see is refused where the schema is written, and a bad
width is always `$!.bit-width`."

| Program                                               | Before                                  | Now                                            |
| ----------------------------------------------------- | --------------------------------------- | ---------------------------------------------- |
| `.S <1.5@Bit>; [0b11 ~ S, S 0b11]`                    | `[(), $!.unsupported-schema-match]`     | `$!.bit-width 1.5`, and `S` is not bound       |
| `.S <[.x <1@Bit>; .x <1@Bit>;]>; [0b11 ~ S, S 0b11]`  | `[(), $!.duplicate-capture-name .x]`    | `$!.duplicate-capture-name .x`, and no `S`     |
| `.S <[.r <[@Bit]>; .x <1@Bit>;]>; [0b11 ~ S, S 0b11]` | `[(), $!.invalid-remainder-position …]` | `$!.invalid-remainder-position .r`, and no `S` |
| `[0x11 ~ <[.a <4@Bit>; .b <5>;]>]`                    | `[()]`                                  | `[$!.invalid-bit-capture .b]`                  |
| `<1.0@Bit> 0b1`                                       | `$!.unsupported-schema-match`           | `$!.bit-width 1.0`                             |
| `.h [.n 4;]; <h.n@Bit> 0xa`                           | `$!.unsupported-schema-match`           | `0xa`                                          |
| `<[.a <4@Bit>; .b {5};]> 0x2f`, a deferred capture    | `$!.invalid-bit-capture .b`             | the same, and still when applied               |

Three things follow that 01 does not say.

**A membership test answers the refusal.** A schema that is refused where it is
written is an error, so a test against it is that error and no longer a silent
no. That is the point of the change, and it reaches every test that was written
against a layout in place: the fourth row.

**A width is what the terms before the unit come to.** `1.5` is written as two
terms, so `<1.5@Bit>` was no width at all, and could not be refused as one. The
compiler now evaluates every term before the unit as one expression. A path such
as `<h.n@Bit>` is a width for the same reason, where only a single name or a
group was one before. `<2 8@Bit>` is unchanged: the parser reads it as `2`
applied to `8 @Bit`, which spells no width.

**A whole number written as a decimal is still refused.** A decimal is not cast
to a count anywhere an operator wants one, as the review of step 5 ruled
([07](07-Claude-amendments-from-the-reviews-of-steps-4-and-5.md), §5), and a
test pins that a width "requires exact safe integers". So `<1.0@Bit>` is refused
as it was, under the new name.

The refusals a compiled schema carried to its first use are gone, with the text
`UnsupportedSchemaMatcher` took for them. It keeps its one reason, for a schema
that mixes names with values. That schema is outside section 8 and is unchanged:
`.S <1, .x>` binds, `1 ~ S` is nil, and `S [.x 1;]` is
`$!.unsupported-schema-match`.

## 2. 8.3: the deep look stays in one place

01: "A schema is taken for bit syntax when `@Bit` appears at any depth, and then
refused."

The refusal now reads only the schema's own terms. A schema or a closure it
holds has terms of its own, and they are read when it is, so both programs of 01
answer as their named forms do, and the printed form reads back.

The look at any depth stays where it decides something else: whether a list of
named captures is a bit layout at all, or an ordinary enumeration. The test 01
names, for a repetition whose element fails to compile, reaches its reason
another way: an element written as a schema that evaluates to an error refuses
the repetition with it.

## 3. 8.3 and 8.9: a refused candidate refuses the schema that holds it

| Program                                   | Before                        | Now              |
| ----------------------------------------- | ----------------------------- | ---------------- |
| `<<0@Bit>, <8@Bit>> 0x12`                 | `$!.unsupported-schema-match` | `$!.bit-width 0` |
| `<[.a <<\0\>, <0xa>>; .b <4@Bit>;]> 0xa1` | `[.a 0xa; .b 0b0001;]`        | `$!.bit-width 0` |

The second row reverses a test step 2 added: "a literal of no bits is a failed
option of a choice, so a later one is tried". 02 says of the empty literal that
"step 6 moves the refusal to where the layout is written", and a choice that
lists a layout which cannot be is written with it. Outside a layout the same
schema lists two values and admits both, as before.

## 4. 8.4 and 8.5: as tabled

The three answers of a one-width choice are those of 01's table. Membership asks
the match and never the builder, so `5 ~ <B>` is nil as it was.

Every layout answers a build. One that names no fields refuses, and that is the
answer for a reduction into anything, an object or not:

| Program                 | Before                        | Now                                    |
| ----------------------- | ----------------------------- | -------------------------------------- |
| `<8@Bit> \| [.a 0x12;]` | `[.a 0x12; (8 @Bit)]`         | `$!.unsupported-bit-construct <8@Bit>` |
| `<8@Bit> \| 0x12`       | `$!.bit-domain 0x12 (8 @Bit)` | `$!.unsupported-bit-construct <8@Bit>` |

## 5. 8.7: the width's refusal changes too, and a build stops at bits

01 names two costs: "the documented refusal, and the spelling a built literal
answers." There is a third. A width was one of "the three field checks building
has of its own", and its refusal went with it:

| Program, with `.X <[.op <0xa>; .w <4@Bit>;]>`              | Before                            | Now                            |
| ---------------------------------------------------------- | --------------------------------- | ------------------------------ |
| `X \| [.op 0b1010; .w 0b0011;]`                            | `[0b1010, 0b0011]`                | `[0xa, 0b0011]`                |
| `X \| [.op 0xa; .w 0b011;]`                                | `$!.bit-width 4`                  | `$!.insufficient-bits .w 0`    |
| `X \| [.op 0xa; .w 0b00011;]`                              | `$!.bit-width 4`                  | `$!.unconsumed-bits .w 1`      |
| `<[.a <4@Bit>; .b <[<0xa, 0xb>]>;]> \| [.a 0x1; .b 0xab;]` | `$!.unsupported-bit-construct .b` | `[0x1, [0xa, 0xb]]`            |
| `<[.a <4@Bit>; .x <X>;]> \| [.a 0x1; .x 0xa3;]`            | `$!.unsupported-bit-construct .x` | `[0x1, [.op 0xa; .w 0b0011;]]` |

The refusal is the one the field's layout gives when it is applied alone to that
blob, with the field's name where the layout's own stood. `hc/BitScheme.hc`
claimed `$!.bit-width 12` for a short immediate; it claims
`$!.insufficient-bits .imm11-0 0`.

**The capture is what the match answers.** That is the rule that gives a literal
its declared spelling. It gives a nested layout what it parsed, so the capture
of a nested sequence is an object, and a capture list that holds one is not
joined by applying its elements in turn.

**A field is built from bits, and only from bits.** The ruling's reason is that
"a layout should rebuild what it parsed". That holds for a layout of widths and
literals: `X | (X 0xa3)` is `[0xa, 0b0011]`. A nested field parses to a list or
an object, which holds no bits to match, so the layout does not rebuild what it
parsed there:

| Program, with `.P <[.a <4@Bit>; .b <[<0xa, 0xb>]>;]>` | Before                            | Now                               |
| ----------------------------------------------------- | --------------------------------- | --------------------------------- |
| `P \| [.a 0x1; .b 0xab;]`                             | `$!.unsupported-bit-construct .b` | `[0x1, [0xa, 0xb]]`               |
| `P \| (P 0x1ab)`                                      | `$!.unsupported-bit-construct .b` | `$!.bit-input-invalid [0xa, 0xb]` |

## 6. 8.6: a deferred capture is a layout

A sequence kept two kinds of capture, one it sized itself and one a layout
matched. It keeps one. A capture written as a closure is a layout that asks the
closure, at each match and each build, for the layout to use. So what a written
capture is refused for where it is written, a deferred one is refused for when
it answers, under the same names: `$!.invalid-bit-capture` for what is no
layout, and `$!.invalid-remainder-position` for a remainder or a repetition that
is not last.

| Program                                                | Before                      | Now                         |
| ------------------------------------------------------ | --------------------------- | --------------------------- |
| `<[.a <4@Bit>; .b {<[<4@Bit>]>};]> 0x2f`               | `$!.invalid-bit-capture .b` | `[.a 0b0010; .b [0b1111];]` |
| `<[.a <4@Bit>; .b {<0xf>};]> 0x2f`                     | `$!.invalid-bit-capture .b` | `[.a 0b0010; .b 0xf;]`      |
| `<[.t <4@Bit>; .v {<t>};]> 0xaa`                       | `$!.invalid-bit-capture .v` | `[.t 0b1010; .v 0b1010;]`   |
| `<[.a <4@Bit>; .b {<a@Bit>};]> \| [.a 0x2; .b 0b111;]` | `$!.bit-width 2`            | `$!.unconsumed-bits .b 1`   |

The third row is new: a deferred capture may answer a literal made from an
earlier capture, so a layout can say that one field repeats another.
