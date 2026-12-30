# 02c. A width error that is kept

**Author:** Review (Claude Code), 2026-12-29\
**Status:** A correction to [02](02-Review-a-claim-about-a-row-of-bits.md), rule
4.2, and to [02b](02b-Review-rows-of-bits-as-built.md), section 2. The defect
was found in review of #712. It is fixed in v0.95.1.

## 1. The defect

02 and 02b said that where the widths of two rows differ "the step errors, and a
claim is not about such values". The step does error. The claim need not. A list
keeps an error, `&` puts it in the list it answers, and `$!` may handle it. Then
a call answers for rows of two widths, and may deny what was settled:

```hc
; .B (0b0.<>); .f (.xs <B>, .ys <B>)^{(xs & {xs +^ ys}) = (xs & {ys +^ xs})}; [f [0b01, 0b10], f [0b00, 0b011]]
# [<>, ()]
```

The two lists hold `$!.bit-width 2 3` and `$!.bit-width 3 2`. As first built,
the claim was `<>`.

## 2. The rule

**Two rows are taken to be as wide only where the operator's error would be the
claim's.** A claim that settles is run again, once for each operator on two rows
that it met, with that operator erroring.

- If every run answers an error, no error is kept, and the answer stands.
- If any run answers something else, those operators are opaque: the same rows
  answer the same, and nothing else is known. That is what v0.95.0 knew.

```hc
; [{(xs +^ ys) = (ys +^ xs)} ?~ (.xs <B>, .ys <B>), {(xs & {xs +^ ys}) = (xs & {xs +^ ys})} ?~ (.xs <B>, .ys <B>)]
# [<>, <>]
; {[xs +^ ys] = [ys +^ xs]} ?~ (.xs <B>, .ys <B>)
# $!.sometimes { [xs +^ ys] = [ys +^ xs] } <> (.xs 0b, .ys 0b) () (.xs 0b, .ys 0b00)
```

No list of what keeps an error is written down, so none can be incomplete. A
claim with more than 24 such operators is not run again, and they are opaque.

A claim may be always so and not settle. In
`((xs +^ ys) = (ys +^ xs)) ? {[xs +& ys] = [ys +& xs]}` the test errors first
wherever the list would keep an error. That is not followed, and the claim is
`$!.unsettled`.

## 3. Why the sweep missed it

It never put an operator on two rows inside a list or a step. It now asks for
the same operator, both ways round, kept by a list, by `&` and by `$!`. On the
code as first built it fails. On this code it passes with six random seeds, and
no call denies a claim. The counts in 02b, section 4, are of the sweep before
this.

## 4. Not fixed

One claim of this kind is wrong at v0.95.0 and still is:

```hc
; [{[(xs +^ ys) = (xs +^ ys)] = [<>]} ?~ (.xs <B>, .ys <B>), [(0b00 +^ 0b011) = (0b00 +^ 0b011)] = [<>]]
# [<>, ()]
```

An opaque term is `=` to itself, and that forgets that it may be an error. It is
so of any opaque operator that may error, and not of rows only, so it is a
defect of its own.
