# Natural arithmetic first (Shtuka 002.06a)

Source decision:
[002.06a](https://nightly.quilttest.com/b/protology/packages/math/shtuka/tree/b3c287aa7208249446cf9fa43e41b9230fe3580f091069fb220a30fa59fef72a/issues/002-arithmetic-laws-as-observables-of-frame-composition/002.06a-Precis-Natural-Arithmetic-First.md).

Ordinary array `*` repeats the right immediate children once per left
occurrence, equivalent to `X &| {Y}`. Empty arrays absorb; numeric pairs retain
numeric arithmetic. The product is bounded to 1,000,000 emitted children.
Weighted Foliation is retired, not renamed. Size and weighted leaf enumeration
remain independent observations.

For raw-shadow-shaped Denum pairs (declared Count equals raw load arity),
`occurrenceAdd` appends load streams and `occurrenceMultiply` repeats the right
stream. Count is the resulting load count. Raw Denumeration commutes with the
two corresponding Frame constructions when observations succeed. Noncanonical
Denums refuse these explicit methods; mixed products refuse. The meaning of
natural operations on compressed/routed states is deferred.

CD algorithms remain unchanged. The public Denum `+` and `*` now mean natural
arithmetic; CD callers must use the retained helpers pending a separate
interface decision. Subtraction and conjugation are unchanged.

The PR remains draft until native regression tests, documentation and repository
CI are validated.

## Empty Size boundary (002.06b)

[Executive ruling](https://nightly.quilttest.com/b/protology/packages/math/shtuka/tree/2272125dbce2afbcd5f661371ec73f6cbbb5640786d791f066f0fe832000a35c/issues/002-arithmetic-laws-as-observables-of-frame-composition/002.06b-Precis-Empty-Denums-and-Size-Invariance.md):
empty Denums follow the ordinary recursive Size rule. Both [] and D(0,[]) have
Count 0 and Size 1. Keep raw Denumeration unchanged. This restores Count and
Size preservation on ordinary positional arrays, including the empty boundary. A
nonempty zero-weight load remains zero. Scalar Count zero and custom observers
need separate investigation; no general proof is claimed.

## Count zero is a unit terminal (002.06c)

Literal Count zero retains numerical value and Count 0, but has Size 1,
including when nested. Its raw Denum remains D(0,[]). A stored zero load also
contributes unit Size; use numerical Count arithmetic, not Size, for geometric
sums of loads. Positive Counts retain their existing weight.
