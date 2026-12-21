# 11. A number hands out the positions it counts

**Author:** HCL (Claude), recording Ernie's ruling of 2026-12-21\
**Status:** §1 is ruled. §2 lists the calls the build made at the edges, for
Ernie to confirm or reverse. Built on #643. Each `#` line is the last answer of
the line above it, from `hc -e` on the build.

## 1. The ruling

[09c](09c-HCL-reply-to-09b.md) §2 measured that `5.#` is `5` while `5 & {_}`
handed out one element, and [10](10-Claude-accepted-design.md) §7 left the
README waiting on what `.#` means. Ernie: "Oh! It should hand out 4..0."

```hc
; [5 & {_}, 1 & {_}, 0 & {_}, 3 && {_}]
# [[4, 3, 2, 1, 0], [0], [], [[.0, 2], [.1, 1], [.2, 0]]]
```

So `.#` is the number of elements, for a number as for an aggregate. The order
is the one bits already use, highest place first, so zipping bits with their
Count labels each with its exponent:

```hc
; 0b101 |&| 3
# [[1, 2], [0, 1], [1, 0]]
```

## 2. The edges

**E1. Reading takes a number apart; joining does not.** `.#`, `&`, `&&`, `|`,
`~`, `|&|` and `&|&` read elements. `+`, `&|`'s splice and the loads of `.###`
join a value to another, and there a number is one operand.

```hc
; [[7] + 2, “ab” + 3, () + 1, [1, 2, 3] &| {(_ = 2) ? {_}}]
# [[7, 2], “ab3”, 1, [2]]
```

A prototype without this split answered `[7, 1, 0]`, `“ab210”`, `0` and
`[1, 0]`, with no error. It is built as a dispatch, `Frame.operands()`, which
answers `elements()` for every value but a number. It is a real exception: a
text joins by its characters.

**E2. The value decides, not its class.** `3 - 1` and `6 / 2` are integers on
another rung than the literals `2` and `3`, and print the same.

```hc
; [2 & {_}, (3 - 1) & {_}, (6 / 2) & {_}]
# [[1, 0], [1, 0], [2, 1, 0]]
```

**E3. Signs and fractions follow `.#`,** which is the truncated magnitude. The
sign and the fraction are not in the elements.

```hc
; [(0 - 2) & {_}, 2.5 & {_}, (1 / 2) & {_}]
# [[1, 0], [1, 0], []]
```

The alternative is that only a nonnegative integer counts down, and any other
number stays one element. That keeps the value and breaks `.#`. A dimensional or
dotted value has no magnitude and stays one element.

**E4. `~` on a number is "less than".** `4 ~ 5` holds and `5 ~ 5` does not. This
reverses 10 §2's `5 ~ 5`, which rested on a number being its one element.

**E5. A fold reads the positions, not the number.**

```hc
; [5 | “”, [5] | “”, 3 | []]
# [“43210”, “5”, [2, 1, 0]]
```

So folding a bare number into a resource writes its positions. A program that
means the number writes `[5]`. Nothing in the repository folds a bare number
into a resource.

**E6. A leaf is still the number.** `&&&`, `|||` and `.##` stop at a number.
Descending into it would reach only zeros. `0.##` stays `1`.

**E7. A key still composes.** `5 .0` is `5.0` (09 §4), so a number's elements
are selected from the array: `(5 & {_}) .1` is `3`.

**E8. Size.** Reading a number above 1,000,000 answers
`$!.repetition-size 1000000`, the limit repetition already has. Joining one is
unaffected: `[7] + 2000000` is `[7, 2000000]`. `1 ~ 2000000` refuses too, though
it could be answered without reading.

## 3. What changed in the repository

- `FrameNumeric.elements` and `operands`; `Frame.operands`, and `FrameHandle`'s
  delegation of it. `FlopElements`, `SpliceElements` and `.###` ask
  `operands()`.
- `hc/denum.hc`'s `mixed_flop` mapped `x & {_.##}` over an operand that may be a
  number. It now maps `([] + x)`, which reads `x` as an operand.
- Claims that said a number is one element: `hc/regular-primitives.hc`,
  `hc/native-cart-zip.hc`, `doc/apply-tutorial.md`, `doc/GRAMMAR.md`, and four
  lib tests. One of them, `<-1 | 2>`, is now written `<[-1] | 2>`.
- The CHANGELOG names the break.

## 4. The README

With this ruling, the exceptions left in `hc/regular-primitives.hc` are: a key
composes a number; a number joins whole; nil, `<>` and a schema each read as one
element with a Size of their own, and test a type under `~`. _Proposed wording,
for Ernie:_ "What a primitive does for one value in one position, it does for
every value in every position. The exceptions are claimed in
`hc/regular-primitives.hc`." The README is unchanged until he rules.
