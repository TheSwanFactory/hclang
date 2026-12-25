# 01. Candidate changes in behavior

**Author:** Claude (Claude Code), 2026-12-25\
**Status:** Candidates, each for Ernie to rule on. None is built. Every answer
shown was measured with `execute`, on v0.79.1 (`25e93d8e`) or on #664, which
answers as v0.79.1 does. A row that was only read says so, and §10 was measured
by another harness.

Five of the candidates are faults, and need no ruling but a yes: 9.1, a claim
that answers `<>` and is false; 8.1 and 9.3, a name's handle that is not
transparent; 8.2, an Invariant passed over; and 6.3, CR LF.

The job, in Ernie's words:

> add a spec folder enumerating Potential CHANGES in behavior that could either
> a. increase consistency, or b. Simplify implementation

The candidates came out of the whole-codebase review (#662) and the structural
pass after it (#664). Each one says what HC answers today, the reason I found
for it, the change, what the change costs, and my lean. **(a)** marks a gain in
consistency and **(b)** code that could go. §11 lists what looked odd, has a
recorded reason, and is not a candidate.

## 0. Ruled, and not built

HCL ruled three faults in the review of #662, and they are now issue #663. The
third was amended on 2026-12-25, at Ernie's request. They are listed so nothing
below is read as asking them again.

| Ruling                                                               | Today                | Ruled                 |
| -------------------------------------------------------------------- | -------------------- | --------------------- |
| `&\|` refuses an answer of more than 1,000,000 elements              | the process can die  | an error naming `&\|` |
| An integer applied to Bits repeats them, as it repeats text          | `3 0b101` is `0b101` | `0b101101101`         |
| Bits take in what has bits: Bits, text, a list, a Count as one piece | `0b101 “a”` is `“a”` | `0b10101100001`       |
| Bits refuse the rest                                                 | `0b101 1.5` is `1.5` | `$!.bit-domain`       |

## 1. Errors

### 1.1 An error names the host class (a)

About twenty errors carry the name of the TypeScript class of an operand.
`doc/GRAMMAR.md` documents it for ordering:
"`$!.numeric-domain <op> <LeftClass>
<RightClass>`". The playground is built
with `--minify`, which renames classes (#513 fixed the tests that compared
`className()`, not the text). So one program prints three different errors:

| Program          | CLI and library                                       | Minified, as the playground is   |
| ---------------- | ----------------------------------------------------- | -------------------------------- |
| `2 .< “a”`       | `$!.numeric-domain < FrameCount FrameString`          | `$!.numeric-domain < n n`        |
| `(3 - 1) .< “a”` | `$!.numeric-domain < FrameInt FrameString`            | `$!.numeric-domain < n n`        |
| `1.5 “c”`        | `$!.repetition-domain FrameDecimal`                   | `$!.repetition-domain n`         |
| `)`              | `$!.parse-unmatched-structure FrameGroup`             | `$!.parse-unmatched-structure G` |
| `(1 ]`           | `$!.parse-mismatched-structure FrameArray FrameGroup` | `… n G`                          |

The second row differs from the first only in how the `2` was made. So two equal
numbers give two unequal errors:

```hc
; (-(-1)) = 1
# <>
; [1 +^ 1, (-(-1)) +^ (-(-1))]
# [$!.bit-domain +^ FrameCount FrameCount, $!.bit-domain +^ FrameInt FrameInt]
```

The sweep of `evaluate.claims.test.ts` meets this at seed 101, one seed in the
61 tried: a claim that `_` and `-(-_)` answer alike is settled `<>`, and a call
then differs in the class an error names. The sweep is seeded with 31, and a new
case, which `lib/frames/CLAUDE.md` asks of every new rule, moves its stream.

- **Change:** an error carries the operands as they print, as
  `$!.type-error <1, 2> 3`, `$!.repetition-count -2` and `$!.bounds-exceeded .9`
  already do: `$!.numeric-domain < 2 “a”`. HC has no names for kinds to use
  instead; a runtime type prints by example, `(2).<>`.
- **Cost:** the text of about twenty errors changes, and the tests and testdocs
  that pin them. A handler is unaffected: it matches the reason, and the reason
  stays.
- **Lean:** do it. The playground already prints something else.

### 1.2 A missing name is reported with a host key (a, b)

| Program      | Answers                                     |
| ------------ | ------------------------------------------- |
| `nosuch`     | `$!.name-missing “$:FrameArray.960.nosuch”` |
| `5 .x`       | `$!.name-missing “$:FrameCount.1087.x”`     |
| `[1, 2] .5`  | `$!.name-missing “$:FrameArray.955.5”`      |
| `@nowhere 5` | `$!.name-missing “nowhere”`                 |

The key is the host class of the frame asked, a counter of every frame made so
far in the process, and the name. So the same program prints a different number
after another program, and `$:n.87.nosuch` in the playground. The documents
write it as `$!.name-missing ...`. The fourth row already names only the name.

- **Change:** `$!.name-missing .nosuch`, the name as a name, as
  `$!.not-mutable .x` and `$!.bounds-exceeded .9` are written.
- **Code that goes:** the key each of the eight `FrameNote.key` calls builds
  from a frame's id.
- **Cost:** every pinned `name-missing` text. Which frame was asked is no longer
  in the message; nothing in HC can read it today.
- **Lean:** do it, with 1.1.

### 1.3 Five failures do not begin with `$!` (a)

`doc/GRAMMAR.md`: "Every printed error begins with its namespace."

| Program         | Answers                                           |
| --------------- | ------------------------------------------------- |
| `$c`            | `invalid dollar form: $c`                         |
| `0b`            | `blob literal needs a digit: 0b`                  |
| `'unterminated` | `unterminated resource identifier: 'unterminated` |
| `“abc`          | `unterminated FrameString: “abc`                  |
| `.Pi 3; .Pi 4`  | `$error{$is-constant .Pi}`                        |

The first four are lexical. The structural ones beside them are already
`$!.parse-unmatched-structure` and `$!.parse-unclosed-structure`. The fifth is
an older spelling. A handler catches it but cannot read or match its reason:

```hc
; .f {.Pi 3; .Pi 4}; (f ()) $! {$#.#}
# “”
; .g {1 / 0}; (g ()) $! {$#.#}
# “division-by-zero”
```

- **Change:** `$!.is-constant .Pi`, and a `$!.lex-…` reason for each of the four
  (`$!.lex-dollar-form $c`, `$!.lex-unterminated “abc`).
- **Cost:** five texts, and the CLI line `HCEval.finish.failed: …` that prints
  them.
- **Lean:** do it. The fifth is a fault today.

### 1.4 An operator waiting for its right operand prints as a host id (a)

| Program         | Answers                           |
| --------------- | --------------------------------- |
| `1 +`           | `$:FrameCurry.66.+`               |
| `.f (1 +); f 2` | `.f $:FrameCurry.222.+;` then `3` |
| `(1 +) = (1 +)` | `()`                              |

`(1 +)` is a value and works: `f 2` is `3`. Its printed form does not read back
(`$:F…` is an invalid dollar form), carries the same counter as 1.2, and is
`$:Ae.484.+` in the playground. `lib/frames/CLAUDE.md` says a printed value
always reads back.

- **Change:** it prints as it is written, `(1 +)`. Whether two of them are equal
  is a second question; they are not today.
- **Cost:** one `toString`, and any test that pins the id.
- **Lean:** print `(1 +)`. Leave equality.

## 2. A number as a count

### 2.1 Three rules for what counts (a, b)

Six operations want a count. They do not agree on which numbers are one:

| Asked with                    | `2` | `3 - 1` | `4 / 2` | `2.0`   | `2.5`   | `0 - 2` |
| ----------------------------- | --- | ------- | ------- | ------- | ------- | ------- |
| repeat, `n “ab”`              | yes | yes     | yes     | refused | refused | refused |
| read, `n & {_}`               | yes | yes     | yes     | yes     | as 2    | as 2    |
| deal, `[1, 2, 3, 4] / n`      | yes | refused | refused | refused | refused | refused |
| key offset, `xs (.0 + n)`     | yes | refused | refused | refused | refused | refused |
| declared size, `.# {n}`       | yes | refused | refused | refused | refused | refused |
| the Count type, `n ~ <2 .<>>` | yes | no      | no      | no      | no      | no      |

So `xs / (n - 1)` never deals, whatever `n` is, and the refusal is
`$!.division-domain /`, which does not say why. The conversion is `.#`:
`xs / ((n - 1) .#)` deals.

Each row has a ruling of its own:

- **The type** is ruled by a08 (#410): "Narrowing is refused, whatever the
  value. The Count type rejects `5 - 3`."
- **Reading** is ruled by a28/11a item 2: signs and fractions follow `.#`. And
  a28/11 E2: "The value decides, not its class."
- **A key offset** is ruled by a21/22: "only a Count is an offset", written
  about a negative Integer. `.0 + (2 - 1)` was not among its cases.
- **Dealing, a declared size and repetition** follow the code: three
  `instanceof FrameCount` tests, and an integer test in `FrameInt.repeat`.

The two types also print alike and compare equal while admitting different
values:

```hc
; [(3 - 1) .<>, 2 .<>]
# [(2).<>, (2).<>]
; ((3 - 1) .<>) = (2 .<>)
# <>
; [(0 - 1) ~ ((3 - 1) .<>), (0 - 1) ~ (2 .<>)]
# [<>, ()]
```

- **Change, the smaller one:** where an operator wants a count, the value
  decides: a nonnegative whole number deals, offsets a key and declares a size,
  as it already repeats. The Count type stays as a08 ruled it. Then `2.0 “ab”`
  repeats too, since `2.0 = 2`.
- **Change, the larger one:** `-` and `/` answer a Count when the result is one,
  so `3 - 1` is the Count `2` everywhere and the two types stop printing alike.
  This reverses a08's "the rung that holds their result whatever its sign".
- **Code that goes:** the ten `instanceof FrameCount` tests in `lib/`, for one
  question asked of the value.
- **Cost:** the smaller change only turns refusals into answers. The larger one
  changes what `(5 - 3) ~ <2 .<>>` answers.
- **Lean:** the smaller one.

### 2.2 An integer applied to what it cannot repeat answers the argument (a)

| Program          | Answers                              |
| ---------------- | ------------------------------------ |
| `3 “ab”`         | `“ababab”`                           |
| `3 [1]`          | `[1, 1, 1]`                          |
| `3 {_ + 1}`      | `{ _ + 1 }`                          |
| `3 <>`           | `<>`                                 |
| `1.5 {_ + 1}`    | `$!.repetition-domain FrameDecimal`  |
| `%PT1S% {_ + 1}` | `$!.repetition-domain FrameDuration` |

The count is dropped with no error. It is the gap ruled for Bits in #663, one
receiver over. Repetition is a fold of application from nil (`FrameInt.repeat`),
and a closure or `<>` applied to itself answers itself.

- **Change:** an integer applied to what does not repeat is
  `$!.repetition-domain`, as a decimal already answers.
- **Cost:** `3 {…}` and `3 <>` become errors. I found no test or bundled file
  that uses either.
- **Lean:** do it, with the Bits ruling.

### 2.3 Zero repetitions of text is nil (a)

| Program  | Answers | Is it nil? |
| -------- | ------- | ---------- |
| `0 [1]`  | `[]`    | no         |
| `0 “ab”` | `()`    | yes        |
| `“”`     | `“”`    | no         |

An aggregate concatenates and answers its empty self (v0.22.0). Text is folded
from nil and answers the nil it started from.

- **Change:** `0 “ab”` is `“”`.
- **Reason to leave it:** Bits have no empty spelling (`0b` is refused), and the
  ruling in #663 has `0` answer `()` for Bits, "as `0 “ab”` does". Changing text
  would part the two.
- **Lean:** leave it, unless Bits get an empty spelling.

## 3. Nil as a receiver

### 3.1 A dotted operator on nil declares a name (a, b)

`doc/GRAMMAR.md`: "The dotted spellings dispatch exactly as the bare ones, on
every receiver." On nil they do not:

| Bare       | Answers                        | Dotted      | Answers                       |
| ---------- | ------------------------------ | ----------- | ----------------------------- |
| `() + 1`   | `1`                            | `() .+ 1`   | binds `.+ 1;` and answers `1` |
| `() - 1`   | `$!.flop-domain -`             | `() .- 1`   | binds `.- 1;` and answers `1` |
| `() * 2`   | `$!.occurrence-product-domain` | `() .* 2`   | binds `.* 2;` and answers `2` |
| `() & {_}` | `[()]`                         | `() .& {_}` | binds `.& { _ };`             |
|            |                                | `() .< 1`   | binds `.< 1;` and answers `1` |

Ordering has only the dotted spelling, so `() .< 1` is true and leaves a name
`<` behind, where `1 .< 1` is nil.

Nil answers whatever is applied to it, and a dotted operator arrives as a name.
`Frame.call` already carves two exceptions out of that for nil: the size
operators `.#` to `.####`, and `.!`.

- **Change:** nil looks a dotted operator up as every other receiver does.
- **Code that goes:** the two exceptions in `Frame.call`, with
  `Frame.isBooleanNegation`, which exists only to recognize `.!` there.
- **Cost:** `() .name` for a name that is an operator stops answering the name.
  `() .x` for any other name is unchanged.
- **Lean:** do it.

## 4. Ordering

### 4.1 Bits and bytes do not order (a)

| Program        | Answers                                   |
| -------------- | ----------------------------------------- |
| `“a” .< “ab”`  | `<>`                                      |
| `0b01 .< 0b10` | `$!.numeric-domain < FrameBits FrameBits` |
| `\1\a .< \1\b` | `$!.numeric-domain < FrameBits FrameBits` |

Text orders by code point, a proper prefix first. The rulings of #663 settle
Bits by what text and a list already do.

- **Change:** two Bits of one grain order place by place, a proper prefix first.
- **Cost:** two refusals become answers.
- **Lean:** do it for Bits. A list is a different question and I would leave it.

## 5. Limits

### 5.1 Each operator that multiplies sizes has its own limit and its own error (a, b)

| Program                             | Answers                       |
| ----------------------------------- | ----------------------------- |
| `(70000 [1]) .#`                    | `70000`                       |
| `(70000 “a”) .#`                    | `$!.repetition-limit 65536`   |
| `(1000001 [1]) .#`                  | `$!.repetition-size 1000000`  |
| `((500 & {_}) &\|& (500 & {_})) .#` | `250000`                      |
| `((600 & {_}) &\|& (600 & {_})) .#` | `$!.cart-product-budget &\|&` |

A list may be repeated 70,000 times and a text may not. The limits, read from
the constants:

| Operation                        | Limit                  | Error                         |
| -------------------------------- | ---------------------- | ----------------------------- |
| repeat by application, the count | 65,536                 | `$!.repetition-limit 65536`   |
| repeat, the text made            | 1,000,000 UTF-16 units | `$!.repetition-size 1000000`  |
| repeat a list, the elements made | 1,000,000              | `$!.repetition-size 1000000`  |
| read a number's positions        | 1,000,000              | `$!.repetition-size 1000000`  |
| `&\|&`                           | 262,144 pairs          | `$!.cart-product-budget &\|&` |
| joint product                    | 262,144 nodes          | `$!.joint-product-budget`     |
| weighted path                    | 262,144 nodes          | `$!.weighted-path-budget`     |
| `&\|`                            | none                   | ruled in #663: 1,000,000      |

- **Change:** one limit on the elements an operator may answer, and one error
  that names the operator, `$!.size-budget &|&`.
- **Code that goes:** five constants and five error names, for one of each.
- **Cost:** `&|&` could answer about four times more than today, and a text
  could be repeated more than 65,536 times. A handler that matches
  `<$!.cart-product-budget>` must change.
- **Lean:** do it when the `&|` ruling is built, since that ruling picks the
  number.

## 6. Names and spelling

### 6.1 A name spelled with slashes is a pattern (b)

A binding whose whole name is `/expression/` answers for every unbound name the
expression matches, on every frame. v0.79.1 narrowed it from any name that
contains two slashes. Nothing shipped binds such a name: no `lib/` source, no
`hc/` file, no document. Only `lib/frames/meta-frame.test.ts` and the two tests
v0.79.1 added use it. A pattern with a dot is not read as one name:
`./a.c/ 5; abc` answers `$!.name-missing` for `a`.

Every name a frame does not hold is tested against every name it does hold, on
every lookup.

- **Change:** a name spelled with slashes is a name.
- **Code that goes:** `MetaFrame.match_here` and `patternOf`, and the scan they
  make on each miss.
- **Cost:** a program that binds `./x/` to catch other names. I found none.
- **Lean:** do it.

### 6.2 An integer prints as it was written (a, b)

| Program                        | Answers          |
| ------------------------------ | ---------------- |
| `[0123, +5, -0]`               | `[0123, +5, -0]` |
| `[0123 = 123, +5 = 5, -0 = 0]` | `[<>, <>, <>]`   |
| `0123 + 1`                     | `124`            |
| `[-0, 0 - 0]`                  | `[-0, 0]`        |

a08 ND-001 records it as "Consequence, unresolved: zero-led integers keep their
spelling… Two spellings denote one value at the `Int` rung."

- **Change:** an integer prints its value: `123`, `5`, `0`. A decimal's scale is
  a separate question: `1.50 + 0` is `1.50`, so it survives arithmetic, as an
  integer's spelling does not.
- **Code that goes:** the written spelling `FrameInt` carries, the sign test on
  it in `FrameCount`, and `plusSpelling` and `minusSpelling`.
- **Cost:** anything that prints a zero-led number to keep its width. Equality
  is untouched: `0123 == 123` is already `<>` (`hc/numerics.hc`), so the
  spelling shows only in print.
- **Lean:** do it. It closes what a08 left unresolved.

### 6.3 A line that ends in CR LF is not read (a)

`printf '1 + 1\r\n' | hc` answers `$!.name-missing` for a name that is the
carriage return. HCL measured it on #662, on master and on the branch alike.

- **Change:** CR LF ends a line as LF does.
- **Lean:** do it. It is a fault, and needs no ruling but this.

### 6.4 An unevaluated `< -5>` does not read back (a)

HCL's note on #662: `{ < -5> }` prints `{ <-5> }`, and that reads back as
`{ < - 5> }`, two terms where there was one. Both evaluate to the same schema.
Closing it changes how an evaluated `<-5>` prints, to `< -5>`.

- **Lean:** HCL's, which I share: probably not worth it.

## 7. The host interface

### 7.1 Inputs kept for older callers (b)

These change what the TypeScript interface accepts, not what an HC program
answers. Each was read, not measured.

| Kept                                                     | Where                                 |
| -------------------------------------------------------- | ------------------------------------- |
| `Frame[]` as the input of `in`, beside `EvaluationScope` | `lib/frames/evaluation-scope.ts:10`   |
| A closure with no captured scope reads its `up`          | `FrameLazy.legacyCapture`             |
| A handle made with no read context walks its target      | `lib/frames/frame-handle.ts:23`       |
| Two bundled files run as testdocs with no shebang        | `LEGACY_EXAMPLES`, `cli/test-docs.ts` |

a19 finding 2.12 measured the first as live: every `in` override defaults its
input to `[]`.

- **Lean:** leave the first three until a caller is in the way. Give the two
  bundled files a shebang, or move them out of `hc/`.

## 8. Bit schemas

These came out of #664's split of the bit layouts from the compiler that chooses
them. The examples share three names:

```hc
.X <[.op <0xa>; .w <4@Bit>;]>; .Y <[.op <0xb>; .h <4@Bit>;]>; .B <8@Bit>;
```

### 8.1 An object held by a name cannot be built from (a)

```hc
; X | [.op 0xa; .w 0b0011;]
# [0xa, 0b0011]
; .o [.op 0xa; .w 0b0011;]; X | o
# $!.property-missing .op
; .r (X 0xa3); X | r
# $!.property-missing .op
; X | (X 0xa3)
# [0xa, 0b0011]
```

The builder is handed the name's handle and asks it for `.op`, where the object
the handle refers to has it. `lib/frames/CLAUDE.md`: "Handles are transparent."
Every documented example builds from an object written in place, so no test
meets it.

- **Change:** the builder reads the object the name holds.
- **Lean:** do it. It is a fault, and needs no ruling but this.

### 8.2 A deferred capture passes over an Invariant (a)

```hc
; .W_ <4@Bit>; .W_.?- 0xa; [0xa ~ W_, 0x1 ~ W_]
# [(), <>]
; .W_ <4@Bit>; .W_.?- 0xa; <[.a <4@Bit>; .b <W_>;]> 0x11
# $!.unsupported-schema-match
; .W_ <4@Bit>; .W_.?- 0xa; <[.a <4@Bit>; .b {W_};]> 0x1a
# [.a 0b0001; .b 0b1010;]
```

`W_` refuses `0xa`. Written as a field it is refused, as a31/06 rules: a layout
that declares an Invariant "is not used as a field". Answered by a closure, the
same layout is used, and captures the `0xa` it refuses.

- **Change:** the deferred path asks `declaresInvariants`, as the other two
  paths do.
- **Lean:** do it. It is a fault against a31/06.

### 8.3 A choice written in place is refused (a)

```hc
; <X, Y> 0xb3
# [.op 0xb; .h 0b0011;]
; <<[.op <0xa>; .w <4@Bit>;]>, <[.op <0xb>; .h <4@Bit>;]>> 0xb3
# $!.unsupported-schema-match
; .W <16@Bit>; <B, W> 0x1234
# 0b0001001000110100
; <<8@Bit>, <16@Bit>> 0x1234
# $!.unsupported-schema-match
```

The second program is how the first one's schema prints, so the printed form
does not read back. A schema is taken for bit syntax when `@Bit` appears at any
depth, and then refused for not being a width or a sequence, before its
candidates are looked at.

- **Change:** a candidate written in place means what a named one means.
- **Cost:** one test pins the deep look, for a repetition element that fails to
  compile; it needs another way to its reason.
- **Lean:** do it.

### 8.4 A width inside a choice is not applied as it is alone (a, b)

| Applied to | `B` alone                        | `<B>`, a choice of one    |
| ---------- | -------------------------------- | ------------------------- |
| `0x12`     | `0x12`                           | `0b00010010`              |
| `0x1`      | `$!.insufficient-bits <8@Bit> 0` | `$!.insufficient-bits  0` |
| `5`        | `0b00000101`                     | `$!.bit-input-invalid 5`  |

`doc/extra/ARCHITECTURE.md` says a choice tries each option "as if that option
were applied alone". For a sequence it does. For a width it matches at a cursor
instead: the answer loses its spelling, the error loses the name of what was
short, and an integer is no longer built into a blob.

- **Change:** a choice asks each option what it answers alone.
- **Code that goes:** the second whole-input match a width has, beside the one a
  choice uses.
- **Cost:** three answers of a one-width choice.
- **Lean:** do it.

### 8.5 A width, reduced into an object, appends its own terms (a, b)

```hc
; <8@Bit> | [.a 0x12;]
# [.a 0x12; (8 @Bit)]
; <B> | [.a 0x12;]
# $!.unsupported-bit-construct <8@Bit>
; X | [.op 0xa; .w 0b0011;]
# [0xa, 0b0011]
```

A sequence builds, and a choice builds or refuses. A width or a remainder has no
builder, so `|` falls through to the ordinary fold and joins the schema's
unevaluated terms to the object. Spec 9 deferred builders because `|` "already
means ordinary mapping"; nothing pins this answer.

- **Change:** every bit layout answers a build: the checked blob, or
  `$!.unsupported-bit-construct`.
- **Code that goes:** the optional builder, and the fallback where a choice
  finds none.
- **Lean:** refuse. A blob is not an object with fields to pick from.

### 8.6 A deferred capture may answer only a width (a, b)

```hc
; .E <[<8@Bit>]>; <[.a <4@Bit>; .e <E>;]> 0xabc
# [.a 0b1010; .e [0b10111100];]
; <[.a <4@Bit>; .b {<[<4@Bit>]>};]> 0x2f
# $!.invalid-bit-capture .b
; <[.a <4@Bit>; .b {<0xf>};]> 0x2f
# $!.invalid-bit-capture .b
```

A capture written as a schema may be a width, a literal, a choice, a repetition
or another sequence. A capture written as a closure may answer only `<N@Bit>` or
`<[@Bit]>`, though `doc/extra/ARCHITECTURE.md` says only that it "return[s] a
bit schema".

- **Change:** a deferred capture's answer is any layout a written capture could
  be.
- **Code that goes:** the second kind of capture a sequence keeps, sized by the
  sequence and not by a layout, with the two paths that read it.
- **Cost:** refusals become answers. A sequence stops making a scratch object
  for each sized capture, so the counter in 1.2 moves; with 1.2 done, nothing
  shows.
- **Lean:** do it after 1.2.

### 8.7 Building checks less than parsing, and refuses more (a, b)

```hc
; X 0b10100011
# [.op 0xa; .w 0b0011;]
; X | [.op 0b1010; .w 0b0011;]
# [0b1010, 0b0011]
; <[.a <4@Bit>; .b <[<0xa, 0xb>]>;]> 0x1ab
# [.a 0b0001; .b [0xa, 0xb];]
; <[.a <4@Bit>; .b <[<0xa, 0xb>]>;]> | [.a 0x1; .b 0xab;]
# $!.unsupported-bit-construct .b
```

Parsing answers a literal as it was declared, `0xa`. Building answers the
object's own spelling, `0b1010`. Parsing reads a nested repetition, and building
refuses the field though the object holds the very blob it would check.
`doc/extra/ARCHITECTURE.md` states the refusal as design, and three tests pin
it.

- **Change:** a field is built by matching its blob whole against the field's
  layout: one rule for a width, a literal and a nested layout.
- **Code that goes:** the three field checks building has of its own.
- **Cost:** the documented refusal, and the spelling a built literal answers.
- **Lean:** Ernie's to rule. The refusal was chosen; I only note that the blob
  needs no choosing.

### 8.8 `Byte` is the one unit a program can bind (a, b)

```hc
; .Byte <16@Bit>; <1@Byte> 0x1234
# 0x1234
; .Word <16@Bit>; <2@Word> 0x12345678
# $!.type-error <$!.name-missing “$:FrameCount.5333.Word”;> 0x12345678
; <[@Byte]> 0x1234
# $!.unsupported-schema-match
```

Spec 9 deferred units a program defines.

- **Change:** any name bound to an exact width is a unit, and `Byte` is bound to
  `<8@Bit>` unless a program binds it.
- **Code that goes:** the two tests for the text `@Byte`.
- **Lean:** leave it until a program wants a second unit.

### 8.9 A schema that cannot compile is refused at two times (a, b)

```hc
; .S <0@Bit>
# $!.bit-width 0
; .S <[.x <1@Bit>; .x <1@Bit>;]>; [0b11 ~ S, S 0b11]
# [(), $!.duplicate-capture-name .x]
; .S <1.5@Bit>; [0b11 ~ S, S 0b11]
# [(), $!.unsupported-schema-match]
```

A zero width is refused where it is written. A repeated name, a remainder that
is not last and a width that is not a whole number each bind a schema that
admits nothing, silently, and give their reason only when applied.

- **Change:** what the compiler can see is refused where the schema is written,
  and a bad width is always `$!.bit-width`.
- **Code that goes:** the refusals a compiled schema carries to its first use.
- **Cost:** the tests that pin these texts at application.
- **Lean:** do it.

### 8.10 `$!.empty-repetition` cannot be reached (b)

Read, not measured: no layout the compiler builds takes zero bits, and `0b` is a
lexical error, so no element of a repetition can stop where it started.

- **Lean:** leave the guard until empty blobs are ruled (#375).

## 9. Claims

These came out of #664's change to how a claim asks a stand-in what it is. The
examples share these names; `Or` is an object that joins each element it is
folded with into its `.n`:

```hc
.Two <0b0, 0b1>; .Three <0b0, 0b1, ()>; .a Two; .b Two; .c Three;
.Pairs <.?+ {(_ & {_ ~ Two}) = (_ & {<>})};>; .xs Pairs;
.Or {[.n 0b0; .apply_ {.x _; @n (n +| x)};]};
```

### 9.1 A longer list folded into a marked name is settled, and wrongly (a)

```hc
; {.o_ (Or ()); (xs & {_}) | o_; (o_ .n) = 0b0} ?:
# $!.unsettled { .o_ (Or ()); (xs & { _ }) | o_; (o_ .n) = 0b0 }
; {.o_ (Or ()); ((xs & {_}) + [0b1]) | o_; (o_ .n) = 0b0} ?:
# <>
; [[], [0b0], [0b1]] & {.xs _; .o_ (Or ()); ((xs & {_}) + [0b1]) | o_; [(o_ .n) = 0b0]}
# [[()], [()], [()]]
```

The second claim is settled `<>` and is false of every list: the fold always
joins the `0b1` in. a31/09a §4: "Folding into a marked name is unsettled. The
fold writes what it holds." The refusal asks for a list with nothing appended,
so a list made longer passes it, and the claim then reads `o_` as it was before
the fold.

- **Change:** the refusal covers every list.
- **Code that goes:** one condition.
- **Cost:** none found. On a copy, the claims suite, 6,908 swept claims and the
  bundled files' claims answer as before.
- **Lean:** do it first. A claim that answers `<>` and is false is the one fault
  a claim must not have.

### 9.2 A fold into an unmarked name is unsettled (a)

```hc
; {.o (Or ()); (((xs & {_}) | o).n) ~ Two} ?:
# $!.unsettled { .o (Or ()); (((xs & { _ }) | o) .n) ~ Two }
; .o (Or ()); .r ([0b1] | o); [r .n, o .n]
# [0b1, 0b0]
; {.o (Or ()); ((((xs & {_}) + [0b1]) | o).n) = 0b1} ?:
# <>
```

A fold writes only a marked name, as the second program shows, and the code's
own comment gives that as the reason for the refusal. The refusal does not ask
whether the name is marked. With 9.1, of the four cases the marked and longer
one is wrong and the unmarked and plain one is refused for nothing.

- **Change:** the refusal asks whether the name is marked.
- **Lean:** do it with 9.1.

### 9.3 An object held by a name is not applied to a stand-in (a)

```hc
; {([.apply {5};] a) = 5} ?:
# <>
; .K [.apply {5};]; {(K a) = 5} ?:
# $!.unsettled { (K a) = 5 }
```

It is 8.1 again: the name's handle is asked for the object's `apply`, and does
not pass the question on.

- **Lean:** do it with 8.1.

### 9.4 `a ~ T` is unsettled for a name declared `T` (a, b)

```hc
; .Sized <.?+ [{_ .# = 1}, {_ = -(-_)}];>; .a Sized; .f (.x Sized)^{<>};
; [{a ~ Sized} ?:, {f a} ?:]
# [$!.unsettled { a ~ Sized }, <>]
```

A signature admits a name declared with its type without reading the type's
laws. `~` reads them, and a31/08 §5 leaves `~` unsettled when one cannot be
read. That covers `(-a) ~ Sized`. It need not cover `a`.

- **Change:** `~` takes the same shortcut a signature takes.
- **Code that goes:** one of the two paths, and a refusal only the second can
  reach.
- **Lean:** do it.

### 9.5 What is known of a list made longer (a, b)

Each row is a claim about `xs & {_}`, written `L`:

| Claim                                | Answers        | A call answers |
| ------------------------------------ | -------------- | -------------- |
| `(L + []) = L`                       | `$!.unsettled` | `<>`           |
| `((L + []) \|&\| L) = (L \|&\| L)`   | `<>`           | `<>`           |
| `(L + [0b1]) = L`                    | `$!.unsettled` | `()`           |
| `(L + [0b1, 0b0]) = (L + [0b1])`     | `$!.unsettled` | `()`           |
| `((L + [0b1]) &\|& L) = []`          | `$!.unsettled` |                |
| `(L + [c]) = (L + [c])`, `c` nilable | `$!.unsettled` | `<>`           |
| `(L ? {1} : {2}) = 1`                | `$!.unsettled` | `<>`           |

`|&|` drops an empty tail and `+` and `&` keep one. `=` knows two longer lists
only when both are longer by the same count. `&|&` has no rule for a longer
list, where `|&|` has. `+` refuses what may be nil, which a31/09a §4 states,
where `?` and a fold ask `= ()` and answer a choice. And a list is asked whether
it is nil, which no list is.

- **Change:** `L + []` is `L`; a rule in the claim's graph for when two longer
  lists are equal, in place of the one case `=` has; and a choice where `+` now
  refuses.
- **Cost:** each turns `$!.unsettled` into an answer, so each needs its case in
  the sweep.
- **Lean:** `L + []` and the nil question of a list, which are small. The rest
  when a claim wants them.

### 9.6 A closure may answer a stand-in, and an object's `apply` may not (a)

```hc
; {({_} a) = a} ?:
# <>
; {([.apply {_};] a) = a} ?:
# $!.unsettled { ([.apply { _ };] a) = a }
```

An object's `apply` answers the object when its body answers nothing, and that
question cannot be asked of a stand-in. `?` asks the same question of one and
answers a choice.

- **Lean:** leave it until a claim wants it.

### 9.7 `?` has a second path for a known answer (b)

Read and tried on a copy, not built: with the general path alone, no answer
changes in the claims suite, 6,908 swept claims or the bundled files' claims.
Five lines would go.

- **Lean:** do it with the next change to `?` in a claim.

## 10. The REST transport

These came out of #664's split of the transport's long functions. They were
measured by that work's harness, which drives the worker with raw messages
against a loopback server. I read the code for each and did not run them again.

### 10.1 A released header redacts the credential as stored, not as sent (a)

A server that echoes `Authorization` into an allowlisted header, such as `etag`:

| Root's scheme                                 | The program reads              |
| --------------------------------------------- | ------------------------------ |
| bearer, `x-api-key`, header, query, `oauth`   | `[redacted]`                   |
| `basic`                                       | `"Basic dXNlcjpww6Q1NXdvcmQ="` |
| cookie, for a value learned from `set-cookie` | the value                      |

The worker redacts each secret it holds, as written and percent-encoded. A
`basic` credential is sent in base64, and a cookie the jar learned was never the
configured secret. `doc/extra/rest-resource.md` says the filter "is targeted,
not a proof that every transformed secret or derived credential is removed", so
this is documented, and a20/04 declined a redaction subsystem.

- **Change:** redact each credential in the form the worker sends it, and each
  value its jar holds.
- **Cost:** two more entries in the list of secrets.
- **Lean:** do it. The worker knows both forms exactly; nothing is guessed.

### 10.2 A request refused after it is admitted spends a request (a, b)

Ten requests, each refused `resource-credential-refused` because the token could
not be renewed, leave the grant with ten requests spent. The authority counts
the request when it admits it, and the renewal, the deadline and an effect's
request id are checked after. A redirect hop counts last, after its renewal.
a20/01 §4 refuses a bad header up front so that HC "spends no request on one
that cannot be sent"; §6 has a network failure spend one.

- **Change:** a request is counted when it is about to be sent, as a hop is.
- **Code that goes:** one of the two sequences, a first send's and a hop's,
  which differ only in this order.
- **Lean:** do it.

### 10.3 The direct `send` message (b)

A worker started with no options takes a request its caller already built. Only
tests start one: `loadRestConfig` always passes options, and a grant asks
`authorize` whenever its transport has it. On that path a URL ending `%zz` ends
the worker with a `URIError`, and `bodyBytes`, `follow` and `discardBody` are
dropped.

- **Change:** `send` answers `resource-unbound`, as it already does on a worker
  started with options.
- **Code that goes:** about 45 lines, and the four tests that use it move to
  `authorize`.
- **Lean:** do it. It is the largest piece of the transport nothing shipped
  reaches.

### 10.4 A fault in the worker is a timeout, not a refusal (a)

| What happens                                     | Today                                 |
| ------------------------------------------------ | ------------------------------------- |
| A definition names a parent that is missing      | every later message waits 10 s        |
| A message of no known kind, to a legacy worker   | `TypeError`, and the worker ends      |
| A request that is `null` where an object belongs | `TypeError`, and the caller times out |

None can be reached from a config file or an HC program: the main isolate, which
is trusted, sends every message, and `readRestConfig` orders parents first.

- **Change:** each answers a refusal at once.
- **Lean:** leave them, except the first, which costs ten seconds to diagnose.

### 10.5 What the config loader refuses, and how (a)

| Config                                            | Today                                                    |
| ------------------------------------------------- | -------------------------------------------------------- |
| A child grant with `path: 5`                      | `TypeError: written.endsWith is not a function`          |
| Evidence inside the root binding                  | refused, after the directory was created inside the root |
| Any of thirteen faults in a credential            | one message, "invalid or HC-visible credential"          |
| Two list entries with one base and no id          | "install must contain distinct grant ids"                |
| A list of grants, where an object names `install` | read, and every entry installed                          |

The directory is made first because a path's symlinks are resolved from a parent
that exists. The list form is documented, and the two bundled GitHub configs use
it.

- **Change:** `path` is checked as a child's other fields are; nothing is
  created until the evidence path is accepted; a credential's fault is named.
- **Lean:** do the first two. Leave the list form: it is in use.

### 10.6 Four rules written twice (b)

Read, not measured. Which hosts are loopback, what a header name is and what a
query name is are each written in `cli/rest/rest-config.ts` and again in
`lib/frames/rest-policy.ts`. Appending an evidence line is written in the config
loader and in the worker. A change to one copy does not reach the other.

- **Change:** the config loader asks the policy module. That needs three new
  exports from it, which is why #664 did not do it.
- **Lean:** do it with the next change to either file.

## 11. Looked at and left

Each of these looked like a candidate and has a recorded reason.

- **`3 & {_}` is `[2, 1, 0]`, highest first.** Ruled, a28/11 §1.
- **`2.5 & {_}` and `(0 - 2) & {_}` are `[1, 0]`.** Ruled, a28/11a item 2.
- **`3 + “ab”` is `“aaab”` and `3 + [1, 2]` is `6`.** `+` applies each element
  of the right to the left (`doc/GRAMMAR.md`), and a number joins whole (a28/11a
  item 1).
- **`“ab” * 2` refuses though `2 “ab”` repeats.** `doc/GRAMMAR.md`: products
  without a declared operator refuse.
- **`c ? {x} : {y}` runs `y` when `x` answers nil.** `doc/GRAMMAR.md`: two
  operators in a row, by design.
- **`frame.ts` is one module of 2,010 lines, and `FrameSymbol` shares a module
  with `FrameOperator`.** a19 findings 2.1 and 2.4, for load order (#464).
  Regrouping `Frame`'s protocol is #518.
- **`<0xf, X>` is an enumeration on its own and a choice inside a layout.**
  `doc/extra/ARCHITECTURE.md`: "Schemas of blobs, or of blobs mixed with
  layouts, stay enumerations." Two tests pin it.
- **`{(k + 1) = (k + 1)} ?:` is unsettled, and `{(k - 1) = (k - 1)} ?:` is
  `<>`.** a31/08 §5 lists the operators a claim has a rule for. The reason holds
  for `+`: `0x0 = 0b0000` is `<>`, and `[1] + 0x0` is not `[1] + 0b0000`.
- **The REST worker revokes and reports any grant it has defined, and authorizes
  only an installed one.** The main isolate holds grants for ancestors that are
  not installed, and a test pins it.
