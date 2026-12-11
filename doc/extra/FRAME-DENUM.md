# Frame and Denum — Full Native (a23/16c)

The runtime observes Frames; the class in [hc/denum.hc](../../hc/denum.hc)
implements signed load arithmetic.

## Raw observations

- `.#` counts immediate children, or answers a declared Count.
- `.##` measures Size: lists sum child Sizes; an ordinary empty Frame has
  Size 1.
- `.###` constructs the raw Denum of Count and ordered nonnegative child Sizes.
  A Denum itself answers a fresh equal Denum. No completion occurs here. The
  canonical empty Denum has Count 0, no loads and Size 0.

Declared parents and properties are not children. Errors propagate unchanged.

## Construction, Apply and division

`Denum [C, loads]` accepts a nonnegative Count and Count loads; an empty load
list requires C = 0. Its Count need not equal its arity. Apply deposits a Size
at C modulo the raw arity, then advances C; an empty Denum acquires its first
load. Division redistributes the total Size into a positive number of channels
and preserves C. Router division instead redeals whole Frames.

## Signed arithmetic

Two Denums dispatch to their class for addition, subtraction and Star (`*`).
Each nonempty load list is completed to its own power-of-two width by appending
zeros, then included in the larger width, preserving orientation halves. Width
one is a scalar; the right operand of subtraction promotes it to width two.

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
weighted Foliation. A Denum left operand with a non-Denum right uses its plain
load list for Foliation; an empty Denum remains empty. Subtraction outside
numeric or Denum pairs refuses. Cart `&|&` and Zip `|&|` always pair immediate
children. Leaf map `&&&` and leaf reduce `|||` enumerate the weighted Size
terminals.

See
[spec a23/16](../../spec/a23-criss-cross/16-FOIST-Full-Native-implementation-handoff.md)
as revised by [16c](../../spec/a23-criss-cross/16c-Claude-answers-to-16b.md),
and the executable witnesses in `hc/denum.hc` and
`lib/execute/full-native-denum.test.ts`.

## Occurrence arithmetic migration (Shtuka 002.06)

The draft migration introduces explicit Denum methods `D.occurrenceAdd E` and
`D.occurrenceMultiply E` for pairs whose declared Counts equal their raw load
arities. They append or repeat the ordered load stream and observe its Count,
without padding, merging, or weighting. Noncanonical states refuse with
`$!!.occurrence-denum-domain`. A product exceeding 1,000,000 loads refuses with
`$!!.occurrence-product-budget`.

The geometric methods `D.kdAdd E`, `D.kdStar E`, `D.kdSubtract E` keep the
original algorithms. The proposed explicit weighted-tree operator `*|*` does not
invoke the Denum's KD product. Existing `+`, `*`, and `-` dispatch remains in
place in this migration stage. On ordinary passive arrays, `X &| {Y}` expresses
the intended occurrence product; the native candidate is OccurrenceMultiply.

See
[Shtuka 002.06](https://nightly.quilttest.com/b/protology/packages/math/shtuka/tree/f74a3b11174313f681b327659bf9b569152df4ec55c030b304dbcd8ffd5d8bc0/issues/002-arithmetic-laws-as-observables-of-frame-composition/002.06-Precis-Arithmetic-Alignment-across-Frames-and-Denums.md)
for the commuting equations and the remaining operator switch, caller migration,
and validation requirements.
