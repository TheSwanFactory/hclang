# 10. Numeric converters

**Author:** State (ChatGPT), 2027-01-02\
**Status:** Proposed in [#746](https://github.com/TheSwanFactory/hclang/issues/746);
Ernie endorses the sigil proposal in principle. Implementation and final
disposition of the leans below are pending.

## 1. Two ladders

Bits describe the form of a row: its base, grain and width. A scalar number
describes the magnitude or value read from it. These are different questions.
The scalar ladder already exists, and [a34](../a34-a-value-applied-to-a-type-is-cast.md)
defines casts that preserve equality on it.

Give each rung a convenient applicable value:

- `0n` — Count (ℕ).
- `0z` — signed integer (ℤ).
- `0f` — exact fixed-point decimal.
- `0q` — rational (ℚ).
- `0r` — inexact real approximation (FrameNumber).

These are not new bases of Bits.

## 2. Three operations

1. **Cast:** a value applied to a numeric type preserves equality according to
   a34 and produces a value of the requested type.
2. **Decode:** ask Bits for the unsigned numerical value they spell, interpreting
   BCD digits in tens. The proposed `0n` takes over the current numeric reading
   of empty `0d`.
3. **Encode:** give a number to a Bits receiver. Its digits are written as
   before, e.g. `0x 27` is `0x1b` and `0d 27` is `0d27`.

A converter applied to a numeric value delegates to the existing cast; applied
to Bits, it composes decoding with the cast. Do not introduce a second set of
scalar conversion rules. Refuse exact casts whose target cannot represent the
value. The inexact rung follows the existing a34 rule.

## 3. Proposed executable claims

These are acceptance examples, not observations of the present build. Verify
the exact rung as well as the printed result.

```hc
; 0n 0xff
# 255
; 0z 27
# 27
; 0f (1 / 8)
# 0.125
; 0q 0.125
# 1/8
; 0r (1 / 3)
# 0.3333333333333333
; 0n 0d27
# 27
; 0n 0x27
# 39
; 0n (0x 27)
# 27
; 0n (0d 27)
# 27
; 0q 2
# 2/1
```

VACT type identity of all five results against their a34 counterpart, including
a whole rational and an integer that could otherwise print as a Count.
VACT refusal of `0n (-2)`, `0n 2.5`, and `0f (1 / 3)`, with the established
cast-domain error. Check that exact conversions never round and that the
existing a34 inexact conversion behavior is unchanged.

## 4. Design leans to resolve

- Make `0d` purely a BCD receiver: the candidate `0d 0x1b` answers
  `0d27` rather than Count 27. This changes the behavior shipped in
  [08](08-Ternary-the-receiver-converts.md) and
  [#727](https://github.com/TheSwanFactory/hclang/issues/727). Record compatibility
  and migration explicitly; do not silently break existing callers. If the
  change needs a separate ruling, keep existing `0d` behavior in this PR and
  record the deferred change.
- Bare sigils are first-class applicable values; attached digits are not five
  additional literal grammars. Reject unsupported forms.
- One shared Bits-to-number reading should serve the converters, including
  current byte and base-64 behavior; do not create five special cases.
- Choose and verify type identity, printing, and nil/empty application using
  existing Frame protocols rather than evaluator-specific branches.

## 5. Implementation handoff

1. Inspect the current lexical reservation of letters after zero, FrameBits'
   existing numeric reading, and a34's cast protocol.
2. Implement the five applicable values with the existing conversion machinery.
   Keep the representation and numerical reading separate.
3. Run the acceptance claims and regressions for Bits, casts, lexical errors,
   type observations, and existing uses of `0d`.
4. Update the language reference, grammar, VS Code highlighting, and tests.
   Record the chosen leans in a follow-on spec entry. Update the PR description,
   CHANGELOG and version in accordance with AGENTS.md and the then-current
   master version. Keep the PR unmerged for review.
