# 04. `[]` is a no, and the opposite of `<>`

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** Ruled by the Executive and implemented. It replaces the proposal of
[03](03-Ternary-the-marks-are-the-states.md): the Hotel needs neither a class
nor two functions.\
**Tests:** `lib/ops/conditionals.test.ts`,
`lib/execute/evaluate.opposite.test.ts`, `lib/execute/evaluate.claims.test.ts`.

## 1. The ruling

The Executive, 2026-12-29, in four messages:

> I think we only need to ADD [] as no, and the inverse of <>

> YES. WE ONLY RECENTLY added ".!". only <>.! answers []

> BUT ? and : ALSO treat [] (not just ()) as false. That's it

> keep : falling through on () only

The last one came after a measurement, in section 4.

## 2. The rule

HC has two nos. Nil, `()`, is what a test answers. `[]` is the opposite of `<>`.

| Asked          | Answer                                             |
| -------------- | -------------------------------------------------- |
| `<>.!`         | `[]`. It was `()`.                                 |
| `[].!`         | `<>`. It was `$!.name-missing .!`.                 |
| `().!`         | `<>`, as before.                                   |
| `[] ? x`       | nil: `[]` is a no. It ran `x`.                     |
| `xs \|& {[]}`  | drops the element. It kept it.                     |
| `[] : x`       | `[]`: `:` runs `x` for nil alone, as before.       |
| `2 ~ <{[]}>`   | `()`: a schema's test that answers a no refuses.   |
| `<> - []`      | `0b1`. It was `$!.flop-domain -`.                  |
| `[] - []`      | `0b0`.                                             |
| `() - []`      | `0b0`: both are a no.                              |
| `[] = ()`      | `()`, as before. No list is nil (a32/01, 9.5).     |
| `=`, `~`, `.<` | `<>` or `()`, as before. Only `<>.!` answers `[]`. |

`[]` here is a list that holds nothing and declares nothing. `[0]`, `[.k 1;]`
and a child of a class are not a no.

```hc
; [<>.!, [].!, ().!, [0].!]
# [[], <>, <>, $!.name-missing .!]
; [[] ? 1 : 2, () ? 1 : 2, [0] ? 1 : 2, <> ? {[]} : {7}, [] : 7]
# [2, 2, 1, [], []]
; [<> - [], [] - <>, [] - [], <> - <>, () - []]
# [0b1, 0b1, 0b0, 0b0, 0b0]
; [1, 2, 3] |& {(_ = 2).!}
# [1, 3]
```

## 3. Why `[]`

A list does not always keep nil. A list built from a name that holds `()` drops
it, and so does a join. So `<>` and `()` could not be the two states of a
Contrast: a Room lost every `()` joined to it (03, section 4). A list holds
`[]`.

```hc
.a <>; .kept [a];
.a (a.!); .kept (kept + [a]);
.a (a.!); .kept (kept + [a]);
; [a = (kept .0), kept.#, kept]
# [<>, 3, [<>, [], <>]]
```

So steps 1 to 3 of the Hotel need one schema, and nothing else. `s.!` and
`s - t` are HC's own. Each claim keeps the spelling it has in the tutorial.

```hc
.Contrast <<>, []>;
.Room <[Contrast]>;
.xorridor (.p, .q)^{(p |&| q) & (.s, .t)^{s - t}};
.opposite {_ & {_.!}};
; {(s.! - (t.!)) = (s - t)} ?~ (.s Contrast, .t Contrast)
# <>
; {((h - s) +^ (h - t)) = (s - t)} ?~ (.h Contrast, .s Contrast, .t Contrast)
# <>
; [[<>, [], []] ~ Room, xorridor [[<>, [], []], [<>, <>, []]]]
# [<>, [0b0, 0b1, 0b0]]
; {(xorridor [opposite p, opposite q]) = (xorridor [p, q])} ?~ (.p Room, .q Room)
# <>
```

## 4. Why `:` still runs for nil alone

`c ? t : e` is two operators. `?` answers nil when `c` is a no, and `:` then
runs `e`. If `:` also ran for `[]`, a branch could never answer an empty list:
`(n = 0) ? {[]} : {again}` would go on to `again` every time.

Both were built and the library suite was run.

| `[]` is a no for       | Test files failing | Steps failing |
| ---------------------- | ------------------ | ------------- |
| `?`, `\|&` and `:`     | 23                 | 78            |
| `?` and `\|&`, not `:` | 11                 | 76            |

The 12 files of difference were `hc/denum.hc`, the router and the ranked Denum,
answering `$!.recursion-limit`. The 11 that remained were the tests of the rule
itself and of claims, which this change then updated.

## 5. What it costs

**Three things that were so are not.**

1. **An empty list is a no to `?` and `|&`.** `xs ? {1} : {2}` was 1 for every
   list, and is 2 for an empty one.
2. **Nil is not its own opposite's opposite.** `().!.!` is `[]`. So nil is no
   longer a value of a type whose law is `_ = _.!.!`, and `[]` is.
3. **A test and a negated test are not `=` when both say no.** `(1 = 2)` is
   `()`, and `(1 = 1).!` is `[]`, and no list is nil.

```hc
; [(1 = 2) = (1 = 1).!, ((1 = 2) - (1 = 1).!) = 0b0]
# [(), <>]
```

So two answers are compared with `-`, and never with `=` after `.!`. Two
definitions in the bundled files did compare that way, and both gave wrong
counts until they were rewritten with `-`: `quiet` in `hc/hotel.hc`, and one
claim of `hc/denum.hc`.

## 6. Claims

`?~` reasons about `<>` and `()`. It now also knows:

- **what is a no:** an answer denies when it is nil or `[]`, where it asked
  whether it was nil;
- **the opposite of an opposite:** from "`x.!` is `<>`" it concludes that `x` is
  `()` when `x` is a test, and `[]` when `x` is itself an opposite;
- **the no of a `.?-` law:** a law that is never so is recorded as "its opposite
  is `<>`", because its no may be `()` or `[]`. Recorded as `()`, a negated law
  such as `.?- {(_ = 2).!}` made a case that can happen look impossible;
- **`?` on a value that may be a list:** it asks whether the value is nil, and
  then whether it is `[]`.

A claim that answers `[]` has said no. It was a `$!.type-error`. A claim that
answers a list which may be empty, such as `{xs & {_}}`, is `$!.unsettled`. A
list with a known element, `xs + [x]`, is never a no, and neither is a row of
Bits (02b).

The sweeps' claims were compared with those of v0.95.1. Each one that was
settled there and is not here does turn: it asks `?` of a list that may be
empty, or whether nil has a type whose law is `_ = _.!.!`.

The sweep that calls each settled claim on every value of its types ("a claim
never says what a call denies") passes with `[]` read as a no.

## 7. Tests in a schema

The first version left a schema's test asking for nil alone, and the review of
#713 found it: `2 ~ <{(_ = 2).!}>` had become `<>`. A schema's test now reads a
no as `?` does, and so do the laws `.?+` and `.?-`.

```hc
; [2 ~ <{(_ = 2).!}>, 1 ~ <{(_ = 2).!}>]
# [(), <>]
```

## 8. What was run

- `deno task test`: the library's 358 tests, the 46 documents and the rest pass.
- The boxes above: all claims answer as shown.
- **`hc/hotel.hc`** now says `.Contrast <<>, []>`, with no class, no `heads` and
  no `tails`. Its other steps are as they were: 214 claims pass, none fails, and
  the one that was unimplemented still is.
- **Not done:** `doc/hotel-tutorial.md` still builds the Contrast as a class.
