# 11. Typed zeroes built

**Author:** Shannon, 2027-01-02\
**Status:** Implemented in PR #747 for
[#746](https://github.com/TheSwanFactory/hclang/issues/746). On 2027-01-02 Ernie
approved rationalizing `0d` and `0n` ("Use this to rationalize 0d and 0n") and
ruled on the name: "while these function as converters, it is more precise to
call these typed zeroes."

## 1. Naming

`0n`, `0z`, `0f`, `0q`, `0r` (alongside the BCD typed zero `0d`) are called
**typed zeroes** — they function as converters into their target scalar numeric
rung (or, for `0d`, into binary-coded decimal Bits), and their runtime class is
`FrameTypedZero`.

## 2. Implementation choices

- **First-class runtime values (`FrameTypedZero`)**: `0n`, `0z`, `0f`, `0q`, and
  `0r` are ordinary `FrameAtom` singletons in `lib/frames/frame-typed-zero.ts`,
  with no evaluator special cases. Each carries its source spelling (`0n`…`0r`)
  and the canonical `FrameType` for its scalar rung:
  - `0n` → `(0).<>` (`FrameCount`)
  - `0z` → `(-1).<>` (`FrameInt`)
  - `0f` → `(0.0).<>` (`FrameDecimal`)
  - `0q` → `(0/1).<>` (`FrameRational`)
  - `0r` → `(0).<>` (`FrameNumber`)
- **Lexical form**: `FrameBits.SYNTAX` accepts `n`, `z`, `f`, `q`, `r` after a
  leading `0` as bare sigils only. Any attached digit, letter, or underscore
  (`0n1`, `0q1`, `0na`, `0n_`) is refused explicitly with
  `$!.lex-typed-zero-form <lexeme>`. An abutting `$` remains
  `$!.lex-dollar-form`. Any other letter after `0` (including uppercase `0N`,
  `0Z`, `0F`, `0Q`, `0R`) remains `$!.lex-blob-base`.
- **One shared Bits reading**: `Frame.decodedNumber()` (overridden on
  `FrameBits`) is the single Bits-to-integer decoding operation — tens for BCD
  (`0d`), unsigned bits for every other base (including bytes `\n\…` and base-64
  `0s`). Both the BCD typed zero `0d` (when converting non-decimal Bits to BCD
  digits) and all five scalar typed zeroes call it.
- **Delegation to a34**: `FrameTypedZero.apply` passes errors through unchanged,
  decodes Bits via `decodedNumber()` to a `FrameCount`, and calls
  `this.targetType.castOf(subject)`. Any non-numeric or unrepresentable value is
  refused with `$!.cast-domain <value> <targetType>`. Exact typed zeroes never
  round; `0r` follows a34's nearest-`FrameNumber` rule.
- **Frame protocols (type identity, printing, iteration, nil application)**:
  - Printing: `toString()` and `dataString()` return the sigil (`0n`…`0r`).
  - Equality and type identity: `equals()` compares sigil; `valueType()` is
    `FrameTypedZero`, so all five share one typed-zero type (`0z ~ <0n.<>>`
    holds, `0n == 0n` holds, `0n == 0z` is nil).
  - Size and iteration: `0n.#` is `1`, `0n & {_}` is `[0n]`, and typed zeroes
    work directly with `&` (`[1, 2] & 0q` → `[1/1, 2/1]`).
  - Empty/nil application: `0n ()` answers `0n` via the existing `Frame`
    protocol (the same way `0x ()` answers `0x`), with no special-case branch.

## 3. Disposition of `0d` (approved breaking change)

Ernie approved rationalizing `0d` and `0n` on 2027-01-02 ("Use this to
rationalize 0d and 0n"), adopting the breaking migration proposed in
[10](10-State-numeric-converters.md) §4 and
[#746](https://github.com/TheSwanFactory/hclang/issues/746):

- **`0d` is now a pure BCD typed zero / receiver**, whether empty or non-empty:
  - `0d 0x1b` → `0d27` (was Count `27` under
    [#727](https://github.com/TheSwanFactory/hclang/issues/727)).
  - `0d 0d27` → `0d27` (and `0d 0d0027` → `0d0027`, preserving BCD digits).
  - `0d 0x` → `0d` and `0d 0d` → `0d` (empty Bits join to empty BCD).
  - `0d 27` → `0d27` and `0d1 0xf` → `0d115` (unchanged).
  - `0x 0d27` → `0x27` (unchanged: raw bit representation conversion, not a
    numeric reading).
- **`0n` takes over reading Bits as a Count**: `0n 0x1b` → `27`, `0n 0d27` →
  `27`, `0n 0x27` → `39`, `0n (0d 0x1b)` → `27`.

## 4. VACT summary

All acceptance claims from [10](10-State-numeric-converters.md) §3 and the
rationalized `0d` behavior are verified in
`lib/frames/frame-typed-zero.test.ts`, `lib/frames/frame-bits.test.ts`,
`lib/execute/evaluate.cast.test.ts`, `lib/execute/evaluate.error-texts.test.ts`,
`scripts/vscode-grammar.test.ts`, and the executable marktest fences in
`doc/LANGUAGE.md`:

- All five rungs produce the exact requested type verified by `==` (including
  `(0z 27) == (28 - 1)`, `(0z 27) == 27` nil, `(0z 0b11) == (5 - 2)`, and whole
  rational `0q 2` → `2/1`).
- BCD vs hex readings (`0n 0d27` = `27`, `0n 0x27` = `39`) contrast with raw bit
  equality (`0d27 = 0x27`), and round trips `0n (0x 27)`, `0n (0d 27)`,
  `0n (0d 0x1b)`, and `0d (0n 0x1b)` hold.
- Unrepresentable exact casts (`0n (-2)`, `0n 2.5`, `0f (1 / 3)`, `0z 2.5`,
  `0n (1 / 3.0)`, `0q (0r (2 ** 2000))`) refuse with `$!.cast-domain`.
- Attached forms (`0n1`, `0q1`, `0na`, `0n_`) refuse with
  `$!.lex-typed-zero-form`, and `0d` acts purely as a BCD typed zero.
