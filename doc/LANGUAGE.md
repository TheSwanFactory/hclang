# Homoiconic C

## Coding Without A Language

This guide began as a draft in March 2017. It is kept current with the
interpreter: every example in it runs under `deno task test:doc`.

## Introduction

Homoiconic C ("HC") is an alternative to traditional programming languages.
There are a handful of primitive types, and three types of aggregation.
Everything else is just an expression. That means it has:

- No grammar
- No keywords
- No globals
- No reserved words
- No special forms

There are pre-defined operators for conditionals, iteration, and typing, but
they are not treated specially by the language.

Instead, it has a robust runtime built around:

- Ubiquitous Scope
- Consistent Evaluation (group and fold)
- A Single Generalized Abstraction (rather than many special cases)
- Symmetry of Code and Data (homoiconicity)
- Explicit State Management (why instruction sets are evil)

A stretch goal is to not use any English words in the base language, so as to
allow maximal localization; though we may resort to Latin if we run out of
special characters.

## The Format

Rather than a complex English-like language, HC is a simple data format for
expressions that is “all but” Turing Complete (see Appendix for details). By
avoiding complicated grammars, the syntax becomes a thin veneer on top of the
semantics, rather than vice versa.

## Our Philosophy

Our goal is not to make programming painless, but rather to concentrate the pain
where it does the most good. You should be able to think about what really
maters WHEN it really matters, but not otherwise.

Examples:

- calling conventions (assembly vs. C)
- cache sizes and policies
- copy-on-write semantics

Right now, you either must think about certain things all the time (i.e., when
doing assembly) or can never think about them at all (e.g., in a high-level
language).

## The Object Model

HC is "monadic", in the sense that everything is a single type of object that we
call a Frame. All syntax (aggregates, primitives, functions, even comments!)
create Frames. Frames combine aspects of dictionaries, arrays, and functions.
They may seem a little complex, they make everything else much simpler. Once you
get used to them, constructs in other languages will start to feel like neutered
Frames!

## Scope

A closure sees the scope it was written in, and what it answers sees that scope
too.

## Effect Typing

Rather than specify call-by-value or call-by-reference, HC is designed around
the BitC model for effect typing. Shapiro _et al_ proved it is possible to have
a [sound _and_ complete](https://www.cs.jhu.edu/~swaroop/aplas.pdf) systems
language if you explicitly annotate variables for **constancy** and
**mutability** at each context boundary. This gives the compiler enough
information to know how and when to safely copy or share data structures.

Unfortunately, they could not do that within their Lisp-like syntax. Inspired by
their work, we have chosen to use the bulk of our "syntax budget" to address
that problem. In particular, we believe effect is so fundamental we bake it into
our identifiers:

- `CONST` # begins with uppercase letter
- `variable` # does not
- `mutable_` # trailing underscore
- `immutable` # default
- `marked_closure_` # trailing underscore, the same marker

Their core insight is that mutability is a property of the _handle_, not the
_object_. Every object starts out mutable, but as long as it is only referenced
from immutable handles the compiler can share a single instance between them.
Even if a context specifies a mutable handle, that only maters if a marked
closure is called through it, which becomes copy-on-write. For that reason, a
marked call answers the frame it wrote.

This approach may seem incomplete, in that it doesn't specify the mutability of
object literals. But if accessed directly without a handle, there is no way of
knowing (or caring) whether the literal was mutated or not!

Please note that these particular conventions are preliminary, and may change in
future versions based on empirical tests of readability and intuitiveness. Since
HC is just a data format, it is trivial to semantically version, and define
conversions from obsolete versions.

Constancy and mutability govern access to Frame state. External resource
authority is a separate question: a reachable resource may perform an authorized
operation through ordinary application or iteration. The host and adapter
determine which external effects are permitted.

## Access Modifiers

Closely related to effect typing (which determines _what_ can change) are access
modifiers (which determine _who_ can change or see that). To streamline the
grammar and readability, we also bake those into the identifiers, following the
typical C conventions:

- `public` # default
- `_protected` # not accessible from parent
- `__private` # not accessible by children

### Typing

- Schemas: `<` and `>` enclose the values a schema admits, and a declaration
  written through one checks its value
- Runtime types: `F.<>` is the type of `F`
- Matching and predicates: the `~` operator (see [All (True)](#all-true))
- Bit layouts: explored in [`hc/BitScheme.hc`](../hc/BitScheme.hc)

## The Syntax

Syntactically, Homoiconic C is a variation on the ASCII Property List format
popularized by NeXTSTEP and now expressed by Java, JSON, YAML, etc. (This is
basically what we did in rudimentary form with CSON files in The
[Hour of NODE](http://hourofnode.org)).

In a traditional Property List, there are separate entities for dictionary and
array. Instead we use Frames, which have attributes of both (and few other
abilities, such as scoping and call-ability).

## Aggregate Frames

In Homoiconic C, there are three types of Aggregate Frames:

- _FrameLazy_: `{ closure }` (aka functions)
- _FrameArray_: `[ tuple ]` (aka lists)
- _FrameExpr_: `( group )` (aka precedence)

### Separators

There are two different separators used to separate elements of those
aggregates:

- _non-enumerable_: `statement ;` # dictionary-like
- _enumerable_: `expression,` # array-like

A statement runs for its effect and answers nothing: `[1; 2]` is `[2]`, and a
closure body that ends in `;` answers `()`. The [grammar](GRAMMAR.md#statements)
has the cases.

This is another key insight. Virtually every real-world data structure has both
a header of named properties and a variable-length list or tree of enumerated
items (e.g., TCP, HTTP, HTML documents, HTML tags, etc.). Yet somehow there is
no universal mechanism for describing those semantics.

### Whitespace

Spaces and newlines serve as terminators and influence binding (and thus
precedence). In general, a newline acts like a comma.

Because we allow spaces for indentation, tabs are forbidden and will throw a
fatal error (we may reverse this rule in a future dialect).

## Primitives

There are three types of primitive Frames (but note that even these can have
properties and be enumerable).

### Strings

A delimiter earns its keep only when it changes what the delimited text
_denotes_:

| Denotation       | Delimiter | Value is                               |
| ---------------- | --------- | -------------------------------------- |
| itself           | `“ ”`     | the characters                         |
| itself           | `" "`     | the characters (ASCII input spelling)  |
| something absent | `' '`     | a name for a thing outside the program |
| foreign content  | `` ` ``   | verbatim, line-structured GFM prose    |

- `“Strings”` # Smart quotes, which nest without escape sequences
- `"Strings"` # Canonicalized to smart quotes when printed
- `'jsr:@swanfactory/hclang'` # Inert resource identifier
- `#Comments Inline#` or `#End-of-line`

Adjacent strings join by juxtaposition, so `“a” x “b”` is HC's interpolation.
There are no escape characters in any quote family.

```hc
; “a” 7 “b”
# “a7b”
; "abc"
# “abc”
; “a “b” c”
# “a “b” c”
; 'https://example.com/x?y=1#z' .path
# “/x”
```

Balanced interior quotes are content, so `“a “b” c”` is one string. A `”` with
no string to close is a lexical error rather than a silent truncation.

Run length selects nesting **depth**, not type, for the ASCII quote and the
document fence alike: an odd run opens, an equal run closes, an even run is
empty, and a longer interior run is an error. So `""` is the empty string and
`"""…"""` permits interior `"` and `""` as content. Curly quotes nest by
matching pairs instead, since their delimiters are asymmetric.

A resource identifier is powerless by construction. It performs no network,
filesystem, or registry access when lexed or evaluated; it decomposes into
readable `scheme`, `authority`, `path`, `query`, and `fragment` properties, and
resolving it requires a resource frame supplied by the invocation context. Its
content must be URI-shaped, so an English apostrophe is a fast lexical error
rather than a swallowed remainder.

Evaluating a resource identifier binds it to a reachable root without accessing
its contents; without a root it remains inert. The resulting Resource Frame can
exercise the authority supplied by that root. Printing the identifier does not
transfer that authority; evaluating the same spelling in another invocation uses
that invocation's root.

### Numeric

Decimal-digit source forms climb a forward-only ladder. A single component is a
count, an exact, arbitrary-precision nonnegative integer (`0`, `123`), which
prints its value whatever it was written with, so `0123` and `+123` print `123`
(a term a closure holds is not yet a value, and prints as it was written:
`{0123}` prints `{ 0123 }`, and answers `123`); one numeric property is an exact
scaled decimal (`0.5`, `123.456`); further numeric properties form an inert
sequence (`1.408.055.1212`) that preserves every segment and leading zero.
Sequences support structural `=` only and reject arithmetic, ordering, signs,
and repetition.

An alphabetic property on a decimal is a typed number (`9.8.m`, `0.10.USD`)
instead: an exact magnitude carrying an opaque unit spelling. It renders as
written and compares structurally, matching only the same unit at the same
value, so `9.80.m = 9.8.m` holds while `9.8.m = 9.8.kg` does not. Nothing
composes arithmetically: every operator is a domain error, including one whose
operands share a unit, so units carry no arithmetic or conversion yet.

A unit segment is letters plus an optional integer exponent whose sign is
spelled with a hyphen, and further segments extend the unit, so `9.8.m2` is an
area and `9.8.kg.m.s-2` is a force. There is no vocabulary and no
canonicalization: `9.8.frobnicate` is well formed, and `9.8.m.s-1`, `9.8.s-1.m`,
and `9.8.m2` are three distinct quantities that compare unequal. That is the
same concession the language already makes by holding `1000.0.m = 1.0.km` false
— a unit is a spelling, not yet a dimension.

Only decimals receive the segment, so a count is written `100.0.kg`, and
`1.408.055.m` remains a missing name. The trade is that neither a decimal nor a
quantity can carry a name: `9.8.abs` and `9.8.m.abs` are quantities whose units
are `abs` and `m.abs`. A unit is only ever selected with a dot. A bare name in a
closure called with a decimal is that name, so `.k 3; {_ * k} 2.5` is `7.5`.

Reduced rationals and inexact numbers are arithmetic results rather than
separate literal families. Dividing by an integer or rational stays exact, so
`1 / 3` produces `1/3`; dividing by a decimal is inexact, so `1 / 2.0` produces
`0.5`. Integral powers stay exact, while fractional powers are inexact.

Unary `+` and `-` apply to numbers, and in front of anything else they answer
`$!.operator-operand-missing` with their name. The opposite of a value that is
no number is `.!` after it; see [All](#all-true). `^ C` answers the type of what
has `C` as its parent. No other operator has a prefix meaning. An operator
alone, such as `(++)`, is itself.

Between two numbers, `-` subtracts. Any other pair is `$!.flop-domain -`, unless
the value on the left declares its own `.-`. The difference between two states,
or any two values, is `+^`.

An operator takes the value on its left, and a space before it changes nothing:
`1 -7` is `1 - 7`. A sign is unary only while the left side is still waiting for
a value (spec a30/07): at the start of an expression, after another operator, or
after a name being bound. To pass a negative number, group it: `f (-7)`. An
element key alone is a value, so `.3 -1` is `.2`, but a path that ends in one is
a name being bound, so `.xs_.3 -1` writes `-1`.

A sign applies to the whole path or call that touches it: `-o.n` is `-(o.n)`.

Terms that touch and begin with an operator go on from the value on their left,
so `5 -3+2` is `5 - 3 + 2`. If the left is still waiting for a value, they are
that value, so `.y -3+2` binds `-1` (spec a30/07g). With a space after the
operator only what follows it touches: `5 - 3+2` is `5 - (3+2)`.

```hc
; --5
# $!.operator-operand-missing --
; [1 -7, 1 - 7, 0b1 +^0b1]
# [-6, -6, 0b0]
; [0b0110.!, 0xf0.!, <>.!, ().!]
# [0b1001, 0x0f, [], <>]
; [-0b0110, -<>]
# [$!.operator-operand-missing -, $!.operator-operand-missing -]
; [5 - -3, 5 - - 3, 2 ** -1]
# [8, 8, 1/2]
; [5 -3+2, 5 - -3+2, 5 - 3+2]
# [4, 6, 0]
; [.y -3+2;]
# [.y -1;]
; [.x -7;]
# [.x -7;]
; .double {_ * 2};
; double (-7)
# -14
; (3 .< 0) ? {3} : {-3}
# -3
; {* 2} | 5
# 10
```

Binary `+`, `-`, and `*` promote to the highest numeric rank along the ladder
count, integer, decimal, rational, inexact. A count is closed under `+`, `*`,
`%%`, and a nonnegative integral `**`, but unary `-` and binary `-` answer a
signed integer even when the result is nonnegative, so `5 - 3` is the integer
`2`, and division answers a rational, or an integer when it is whole. `%%`
accepts any exact rung (count, integer, decimal, rational), promoted like `+`;
the remainder takes the divisor's sign, so `(0 - 7) %% 2` is `1` and `3.14 %% 1`
is `0.14`, and an inexact number is refused. Integer juxtaposition performs
multiplication or bounded repetition. Repeated text joins its copies, so
`3 “ab”` is `“ababab”`, repeated Bits join theirs, so `3 0b101` is
`0b101101101`, and a repeated aggregate concatenates its elements into a fresh
aggregate of the same kind, keeping its properties once, so `3 [1, 2]` is
`[1, 2, 1, 2, 1, 2]`. A schema repeats every term, so it matches what its
literal written n times matches. Zero of a value is its own empty self: `0 “ab”`
is `“”`, `0 [1, 2]` is `[]` and `0 0b101` is `0b`, the empty Bits of that grain.
An object that declares `apply` is applied repeatedly instead. Any integer that
is not negative repeats, whichever operation answered it, and a decimal does
not, so `2.0 “ab”` is refused
([What a count is](GRAMMAR.md#mathematical-operators)). Anything else has
nothing to repeat, a closure and `<>` among them, and is `$!.repetition-domain`,
naming the count and the value. An answer of more than 1,000,000 elements is
refused as `$!.size-budget`, naming the count ([Limits](GRAMMAR.md#limits)). A
count prints as the same integer does. Numeric `=` compares values across ranks,
while `==` and `===` compare exact types, so a count and an integer are
distinct: `2 = (5 - 3)` holds, but `2 == (5 - 3)` is nil, as `3 == 3.0` is. A
numeric runtime type from `.<>` admits a value from its own rung or any lower
one on the ladder count, int, decimal, rational, number, and a schema binds that
value unchanged: `5 ~ (0 - 1).<>` is `<>`, and `.d <1.5.<>> 3` binds the count
`3`, so `1 / d` is `1/3`. A type never admits a higher rung, so `2.<>` does not
match `5 - 3`, whatever its value.

A number applied to a numeric type is cast to it
([a34](../spec/a34-a-value-applied-to-a-type-is-cast.md)): the answer is the
value of that type that equals the number. So `2 (0.0.<>)` is the decimal `2.0`
and `2.0 (0.<>)` is the count `2`. When no value of the type equals it, the
answer is `$!.cast-domain`, naming the number and the type. A type that is not
numeric is still nothing to repeat. A cast between exact rungs never rounds. The
number rung is inexact, so a cast to it answers the nearest number, as `=`
compares there, and a cast down from it reads the number's exact value:
`(2 / 1.0) (0.<>)` is `2`, and `(1 / 3.0) (0.<>)` is refused.

```hc
; [2 (0.0.<>), 2.0 (0.<>), (4 / 8) (0.0.<>), 0.5 ((1 / 3).<>)]
# [2.0, 2, 0.5, 1/2]
; [2.5 (0.<>), (0 - 2) (0.<>), (1 / 3) (0.0.<>)]
# [$!.cast-domain 2.5 (0).<>, $!.cast-domain -2 (0).<>, $!.cast-domain 1/3 (0.0).<>]
; [(2 (0.0.<>)) = 2, (2 (0.0.<>)) == 2.0]
# [<>, <>]
; .N (1 / 1.0).<>; [9007199254740993 N, (2 / 1.0) (0.<>), (1 / 2.0) (0.0.<>)]
# [9007199254740992, 2, 0.5]
```

Each scalar rung also has a bare first-class _typed zero_ that acts as a
converter: `0n` (Count), `0z` (Int), `0f` (Decimal), `0q` (Rational) and `0r`
(inexact Number). Applied to a number, a typed zero delegates to the rung's
cast; applied to Bits, it reads the bits as a nonnegative integer (tens for
`0d`, unsigned bits for every other base) and casts that Count to the requested
rung. These are bare sigils, not additional literal bases, so attached digits
such as `0n1` are lexical errors.

```hc
; [0n 0xff, 0z 27, 0f (1 / 8), 0q 0.125, 0r (1 / 3)]
# [255, 27, 0.125, 1/8, 0.3333333333333333]
; [(0z 27) == (28 - 1), (0z 27) == 27, 0q 2, (0q 2) == (2 ((1 / 3).<>))]
# [<>, (), 2/1, <>]
; [0n 0d27, 0n 0x27, 0n (0x 27), 0n (0d 27)]
# [27, 39, 27, 27]
; [0n (-2), 0n 2.5, 0f (1 / 3)]
# [$!.cast-domain -2 (0).<>, $!.cast-domain 2.5 (0).<>, $!.cast-domain 1/3 (0.0).<>]
```

```hc
; 1 / 3
# 1/3
; 1 / 2.0
# 0.5
; (0 - 7) %% 2
# 1
; 3.14 %% 1
# 0.14
; 3 “ab”
# “ababab”
; 3 [1, 2]
# [1, 2, 1, 2, 1, 2]
; [3 0b101, 3 \1\a]
# [0b101101101, \3\aaa]
; [0 “ab”, 0 [1, 2], 0 0b101]
# [“”, [], 0b]
; [3 {_ + 1}, 3 <>]
# [$!.repetition-domain 3 { _ + 1 }, $!.repetition-domain 3 <>]
; [(5 - 3) “ab”, 2.0 “ab”, 2.5 “ab”]
# [“abab”, $!.repetition-domain 2.0, $!.repetition-domain 2.5]
; [0123, +5, -0, 0123 = 123]
# [123, 5, 0, <>]
; [{0123}, {0123} (), {01.2.3} = {1.2.3}]
# [{ 0123 }, 123, ()]
; 1000001 “ab”
# $!.size-budget 1000001
; 2 = (5 - 3)
# <>
; 2 == (5 - 3)
# ()
; 5 ~ (0 - 1).<>
# <>
.d <1.5.<>> 3;
; 1 / d
# 1/3
; 9.80.m = 9.8.m
# <>
; 9.8.m = 9.8.kg
# ()
; 1.408.055.1212
# 1.408.055.1212
```

Explicit `0b`, `0c`, `0o`, `0x`, `0d`, `0v` and `0s` forms are blobs, not
numeric integers.

#### Times

Having times as a primitive avoids having to worry about epochs and whether to
use milliseconds or nanoseconds. Eventually we plan to directly support parsing
of ISO/RFC date strings in multiple languages.

- Instant: `%2026-08-21T00:00:00Z%`
- Date, meaning the start of that UTC day: `%2026-08-21%`
- Duration: `%PT1H30M%`

An instant is a point and a duration is an interval, so the difference of two
instants is a duration, an instant displaced by a duration is an instant, and a
duration scales by a number. Adding two instants is a type error. Values are
exact nanoseconds, which is what removes the epoch-and-resolution question
rather than answering it. `%%` remains Modulo, so there is no empty time
literal.

```hc
; %2026-08-21T00:00:00Z% - %2026-08-20%
# %P1D%
; %2026-08-21% + %PT1H30M%
# %2026-08-21T01:30:00Z%
; 2 %PT1H%
# %PT2H%
```

The current instant is not a literal, because reading it is an observation. It
is a harness grant, spelled `'clock:now'`.

### BLOBs

Historically, data formats were either binary or ASCII (later, textual). HC
makes it trivial to represent Binary Large OBjects directly inside a
human-readable document.

- `\5\Bytes`
- `0b101`, `0c13`, `0o755`, `0xDEADBEEF`, `0d27`, `0v012v`, `0sQUJD`

`0n`, `0z`, `0f`, `0q` and `0r` are bare scalar typed zeroes acting as
converters (no attached digits: `0q1` is `$!.lex-typed-zero-form 0q1`). Any
other letter right after a leading `0` is reserved, so `0p1` and `0X5` are
lexical errors. A base sigil with no digit after it, such as `0x`, is the empty
Bits of its grain. A space keeps the product: `0 q1` is zero times `q1`.

```hc
; \5\Bytes
# \5\Bytes
; 0x00ff.##
# 16
```

They are one type, bits indexed by _grain_: the width of one piece. `0b` has
grain 1, `0c` 2, `0o` 3, `0x` 4, `0d` 4, `0v` 5, `0s` 6 and `\n\…` 8. The digits
of `0c`, which is quaternary, are `0` to `3`. Those of `0v`, whose `v` is the
Roman numeral five, are `0` to `9` and then `a` to `v`. A digit may be upper
case, and prints in lower case. The digits of `0s` are those of URL-safe base 64
(RFC 4648), whose last two are `-` and `_`, so case matters there and zero is
`A`. `0d` is binary-coded decimal: `0d27` has the bits of `0x27`, and no digit
above `9`. The value acts as an array of its pieces, each of the same grain, so
`.#` counts pieces and `.##` counts bits. The type answers the grain as `.*%`,
the rank a Denum reads its rows at. It is read from the type and cannot be set,
and a type that is not of Bits has none.

```hc
; [0b101 & {_}, 0x5f & {_}, \2\Hi & {_}]
# [[0b1, 0b0, 0b1], [0x5, 0xf], [\1\H, \1\i]]
; [0x5f .0, \2\Hi.#, \2\Hi.##]
# [0x5, 2, 16]
; [0c13 & {_}, 0c13.##, 0c13 = 0b0111]
# [[0c1, 0c3], 4, <>]
; [0v8V & {_}, 0v012345.#, 0v012345.##, 0v85 = 0b0100000101]
# [[0v8, 0vv], 6, 30, <>]
; [0sQUJD & {_}, 0sQUJD.##, 0sQUJD = \3\ABC, 0d27 = 0x27, 0d27 == 0x27]
# [[0sQ, 0sU, 0sJ, 0sD], 24, <>, <>, ()]
; [(0b.<>).*%, (0x.<>).*%, (0d27.<>).*%, (0s.<>).*%, (\0\.<>).*%, (0.<>).*%]
# [1, 4, 4, 6, 8, $!.name-missing .*%]
```

`=` compares the bits and their width. The base is the type, so `==` compares it
too. Bits applied to Bits convert them to their own type and join them, as a
string does with what it is applied to
([a29/08](../spec/a29-frame-bits/08-Ternary-the-receiver-converts.md)). Zeros
fill a piece that the bits do not. They go on the left, which keeps the value,
except in `0s`, which fills at the end as base 64 does.

```hc
; [0x5 = 0b0101, 0x5 == 0b0101, 0b01 = 0b1]
# [<>, (), ()]
; [0x5 0b1, 0x5 0c3, \1\H 0x69, \1\H \1\i]
# [0x51, 0x53, \2\Hi, \2\Hi]
; [0c 0b0011, 0b 0c03, 0c 0b011, 0x 0b11011]
# [0c03, 0b0011, 0c03, 0x1b]
; [0s \3\ABC, 0s \2\AB, 0s \1\A, 0x 0sQUJD]
# [0sQUJD, 0sQUI, 0sQQ, 0x414243]
; [\0\ 0sQUJD, \0\ 0sQUI, \0\ 0sQQ]
# [\3\ABC, \2\AB, \1\A]
; [“x” 0b10, “x” + 0b10]
# [“x0b10”, “x0b10b0”]
```

Another base that takes bits from `0s` drops those at the end that do not fill a
piece, so bytes written in `0s` are read back. It drops them whatever they hold,
and four bits of fill are a whole digit of `0x`:

```hc
; [0x 0sB, 0x (0s 0x41)]
# [0x0, 0x410]
```

A fold applies its receiver to each piece in turn, so it converts and fills each
one, and `+` does the same. Start from `0b` to put rows of several grains
together as they are.

```hc
; [0c 0b0011, 0b0011 | 0c, 0c + 0b0011]
# [0c03, 0c0011, 0c0011]
; ([0b101, 0x5, 0c1] | 0b) = 0b101010101
# <>
```

So read base 64 with `\0\ xs` and not with a fold: one piece of `0s` is too
small to make a byte, and `0sQUJD | \0\` is `\0\`.

`0n` is the Count typed zero that reads Bits as a Count (alongside `0z`, `0f`,
`0q`, `0r` for the other scalar rungs). `0d` is the BCD typed zero and acts as a
pure binary-coded decimal receiver, empty or not: applied to non-decimal Bits it
writes the number they spell as decimal digits, and applied to `0d` Bits it
joins their digits.

```hc
; [0n 0xf, 0n 0b0011, (0n 0xf) + 1, 0n 0d27]
# [15, 3, 16, 27]
; [0d 0x1b, 0d 0xf, 0d 0d27, 0d2 0d7, 0d1 0xf, 0x 0d27, 0x (0n 0x1b)]
# [0d27, 0d15, 0d27, 0d27, 0d115, 0x27, 0x1b]
```

Bits applied to a value take in what has bits (#663). Bits are joined, as above.
Text gives one byte for each character, and a list gives each of its elements in
turn, so `b [x, y]` is `(b x) y`. A Count is written in the digits of the
receiver's base, as many as it needs: `0x5 1` is `0x51`, `0x 27` is `0x1b` and
`0d 27` is `0d27`. Nil adds nothing. Anything else is `$!.bit-domain`, naming
the Bits and the argument: a number that is no Count, a character too large for
a byte, `<>`, a closure or a type that is not a type of Bits.

Bits applied to a type of Bits are cast to it
([a34](../spec/a34-a-value-applied-to-a-type-is-cast.md)): the same bits, cut
into pieces at the type's grain. The cast equals the Bits it came from under
`=`. The empty Bits cast to the empty Bits of the type: `\0\ (0c.<>)` is `0c`.
Bits whose width is no whole number of those pieces are `$!.cast-domain`: a cast
never fills. So are Bits with a piece that is no digit, as `0x1b (0d.<>)` has.

```hc
; [0b0111 (0c0.<>), 0c13 (0b0.<>), 0xff (0c0.<>), 0b001111101111 (0o0.<>)]
# [0c13, 0b0111, 0c3333, 0o1757]
; [0b111 (0c0.<>), (0b0111 (0c0.<>)) = 0b0111]
# [$!.cast-domain 0b111 (0c0).<>, <>]
; [\0\ (0c.<>), 0c 3, 0c = \0\, 0c == 0b]
# [0c, 0c3, <>, ()]
; [0b0100000101 (0v.<>), 0b111 (0v.<>), 0v 31, 0v 32]
# [0v85, $!.cast-domain 0b111 (0v).<>, 0vv, 0v10]
; [\3\ABC (0s.<>), 0x27 (0d.<>), 0x1b (0d.<>)]
# [0sQUJD, 0d27, $!.cast-domain 0x1b (0d).<>]
```

```hc
; [0x5 “a”, \1\a “bc”, 0b101 [1, 0], 0b1 [[1, 0], 0b11, “a”]]
# [0x561, \3\abc, 0b10110, 0b1101101100001]
; [0x5 1, 0xf 0, 0o7 5, \0\ 65, 0b101 ()]
# [0x51, 0xf0, 0o75, \1\A, 0b101]
; [0x 27, 0b 3, 0x5 27, 0d 27]
# [0x1b, 0b11, 0x51b, 0d27]
; [0x5 (-1), 0b101 1.5, 0b101 <>, 0b101 “€”]
# [$!.bit-domain 0x5 -1, $!.bit-domain 0b101 1.5, $!.bit-domain 0b101 <>, $!.bit-domain 0b101 “€”]
```

Bits order as text does: place by place from the first bit, and a proper prefix
first. The grain does not count, as it does not for `=`.

```hc
; [0b01 .< 0b10, 0b1 .< 0b10, \1\a .< \1\b, 0x1 .< 0b0010, 0x1 .<= 0b0001]
# [<>, <>, <>, <>, <>]
; 0b01 .< 2
# $!.numeric-domain < 0b01 2
```

`+&` and `+|` are "and" and "or" of Bits (spec a30). The two widths must match,
and the grain is the common one, as in a join. A single bit applies to every bit
of the other side and leaves its grain alone. "Not" is `x.!`.

```hc
; [0b0011 +& 0b0101, 0b0011 +| 0b0101, 0x5f +& 0b0]
# [0b0001, 0b0111, 0x00]
; [0b01 +& 0b001, 0x5 +& 1]
# [$!.bit-width 2 3, $!.bit-domain +& 0x5 1]
```

`+^` is the contrast of any two values: `0b0` when they are equal, and `0b1`
when they are not. An object may declare its own.

```hc
; [<> +^ [], 3 +^ 3, 3 +^ 5, <> +^ 0b1]
# [0b1, 0b0, 0b1, 0b1]
```

Two rows are contrasted place by place, and the answer is a row of Bits. Bits
are "exclusive or", in the base of the left side, and the shorter is filled with
zeros on the left. If the left side is decimal the answer is `0x`, since it need
not be a decimal digit. Two texts go by character, and two lists by member, over
the part that both have.

```hc
; [0b0011 +^ 0b0101, 0b101 +^ 0b1, 0x53 +^ 0x33, 0x5 +^ 0b0011, 0d9 +^ 0d1]
# [0b0110, 0b100, 0x60, 0x6, 0x8]
; [“abc” +^ “abd”, “ab” +^ “abc”]
# [0b001, 0b00]
; [[<>, [], <>] +^ [<>, <>, <>], [<>, [], <>] +^ [<>]]
# [0b010, 0b0]
```

If either list has a list in it, the answer is a list, with one contrast for
each place. Inside a list only two lists go on place by place. Any other pair is
compared whole, so a text or Bits in a list is one value. A single value and a
list are not equal, so their contrast is `0b1`.

```hc
; [[<>, []], [<>]] +^ [[<>, <>], [[]]]
# [0b01, 0b1]
; [<>, [<>, []]] +^ [[<>], <>]
# [0b1, 0b1]
; [[<>], “abc”] +^ [[<>], “abd”]
# [0b0, 0b1]
```

`[]` is a state as well as a list with nothing in it, so it is compared whole,
and not over the part that both have. An empty text and empty Bits are no
states, so they have no such step.

```hc
; [[] +^ [], [<>] +^ [], [<>, <>] +^ [<>], “a” +^ “”]
# [0b0, 0b1, 0b0, 0b]
```

A byte payload holds one byte per character. A character that does not fit in a
byte, such as `€`, is a lexical error.

## Identifiers

Apart from aggregates and primitives, everything else is just an identifier,
which can be:

- `.Names`
- `Values`
- `@Aliases`
- `$` (the current file or module namespace)
- `$$` (the explicit host namespace)
- `$#` (the current catch handler's observation; see
  [Catching Errors](GRAMMAR.md#catching-errors))

A sequence of identifiers and primitives is an expression.

That is it. That is the entire syntax, apart from a little syntactic sugar for
non-alphanumeric identifiers (operators). This is what makes Homoiconic C a
concise yet expressive data format, as well as a trivial-to-parse programming
language.

## Usage Examples

The examples use `;` for the input prompt and `#` for the output prompt, as the
REPL does, so an example can be pasted directly into the interpreter. Input that
ends in `;` is a statement: it answers nothing, so no `#` line follows it.

Each example is a claim. They sit in fences tagged `hc`, and
`deno task test:doc` runs them in order and checks every answer. A name bound in
one fence is visible in the fences after it.

## Properties

### Name versus Value

Names (setters) begin with a '.', and set a property with that label.

```hc
; .p 42;
```

Labels by themselves return that value.

```hc
; p
# 42
```

Syntactically, numbers are just special identifiers recognized by the runtime.

```hc
; 1
# 1
```

### Dictionary

```hc
; [.x 1; .y 2;]
# [.x 1; .y 2;]
```

### Array

```hc
; [1, 2, 3]
# [1, 2, 3]
```

### Composite

```hc
; [.name "weights"; 85, 110, 165]
# [.name “weights”; 85, 110, 165]
```

An index key selects what `&` hands out for that position, from any value that
has elements: an array's elements, a closure's words, a group's elements and a
text's characters (spec a28/08). Past the end, every value misses, as an unbound
name does (spec a28/08a).

```hc
; [[7, 8, 9] .1, {a - b} .1, (7, 8, 9) .1, “abc” .1]
# [8, -, 8, “b”]
```

`1 x`, read as "one x", answers a fresh occurrence of `x`: equal to it, with its
members and elements, but not identical.

```hc
; .x [.k 1; 2, 3]; .y (1 x); [y = x, y === x, y.k]
# [<>, (), 1]
```

### Internal Reference

A name inside an aggregate reads a property declared before it in the same
aggregate.

```hc
; .numbers [.min 3; .max 9; min, max];
; numbers
# [.min 3; .max 9; 3, 9]
```

### External Reference

```hc
; numbers .min
# 3
```

Applying a name to a dict (or any Frame) returns the value of that property. The
space before `.min` is optional, but emphasizes that property access is just
another expression

### Importing Modules

A module is HC source read through a resource. `name <- resource` evaluates that
source in a fresh namespace. It binds the namespace to `name` only once every
form has succeeded, so a failed import binds nothing.

```hc
; Figures <- './hc/figures.hc';
```

- **Namespace separation.** Everything the module declares is reached qualified,
  through `Figures`, and nothing it declares lands in the importing file.
  `. <- resource` imports into the current namespace instead. This separates
  declarations, not authority: imported code executes with the supplied host
  context and may exercise the resources reachable there.
- **Root-relative paths.** A path is relative to the root binding the host
  supplies, not to the importing file or the working directory. The CLI's root
  is a fresh temporary directory, so `'./deno.json'` is absent there even when
  the working directory holds one.
- **Bundled, read-only files.** Every file in the repository's `hc/` folder is
  compiled into every host (the CLI binary, the npm package and the browser
  playground) and laid over the root read-only. So `'./hc/figures.hc'` reads the
  same bytes everywhere, writing to it answers `$!.resource-read-only`, and a
  path under `hc/` that ships no file is `$!.resource-absent`.
- **Testdoc examples are skipped.** An imported testdoc runs only its code: its
  examples, each beginning with `;` outside prose, are skipped, so its claims
  count when the file is run directly and never in the importer.

## Expressions

### Binary Operators

```hc
; [.mean 12; .deviation 3; mean .- deviation, mean .+ deviation]
# [.mean 12; .deviation 3; 9, 15]
```

Math operators are just properties on number values (like in Ruby). The '.' can
be omitted on non-alphanumeric properties (operators), for syntactic sugar.

```hc
; 2 + 2
# 4
```

So a frame that holds a closure under an operator's name answers that operator,
written either way. The closure runs with the frame as `_^` and the right
operand as `_`.

```hc
; .Loud [.& {[_^ .0, _]}; “hey”]; [Loud & 2, Loud .& 2]
# [[“hey”, 2], [“hey”, 2]]
```

This is why HC looks like a Plist with expressions. And our hypothesis is that
this is all you need to do programming.

### Nil (False)

The result of evaluating the empty expression is conventionally called nil.

```hc
; (1)
# 1
; ()
# ()
```

A declaration takes nil as its value, so a name can be bound to nil. Such a name
answers nil; it is not a missing name.

```hc
; .nil ()
# ()
```

This is also used as boolean `false` (but not zero).

```hc
; 1 .> 5
# ()
```

### All (True)

The opposite of the nil expression is the all type, or universal set:

```hc
; <>
# <>
; () .!
# <>
```

`.!` answers the other side of the value before it. The other side of `<>` is
`[]`: a no, as nil is, and one that a list can hold. The other side of `[]` is
`<>`, and so is the other side of nil. Bits exchange every bit. Any object can
say what its own is, by declaring a member of that name. It takes no value after
it, so a closure there runs at once. A value with no other side, such as a
number, answers `$!.name-missing .!`.

```hc
; [() .!, <> .!, [] .!, (1 = 2).!, 0b01.!]
# [<>, [], <>, <>, 0b10]
; [<> +^ [], [] +^ [], <> +^ (), (1 = 1) +^ (1 = 2).!]
# [0b1, 0b0, 0b1, 0b0]
; [<> - [], 0b1 - 0b1]
# [$!.flop-domain -, $!.flop-domain -]
; .Switch .on^{[.! {Switch (on.!)}; on]};
; .up (Switch 0b1); [up .0, up.! .0]
# [0b1, 0b0]
; 5 .!
# $!.name-missing .!
```

`<>` is also used as boolean `true`. `=` is only used for comparison, never for
assignment.

```hc
; 1 = 1
# <>
```

All has the property that every object is a member (`~`), in contrast to nil of
which nothing is a member:

Immediate membership uses the existing comparison ladder. The host is on the
right: `f ~ P` uses `=`, `f ~~ P` uses `==`, and `f ~~~ P` uses `===`. The
members are the elements `&` hands out, for every host (spec a28/10, a28/11):
arrays, groups and closures their immediate elements (closures their walked
syntax words), a text its characters, bits their Counts, a number the positions
it counts (`4 ~ 5` holds, `5 ~ 5` does not), and a resource its characters, read
as `&` reads them. Properties, the frame `.^` names and descendants are
excluded; repeated elements need only one match. An element that is an error,
such as a refused read, answers when nothing matches, rather than nil. Atoms
have no reference identity, so `2 ~~~ [2]` is true just as `2 === 2` is.
Operators follow ordinary HC application and spacing: parenthesize a computed
candidate, e.g. `(1 + 1) ~~ [2]`.

`~` retains rich matching for schema and runtime-type hosts, including nested
selectors and bit splitters; `<>` is total and `()` matches nothing. This
matcher interpretation applies only to `~`. `~~` and `~~~` compare immediate
schema terms literally and do not invoke the schema matcher.

`+` makes a type from a list of values. A type takes them in as members, as a
list takes them in as elements, and `<>` with members listed is the type of
those members. `<>` given a value is still `<>`.

```hc
; .vs [1, 2, 3]; [<> + vs, <0> + vs, [0] + vs]
# [<1, 2, 3>, <0, 1, 2, 3>, [0, 1, 2, 3]]
; [(<> + vs) = <1, 2, 3>, 2 ~ (<> + vs), 9 ~ (<> + vs), <> 1]
# [<>, <>, (), <>]
; (<> + vs) 9
# $!.type-error <1, 2, 3> 9
```

A name that is given a type it did not write takes it as the type of its value,
so `.T (<> + vs) 2` is a 2 that must be one of `vs`.

A closure inside a schema is a predicate candidate. The schema calls it with the
value and admits the value unless the closure answers a no, which is nil or
`[]`, or an error: `5 ~ <{_.< 10}>` is `<>` and `50 ~ <{_.< 10}>` is nil. When
no candidate matches, the first error a predicate answered is the failure's
reason, which schema application `<p> v` answers: `<{$!!.too-big}> 5` is
`$!!.too-big`. A predicate composes with other candidates, so `<0, {_.> 100}>`
admits 0 and 101. Inside a schema, write comparisons with the dot (`{_.> 100}`,
`{_.< 10}`): a bare `>` closes the schema, so `<{_ > 3}>` is a parse error.
Binding keeps the value unchanged: `.d <{_ ~ 1.5.<>}> 3` binds the integer 3.
Matching stays read-only. A schema holding a predicate whose own words write a
name it did not declare, such as `{@tally (tally + 1); <>}` or
`{c_.set_ 1; <>}`, is refused when it is built, with
`$!.schema-predicate-effect`; a predicate that only reads enclosing names is
admitted. A write its words do not show, such as calling the matched value
(`.p {_ (); <>}`), a closure that writes, or a closure held in an aggregate, is
refused when it is attempted, before it lands, and the match fails with
`$!.schema-predicate-effect` as its reason. Frames the predicate creates, such
as its local bindings, stay writable (#536).

`F.<>` extracts the exact runtime type of F, transparently through a name or
handle. It matches only values of that type, except that a numeric type also
admits lower rungs (above). It replaces unary `~~F`: `“”.<> “Q”` returns `“Q”`,
while `“Q” ~ “”.<>` returns `<>`. A closure's `.<>` reads its type without
running its body. Nested type terms use `<1.<>>`, replacing `<~~1>`.

**Breaking migration (v0.36.0):** binding schema retrieval moves from `name.<>`
to `name.<^>`; `.x <1,2> 1; x.<^>` retrieves `<1,2>`, while `x.<>` retrieves the
runtime count type. Through a path, `o.x.<^>` reads the schema `o` declares for
`x`, in `o` or along its `.^`, never its lexical scope; for a closure,
`f.^.a.<^>` reads its signature's schema for `a` (spec a25/31). The term before
`.<^>` is the key, written `.x` or `x`, and is never evaluated, so a fold asks
its running answer: `{.x .<^>} | o` reads as `o .x .<^>`. A rule that walks a
closure asks it about the closure's own words this way. Nil is no holder, so
`() x .<^>` reads the scope's schema, as `x.<^>` does (spec a25/31a). What
follows goes on from the schema, so `[f.^.a.<^> & g]` maps over it. The internal
stored schema key `x.<>` and schema validation on assignment are unchanged.
Existing `value ~ schema` expressions retain rich matching; ordinary arrays now
support immediate membership, so `[] ~ [[]]` is true.

A type written out defines its name as that type, `.Bit <0b0, 0b1>`, and a named
or computed type declares its name with no value yet, `.a Bit`. Both answer the
type to `.<^>`, and both check a value given later (spec a31/01). A name
declared and not yet given a value answers `$!.name-unset`, where a name nothing
declares answers `$!.name-missing` (spec a31/04).

A type can carry **Invariants**: what holds of everything it admits, whichever
value that is (spec a31/06). `.?+` holds what is always so, and `.?-` what is
never so. Each is a test, or a list of tests, declared as any property is, and
read back as one. Any object can declare them, and has those found along its
`.^`. They are checked whenever the object is used as a schema, which is on the
right of `~` and inside `<…>`: a value is admitted when it matches what the
schema lists, if it lists anything, every `.?+` holds of it, and no `.?-` does.
A test that answers an error admits nothing. `~~` and `~~~` compare elements and
check no Invariant.

The nearest declaration of `.?+` or `.?-` is the one used, so a child that
declares its own replaces its parent's. A law in a list may itself be a list of
laws, so a child can add to its parent's laws by writing
`.?- [(Odd.?-), {_ = 99}]` (spec a31/21). A schema keeps the types it was built
with, as any binding shares a value: a law written later on the name `F_` is not
in `<F_>`. A test reads the name each time, so `<{_ ~ F_}>` asks what `F_` says
then:

```hc
; .Odd [.?- {(_ %% 2) = 0};]; .D <.^ Odd; .?- [(Odd.?-), {_ = 99}]; 1, 2, 99>; [1, 2, 99] & {_ ~ D}
# [<>, (), ()]
; .F_ <0b0, 0b1>; .Kept <F_>; .Asked <{_ ~ F_}>; .F_.?- 0b1; [0b1 ~ Kept, 0b1 ~ Asked]
# [<>, ()]
```

A valid schema can contain error notes: `<$!.name-missing>` matches errors of
that kind. A malformed schema is never created, and answers an error instead. It
is malformed when a part of it fails as it is created. The body of a closure
does not run then, so `<{_ = nope}>` is a schema:

```hc
; nope $!{$# ~ <$!.name-missing>}
# <>
; 0 ~ <.?- nope; 0, 1>
# $!.name-missing .nope
```

Not everything is a schema in both places. A list is one after `~`, and inside
`<…>` it is a value to equal. A test is one only inside `<…>`:

```hc
; .few [.?- 7; 1, 7]; [1 ~ few, 7 ~ few, 1 ~ <few>, few ~ <few>]
# [<>, (), (), <>]
; .positive {_ .> 0}; [5 ~ <positive>, -5 ~ <positive>, 5 ~ positive]
# [<>, (), ()]
```

A law may be about several values at once, and then it is a closure with a
signature: `.?+ (.a, .b)^{(a - b) = (b - a)}`. One value is admitted when the
law holds with that value for each name.

`<^C>` is the schema of what has `C` as its immediate parent, `.^` (spec
a31/18). A constructor that writes `.^ C` in what it makes is told apart by it.
It tests the parent and nothing else, so it is no contract about behaviour. It
differs from `<C>`, which calls the closure `C` as a test.

`<[T]>` is the schema of a list of any length whose every element the schema or
test `T` admits, and which has no members and no parent of its own. When `T` is
a layout of Bits it also admits Bits that repeat it. A list of anything else is
the value it was, so `<[1]>` admits `[1]`.

A closure can be a **claim**, and `{claim} ?~ (.s S, .t T)` judges it (spec
a31/18). The names it is about are on the right, each with its schema. The
answer is `<>` when the claim is always so and `()` when it is never so. When it
is so of some values and not of others, it is `$!.sometimes`, the claim, and two
examples (spec a31/19): after `<>`, values for which it is so, and after `()`,
values for which it is not. When HC cannot tell, it is `$!.unsettled` and the
claim. HC does not guess, and never takes a claim to be so because values that
were tried agree. Where every type lists all its values, as `<0, 1>` does, it
asks the claim of each, so any claim that answers is settled. It asks up to 1024
ways to take them together (spec a36/10). A claim is about the values for which
every step in it answers, so one that errors on some value is not made false by
it. A step that errors for an element of a list is no error of the claim: `&`
answers a list with the error in it. It must answer `<>` or `()`: anything else
is `$!.type-error`. An empty closure, `{}`, hands back what it is given and
claims nothing, so it is `$!.unsettled`.

A name of schema `<^C>` stands for what `C` makes, whatever its arguments are,
and not for all that passes the parent test. So a claim that is `<>` says
nothing of another value that names `C` as its parent, nor of one that `C` made
and that had a member written since, though `<^C>` admits both. A name of schema
`<[T]>` stands for a list with no length. A name with no schema stands for any
value.

A name whose schema is a type of Bits, as `<0b0.<>>` is, stands for a row with
no length (spec a35/02). Each piece of it is one of the pieces of its grain:
`0b0` or `0b1` at grain 1, and 4, 8, 16 and 32 at grains 2, 3, 4 and 5. It is a
row and not a list, so it is of its own type and is `=` to no list. Four things
are known of it. Its opposite is the row of its pieces' opposites. `+&` and `+|`
work on a row and one bit, and on two rows of one grain, bit by bit. `+^` works
so on two rows that are as wide, as `xs` and `xs.!` are, and is not settled of
others. A list of single pieces folded into the empty row of their grain, as
`(xs & {_}) | 0b`, is the row with those pieces. And `xs + ys`, of two rows of
one grain, is the pieces of `xs` and then those of `ys` (spec a35/11), so what
is done to each piece is done to each part. Two lists join in the same way. A
row of bytes has no rule, nor has one of `0d`, and two rows of `0s` have too
many pairs of pieces to be worked on together.

A claim may count such a row or list, with `.#` or with `|&` and then `.#`. How
often a value occurs in it is an unknown whole number, and a count is worked out
as a sum of products of those (spec a35/11c). So `(xs + ys).#` is
`xs.# + (ys.#)`, and `(xs &|& ys).#` is `xs.# * (ys.#)`. Counts work with `+`,
`-`, `*` and `=`. A schema is written in angle brackets: `.xs B` gives the name
a default and no schema, so a claim of it is `$!.unsettled`.

A claim may fold a list with no length into an object that declares `apply_`, as
`(xs & {_}) | (Tally ())`. It is settled by induction (spec a31/09): it is
always so when it holds of the empty list and passes to one more element,
whatever that is. `(xs & {_}) + [x]` is such a list with a known last element. A
type that lists its values, as `<0b0, 0b1>` does, holds nothing else, so a name
of it is one of them. [`hc/hotel.hc`](../hc/hotel.hc) shows what can be asked,
and [the Hotel tutorial](hotel-tutorial.md) walks through that file slowly.

Some things are known of a name or a list whatever its type says. A name is of
the type it was given, so `{s ~ Sized} ?~ (.s Sized)` is `<>` even when a law of
`Sized` is one a claim cannot read; of `s.!` nothing is known then. A list with
nothing appended is the list it was, and no list is nil, so `:` does not run
what follows one. `?` runs what follows a list unless the list is empty.

A fold into a marked name writes what the name holds, and a claim does not
follow that write: it is `$!.unsettled`, whatever the list ends in. A fold
through an unmarked name writes nothing. It answers another object, so it is
settled as a fold into the object is, and the name holds what it held.

```hc
; .Flip <0b0, 0b1>; .side Flip; side.<^>
# <0b0, 0b1>
; side
# $!.name-unset .side
; .Even [.?- {(_ %% 2) = 1};]; .Few <.^ Even; 1, 2, 4>; [1, 2, 4, 6] & {_ ~ Few}
# [(), <>, <>, ()]
; .Coin .face^{[.^ Coin; .! {Coin (face.!)}; face]}; .up (Coin 0b1);
; [up, up.!, [.^ up;], 7] & {_ ~ <^Coin>}
# [<>, <>, (), ()]
; [[up, up.!], [], [up, 7]] & {_ ~ <[^Coin]>}
# [<>, <>, ()]
; [{b = b.!.!} ?~ (.b Flip), {b = b.!} ?~ (.b Flip)]
# [<>, ()]
; {a = b} ?~ (.a Flip, .b Flip)
# $!.sometimes { a = b } <> (.a 0b0, .b 0b0) () (.a 0b0, .b 0b1)
; [{(n + 1) = (1 + n)} ?~ (.n <0, 1>), {n + 1 = 7} ?~ (.n <0, 1>)]
# [<>, ()]
; {(n + 1) = (1 + n)} ?~ (.n <0.<>>)
# $!.unsettled { (n + 1) = (1 + n) }
; .Penny (.face <0b0, 0b1>)^{[.^ Penny; .! {Penny (face.!)}; face]};
; {p.!.! = p} ?~ (.p <^Penny>)
# <>
; [{1 = 1} ?~ (), {5} ?~ (), 5 ?~ ()]
# [<>, $!.type-error <<>, ()> 5, $!.claim-missing 5]
; .Or {[.n 0b0; .apply_ {.x _; @n (n +| x)};]}; .Flips <[Flip]>; {(((xs & {_}) | (Or ())).n) ~ Flip} ?~ (.xs Flips)
# <>
; {.o (Or ()); (xs & {_}) | o; (o .n) = 0b0} ?~ (.xs Flips)
# <>
; {.o (Or ()); ((((xs & {_}) + [0b1]) | o).n) = 0b1} ?~ (.xs Flips)
# <>
; {.o_ (Or ()); ((xs & {_}) + [0b1]) | o_; (o_ .n) = 0b0} ?~ (.xs Flips)
# $!.unsettled { .o_ (Or ()); ((xs & { _ }) + [0b1]) | o_; (o_ .n) = 0b0 }
; .Sized <.?+ [{_ .# = 1}, {_ = _.!.!}];>; [{s ~ Sized} ?~ (.s Sized), {s.! ~ Sized} ?~ (.s Sized)]
# [<>, $!.unsettled { s .! ~ Sized }]
; [{((xs & {_}) + []) = (xs & {_})} ?~ (.xs Flips), {((xs & {_}) : {2}) = (xs & {_})} ?~ (.xs Flips), {(xs & {_}) = ()} ?~ (.xs Flips)]
# [<>, <>, ()]
; [{xs.!.! = xs} ?~ (.xs <0b0.<>>), {(xs +| ys) = (ys +| xs)} ?~ (.xs <0b0.<>>, .ys <0b0.<>>), {((xs & {_.!}) | 0c) = (xs.!)} ?~ (.xs <0c0.<>>)]
# [<>, <>, <>]
; [{(xs +^ xs.!) = (xs.! +^ xs)} ?~ (.xs <0b0.<>>), {(xs +^ ys) = (ys +^ xs)} ?~ (.xs <0b0.<>>, .ys <0b0.<>>)]
# [<>, $!.unsettled { (xs +^ ys) = (ys +^ xs) }]
; [{(xs & {_}) = xs} ?~ (.xs <0b0.<>>), {xs ~ <0c0.<>>} ?~ (.xs <0b0.<>>)]
# [(), ()]
; [{(xs + ys).! = (xs.! + ys.!)} ?~ (.xs <0b0.<>>, .ys <0b0.<>>), {(xs + 0b1) = xs} ?~ (.xs <0b0.<>>)]
# [<>, ()]
; [{(xs &|& ys).# = (ys.# * (xs.#))} ?~ (.xs <0b0.<>>, .ys <0b0.<>>), {((xs |& {_ = 0b1}).# + ((xs |& {_ = 0b0}).#)) = (xs.#)} ?~ (.xs <0b0.<>>)]
# [<>, <>]
; {xs.! = xs} ?~ (.xs <0b0.<>>)
# $!.sometimes { xs .! = xs } <> (.xs 0b) () (.xs 0b0)
; 1 ~ <>
# <>
; 2 ~ ()
# ()
; 5 ~ <{_.< 10}>
# <>
; 50 ~ <{_.< 10}>
# ()
; <{$!!.too-big}> 5
# $!!.too-big
; 101 ~ <0, {_.> 100}>
# <>
; “”.<> “Q”
# “Q”
; “Q” ~ “”.<>
# <>
; .sx <1,2> 1; sx.<^>
# <1, 2>
; .ox [.x <1,2> 1;]; ox.x.<^>
# <1, 2>
; .ox [.x <1,2> 1;]; {.x .<^>} | ox
# <1, 2>
; [] ~ [[]]
# <>
; 2 ~~~ [2]
# <>
; (1 + 1) ~~ [2]
# <>
```

### Closures

Closures are just lazily evaluated expressions.

```hc
; .add {2 + 2}
# { 2 + 2 }
```

To evaluate them, apply an argument, such as `nil`:

```hc
; add ()
# 4
```

### Arguments

#### Anonyomous `_`

Use `_` as the anonymous argument.

```hc
; .square {_ * _};
; square 3
# 9
```

#### Argument Lists

When you apply something to a closure, it actually inserts that value above it
in the hierarchy before it is evaluated.

```hc
; .mag {(x * x) + (y * y )};
; mag (.x 1; .y 2;)
# 5
```

A closure reads a name it does not bind from the scope where it was written, so
with `x` and `y` declared outside, `mag` reads them there:

```hc
; .x 3;
; .y 4;
; mag []
# 25
```

The effect typing and access rules still limit what the called closure can do to
the scope it reads.

## Finding a Name

### Next Frame `.^`

`o .x` looks for `x` in `o`, then in the frame that `.^ base` names, and so on
along `.^`. A closure found on the way runs on `o`, wherever it was found:

```hc
.holder {[._property _; .getProperty {property}; .setProperty_ {@property _;}]};
.described {[.^ (holder _); .describe {“has ” (getProperty ())}]};
; (described 3).describe()
# “has 3”
```

`value.^` reads that frame, read-only, or nil when there is none.
Expression-position `^` remains the BindType operator.

#### This Frame `.`

In a closure that a frame holds, `.` is a name: the first name of a path through
that frame. A name applied to a name is a path, so `. .x 5` binds its member
`x`, `. .0 5` its first element, and a position one past the end appends. The
path has the authority the call was given, so the closure needs a marked name.

```hc
; .tally_ [.push_ {. (.0 + (_^ .#)) _;}; 10];
; tally_.push_ 7;
; tally_ & {_}
# [10, 7]
```

To read the frame, use `_^` or a bare member name. In any other closure `.`
names nothing and answers `$!.name-missing`; what it should mean there is open
in [#601](https://github.com/TheSwanFactory/hclang/issues/601).

#### Looking Further `..`

`..` goes on looking. Inside a closure that a name found, `.. .x` looks for `x`
from the next place along, and what it finds runs with the same `_^`. So a frame
that holds its own `.+` can still reach the `+` that would have answered without
it: the next frame's, or HC's own when there is no `.^`.

```hc
.tens [.+ {(_^ .0) * 10}; 7];
.one_ [.+ {.. .+ _}; 1];
.one_.^ tens;
; one_ + 5
# 10
```

`_^` is still `one_`, so the answer is its `1` times ten and not the `7`. Each
`..` goes on from where its own closure was found, so it only moves forward. It
reaches a `_name` that the closure could read by its bare name, and never a
`__name`. `..` reads and calls and binds nothing; by itself, or in a closure no
name found in a frame, it names nothing and answers `$!.name-missing`.

A size is looked for the same way, so a frame's own `.#` or `.##` can start from
the one that would have answered without it:

```hc
.and-one [.# {(.. .#) + 1}; 3, 4];
; and-one.#
# 3
```

#### Aliases

`@name` is an alias: a name that refers to the `name` defined earlier, and can
set it. `@total 5` sets `total` and never defines it. A closure sets the members
of the frame that holds it this way.

An alias is also the one name that can hold a name. `@plus .+` makes `plus` hold
the name `+`, and `@k .x` makes `k` hold the name `x`, so `o k` selects `o.x`. A
dot name cannot do this, because a name applied to a name is a path. See
[Aliases](GRAMMAR.md#aliases).

#### Closures That Answer Frames

```hc
.held (holder 3);
; held.getProperty()
# 3
.mutated (held.setProperty_ 42);
; mutated.getProperty()
# 42
; held.getProperty()
# 3
```

`held` is an immutable handle, so the call writes the copy it answers and leaves
`held` as it was.

A frame decides how text spells it by declaring `toText`. Text that receives the
frame contributes that closure's answer, so
`.Pair {[.X (_ .0); .Y (_ .1); .toText {“(” X “, ” Y “)”}]}` makes
`“at ” (Pair [3, 5])` answer `“at (3, 5)”`. An aggregate without one contributes
its spelling, which reads back as the same value, and the printer always shows
that spelling.

```hc
.Pair {[.X (_ .0); .Y (_ .1); .toText {“(” X “, ” Y “)”}]};
; “at ” (Pair [3, 5])
# “at (3, 5)”
```

For a worked example, see the Figures module, shipped with the package as
[`hc/figures.hc`](../hc/figures.hc). It is a testdoc of the native observations
and exports nothing, so `Figures <- './hc/figures.hc'` binds only the namespace.

A figure is a projection of HC frames through which we observe invariants that
embody mathematical relations. This working definition leaves each investigation
to specify its projection, transformations and invariants.

Finite nested arrays built from `[]` are the simplest construction family in the
examples. Their element observations exclude properties and what `.^` names at
every level. `[c, …]` constructs a frame; use native `.#` for immediate arity,
`.##` for Size, `=` for form equality and `===` for identity. The domains of the
individual native operations remain explicit; eligibility for an observation
does not itself define a figure. Native `.###` is the raw Denum of each
immediate child's Size, so `[3, 1].###` is `Denum [3, 1]`, whose children are
its loads and whose Count, 2, is their number. Rank-zero Denums concatenate and
tensor loads; equal positive ranks merge and use BSP-routed multiplication,
answering one load per address. Otherwise non-numeric `x + y` Flops, applying
y's children to x in order; a type lists them as its members. `x &|& y` is child
Cart; `x |&| y` is truncating child Zip. Outside Denum pairs, non-numeric
`x * y` on ordinary arrays constructs ordered joint encounters (Shtuka 002.11):
one record per pair of immediate children, retaining both participants and their
paths. A record is an observation, not an operand: an operand that declares Size
or carries encounter provenance refuses, so Star does not take its own output
back in. Other domains, scalars included, refuse. Numeric pairs keep ordinary
arithmetic. Leaf map `&&&` and leaf reduce `|||` visit the same weighted
terminals as the Size walk, passing the actual terminal values. Leaf Cross and
Criss are derived by enumerating leaves before Cart and Zip.

```hc
; ([3, 1].###) & {_}
# [3, 1]
; [1, 2] &|& [3, 4]
# [[1, 3], [1, 4], [2, 3], [2, 4]]
; ([1, [2, 3]] * [4, 5]).#
# 4
; [(([1, [2, 3]] * [4, 5]) .0).left, (([1, [2, 3]] * [4, 5]) .0).right]
# [1, 4]
; [1, 2] * 2
# $!.occurrence-product-domain
; ([2] * [3]) * [5]
# $!.joint-product-domain
```

Single-point incidence is `point ~~~ line`. Whether every requested element
occurs in a host is ordinary iteration:

```hc
.host [1, 2, 3];
.requested [1, 3];
; (requested |& {(_ ~~~ host).!}) = []
# <>
; ([1, 4] |& {(_ ~~~ host).!}) = []
# ()
```

This checks that no requested element is absent: empty requests are true,
repeated requests need one match, and nested-only or merely equal-form points
fail. Atoms follow native `===`, including its type distinction. See the
executable incidence examples in `hc/figures.hc` and Fano points in
[`hc/membership.hc`](../hc/membership.hc).

#### Native Size (v0.37.0)

`.##` observes positive integral represented quantity on present Frames as a
FrameCount. Empty content is still a unit terminal; Count and Size are distinct:

| Runtime family                                          | Size                                                                                                                                                   |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| FrameCount                                              | Its count except that zero has Size 1; `.#` still answers the numerical count                                                                          |
| FrameInt, FrameDecimal, FrameRational                   | `max(1, trunc(∣x∣))`, using exact bigint ratios                                                                                                        |
| FrameNumber                                             | Truncated absolute stored host value, at least 1; nonfinite values refuse with `$!.nonquantifiable-size .##`                                           |
| FrameString, FrameDoc                                   | Represented Unicode code-point count (at least 1) via native string iteration, excluding delimiters; `“é😀”.##` is 2; combining marks count separately |
| FrameBits                                               | Width in bits, including leading zero bits, at least 1; `0x00ff.##` and `\2\Hi.##` are 16. Count is the number of pieces, so `\0\` has Count 0         |
| FrameType, non-enumerated FrameSchema                   | One represented type description                                                                                                                       |
| Enumeration FrameSchema                                 | Number of declared alternatives, including duplicates and each nested candidate once; `<2, 2, [3, 5]>.##` is 3                                         |
| Empty schema `<>` / Frame.all                           | One total type description, not a zero-alternative domain                                                                                              |
| FrameArray, FrameGroup and other FrameList syntax hosts | Sum of native child Sizes; an empty element plane retains Size 1                                                                                       |
| Other atoms                                             | One opaque occurrence; includes symbols/operators, errors, nil, URI/resource references, comments and parser/control tokens                            |

Temporal values (FrameDateTime and FrameDuration), unit-bearing
FrameTypedNumber, and dotted FrameSequence are opaque one-occurrence atoms. Time
stores exact nanoseconds, but neither epoch offsets nor duration nanoseconds
become an implicit Size unit. No unit conversion or numeric projection occurs
for these null-ranked numeric families. Only strings and documents advertise
character content: the common FrameText storage does not make a URI or comment
text data. Only the byte spelling can write zero-length binary content, as
`\0\`.

Enumeration classification uses the runtime's EnumerationSchemaMatcher; compiled
structural, bit-layout and unsupported matchers count as one description. Empty
enumeration matching is universal in the existing runtime and retains Size 1.
Nested type candidates count once even if their extensions are infinite; this is
representation count, not semantic cardinality. Size does not evaluate
candidates or perform matching; ordinary schema construction retains its
existing evaluation rules. Source structural schemas are recognized by the same
pure compiler that selects their matcher, without executing terms.

Aggregate Size includes each child's native quantity: `[5, “hello”].##` is 10
and `[<1, 2>, 3].##` is 5. `[].##` is 1, and `[0, 0].##` is 2. A closure's Size
is the Size of its stored body (`{4 + 5}.##` is 10), without executing that
body. A nonfinite child propagates a Size refusal. Properties and what `.^`
names are excluded. Handles observe their referents; repeated shared descendants
count once per occurrence. A true containment cycle in the traversed plane
refuses with `$!.cyclic-aggregate .##`; the graph is never changed by
observation. Reference chains have a separate guard: a cycle of
FrameHandle/FrameScoped referents refuses with `$!.cyclic-reference` before
recursive Size starts. HC lookup creates handles targeting existing arrays, and
the only internal retargeting copies an existing target for a functional update.
There is no HC source operation that creates a handle-only target cycle. Runtime
reflection can construct one (as the existing handle lookup tests do), so it is
defended too. FrameAlias is setter syntax and inherits the identity referent;
observing an alias does not resolve a binding. Schema alternatives are counted
without descending into their candidate graphs.

```hc
; “é😀”.##
# 2
; <2, 2, [3, 5]>.##
# 3
; [5, “hello”].##
# 10
; [<1, 2>, 3].##
# 5
; [].##
# 1
; [0, 0].##
# 2
; {4 + 5}.##
# 10
```

`.###` answers the raw Denum of the host, with each immediate child's
**complete** Size as a load. A Denum stores no Count; its Count is its number of
loads. The loads are never padded by observation. A ranked Denum,
`Denum [.*% r; …]`, wraps its loads onto 2 ** r addresses. Two Denums of
different positive ranks combine at the higher rank, and rank zero never
converts. The canonical empty Denum, like an ordinary empty Frame, has Count 0
and unit terminal Size 1. Denum Size is the numerical load total. See
[FRAME-DENUM](extra/FRAME-DENUM.md) for arithmetic and limits.

Three names read a frame as a number with a rank, and answer a value of an HC
class. `.#+` answers a Denum, which keeps every load. `.#-` answers a Zenum,
where the two ends of each axis have cancelled. `.#=` answers an Anum, which
holds the square of the length, and the share of it on each axis. They read a
row of bits at its grain, and an array at the rank it states.

```hc
.kinds (0c0113.#+);
; [kinds & {_}, (kinds.#-) & {_}, (kinds.#=) & {_}, (kinds.#=).squared]
# [[1, 2, 0, 1], [1, 1], [1/2, 1/2], 2]
```

A Zenum and an Anum keep what they were read from, and `=` does not compare it.
`.#+` and `.#-` answer it. Where a Zenum was read from no Denum, or was written
over since, `.#+` answers the smallest one that reads as it.

```hc
; “” ((kinds.#=).#+)
# “Denum [.*% 2; 1, 2, 0, 1]”
; ([.*% 2; 1, 1].#-) = (kinds.#-)
# <>
; “” (([.*% 2; 1, 1].#-).#+)
# “Denum [.*% 2; 1, 1, 0, 0]”
```

All three multiply under a sign rule, `.*-`, as they all have a rank, `.*%`. The
default makes rank 2 the complex numbers. A rule is a Zenum with a 1 or a -1 for
each pair of axes, and `.with-rule` supplies one.

```hc
.z ([.*% 2; 1, 1].#-);
.s (z.with-rule [.*% 3; 1, 1, 1, 1]);
; [(z.*-) & {_}, (z * z) & {_}, (s * s) & {_}, z * s]
# [[1, 1, 1, -1], [0, 2], [2, 2], $!!.sign-rule-mismatch]
```

A Size of zero comes about in two ways, and in no other. Each is decided by what
a frame states, and never by what kind of frame it is.

- **A declared Size of zero, on a frame that states a positive rank.** A frame
  with `.*% 1` or more counts entries, and may have none. So a ranked Denum of
  zero has Size 0. On any other frame a declared Size of zero is answered as 1,
  whether it is a value or a closure, inherited or reached through `..`.
- **A list whose children all have Size 0.** Size adds, so the total is 0.

An empty frame is neither: it declares nothing and has no children, and its Size
is 1.

```hc
; [[.*% 1; .## 0].##, [.*% 1; .## {0}].##, [.## 0].##, [.*% 0; .## 0].##]
# [0, 0, 1, 1]
; [[[.*% 1; .## 0]].##, [[.*% 1; .## 0], [.*% 1; .## 0]].##, [].##, [[]].##]
# [0, 0, 1, 1]
```

A failed observation of the host or of a child propagates unchanged. No closure
execution, resource read, stream consumption or schema match is needed for these
observations. `.#` keeps its nil/all application behavior, and a leading
receiverless `.##` is an address. A runtime error short-circuits evaluation as
usual, although its stored atom has Size 1.

## Predefined Operators

### Conditionals

The ternary operator can be broken into two binary operators (with slightly
different semantics).

In Homoiconic C, these are not special forms, but simply pre-defined on the root
object, and overridden by nil (or more precisely, vice-versa).

Most objects evaluate the argument of `?` and answer themselves for `:`. Nil
does the reverse: it answers nil for `?` and evaluates the argument of `:`. So
`?` reads as "then", and `:` as "or else".

There are two nos. Nil is what a test answers, and `[]` is the opposite of `<>`.
`?` and `|&` read both as no. `:` runs only for nil, so a branch may answer an
empty list: `c ? {[]} : {e}` is `[]` when `c` is so. The two nos are not `=`,
because no list is nil. So compare two answers by their opposites, as
`x.! = y.!`: the opposite of either no is `<>`.

```hc
; [[] ? 1 : 2, () ? 1 : 2, [0] ? 1 : 2, <> ? {[]} : {7}, [] : 7]
# [2, 2, 1, [], []]
; [(1 = 2) = (1 = 1).!, (1 = 2).! = (1 = 1).!.!]
# [(), <>]
```

```hc
; 1 ? {2 + 2}
# 4
; 1 : {2 + 2}
# 1
```

```hc
; () ? {2 + 2}
# ()
; () : {2 + 2}
# 4
```

Together they act like the ternary operator. A branch need not be a closure:

```hc
; ( 1 .> 5 ) ? 100 : 10
# 10
; 5 ? 3 : 1
# 3
```

That works because each operator applies its right operand to nil. Nil calls a
closure and has no effect on any other value, except a declaration awaiting its
value, which it binds.

`:` sees only what `?` answered. So that the two match the ternary operator, `?`
answers `[]` when its branch answers nil. `??` answers exactly what the branch
does, so a nil falls through:

```hc
; 5 ? {()} : {1}
# []
; 5 ?? {()} : {1}
# 1
```

Both nos are no to the next `?`, but they print differently. Write `??` between
two tests, to answer what the second one says:

```hc
; [5 ? {1 = 2}, 5 ?? {1 = 2}]
# [[], ()]
```

### Iterators

Iteration is application, twice. Both operators apply each element of the left
operand to the right operand, and differ only in what becomes of each answer.

We use `&` for map: it keeps the answers apart, one per element.

```hc
; [1, 2, 3] & { _ + 1 }
# [2, 3, 4]
```

We use `|` for reduce, in homage to the UNIX pipeline: each answer becomes the
receiver for the next element. No operator carries a combining rule of its own;
what the reduce starts from supplies it. An aggregate collects, text joins, and
a number multiplies:

```hc
; [1, 2, 3] | []
# [1, 2, 3]
; [1, 2, 3] | “”
# “123”
; [1, 2, 4] | 1
# 8
```

A frame supplies any other rule by declaring `apply` (`apply_` when it writes
the frame):

```hc
; .Summer {[.total _; .apply_ {@total (total + _);}]};
; ([1, 2, 4] | (Summer 0)) .total
# 7
```

`&|` maps and then splices each answer's elements into one fresh array, so it
concatenates:

```hc
; [1, 2, 3] &| { [_, _] }
# [1, 1, 2, 2, 3, 3]
```

`|&` filters. It keeps each element for which the test does not answer a no, nil
or `[]`, and keeps it whole. `.!` after the test keeps the others, and the Count
of what is kept is how many passed:

```hc
; [1, 2, 3, 4] |& {_ .> 2}
# [3, 4]
; [1, 2, 3, 4] |& {(_ .> 2).!}
# [1, 2]
; ([1, 2, 3, 4] |& {_ .> 1}) .#
# 3
```

A test that errors has said neither yes nor no, so which elements belong is not
known. `|&` then answers the error, where `&` and `&|` would list it. So the
Count of what `|&` answers never takes a broken test for one that passed. Inside
`&|` the error is listed once for each time the filter ran, and is counted:

```hc
; ([1, 2, “a”] |& {_ .> 1}) .#
# $!.numeric-domain...
; ([1, 2] &| {[1, 2, “a”] |& {_ .> 1}}) .#
# 2
```

Doubling either operator (`&&`, `||`) streams `[key, value]` tuples instead of
values: the visible properties in declaration order, then the elements by index.
See `doc/apply-tutorial.md` for the full treatment. (Before v0.15.0, `|` and `&`
were assigned the other way around.)

### Walking Code

`&` over a closure hands out its source, one piece at a time, and runs none of
it. A fold of the pieces runs them:

```hc
; {4 + 5} & {_}
# [4, +, 5]
; ({4 + 5} & {_}) | ()
# 9
```

A piece that is a word says its kind by its type. It is a name, `.a`; a word
that is looked up, `a`; an operator, `+`; or an end, `;` or `,`. A kind is made
from a piece, and asked as any type is:

```hc
.Name ((({.a} & {_}) .0).<>); .Look ((({a} & {_}) .0).<>);
.Op ((({a + b} & {_}) .1).<>); .End ((({a; b} & {_}) .1).<>);
; ({.a b + 1;} & {_}) & {[_ ~ Name, _ ~ Look, _ ~ Op, _ ~ End]}
# [[<>, (), (), ()], [(), <>, (), ()], [(), (), <>, ()], [(), (), (), ()], [(), (), (), <>]]
```

What waits for a call shows what it holds when it is walked. A curry, which is
an operator with its left side, walks as the two, and a fold of them is the
curry again:

```hc
; [(1 +) & {_}, ((1 +) & {_}) | (), (((1 +) & {_}) | ()) 2]
# [[1, +], (1 +), 3]
```

A closure whose signature gives a name a value is walked under that value, so
its pieces fold to what its call answers:

```hc
.held ((.r 5) ^ {r + 1});
; [held (), (held & {_}) | ()]
# [6, 6]
```

The names of a signature, each with a value and a `;`, declare those values in a
fold. A closure's pieces after them fold as a call with those values:

```hc
.f (.law, .r)^{law + r};
.semi (({a; b} & {_}) .1);
.given ((((f.^) && {_ .1}) |&| [3, 4]) &| {[_ .0, _ .1, semi]});
; [given, (given + (f & {_})) | ()]
# [[.law, 3, ;, .r, 4, ;], 7]
```

The empty closure makes pieces into one piece. Given a list of pieces, `{}`
answers the group that holds them, and runs none of it. It is what a walk would
hold had they been written in parentheses, so it walks back to the pieces. A
group that was walked and written again can then stand as one term:

```hc
.m ({(1 + x) * 3} & {_});
.in (((m .0) & {_}) && {((_ .0) = .0) ? {10} : {_ .1}});
.semi (({a; b} & {_}) .1);
; [{} in, ({} in) & {_}, ({} ((m .0) & {_})) = (m .0)]
# [(10 + x), [10, +, x], <>]
; ([.x, 5, semi] + [{} in, m .1, m .2]) | ()
# 45
```

A list that holds no code is made into an expression, as it always was:
`{} [1, 2]` is `(1 2)`.

`hc/prover.hc` is written with these. Its `stepped` calls a closure one step at
a time, and its `rows` asks a claim of rows of any length by stepping it.

## Appendices

### Appendix I: On Turing Completeness

Turing undecidability, like Godelian incompleteness, starts by assuming "basic
arithmetic" (add, substract, multiply, divide) -- i.e. the Peano Axioms.
However, this glosses over the fact that division is a "type violation", and
can't be fully represented using the same data structures as for addition and
substraction.

We believe that a better starting point for modeling computation are the
Presburger Axioms. These give up multiplication and division as first-class
operations (though you can emulate them to some extent using repeated addition
and subtraction, respectively). The big win, though, is that Presburger
arithmetic is both consistent **and** complete. This eliminates the halting
problem, and massively simplifies analyses (though it may restrict what is
possible).

Instead of Turing completeness, we prefer to focus on "Circuit Universality" (a
la Scott Aaronson): the ability to represent the effect of any Boolean circuit,
including multiple levels of abstraction above them.
