# Frame and Denum — Full Native (a23/16c)

The runtime observes Frames; the class in [hc/denum.hc](../../hc/denum.hc)
implements natural occurrence arithmetic and retains CD load algorithms.

## Raw observations

- `.#` counts immediate children, or answers a declared Count.
- `.##` measures Size: lists sum child Sizes; empty Frames and empty Denums have
  Size 1.
- `.###` constructs the raw Denum of Count and ordered nonnegative child Sizes.
  A Denum itself answers a fresh equal Denum. No completion occurs here. The
  canonical empty Denum has Count 0, no loads and Size 1. Literal Count zero
  likewise has Count 0 and Size 1; a zero load is a unit terminal for Size,
  although its numerical weight remains zero.

Declared parents and properties are not children. Errors propagate unchanged.

## Construction, Apply and division

`Denum [C, loads]` accepts a nonnegative Count and Count loads; an empty load
list requires C = 0. Its Count need not equal its arity. Apply deposits a Size
at C modulo the raw arity, then advances C; an empty Denum acquires its first
load. Division redistributes the total Size into a positive number of channels
and preserves C. Router division instead redeals whole Frames.

## Signed arithmetic

The retained CD algorithms in the Denum module are `kd_add`, `kd_star`, and
`kd_subtract`. Only subtraction still dispatches through its operator; natural
addition and Star do not call CD. Each nonempty load list is completed to its
own power-of-two width by appending zeros, then included in the larger width,
preserving orientation halves. Width one is a scalar; the right operand of
subtraction promotes it to width two.

At common width N, addition combines corresponding loads and answers Count 2N.
Star routes every pair by signed XOR and adds their nonnegative products; its
Count is N². Zero weights are included in Count, although the implementation
skips their products. Subtraction adds the opposition of the right Denum. No
load cancels another. An empty Denum is the additive identity and absorbs Star.

The private opposition step inside binary subtraction exchanges orientation
halves. The ordinary method `D.conjugate ()` exchanges them except for direction
zero. Both complete the raw loads and add the number of padding slots to the old
Count; neither mutates its operand. Denums have no special unary minus. Signed
arithmetic refuses raw widths above 32 with `$!!.denum-width`; construction,
observation and Apply do not impose this arithmetic bound.

## Structural operations

Ordinary numeric pairs keep numeric arithmetic. Outside Denum pairs, `+` applies
the right immediate children to the left receiver in order (Flop), and `*` is
flattened repetition on ordinary array pairs, equivalent to `X &| {Y}`. Weighted
Foliation is retired. Mixed Denum products refuse. Subtraction outside numeric
or Denum pairs refuses. Cart `&|&` and Zip `|&|` always pair immediate children.
Leaf map `&&&` and leaf reduce `|||` enumerate the weighted Size terminals.

See
[spec a23/16](../../spec/a23-criss-cross/16-FOIST-Full-Native-implementation-handoff.md)
as revised by [16c](../../spec/a23-criss-cross/16c-Claude-answers-to-16b.md),
and the executable witnesses in `hc/denum.hc` and
`lib/execute/full-native-denum.test.ts`.

## Natural arithmetic

For pairs of raw-shadow-shaped Denums (declared Count equals raw load arity),
`+` concatenates the ordered load streams and `*` repeats the right stream once
per left occurrence. The result declares the emitted load Count. Raw
Denumeration commutes with these two operations on ordinary passive arrays.
Noncanonical states refuse with `$!!.occurrence-denum-domain`; a product
exceeding 1,000,000 loads refuses with `$!!.occurrence-product-budget`. There
are no parallel named natural operators. The CD algorithms are unchanged;
existing geometric callers use the retained module helpers until their interface
is decided separately. Noncanonical natural arithmetic remains open.
