# Homoiconic C Grammar Reference

This document describes the grammar rules for Homoiconic C (HC) syntax
highlighting and parsing.

## Overview

HC has no traditional grammar, keywords, or reserved words. Everything is
expressed through:

- Three types of aggregate frames
- Primitive types
- Identifiers with semantic prefixes/suffixes

## Aggregate Frames

### Frame Types

- **FrameLazy** (closures/functions): `{ ... }`
- **FrameArray** (tuples/lists): `[ ... ]`
- **FrameExpr** (groups/precedence): `( ... )`

### Separators

- **Non-enumerable** (dictionary-like): `;` (semicolon)
- **Enumerable** (array-like): `,` (comma)

### Whitespace

- Spaces: allowed for indentation
- Tabs: **forbidden** (fatal error)
- Newlines: act like commas (terminators, influence binding)
- A carriage return before a newline, or at the end of the input, is dropped, so
  CR LF ends a line as LF does. Inside a string or a comment it is kept.
  Anywhere else it is no whitespace, as a tab is not.

## Primitives

### Strings

- **Smart quotes**: `“string content”` (canonical; nests without escapes)
- **ASCII quotes**: `"string content"` (input spelling of the same value; run
  length selects nesting depth, so `""` is empty and `"""…"""` allows interior
  `"` runs)
- **Resource identifiers**: `'scheme:path?query#fragment'` (URI reference naming
  something outside the program; see [Resources](#resources))
- **Documents**: `` `GFM prose` `` (odd backtick run opens, an equal run closes)
- **Comments** (also strings):
  - Inline: `#Comment text#`
  - End-of-line: `#Comment to end of line`

### Numeric Types

- **Count**: `0`, `123` — every decimal-digit literal is an exact,
  arbitrary-precision nonnegative integer, the root of the numeric ladder.
- **Integer**: `-1`, `5 - 3` — exact signed integers, produced by negation and
  subtraction; integers have no separate source-literal family.
- **Decimal**: `0.5`, `123.456` — exact scaled decimal values.
- **Rational**: `1 / 3` evaluates to the reduced exact result `1/3`; rationals
  have no separate source-literal family.
- **Number**: dividing by a decimal or raising to a fractional power produces an
  inexact host number; inexact numbers have no separate source-literal family.
- **Sequence**: `1.408.055.1212` — an inert, spelling-preserving multi-segment
  value rather than a numeric rank.
- **Typed number**: `9.8.m`, `9.8.m2`, `9.8.kg.m.s-2` — an alphabetic segment on
  a decimal is an inert quantity carrying an exact magnitude and an opaque unit
  spelling, where a numeric segment is a sequence. A segment is letters plus an
  optional integer exponent whose sign is spelled with a hyphen, and further
  segments compose, so `9.8.m.s-1` reads as metres per second. No unit is
  validated and no spelling is canonicalized: `9.8.frobnicate` is well formed,
  and `9.8.m.s-1`, `9.8.s-1.m`, and `9.8.m2` are three distinct quantities.

Unary `+` and `-` apply to numbers, and unary `^` answers the test for a parent,
as in `<^C>`; any other operator in front of a value answers
`$!.operator-operand-missing`. A sign is unary at the start of an expression,
after an operator, and after a name being bound; after a value it is binary,
however it is spaced, so `1 -7` is `-6`. Binary arithmetic promotes through
count, integer, decimal, rational, and inexact ranks; division is exact unless
its divisor is a decimal or inexact number. Counts stay counts under `+`, `*`,
`%%`, and a nonnegative integral `**`, while unary `-` and binary `-` answer an
integer whatever the sign, and division answers a rational, or an integer when
the quotient is whole. `%%` accepts any exact rung (count, integer, decimal,
rational), promoted like `+`; the remainder takes the divisor's sign, so
`(0 - 7) %% 2` is `1` and `3.14 %% 1` is `0.14`, and an inexact number is
refused. Sequences and typed numbers reject arithmetic, ordering, signs, and
repetition; a typed number refuses even a same-unit operand.

#### Time Types

- **Instant**: `%2026-08-21T00:00:00Z%`, `%2026-08-21T08:30:00-07:00%`
- **Date**: `%2026-08-21%`, which is the start of that UTC day
- **Duration**: `%PT1H30M%`, `%P7D%`, `%-PT1H%`

An instant is offset-bearing. A time of day with no offset is refused as
`$!.time-offset-required`, because a civil time in a named zone cannot become an
instant without tzdata; named-zone conversion is a handler entry, not a literal.
A duration is fixed-length — weeks, days, hours, minutes, seconds — so `%P1Y%`
and `%P1M%` are refused as `$!.time-duration-calendar`. Both kinds render
canonically, in UTC for an instant, so output re-reads as the same value.

Arithmetic is exact and enforced from one dimensional table: an instant is a
point and a duration is an interval, so `point - point` is an interval,
`point + interval` is a point, `interval * scalar` is an interval,
`interval / interval` is a plain number, and every other combination — including
`point + point` — answers `$!.numeric-domain`. A scaling that would not land on
a whole nanosecond answers `$!.time-inexact` rather than rounding.

`%%` remains Modulo, so there is no empty time literal: the doubled delimiter
belongs to an operator with existing behavior, and a literal with no body would
name nothing.

Reading the current instant is a grant rather than a literal. It is spelled
`'clock:now'`, answers one instant, and has no ambient `now`.

### BLOBs (Binary Large Objects)

- **Raw bytes**: `\5\Bytes` (backslash prefix)
- **Binary, quaternary, octal, hex, decimal, base 32 and base 64**: `0b101`,
  `0c13`, `0o755`, `0xDEADBEEF`, `0d27`, `0v012v`, `0sQUJD`. A base sigil with
  no digit after it is the empty Bits of that grain: `0b`, `0c`, `0o`, `0x`,
  `0d`, `0v`, `0s`, beside `\0\` for bytes
- **Typed zeroes (acting as scalar numeric converters)**: `0n` (Count), `0z`
  (Int), `0f` (Decimal), `0q` (Rational), `0r` (inexact Number), beside the BCD
  typed zero `0d`. The five scalar typed zeroes are bare sigils only: attached
  digits, letters, or underscores (`0n1`, `0q1`) are lexical errors. Any other
  letter right after a leading `0` is reserved (`0p1`, `0X5`)
- **Base 64**: the digits are the URL-safe ones of RFC 4648, so `-` and `_` are
  digits and case matters. `+`, `/` and `=` are operators, as after any number
- **Grain**: the pieces `&` hands out are bytes, bits, two bits, three bits,
  nibbles, nibbles, five bits and six bits respectively, each written as the
  whole is

### Resources

A resource identifier is decomposed into `scheme`, `authority`, `path`, `query`,
and `fragment` properties, readable like any others. Lexing and evaluating one
performs no access.

When the invocation context carries a root binding, `'…'` _is_ the resource and
ordinary operations reach it. There is no I/O primitive:

| Source                   | Means                                     | Yields        |
| ------------------------ | ----------------------------------------- | ------------- |
| `'./out.txt' “hello”`    | application, so an append                 | the resource  |
| `'./out.txt' .< “hello”` | the resource's `.<`, so a replacing write | the resource  |
| `“hello” \| './out.txt'` | a fold of applications, so appends        | the resource  |
| `'./out.txt' \| “”`      | reduction, so a read                      | the fold      |
| `'./out.txt' & {…}`      | map, so a read                            | block results |

`./`, `/`, and a bare path all name the same location, because there is no
ambient working directory. Every location is under the root: a `..` segment, an
escape decoding to `.` or `/`, a `\`, a query, a fragment, and an unbound scheme
all yield a `$!.resource-…` refusal rather than reaching a host. The root
binding itself is `$$.root`.

## Identifiers

### Identifier Types by Prefix

- **Names** (setters): `.property` (leading dot)
- **Values**: `variable` (no prefix)
- **Aliases**: `@name` (leading `@`), a name that refers to the `name` defined
  earlier, and the one kind of name that can hold a name
- **Scope anchors**: `$.property` reads the current file/module namespace;
  `$$.property` reads the host-supplied namespace. A bare `$` or `$$` is the
  corresponding namespace reference. Dollar-family forms must begin at a token
  boundary: `$` is reserved wherever the character before it continues an
  identifier (`\w` or `-`), whatever family spelled that character. So `name$`,
  `name-$$`, `1$`, `0b101$`, `@ctl$`, `.set$`, `_$`, and `-$` are lexical errors
  rather than suffixes or adjacent anchors. A hyphen reserves even when it is
  standing as an operator, because a reader cannot tell `foo-$` from `foo - $`
  without knowing where the token ended; write the space. Every other operator
  and sigil ends a token without continuing an identifier, so `+$`, `<=$`, `@$`,
  `.$`, `.+$`, and `_^$` stay legal.

### Effect Typing (by case/suffix)

- **CONST**: `UPPERCASE` (begins with uppercase letter)
- **variable**: `lowercase` (does not begin with uppercase)
- **mutable**: `mutable_` (trailing underscore)
- **immutable**: `immutable` (default, no trailing underscore)
- **marked closure**: `closure_` (trailing underscore)

One marker spells the whole effect axis: a trailing underscore touches identity,
whether it names a mutable handle or declares a closure that may write the frame
that holds it. The colon is therefore only the if-else operator, and a name is
complete at a colon with or without intervening space.

### Access Modifiers (by leading underscores)

- **public**: `public` (default, no leading underscore)
- **protected**: `_protected` (single leading underscore)
- **private**: `__private` (double leading underscore)

### Special Identifiers

- **Anonymous argument**: `_` (single underscore; `__` reaches the enclosing
  call's argument, and so on per underscore). An argument is read-only, as a
  name is: applying an aggregate read through `_` collects onto a copy
- **Next frame**: `.^ base` names where a lookup goes next; `value.^` reads that
  frame read-only, or nil if there is none. The expression operator `^` still
  binds a type or signature.
- **Size and Denum**: `.#` counts immediate elements/represented words of lists,
  returns a Count's own magnitude, returns zero for `<>` and void comments, and
  returns nil for `()`, which has no Count. A missing kind-specific Count falls
  back to `.##`; an explicit Count wins. `.##` measures represented quantity:
  exact truncated numeric magnitude (Count zero is a unit terminal), Unicode
  code points, the width of binary data in bits, enumeration alternatives or one
  opaque occurrence. Lists sum complete child Sizes; empty lists retain Size 1.
  Metadata and what `.^` names are excluded; sharing counts per occurrence.
  `.###` answers the raw Denum, the `Denum` of `hc/denum.hc`: an array of
  Counts, its loads, whose Count is the number of them. An ordinary Frame
  supplies the Size of each immediate child as the loads, unnormalized, so
  `[3, 1].###` is `Denum [3, 1]`, of Count 2. A Denum may state a rank,
  `Denum [.*% 1; 3, 1]`, and then its loads wrap onto 2 ** rank addresses. `[]`
  and `<>` read as the empty Denum `Denum []`, and `()`, with no Count, answers
  nil. A `Denum` itself is recognized intrinsically and answers a fresh equal
  Denum. Arithmetic completes loads only when needed. An empty array and the
  canonical empty Denum are both unit terminals of Size 1. An aggregate may
  declare its own `.#` and `.##` as members holding a Count or a closure
  answering one. Declared Size makes the aggregate a weighted terminal. A
  declared Size of zero is answered as 1, unless the aggregate states a positive
  rank, `.*%`; then it is 0, and a list of such children has Size 0. Raw
  Denumeration is a native observation, not a declared member. Errors propagate,
  including cycles and nonfinite quantities. After the dot, `#` is an operator
  character, so an operator run such as `.##%`, `.#####` or `.#+` is one name,
  never split, and an unbound spelling such as `.#%%` is `$!.name-missing`;
  write `.# %%` for the modulo, and `.## %%` rather than `.##%%`. A `.###`
  immediately followed by a hash comment is therefore read as a longer name. See
  [FRAME-DENUM](extra/FRAME-DENUM.md) for `Denum`.
- **Enclosing scope**: `_^` (`_^.var`). Each caret is exactly one enclosing
  lexical scope: `_^^` is two scopes out. The count depends only on where the
  closure was written, never on how it was invoked. A closure that is folded
  rather than called, such as a conditional's branch, is not a level (spec
  a28/08). `_`/`__` and `_^`/`_^^` are two unrelated ladders — one walks
  argument scopes, the other lexical scopes — so `_^` is not "`_` plus one" and
  never skips a level to compensate for how it was called. In a closure that a
  name found, the level that reaches the aggregate the closure was written in is
  the frame that was asked: `_^` from the body, `_^^` from a block one level in.
  So a closure found along `.^` reads the fields of the frame that was asked,
  which a bare name cannot do when the argument has the same field.

## Predefined Operators

### Mathematical Operators

All mathematical operators can use optional `.` prefix:

- Addition: `+` or `.+`. Two numbers add. Otherwise `x + y` applies each
  immediate element of `y` to `x` in order (Flop): `[1, 2] + [3, 4]` is
  `[1, 2, 3, 4]`. A number is one operand: `[1, 2] + 3` is `[1, 2, 3]`, though
  `3 & {_}` is `[2, 1, 0]`. A type takes the elements in as members, so
  `<> + [1, 2]` is `<1, 2>` and `<0> + [1, 2]` is `<0, 1, 2>`. A Denum, a Zenum
  or an Anum of a positive rank has no elements to apply, so on the right of
  anything that is not one of them it is `$!.denum-rank-domain`.
- Subtraction: `-` or `.-`. Two numbers subtract. Any other pair, apart from two
  Denums and key arithmetic below, is `$!.flop-domain -`.
- Multiplication: `*` or `.*`. Two numbers multiply. Two ordinary arrays repeat
  the right immediate children once per left occurrence, so
  `[1, [2, 3]] * [4, 5]` is `[4, 5, 4, 5]`. Either empty array absorbs. Weighted
  Foliation is retired; other nonnumeric products without a declared operator
  refuse.
- Two rank-zero Denums use the same natural `+` and `*`: concatenate loads or
  repeat the right loads, counting the emitted loads. Two Denums of the same
  rank add and multiply their loads by address, the product by the signed BSP
  rule. Two Denums of different positive ranks combine at the higher rank, with
  the lower one upranked to it (`d.uprank s`). Subtraction and conjugation need
  a rank, and rank zero refuses a ranked Denum. See
  [FRAME-DENUM](extra/FRAME-DENUM.md).
- Division: `/` or `./`. Two numbers divide exactly (`7 / 2` is `7/2`). An array
  or group divided by a positive count n is dealt into n channels, element i to
  channel i mod n, and answers the `RotorRouter` of those channels:
  `([A, B, C, D, E] ./ 2).channels` is `[[A, C, E], [B, D]]` (007.27). Dividing
  that router again re-deals the same elements, so `(X ./ n) ./ m` is `X ./ m`
  (007.27c). `Denum` and `RotorRouter` declare their own `/`, which
  redistributes into n channels (`doc/extra/FRAME-DENUM.md`).

A dotted operator is a name, found as any name is: in the left operand, then
along its `.^`, and then in HC's own table. The bare spelling is that name with
the dot left out, so `xs & f` is `xs .& f`. A closure that `xs` holds as `.&`,
or finds along its `.^`, answers either spelling, and a value held there is read
by either. Nil is a receiver too: `() .+ 1` is `() + 1`. After a value, either
spelling takes what touches its right side as its operand, so `5 .-3+2` is
`5 -3+2`.

A closure that was found that way goes on looking with `..`: `.. .x` looks for
`x` from the next place along, and what it finds runs with the same `_^`. So a
frame's own `.+` reaches the `+` that would have answered without it, where
`_^ + _` asks the frame itself and never ends.

```hc
; .more [.+ {.. .+ _}; 1]; (more + 5) & {_}
# [1, 5]
```

```hc
; .xs [3, 4]; [xs .& {_ + 1}, xs .| “”, xs .= [3, 4]]
# [[4, 5], “34”, <>]
; .Last [.< {999};]; .o_ [1]; .o_.^ Last; [o_ .< 5, [1] .= [1]]
# [999, <>]
; .Thing [.~ {999}; 1]; [Thing ~ 5, Thing .~ 5]
# [999, 999]
; .Held [.~ 2; 1]; [Held ~ 5, Held .~ 5]
# [10, 10]
; [[3, 4] .&{_ + 1}, 5 .-3+2]
# [[4, 5], 4]
; [<> = 2, <> .= 2, (1 +) - 2, (1 +) .- 2]
# [(), (), -1, -1]
```

The two spellings part in two places:

- After a name that waits for its value, a dotted name is a name. `.o_ .~ {…}`
  is a path that binds `~` in `o_`, and `@same .=` holds the name. A bare
  operator there takes the name as its left operand, or is a sign: `.a = 2`
  compares, and `.a -2` binds `-2`.
- `.^` reads the next frame, which `^` writes.

```hc
; .o_ [1]; .o_ .~ {99}; @same .=; [o_ ~ 5, 3 same 3, .a = 2]
# [99, <>, ()]
```

**What a count is.** Where an operator wants a count, to repeat, to deal, to
move a key or to declare a size, any integer that is not negative is one,
whichever operation answered it, so `3 - 1` and `4 / 2` each do what `2` does. A
fraction or a negative number is refused, and so is a whole decimal: `2.0` is
not cast to a count. The Count type is narrower, and admits only the rung:
`(3 - 1) ~ <2 .<>>` is nil. A program casts by applying the value to a type
([a34](../spec/a34-a-value-applied-to-a-type-is-cast.md)): `2.0 (0.<>)` is the
count `2`.

```hc
; [(3 - 1) “ab”, (4 / 2) “ab”, ([1, 2, 3, 4] / (3 - 1)).channels]
# [“abab”, “abab”, [[1, 3], [2, 4]]]
; [.0 + (3 - 1), [.# {3 - 1}; 1].#, (3 - 1) ~ <2 .<>>]
# [.2, 2, ()]
; [2.5 “ab”, [1, 2] / (0 - 2), .0 + 2.5]
# [$!.repetition-domain 2.5, $!.division-domain /, $!.key-offset .0 +]
; [2.0 “ab”, [1, 2] / 2.0, .0 + 2.0]
# [$!.repetition-domain 2.0, $!.division-domain /, $!.key-offset .0 +]
```

**Key arithmetic.** An element key such as `.1` is an address, not a number, but
it has a position. A key plus a count is the key that many places on, so
`.0 + n` promotes a number to the key of position `n`, and `xs (.0 + n)` reads a
computed position. A key minus a key is the distance between them as a number
(`.2 - .0` is `2`, `.0 - .2` is `-2`), and a key minus a count is the key that
many places back, refused with `$!.bounds-exceeded` below `.0`. The answer is a
name when the key was written as one, so `.xs_ (.0 + n) v` is a path and
`@at (.0 + n)` is how a name holds it. The key is the left operand; `n + .0` is
not key arithmetic. A key moves only by a count: `.1 + .2`, `.0 + (0 - 1)` and
`.1 - “a”` are `$!.key-offset`. A key never equals its number: `.1 = 1` is nil.

### Comparison Operators

- **Equality**: `=` (comparison only, never assignment)
- **Ordering**: `.<`, `.<=`, `.>`, `.>=` (dotted, since bare `<` and `>` delimit
  schemas) answer `<>` when the comparison holds and nil when it does not. Two
  numbers order by value, two strings by Unicode code point, a proper prefix
  first, two Bits bit by bit from the first, a proper prefix first and whatever
  their grain (`0x1 .< 0b0010`), and two element keys by position (`.1 .< .2`).
  Any other pair is `$!.numeric-domain <op> <left> <right>`, naming both
  operands as they print, so `1.< “a”` is `$!.numeric-domain < 1 “a”`
- **Member of**: `~` (predicate/membership test). Against a value that is not a
  schema, `x ~ v` asks whether `x` is one of the elements `&` hands out for `v`:
  `“b” ~ “abc”` and `4 ~ 5` hold (spec a28/10 §2, 11)

### Logical Operators

- **Not**: `!`
- **Conditional (if)**: `?` evaluates its right operand when the left is neither
  nil nor `[]`, and answers nil otherwise. Where the right operand answers nil,
  `?` answers `[]`
- **And then**: `??` is `?`, but answers exactly what its right operand answers,
  nil included
- **Else (or else)**: `:` evaluates its right operand when the left is nil, and
  answers the left otherwise

All three are ordinary operators, not special forms, and each runs its right
operand where it stands (spec a28/08). A closure folds its body from nil, as
`{…} | ()` does, and any other value answers itself, so a branch may be a
closure or a plain value: `5 ? 3 : 1` and `5 ? {3} : {1}` both answer `3`. A
fold binds no argument, so `_`, `__` and the carets mean in a branch what they
mean around it, and a named closure folds where it was written:

```hc
; {(_ = 2) ? {[_]} : {“no”}} 2
# [2]
; .g {.f {[_]}; [f | (), f (), (1 = 1) ? f]}; g 7
# [[7], [()], [7]]
```

`c ? {x} : {y}` is two operators in a row, and `:` tests what `?` answered, not
`c`. Since `?` answers nil only when `c` is a no, one branch runs, even when `x`
answers nil or ends in `;`. After `??`, `y` runs as well in both cases:

```hc
; [5 ? {()} : {1}, 5 ?? {()} : {1}]
# [[], 1]
; .o_ [.n 1;]; (1 = 1) ? {.o_.n 2;} : {.o_.n 3;}; o_.n
# 2
; .o_ [.n 1;]; (1 = 1) ?? {.o_.n 2;} : {.o_.n 3;}; o_.n
# 3
```

Use `??` to ask one test after another, where the answer should be that of the
second test. Use `either [c, {x}, {y}]` from `hc/basics.hc` for one branch of
two that keeps its nil (spec a28/05):

```hc
; [5 ? {1 = 2}, 5 ?? {1 = 2}]
# [[], ()]
```

### Functional Operators

- **Map**: `&` applies each element and keeps the answers apart
- **Reduce**: `|` applies each element to the answer before it
- **Splice**: `&|` maps, then splices each answer's elements into one array
- **Keep**: `|&` keeps each element, whole, for which the answer is neither nil
  nor `[]`
- **Tuples**: `&&` and `||` map and reduce `[key, value]` tuples
- **Cart**: `&|&` pairs every immediate element of the left with every one of
  the right, keeping nested elements whole
- **Zip**: `|&|` pairs immediate elements by position, stopping at the shorter
- **Leaves**: `&&&` maps and `|||` reduces the weighted terminals that `.##`
  counts, in the order it visits them

```hc
; [1, 2, 3, 4] |& {_ .> 2}
# [3, 4]
; [1, [2, 3]] &|& [4]
# [[1, 4], [[2, 3], 4]]
; [1, 2] |&| [3, 4, 5]
# [[1, 3], [2, 4]]
; [1, [2, 3]] &&& {_ * 10}
# [10, 20, 30]
```

### Type Operators

- **Schema**: `<` and `>` enclose the values a schema admits. A value is checked
  when it arrives, at a binding or a call
- **Predicate candidate**: a closure inside a schema, `<{_.< 10}>`
- **Invariants**: `.?+` holds what is always so of everything an object admits,
  and `.?-` what is never so, `<.?- {_ = 0};>`. They are ordinary names, so
  `7 ?-1` reads `?-`, and the conditional is written `7 ? -1`
- **Parent**: `<^C>` admits what has `C` as its immediate parent
- **List**: `<[T]>` admits a list of any length whose elements `T` admits
- **Claim**: `{claim} ?~ (.a T, .b T)`, a closure and the names it is about. It
  is `<>` when always so, `()` when never so, `$!.sometimes` and two examples
  when so of some values only, and `$!.unsettled` when HC cannot tell

## Named Error Literals

Errors have two namespaces. `$!.reason` is a **system error**, made by the
interpreter: `$!.division-by-zero`, `$!.name-missing`, `$!.bounds-exceeded`.
`$!!.reason` is a **user error**, raised by HC code, bundled modules included:
`$!!.invalid-denum`, `$!!.unsupported-figure`.

`$!!.reason` constructs a flagged user error without a name lookup. The reason
matches `[A-Za-z_][A-Za-z0-9_-]*`; a boundary or EOF ends the atom, and a
following `;` is an ordinary statement terminator. For example,
`{ $!!.invalid-denum }` is a closure whose call fails, while an untaken branch
containing it does not run.

Source code can write `$!.reason` but cannot raise a system error with it.
Raised, `$!.division-by-zero` answers the user error `$!!.division-by-zero`.
Inside a schema it names the system kind: `<$!.division-by-zero>` holds the kind
without raising it, so a handler can match the errors the interpreter makes (see
[Catching Errors](#catching-errors)). An error that happens inside a schema is
not a kind to match: the schema is not created, and the error is the answer.

`$!.`, `$!.;`, `$!.1bad`, `$!!.`, and `$!!` without a dot are lexical errors.
Every printed error begins with its namespace. Read back, a printed
`$!.name-missing .x` is the user error `$!!.name-missing` applied to `.x`, which
answers that error: the reason survives and the subject is dropped.

After its reason an error names what it is about, as that prints. It never names
a class of the interpreter, so one program answers one text wherever it runs:

- A missing name is named as it is written: `$!.name-missing .x`, or `@x` for an
  alias.
- An operand prints as the operand alone does: `$!.numeric-domain < 2 “a”`. One
  that prints longer than 80 characters prints its beginning, its end and its
  Count, as `(“abab…bab” .# 600)`.
- Source that cannot be read is `$!.lex-` and a reason, then the source:
  `$!.lex-unterminated “abc`, `$!.lex-dollar-form $c`. A bracket with no partner
  is `$!.parse-unmatched-structure )`.

The other dollar notes are the testdoc reports `$+…;`, `$-…;`, `$~…;` and
`$=…;`, which keep their semicolon-delimited syntax.

Diagnostic failures propagate through expressions, closure sequences and
imports; `:` falls back only on nil. An aggregate that collects a failure is
still an ordinary value: `[E, 7] .1` is `7`, and `[E] .0` answers `E`.

## Catching Errors

`$!` is the catch operator. On success the guarded value is the answer and the
handler is not evaluated. On failure the handler is called with an
**observation** of the error, and its answer replaces the error. Answering nil
is a recovery like any other.

```hc
; 1 / 0 $! {0}
# 0
; 7 $! {0}
# 7
; (1 / 0) $!{()}
# ()
```

Spacing sets what is guarded:

- **Spaced, `E $! H`,** guards everything to its left in its expression.
- **Tight, `x $!{H}`,** with the handler abutting `$!`, guards only the term
  before it. When that term succeeded and the expression failed earlier, it
  guards the expression so far.

```hc
; 1 + (1 / 0) $!{0}
# 1
; 1 + (1 / 0) $! {0}
# 0
; .x (1 / 0) $!{0}; x
# 0
; .y (1 / 0) $! {0}; y
# $!.name-missing ...
```

The first sum guards only `(1 / 0)` and the second guards the whole sum. The
tight handler binds `x` to the recovered value. The spaced one guards the
declaration itself, so the declaration fails and `y` is missing.

Write the tight form in declarations. `x$!` with no space is a lexical error, as
`x$` is. A tight handler starts with `{`, `(` or `[`; a handler held in a name
needs the spaced form, `x $! h`. A handler that is not a closure is the
replacement itself: `(1 / 0) $! 5` is `5`. A missing operand or handler is an
error: `$! {0}` answers `$!.catch-operand-missing` and `1 $!` answers
`$!.catch-handler-missing`.

**The observation.** While a handler runs, `$#` is the observation of the error
it handles, at any depth. That includes evaluating the handler expression
itself, so `(1 / 0) $! $#.#` is `“division-by-zero”` without a closure. A
closure handler's argument `_` is the same value. `$#` is dynamic: outside every
running handler it answers `$!.observation-missing`, including in a closure a
handler built and returned, and inside nested handlers it is the innermost
one's.

| Read   | Answers                                                          |
| ------ | ---------------------------------------------------------------- |
| `$#`   | The observation, which prints as `$#.reason` and is not an error |
| `$#.!` | The original error itself; answering it declines or re-raises    |
| `$#.#` | The reason as text, such as `“division-by-zero”`                 |
| `$# ~` | Kind matching: `$# ~ <$!.division-by-zero, $!.numeric-range>`    |

`$#.!` and `$#.#` are members of the observation; elsewhere `.!` is still the
opposite and `.#` is still Count. A handler that fails answers its own error,
which an outer `$!` can catch. Handlers chain left to right, and each sees the
error the previous one left:

```hc
; (1 / 0) $!{$#.!} $!{$#.#}
# “division-by-zero”
; (1 / 0) $!{[].nope} $!{$#.#}
# “name-missing”
```

In the first line the first handler declines, and in the second it fails.

An observation matches a schema of error kinds by namespace and reason, so
`<$!.bounds-exceeded>` matches an interpreter bounds error and `<$!!.zero>`
matches the user error `$!!.zero`. To recover to nil only on a match, put nil in
the else branch, because `?` answers `[]` for a then-branch that answers nil:

```hc
; (1 / 0) $!{(($# ~ <$!.division-by-zero>) .!) ? {$#.!} : {()}}
# ()
; ([] .nope) $!{(($# ~ <$!.division-by-zero>) .!) ? {$#.!} : {()}}
# $!.name-missing ...
```

An aggregate that collected a failure is not one, so `[(1 / 0), 7] $! {0}` is
the array. The guarded expression runs once, and recovery does not resume it:
statements after the failure do not run. A group of two or more statements
collects like an aggregate instead (a13/10 §4.2, a13/11 §3): `2` runs, and the
group holds the failure. A one-term group answers its term, so its failure is
caught:

```hc
; (1 / 0; 2) $!{0}
# (($!.division-by-zero /); 2)
; (1 / 0;) $!{0}
# 0
; (1; 1 / 0;) $!{0}
# 0
```

What is left decides, not how many statements were written. A statement that
succeeds answers nothing, as [Statements](#statements) describes, so the `1;`
left no term behind and `(1; 1 / 0;)` holds what `(1 / 0;)` holds.

To run something whether or not an expression fails, put both in a list. The
list keeps the failure, so the cleanup after it runs, and `.0` answers what the
expression did:

```hc
; .tidied_ 0; .job {[1 / 0, @tidied_ (tidied_ + 1)] .0}; [job (), tidied_]
# [$!.division-by-zero /, 1]
; .kept_ 0; .good {[6 / 2, @kept_ (kept_ + 1)] .0}; [good (), kept_]
# [3, 1]
```

`.0` also hides a cleanup that fails. When that matters, answer the whole list,
which keeps both:

```hc
; [1 / 0, [].nope] .0
# $!.division-by-zero /
; [6 / 2, [].nope] .0
# 3
; [6 / 2, [].nope]
# [3, $!.name-missing .nope]
```

A recursion that never ends is an error too. When a call runs out of the host's
stack it answers `$!.recursion-limit`, which propagates and can be caught like
any other system error. Two closures that call each other, and an operator that
calls itself, are that same limit. So is a comparison, or the evaluation of an
array, group, or schema nested deeper than the host stack. Displaying a value
that deep renders `$!.recursion-limit` in its place instead of crashing the
host. The bound is the host's stack, not a depth the language defines: a
recursion that ends still fails this way when the host runs out of stack, at a
depth of several hundred calls. A walk that already stops at its own budget,
such as weighted leaf traversal, answers that budget and does not reach this
error.

```hc
; .loop {loop _}; (loop 1) $! {$#.#}
# “recursion-limit”
; .recur-left {recur-right _}; .recur-right {recur-left _}; (recur-left 1) $! {$#.#}
# “recursion-limit”
; .recur-kind [.+ {_^ + _};]; .recur-box_ [1, 2]; .recur-box_.^ recur-kind; (recur-box_ + 3) $! {$#.#}
# “recursion-limit”
```

### Limits

No operation answers more than 1,000,000 elements. One that would is refused as
`$!.size-budget`, and the error names what asked: the operator, or the count of
a repetition, which has no operator. Where the size is known from the operands
it is refused before anything is built; `&|` counts what it gathers, and stops
there. An answer of `&|` or `/` that is no longer than its source is never
refused, so a filter works on a list of any length. A handler matches them all
with `<$!.size-budget>`.

```hc
; [1000001 “a”, [1, 2, 3] / 1000001]
# [$!.size-budget 1000001, $!.size-budget /]
; ((1001 & {_}) &|& (1000 & {_})) $! {$#.#}
# “size-budget”
```

The elements are what the answer would hold: the characters of a repeated text,
the pieces of repeated Bits, the elements of a repeated list, the pairs of
`&|&`, the elements `&|` gathers, the channels of `/`, and the nodes a weighted
walk (`&&&`, `|||`) visits. The joint product of `*` holds a record for each
pair, which is far larger than an element, so it stops at 262,144 records, and
answers the same error.

## Special Values

### Nil (False)

- **Empty expression**: `()`
- Used as boolean false
- Nothing is a member of nil
- Nil answers whatever is applied to it, so `() .x` is the name `.x`. A size and
  a dotted operator are asked of it as of every receiver: `() .##` is `1`, and
  `() .+ 1` is `() + 1`. A name that opens a statement is not applied to nil, so
  `.+ {…}` in an aggregate still declares its `+`

### All (True)

- **Universal set**: `<>`
- Used as boolean true
- Everything is a member of all
- Negation of nil: `!()`

## Expression Structure

### Binary Expressions

```grammar
identifier operator identifier
2 + 2
mean - deviation
```

### Property Access

```grammar
object .property
numbers .min
```

### Member Writes

A dot name after a declaration extends it into a path, so the declaration writes
that member of what the name holds and leaves the name bound as it was. Spacing
does not matter: `.name.member value` and `.name .member value` are the same.

```hc
.shelf_ [.label “a”; 10, 20];
; .shelf_.1 5
# 5
; .shelf_.label “b”
# “b”
; shelf_
# [.label “b”; 10, 5]
```

A member that is not there yet is declared, and the position one past the last
element appends. A position further out is `$!.bounds-exceeded`.

The first name of the path sets the authority, for a write and for a marked
closure reached by the same path: it must carry the trailing underscore, and no
later name grants or withholds any. So `.fixed.1 5` is `$!.not-mutable .fixed`
and `.outer.inner_.n 5` is `$!.not-mutable .outer`, while `.outer_.inner.n 5`
and `.rows_.0.n 5` write. A handle stored as an element is a value, and keeps
the authority it was stored with. Every frame has members, so a marked name
holding a number writes one too: `.n_ 3; .n_.x 1` writes `x` into `n_`'s value.
The member's own rules still apply: its schema, its visibility, and its
constancy. A constant name such as `Shelf_` still writes its members, because
the write rebinds nothing.

Inside a marked closure reached through an immutable handle the write lands on
the copy the call answers, as its other writes do.

In a closure that a frame holds, the name `.` begins a path through that frame,
with the authority the call was given. So `. .x value` binds its member,
`. .0 value` its element, and `. (.0 + (_^ .#)) value` appends. Under an
unmarked name it is `$!.method-not-mutating .`, and in any other closure `.`
names nothing. `@name value` still sets a member defined earlier.

Parentheses only group, so `.name (.member) value` is the same write. A name
plus a Count is a name, so a path may go through a computed one:
`.xs_ (.0 + i) value` sets element `i`. The group is needed: a path waits for
its value, so `.xs_ .0 + i` sets element 0 to `+i`.

A path may end in `.^`: `.name_.^ base` sets `.^` on what `name_` holds. That is
how a closure collects elements as plain data first and names `base` afterwards,
so an `apply` that `base` holds does not take them. `.^ base` with no path is
still only for an aggregate under construction or a marked closure.

There are two kinds of thing, fixed by how they are written: `foo` is a value
and `.foo` is a name. Everything else is one applied to the other:

| Applied        | Written  | Meaning         |
| -------------- | -------- | --------------- |
| name to value  | `.foo 5` | bind            |
| value to name  | `o .foo` | select a member |
| name to name   | `.a .b`  | a path          |
| value to value | `f 5`    | call            |

### Aliases

`@name` is a name too. It refers to the `name` defined earlier, and can set it:

```hc
.total 1;
; @total 5
# 5
; total
# 5
```

Applied to a value it never defines a name: `@nowhere 5` is `$!.name-missing`.
In a closure that a frame holds it sets that frame's member, which needs a
marked name. In a closure it can set a name of the argument, which is how a body
writes its caller, and only when the caller passed a marked name:

```hc
.base_ [.key 42;];
.fixed [.key 42;];
{@key 113} base_;
; base_.key
# 113
; {@key 113} fixed
# $!.not-mutable @key
```

A plain declaration in the body, `{.key 113} base_`, is the call's own and never
reaches the argument.

An alias is also the one name that can hold a name. A dot name cannot, because a
name applied to a name is a path. Since nothing else can do it, an alias applied
to a name may define itself:

```hc
@plus .+;
; 2 plus 3
# 5
.o [.x 5]; @k .x;
; o k
# 5
```

`k` holds the name `x`, not what any `x` is bound to.

### Function Application

```grammar
closure argument
square 3
mag (.x 1; .y 2;)
```

A closure body evaluates semicolon-separated statements in source order and
answers the value of its last expression, the one no `;` ends. For example,
`{1; 2}` answers `2`. Declarations made by an earlier statement remain available
to later statements in the same call, so `{.k {7}; k()}` answers `7`. A
statement that fails ends the sequence, so the statements after it do not run,
and the failure is what the call answers.

### Statements

`;` is what answers nothing. A statement, an expression that `;` ends, runs for
its effect, and its value is never an answer: it is not an element, not a
closure's result and not an operand.

```hc
; [1; 2]
# [2]
; (1; 2)
# 2
; (1; 2) + 1
# 3
; (1;)
# ()
; {1; 2;} ()
# ()
; {1; 2} ()
# 2
; {.a 1; .b 2;} ()
# ()
; {_;} 3
# ()
; (1;) | ()
# ()
; {2, 3;} ()
# 2
```

In the last, `2,` is an expression and only `3;` answers nothing, as in
`(2, 3;)`.

A body that ends in `;` therefore answers nothing, whatever it declared on the
way. Leave the last expression unterminated to return its value. A name bound to
a group of statements is bound to nothing:

```hc
.only-statements (1;);
.terminated {1;};
; only-statements
# ()
; terminated () + 1
# 1
```

A terminated declaration still declares. Setting a property sets it in the frame
under construction, so the property is there although the statement answered
nothing:

```hc
; (.a 1;) .a
# 1
; [.a 1; 2;]
# [.a 1;]
```

Only success answers nothing. A statement that fails answers its failure, so a
handler can still catch it:

```hc
; {1 / 0;} () $!{0}
# 0
; {1 / 0; 2;} () $!{$#.#}
# “division-by-zero”
```

Walking a closure's source is a walk of syntax, not of values, so it keeps `;`
as a word: `{3;} & {_}` is `[3, ;]`. Each word says its kind by its type
([Walking Code](LANGUAGE.md#walking-code)).

### Declaration Scope in a Call

A closure declares into a frame belonging to the call, not into the argument it
was given. The argument is read-only for the duration of the call:

```hc
.f {.x _; x}
; f 3
# 3
```

`x` names the argument here, and the argument itself is unchanged.

Those declarations live only for that call. They are visible to later statements
in the same body, and they are gone once the call returns, because the body
answers its last expression rather than the frame it declared into:

```hc
.broken {.a 1; .b 2;}
.made broken();
; made
# ()
```

Every statement of `broken` ends in `;`, so the call answers nothing and `made`
is `()`.

To return something with reachable properties, construct and return an
aggregate:

```hc
.Point {[.X _; .getX {X}]}
.first (Point 3);
; first.getX()
# 3
```

### Closure Signatures

`^` gives a closure a signature: the names of its arguments. A bare name is
required and is a position, in written order. A name written with a value is a
member with that value as its default, and is given by name. The signature binds
to the closure, and the result is a value, so a name can then be bound to it.
Written tight, the two group before the declaration: `.double .n^{n + n}` is
`.double (.n ^ {n + n})`. The signature is one name, a group or an array.

```hc
.join-name (.first “Jane”, .last)^{last “, ” first}
; join-name (.first “John”, .last “Doe”)
# “Doe, John”
; join-name (.last “Doe”)
# “Doe, Jane”
; join-name (.middle “Q”;)
# $!invalid-argument-list (.middle “Q”, $!missing-required-argument .last;)
```

A closure takes one argument, and the signature says how that argument supplies
the names. A name the argument carries as a property is always taken from it,
and extra properties are allowed. A declaration answers its value, so
`(.middle “Q”)` also holds the element `“Q”`; an argument meant to give names
only terminates its declarations, `(.middle “Q”;)`.

**One name names the argument.** Whatever was passed is bound whole, so an array
is not unwrapped and an object or a mutable handle reaches the body under that
name. Nil is no argument, and a group that only declares, such as `(.m 5;)`,
gives its names by name; with either, the name takes its default or is reported
missing.

```hc
.double .n^{n + n}
; double 5
# 10
.size .xs^{xs.#}
; size [1, 2, 3]
# 3
```

**Several names name the elements.** The elements of a group or an array fill,
in written order, the positions the argument did not give by name. A name with a
default is no position, so `(.b, .c 0)` has one, `b`: `f [1, 7]` refuses the
`7`, and `f (.b 1, .c 7)` gives both by name. A name that wants a default and a
position states both, `(.c 0; .b, .c)`. An element left over is refused, and a
value that is not a list supplies no positions. With no position left open, an
argument that gives names is read by name, and its elements are what its
declarations answered, one for each.

```hc
.spread (.s, .ways)^{[s, ways]}
; spread [10, 3]
# [10, 3]
; spread (.ways 3; 10)
# [10, 3]
; spread [10]
# $!invalid-argument-list ($!missing-required-argument .ways;)
; spread [10, 3, 99]
# $!invalid-argument-list ($!unexpected-argument 99;)
```

So an array meant as one argument among several is wrapped or named:
`len [[1, 2, 3]]` or `len (.xs [1, 2, 3])`. Positions are a convenience, and
there is no way to skip one.

The names a signature supplies are declared in the call's own frame, as if the
body began `.n _;`. The body's `_` is the argument exactly as it was passed, so
a write through `_` reaches a mutable argument. `^^` after the body declares the
schema the result must conform to.

**A name written with a schema admits only values that match it.** The call
checks every name's value against its schema before the body runs, whether the
value came by position, by name or as the default, and lists each mismatch in
the refusal. The schema is part of the signature, so a caller can read the
contract without reading the body or calling it: the signature is the closure's
`.^`, and `span.^.lo.<^>` reads the schema it declares for `lo`. Inside the call
it is the name's schema, `name.<^>`, however the value arrived, and an empty
body `{}` checks it before codifying the argument.

```hc
.span (.lo <0.<>>, .hi <0.<>>)^{hi - lo}
; span [2, 7]
# 5
; span [2, “x”]
# $!invalid-argument-list ($!.type-error .hi <(0).<>> “x”;)
; span (.lo “a”, .hi 7)
# $!invalid-argument-list (.lo “a”, .hi 7, $!.type-error .lo <(0).<>> “a”;)
; span.^.lo.<^>
# <(0).<>>
```

A single name with a schema is written tight, like `.n^{…}`, because
`.zero (.a)` is the path to member `a` of `zero`:

```hc
.zero (.a <0.<>>)^{a - a}
; zero 7
# 0
; zero “x”
# $!invalid-argument-list ($!.type-error .a <(0).<>> “x”;)
```

## Context and Scope

### Scope

- A closure sees the scope it was written in
- What it answers sees that scope too

### Context References

- **Argument context**: `_` (applied context)
- **Enclosing context**: `_^` (defined context; one lexical scope per caret,
  regardless of how the closure was invoked; in a closure that a name found, the
  frame that was asked stands in for the aggregate it was written in)
- **Next frame**: `.^ base`, read by plain name; `value.^` reads it
- **File/module scope**: `$`; read a top-level property with `$.property`
- **Host namespace**: `$$`; read a host-supplied property with `$$.property`.
  Host bindings are not part of bare-name lookup and cannot be replaced by HC
  source. A mutable value deliberately supplied by the host retains its normal
  effects.

## Syntax Highlighting Categories

### Brackets/Delimiters

- `{`, `}` - Lazy frame (closures)
- `[`, `]` - Array frame (lists)
- `(`, `)` - Expression frame (groups)

### Separaters

- `;` - Statement separator (non-enumerable)
- `,` - Expression separator (enumerable)

### String Literals

- `“...”` - String content (canonical)
- `"..."` - String content (ASCII alias, printed with smart quotes)
- `'...'` - Resource identifier (inert URI reference)
- `` `...` `` - Document content (GFM prose)
- `#...#` - Inline comment
- `#...` - End-of-line comment

### Number Literals

- Counts (nonnegative decimal integers): `0`, `123`
- Exact decimals: `0.5`, `123.456`
- Numeric sequences: `1.408.055.1212`
- Typed numbers: `9.8.m`, `0.10.USD`, `9.8.m2`, `9.8.kg.m.s-2`
- Signed integers, rationals, and inexact numbers are computed values, not
  distinct literals

### Time Literals

- `%...%` - Instant or duration; `%%` stays Modulo

### Binary Literals

- `\...\` - Raw bytes
- `0b...`, `0c...`, `0o...`, `0x...`, `0d...`, `0v...`, `0s...` - Explicit-base
  blobs
- `0n`, `0z`, `0f`, `0q`, `0r` - Bare scalar typed zeroes acting as converters
  (no attached digits)
- `0` and any other letter - Reserved, and a lexical error

### Operators

- Math: `+`, `-`, `*`, `/`, `%%`, `**` (`+` and `-` also have unary forms)
- Bits: `+&`, `+|` (and, or)
- Contrast: `+^` (of any two values; of Bits, exclusive or)
- Comparison: `=`, `>`, `<`, `~`
- Logic: `.!` for the opposite, `?`, `??`, `:`, and `{claim} ?~ (names)`
- Functional: `&`, `|`, `&|`, `|&`, `&&`, `||`

### Identifiers by Category

- Names (setters): `\.\w+[:_]?`
- Aliases: `@\w+`
- File/host anchors: `\$` and `\$\$` (normally followed by property syntax)
- Diagnostic notes: `\$(?:!|\+|-|~|=|<>|>).*;`
- Values: `\w+[:_]?`

### Special Constants

- Nil: `()`
- All: `<>`
- Anonymous: `_`
- Enclosing scope: `_^`
- File/module scope: `$`
- Host namespace: `$$`

## Example Patterns

```hc
# Dictionary with properties
; [.x 1; .y 2;]
# [.x 1; .y 2;]

# Array with elements
; [1, 2, 3]
# [1, 2, 3]

# Composite (dictionary + array)
; [.name “weights”; 85, 110, 165]
# [.name “weights”; 85, 110, 165]

# Closure with anonymous argument
.square {_ * _};
; square 3
# 9

# Closure with named arguments
.mag {(x * x) + (y * y)};
; mag (.x 3; .y 4;)
# 25

# Conditional expression
; (1 .> 5) ? 100 : 10
# 10

# Map operation
; [1, 2, 3] & {_ + 1}
# [2, 3, 4]

# Reduce operation: a number multiplies
; [1, 2, 3] | 1
# 6

# A closure answering a fresh aggregate
.holder {[._property _; .getProperty {property}; .setProperty_ {@property _;};]};

# Looking further, along .^
.described {[.^ (holder _); .describe {getProperty()}]};
; (described 1).describe()
# 1

# Calling a marked closure
.held_ (holder 7);
; held_.setProperty_ 42
# [._property 42; .getProperty { property }; .setProperty_ { @property _; };]
; held_.getProperty()
# 42
```

## Notes for Syntax Highlighters

1. **Comments are strings**: The `#` syntax creates string objects, not ignored
   text
2. **Quote runs matter**: `"` and `` ` `` are classified by maximal run length,
   so a highlighter cannot treat either as a single-character delimiter
3. **Apostrophes are not quotes**: `'` opens a resource identifier, which may
   not contain whitespace
4. **No keywords**: There are no reserved words; everything is an identifier or
   operator
5. **Context matters**: The same character can mean different things:
   - `.name` = property setter
   - `2.+` = a name applied to a number
6. **Operators are properties**: Math operators are just syntactic sugar for
   property access
7. **Whitespace is significant**: Newlines act as separators and affect
   precedence
